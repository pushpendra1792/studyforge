// @vitest-environment node

import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/llm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/llm")>();

  return {
    ...actual,
    callLLM: vi.fn(),
  };
});

import { POST } from "@/app/api/generate/route";
import { LLMHttpError, LLMTimeoutError, callLLM } from "@/lib/llm";
import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import { RATE_LIMIT_MAX_REQUESTS } from "@/lib/rateLimit";

const VALID_NOTES =
  "Photosynthesis converts light energy into chemical energy inside plants.";

const logLines: string[] = [];

function makeRequest(body: unknown, ip = crypto.randomUUID()): Request {
  return new Request("http://localhost/api/generate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

function makeRawRequest(body: string, ip = crypto.randomUUID()): Request {
  return new Request("http://localhost/api/generate", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-forwarded-for": ip,
    },
    body,
  });
}

function lastLog(): Record<string, unknown> {
  const line = logLines.at(-1);

  if (!line) {
    throw new Error("Expected the route to emit a request log line.");
  }

  return JSON.parse(line) as Record<string, unknown>;
}

beforeEach(() => {
  logLines.length = 0;
  vi.spyOn(console, "log").mockImplementation((...args: unknown[]) => {
    logLines.push(args.map(String).join(" "));
  });
  vi.mocked(callLLM).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/generate", () => {
  it("returns a parsed study pack for valid notes", async () => {
    vi.mocked(callLLM).mockResolvedValue(JSON.stringify(MOCK_STUDY_PACK));

    const response = await POST(makeRequest({ notes: VALID_NOTES }));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-request-id")).toBeTruthy();
    await expect(response.json()).resolves.toEqual(MOCK_STUDY_PACK);

    expect(callLLM).toHaveBeenCalledTimes(1);
    expect(lastLog()).toMatchObject({
      event: "api_request",
      route: "/api/generate",
      status: 200,
      errorCode: null,
    });
  });

  it("rejects invalid notes with 400 before calling the LLM", async () => {
    const response = await POST(makeRequest({ notes: "too short" }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_INPUT" },
    });
    expect(callLLM).not.toHaveBeenCalled();
  });

  it("rejects a malformed JSON body with 400", async () => {
    const response = await POST(makeRawRequest("{not json"));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_INPUT" },
    });
  });

  it("returns 502 when model output is still invalid after the retry", async () => {
    vi.mocked(callLLM).mockResolvedValue("Not JSON at all.");

    const response = await POST(makeRequest({ notes: VALID_NOTES }));

    expect(response.status).toBe(502);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "INVALID_MODEL_OUTPUT" },
    });
    expect(callLLM).toHaveBeenCalledTimes(2);
  });

  it("maps a timeout to 504", async () => {
    vi.mocked(callLLM).mockRejectedValue(
      new LLMTimeoutError("The LLM request timed out after 45000ms."),
    );

    const response = await POST(makeRequest({ notes: VALID_NOTES }));

    expect(response.status).toBe(504);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "TIMEOUT" },
    });
  });

  it("treats rejected credentials as a configuration error", async () => {
    vi.mocked(callLLM).mockRejectedValue(
      new LLMHttpError(401, "Unauthorized"),
    );

    const response = await POST(makeRequest({ notes: VALID_NOTES }));

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "MISCONFIGURED" },
    });
  });

  it("logs the fallback model when it served the request", async () => {
    vi.mocked(callLLM).mockImplementation(async (input) => {
      input.onModelUsed?.("fallback");
      return JSON.stringify(MOCK_STUDY_PACK);
    });

    const response = await POST(makeRequest({ notes: VALID_NOTES }));

    expect(response.status).toBe(200);
    expect(lastLog()).toMatchObject({
      status: 200,
      errorCode: null,
      modelUsed: "fallback",
    });
  });

  it("returns 429 with Retry-After once the budget is used", async () => {
    const ip = crypto.randomUUID();
    vi.mocked(callLLM).mockResolvedValue(JSON.stringify(MOCK_STUDY_PACK));

    for (let index = 0; index < RATE_LIMIT_MAX_REQUESTS; index += 1) {
      const allowed = await POST(makeRequest({ notes: VALID_NOTES }, ip));
      expect(allowed.status).toBe(200);
    }

    const blocked = await POST(makeRequest({ notes: VALID_NOTES }, ip));

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toMatch(/^\d+$/);
    await expect(blocked.json()).resolves.toMatchObject({
      error: { code: "RATE_LIMITED" },
    });
    expect(callLLM).toHaveBeenCalledTimes(RATE_LIMIT_MAX_REQUESTS);
  });
});
