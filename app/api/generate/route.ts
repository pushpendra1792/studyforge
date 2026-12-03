import { z } from "zod";

import {
  getErrorStatus,
  getUserMessage,
  type ErrorCode,
} from "@/lib/errors";
import {
  LLMConfigError,
  LLMHttpError,
  LLMResponseError,
  LLMTimeoutError,
  callLLM,
  type ModelRole,
} from "@/lib/llm";
import { parseStudyPack } from "@/lib/parseStudyPack";
import { buildPrompt } from "@/lib/prompt";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

export const runtime = "nodejs";
// Keep this in sync with SERVER_BUDGET_MS in lib/timeouts.ts. It leaves room
// for a primary attempt, one fallback attempt, and the route's single
// validation retry before the platform kills the handler.
// Vercel enforces maxDuration per plan, and Hobby caps are lower than Pro.
// Confirm that 60 seconds is allowed on your Vercel plan before deploying.
export const maxDuration = 60;

const GenerateRequestSchema = z.object({
  notes: z.string().trim().min(50).max(6000),
});

function mapErrorCode(error: unknown): ErrorCode {
  if (error instanceof LLMConfigError) {
    return "MISCONFIGURED";
  }

  if (error instanceof LLMTimeoutError) {
    return "TIMEOUT";
  }

  if (error instanceof LLMHttpError) {
    // Rejected credentials are a configuration problem, not a transient
    // upstream outage, so they should not offer a retry.
    if (error.status === 401 || error.status === 403) {
      return "MISCONFIGURED";
    }

    return "UPSTREAM_UNAVAILABLE";
  }

  if (error instanceof LLMResponseError) {
    return "INVALID_MODEL_OUTPUT";
  }

  return "UNKNOWN";
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = Date.now();
  const requestId = globalThis.crypto.randomUUID();

  let status = 500;
  let errorCode: ErrorCode | null = null;
  let modelUsed: ModelRole | null = null;

  const buildHeaders = (headers?: HeadersInit): Headers => {
    const result = new Headers(headers);
    result.set("x-request-id", requestId);
    result.set("cache-control", "no-store");
    return result;
  };

  const fail = (code: ErrorCode, headers?: HeadersInit): Response => {
    const { message } = getUserMessage(code);
    const response = Response.json(
      { error: { code, message } },
      { status: getErrorStatus(code), headers: buildHeaders(headers) },
    );

    status = response.status;
    errorCode = code;
    return response;
  };

  // One structured JSON line per request. Notes, prompts, API keys, and raw
  // provider responses are deliberately excluded.
  const logRequest = (): void => {
    console.log(
      JSON.stringify({
        event: "api_request",
        requestId,
        route: "/api/generate",
        status,
        errorCode,
        durationMs: Date.now() - startedAt,
        modelUsed,
      }),
    );
  };

  try {
    const limit = checkRateLimit(getClientIp(request));

    if (!limit.allowed) {
      return fail("RATE_LIMITED", {
        "retry-after": String(limit.retryAfterSeconds),
      });
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return fail("INVALID_INPUT");
    }

    const input = GenerateRequestSchema.safeParse(body);

    if (!input.success) {
      return fail("INVALID_INPUT");
    }

    const prompt = buildPrompt(input.data.notes);
    const onModelUsed = (role: ModelRole): void => {
      modelUsed = role;
    };

    let raw = await callLLM({ ...prompt, onModelUsed });
    let parsed = parseStudyPack(raw);

    if (!parsed.ok) {
      const retryPrompt = {
        system: prompt.system,
        user: `${prompt.user}\n\nYour previous response was rejected because it did not match the required JSON schema:\n${parsed.reason}\n\nReturn only a corrected JSON object that fixes every listed problem. Include exactly 5 quiz questions. Do not include fences or prose.`,
      };

      raw = await callLLM({ ...retryPrompt, onModelUsed });
      parsed = parseStudyPack(raw);
    }

    // Fewer than 5 valid quiz questions (or any other schema mismatch) lands
    // here as a clean INVALID_MODEL_OUTPUT response instead of a crash.
    if (!parsed.ok) {
      return fail("INVALID_MODEL_OUTPUT");
    }

    const response = Response.json(parsed.data, {
      headers: buildHeaders(),
    });

    status = response.status;
    errorCode = null;
    return response;
  } catch (error) {
    return fail(mapErrorCode(error));
  } finally {
    logRequest();
  }
}
