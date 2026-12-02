import { z } from "zod";

import {
  LLMConfigError,
  LLMHttpError,
  LLMResponseError,
  LLMTimeoutError,
  callLLM,
} from "@/lib/llm";
import { parseStudyPack } from "@/lib/parseStudyPack";
import { buildPrompt } from "@/lib/prompt";

export const runtime = "nodejs";
export const maxDuration = 60;

const GenerateRequestSchema = z.object({
  notes: z
    .string()
    .trim()
    .min(50, "Notes must be at least 50 characters.")
    .max(6000, "Notes must be 6,000 characters or fewer."),
});

const INVALID_INPUT_MESSAGE =
  "Notes must be a string between 50 and 6,000 characters.";

function errorResponse(
  status: number,
  code: string,
  message: string,
): Response {
  return Response.json({ error: { code, message } }, { status });
}

function toErrorResponse(error: unknown): Response {
  if (error instanceof LLMConfigError) {
    console.error("LLM configuration error:", error.message);
    return errorResponse(
      500,
      "MISCONFIGURED",
      "The AI service is not configured. Check the server environment variables.",
    );
  }

  if (error instanceof LLMTimeoutError) {
    console.error("LLM request timed out.");
    return errorResponse(
      504,
      "LLM_TIMEOUT",
      "The AI service took too long to respond. Please try again.",
    );
  }

  if (error instanceof LLMHttpError) {
    console.error(`LLM provider returned HTTP ${error.status}.`);

    if (error.status === 401 || error.status === 403) {
      return errorResponse(
        500,
        "MISCONFIGURED",
        "The AI service credentials were rejected. Check the server configuration.",
      );
    }

    return errorResponse(
      502,
      "LLM_ERROR",
      "The AI service could not complete the request. Please try again.",
    );
  }

  if (error instanceof LLMResponseError) {
    console.error("LLM response error:", error.message);
    return errorResponse(
      502,
      "INVALID_MODEL_OUTPUT",
      "The AI service returned an unusable response. Please try again.",
    );
  }

  console.error("Unexpected error while generating a study pack:", error);
  return errorResponse(
    500,
    "INTERNAL_ERROR",
    "Something went wrong while generating the study pack. Please try again.",
  );
}

export async function POST(request: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  const input = GenerateRequestSchema.safeParse(body);

  if (!input.success) {
    return errorResponse(400, "INVALID_INPUT", INVALID_INPUT_MESSAGE);
  }

  const prompt = buildPrompt(input.data.notes);

  try {
    let raw = await callLLM(prompt);
    let parsed = parseStudyPack(raw);

    if (!parsed.ok) {
      console.error("Model output failed validation; retrying once.");

      const retryPrompt = {
        system: prompt.system,
        user: `${prompt.user}\n\nYour previous response was rejected because it did not match the required JSON schema:\n${parsed.reason}\n\nReturn only a corrected JSON object that fixes every listed problem. Do not include fences or prose.`,
      };

      raw = await callLLM(retryPrompt);
      parsed = parseStudyPack(raw);
    }

    if (!parsed.ok) {
      console.error("Model output still failed validation after retry.");
      return errorResponse(
        502,
        "INVALID_MODEL_OUTPUT",
        "The AI service did not return a valid study pack. Please try again.",
      );
    }

    return Response.json(parsed.data);
  } catch (error) {
    return toErrorResponse(error);
  }
}
