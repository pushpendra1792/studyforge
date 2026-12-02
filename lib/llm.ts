import { z } from "zod";

const REQUEST_TIMEOUT_MS = 30_000;
const ANTHROPIC_VERSION = "2023-06-01";

export class LLMConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LLMConfigError";
  }
}

export class LLMTimeoutError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LLMTimeoutError";
  }
}

export class LLMHttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "LLMHttpError";
    this.status = status;
  }
}

export class LLMResponseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LLMResponseError";
  }
}

export type LLMCallInput = {
  system: string;
  user: string;
};

type Provider = "anthropic" | "openai";

type LLMConfig = {
  provider: Provider;
  apiKey: string;
  model: string;
  baseUrl: string;
};

type ProviderRequest = {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
};

const AnthropicResponseSchema = z.object({
  content: z
    .array(
      z.object({
        type: z.string(),
        text: z.string().optional(),
      }),
    )
    .min(1),
});

const OpenAIResponseSchema = z.object({
  choices: z
    .array(
      z.object({
        message: z.object({
          content: z.string().nullable().optional(),
        }),
      }),
    )
    .min(1),
});

function readConfig(): LLMConfig {
  const providerValue = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const apiKey = process.env.LLM_API_KEY?.trim();
  const model = process.env.LLM_MODEL?.trim();
  const baseUrlValue = process.env.LLM_BASE_URL?.trim();

  const missing: string[] = [];
  if (!providerValue) missing.push("LLM_PROVIDER");
  if (!apiKey) missing.push("LLM_API_KEY");
  if (!model) missing.push("LLM_MODEL");
  if (!baseUrlValue) missing.push("LLM_BASE_URL");

  if (
    !providerValue ||
    !apiKey ||
    !model ||
    !baseUrlValue ||
    missing.length > 0
  ) {
    throw new LLMConfigError(
      `Missing required environment variable(s): ${missing.join(", ")}.`,
    );
  }

  if (providerValue !== "anthropic" && providerValue !== "openai") {
    throw new LLMConfigError(
      `Unsupported LLM_PROVIDER "${providerValue}". Use "anthropic" or "openai".`,
    );
  }

  let parsedBaseUrl: URL;
  try {
    parsedBaseUrl = new URL(baseUrlValue);
  } catch {
    throw new LLMConfigError("LLM_BASE_URL must be a valid URL.");
  }

  if (
    parsedBaseUrl.protocol !== "http:" &&
    parsedBaseUrl.protocol !== "https:"
  ) {
    throw new LLMConfigError("LLM_BASE_URL must use http or https.");
  }

  return {
    provider: providerValue,
    apiKey,
    model,
    baseUrl: baseUrlValue.replace(/\/+$/, ""),
  };
}

function buildRequest(
  config: LLMConfig,
  system: string,
  user: string,
): ProviderRequest {
  if (config.provider === "anthropic") {
    return {
      url: `${config.baseUrl}/v1/messages`,
      headers: {
        "content-type": "application/json",
        accept: "application/json",
        "x-api-key": config.apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: {
        model: config.model,
        max_tokens: 2500,
        temperature: 0.2,
        system,
        messages: [{ role: "user", content: user }],
      },
    };
  }

  return {
    url: `${config.baseUrl}/chat/completions`,
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      authorization: `Bearer ${config.apiKey}`,
    },
    body: {
      model: config.model,
      temperature: 0.2,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    },
  };
}

function extractText(provider: Provider, payload: unknown): string {
  if (provider === "anthropic") {
    const parsed = AnthropicResponseSchema.safeParse(payload);
    if (!parsed.success) {
      throw new LLMResponseError(
        "The LLM provider returned an unexpected Anthropic response.",
      );
    }

    const text = parsed.data.content
      .filter((block) => block.type === "text")
      .map((block) => block.text ?? "")
      .join("")
      .trim();

    if (!text) {
      throw new LLMResponseError("The LLM provider returned an empty response.");
    }

    return text;
  }

  const parsed = OpenAIResponseSchema.safeParse(payload);
  if (!parsed.success) {
    throw new LLMResponseError(
      "The LLM provider returned an unexpected OpenAI-compatible response.",
    );
  }

  const text = parsed.data.choices[0]?.message.content?.trim();

  if (!text) {
    throw new LLMResponseError("The LLM provider returned an empty response.");
  }

  return text;
}

async function readErrorDetail(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text.replace(/\s+/g, " ").trim().slice(0, 500);
  } catch {
    return "";
  }
}

export async function callLLM({
  system,
  user,
}: LLMCallInput): Promise<string> {
  const config = readConfig();
  const request = buildRequest(config, system, user);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(request.url, {
      method: "POST",
      headers: request.headers,
      body: JSON.stringify(request.body),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!response.ok) {
      const detail = await readErrorDetail(response);
      throw new LLMHttpError(
        response.status,
        `LLM request failed with status ${response.status}${
          detail ? `: ${detail}` : ""
        }`,
      );
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new LLMResponseError("The LLM provider returned malformed JSON.");
    }

    return extractText(config.provider, payload);
  } catch (error) {
    if (controller.signal.aborted) {
      throw new LLMTimeoutError(
        `The LLM request timed out after ${REQUEST_TIMEOUT_MS / 1000} seconds.`,
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
