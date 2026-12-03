import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  LLMConfigError,
  LLMHttpError,
  LLMResponseError,
  LLMTimeoutError,
  callLLM,
  isLLMConfigured,
  type ModelRole,
} from "@/lib/llm";

const BASE_ENV: Record<string, string> = {
  LLM_PROVIDER: "anthropic",
  LLM_API_KEY: "test-key",
  LLM_MODEL: "primary-model",
  LLM_FALLBACK_MODEL: "",
  LLM_BASE_URL: "https://llm.test",
  LLM_TIMEOUT_MS: "5000",
};

function configure(overrides: Record<string, string> = {}): void {
  for (const [key, value] of Object.entries({ ...BASE_ENV, ...overrides })) {
    vi.stubEnv(key, value);
  }
}

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function anthropicText(text: string): Response {
  return jsonResponse({ content: [{ type: "text", text }] });
}

function openAIText(content: string | null): Response {
  return jsonResponse({ choices: [{ message: { content } }] });
}

function requestBody(
  call: [RequestInfo | URL, RequestInit?],
): Record<string, unknown> {
  return JSON.parse(String(call[1]?.body)) as Record<string, unknown>;
}

beforeEach(() => {
  configure();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("configuration", () => {
  it("reports complete configuration as usable", () => {
    expect(isLLMConfigured()).toBe(true);
  });

  it("reports missing configuration", async () => {
    configure({ LLM_API_KEY: "" });

    expect(isLLMConfigured()).toBe(false);
    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toBeInstanceOf(LLMConfigError);
  });

  it("rejects an unsupported provider", async () => {
    configure({ LLM_PROVIDER: "mistral" });

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/Unsupported LLM_PROVIDER/);
  });

  it("rejects a base URL that is not a URL", async () => {
    configure({ LLM_BASE_URL: "not a url" });

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/valid URL/);
  });

  it("rejects a non-http base URL", async () => {
    configure({ LLM_BASE_URL: "ftp://llm.test" });

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/http or https/);
  });

  it("rejects a zero timeout", async () => {
    configure({ LLM_TIMEOUT_MS: "0" });

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/positive integer/);
  });

  it("rejects a non-numeric timeout", async () => {
    configure({ LLM_TIMEOUT_MS: "soon" });

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/positive integer/);
  });
});

describe("provider calls", () => {
  it("calls Anthropic and joins its text blocks", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(
        jsonResponse({
          content: [
            { type: "text", text: "  hello " },
            { type: "tool_use" },
            { type: "text", text: "world  " },
          ],
        }),
      );
    vi.stubGlobal("fetch", fetchMock);

    const roles: ModelRole[] = [];
    const text = await callLLM({
      system: "system",
      user: "user",
      onModelUsed: (role) => roles.push(role),
    });

    expect(text).toBe("hello world");
    expect(roles).toEqual(["primary"]);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://llm.test/v1/messages");
    expect(init?.headers).toMatchObject({
      "x-api-key": "test-key",
      "anthropic-version": "2023-06-01",
    });
    expect(requestBody(fetchMock.mock.calls[0])).toMatchObject({
      model: "primary-model",
      max_tokens: 2500,
      temperature: 0.2,
      system: "system",
    });
  });

  it("calls an OpenAI-compatible endpoint", async () => {
    configure({
      LLM_PROVIDER: "openai",
      LLM_BASE_URL: "https://llm.test/v1",
    });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(openAIText("  answer "));
    vi.stubGlobal("fetch", fetchMock);

    const text = await callLLM({ system: "system", user: "user" });

    expect(text).toBe("answer");

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://llm.test/v1/chat/completions");
    expect(init?.headers).toMatchObject({
      authorization: "Bearer test-key",
    });
    expect(requestBody(fetchMock.mock.calls[0])).toMatchObject({
      model: "primary-model",
      messages: [
        { role: "system", content: "system" },
        { role: "user", content: "user" },
      ],
    });
  });

  it("rejects an unexpected Anthropic payload", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ nope: true })),
    );

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toBeInstanceOf(LLMResponseError);
  });

  it("rejects an empty Anthropic response", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(anthropicText("   ")),
    );

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/empty response/);
  });

  it("rejects an unexpected OpenAI payload", async () => {
    configure({ LLM_PROVIDER: "openai" });
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(jsonResponse({ nope: true })),
    );

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toBeInstanceOf(LLMResponseError);
  });

  it("rejects an empty OpenAI response", async () => {
    configure({ LLM_PROVIDER: "openai" });
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(openAIText(null)),
    );

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/empty response/);
  });

  it("rejects malformed JSON", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(new Response("not json")),
    );

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toThrow(/malformed JSON/);
  });

  it("surfaces HTTP failures with their status and detail", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockResolvedValue(
        new Response("upstream   exploded", { status: 503 }),
      ),
    );

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toMatchObject({
      name: "LLMHttpError",
      status: 503,
      message: expect.stringContaining("upstream exploded"),
    });
  });
});

