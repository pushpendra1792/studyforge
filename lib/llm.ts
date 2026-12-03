import { z } from "zod";

import { DEFAULT_LLM_TIMEOUT_MS } from "@/lib/timeouts";

const ANTHROPIC_VERSION = "2023-06-01";
const MAX_TOKENS = 2500;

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

export type ModelRole = "primary" | "fallback";

export type LLMCallInput = {
  system: string;
  user: string;
  // Lets the caller record which model actually served the request for
  // structured logging without exposing the model name or any credentials.
  onModelUsed?: (role: ModelRole) => void;
};

type Provider = "anthropic" | "openai";

type LLMConfig = {
  provider: Provider;
  apiKey: string;
  model: string;
  fallbackModel: string | null;
  baseUrl: string;
  timeoutMs: number;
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
          // Some providers also return a `reasoning` field. It is
          // intentionally omitted so only the final answer can be used.
          content: z.string().nullable().optional(),
        }),
      }),
    )
    .min(1),
});

function readTimeoutMs(): number {
  const raw = process.env.LLM_TIMEOUT_MS?.trim();

  if (!raw) {
    return DEFAULT_LLM_TIMEOUT_MS;
  }

  const value = Number(raw);

  if (!Number.isInteger(value) || value <= 0) {
    throw new LLMConfigError(
      "LLM_TIMEOUT_MS must be a positive integer number of milliseconds.",
    );
  }

  return value;
}

function readConfig(): LLMConfig {
  const providerValue = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const apiKey = process.env.LLM_API_KEY?.trim();
  const model = process.env.LLM_MODEL?.trim();
  const fallbackModel = process.env.LLM_FALLBACK_MODEL?.trim() || null;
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
    fallbackModel,
    baseUrl: baseUrlValue.replace(/\/+$/, ""),
    timeoutMs: readTimeoutMs(),
  };
}

export function isLLMConfigured(): boolean {
  try {
    readConfig();
    return true;
  } catch {
    return false;
  }
}

function buildRequest(
  config: LLMConfig,
  model: string,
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
        model,
        max_tokens: MAX_TOKENS,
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
      model,
      max_tokens: MAX_TOKENS,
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

  // Only choices[0].message.content is valid output. Reasoning fields are
  // deliberately ignored rather than used as a fallback.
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

function isFallbackEligible(error: unknown): boolean {
  if (error instanceof LLMTimeoutError) {
    return true;
  }

  return (
    error instanceof LLMHttpError &&
    (error.status === 429 || error.status >= 500)
  );
}

async function callModel(
  config: LLMConfig,
  model: string,
  system: string,
  user: string,
): Promise<string> {
  const request = buildRequest(config, model, system, user);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.timeoutMs);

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
        `The LLM request timed out after ${config.timeoutMs}ms.`,
      );
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function callLLM({
  system,
  user,
  onModelUsed,
}: LLMCallInput): Promise<string> {
  const config = readConfig();

  try {
    onModelUsed?.("primary");
    return await callModel(config, config.model, system, user);
  } catch (error) {
    if (!config.fallbackModel || !isFallbackEligible(error)) {
      throw error;
    }

    onModelUsed?.("fallback");
    return callModel(config, config.fallbackModel, system, user);
  }
}