describe("fallback model", () => {
  it("retries with the fallback model after a retryable failure", async () => {
    configure({ LLM_FALLBACK_MODEL: "backup-model" });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("busy", { status: 503 }))
      .mockResolvedValueOnce(anthropicText("fallback answer"));
    vi.stubGlobal("fetch", fetchMock);

    const roles: ModelRole[] = [];
    const text = await callLLM({
      system: "system",
      user: "user",
      onModelUsed: (role) => roles.push(role),
    });

    expect(text).toBe("fallback answer");
    expect(roles).toEqual(["primary", "fallback"]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(requestBody(fetchMock.mock.calls[0])).toMatchObject({
      model: "primary-model",
    });
    expect(requestBody(fetchMock.mock.calls[1])).toMatchObject({
      model: "backup-model",
    });
  });

  it("does not use the fallback for a non-retryable 4xx", async () => {
    configure({ LLM_FALLBACK_MODEL: "backup-model" });
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("bad request", { status: 400 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      callLLM({ system: "system", user: "user" }),
    ).rejects.toBeInstanceOf(LLMHttpError);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses the fallback after a timeout", async () => {
    vi.useFakeTimers();
    configure({ LLM_FALLBACK_MODEL: "backup-model" });
    const fetchMock = vi.fn<typeof fetch>();

    fetchMock.mockImplementationOnce(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    fetchMock.mockResolvedValueOnce(anthropicText("fallback answer"));
    vi.stubGlobal("fetch", fetchMock);

    const roles: ModelRole[] = [];
    const promise = callLLM({
      system: "system",
      user: "user",
      onModelUsed: (role) => roles.push(role),
    });

    const settled = expect(promise).resolves.toBe("fallback answer");
    await vi.advanceTimersByTimeAsync(5_000);

    await settled;
    expect(roles).toEqual(["primary", "fallback"]);
  });

  it("defaults to a 45s timeout", async () => {
    vi.useFakeTimers();
    configure({ LLM_TIMEOUT_MS: "" });
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => {
            reject(new DOMException("Aborted", "AbortError"));
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const promise = callLLM({ system: "system", user: "user" });
    const settled = expect(promise).rejects.toThrow(/45000ms/);

    await vi.advanceTimersByTimeAsync(45_000);

    await settled;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("honors LLM_TIMEOUT_MS", async () => {
    vi.useFakeTimers();
    configure({ LLM_TIMEOUT_MS: "1234" });
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>().mockImplementation(
        (_input, init) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener("abort", () => {
              reject(new DOMException("Aborted", "AbortError"));
            });
          }),
      ),
    );

    const promise = callLLM({ system: "system", user: "user" });
    const settled = expect(promise).rejects.toBeInstanceOf(LLMTimeoutError);

    await vi.advanceTimersByTimeAsync(1_234);

    await settled;
  });
});
