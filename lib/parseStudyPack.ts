import type { ZodError } from "zod";

import { StudyPackSchema } from "@/lib/schema";
import type { StudyPack } from "@/lib/types";

export type ParseStudyPackResult =
  | { ok: true; data: StudyPack }
  | { ok: false; reason: string };

const THINK_BLOCK_PATTERN = /<think\b[^>]*>[\s\S]*?<\/think>/gi;
const JSON_FENCE_PATTERN = /```\s*(?:json)?\s*/gi;

function formatIssues(error: ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "response";
      return `${path}: ${issue.message}`;
    })
    .join("; ");
}

export function parseStudyPack(raw: string): ParseStudyPackResult {
  const stripped = raw
    .replace(/^\uFEFF/, "")
    .replace(THINK_BLOCK_PATTERN, "")
    .replace(JSON_FENCE_PATTERN, "")
    .trim();

  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");

  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return {
      ok: false,
      reason: "Response did not contain a complete JSON object.",
    };
  }

  const candidate = stripped.slice(firstBrace, lastBrace + 1);

  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch (error) {
    const detail =
      error instanceof Error ? error.message : "Unknown JSON parse error";
    return { ok: false, reason: `Response was not valid JSON: ${detail}` };
  }

  const result = StudyPackSchema.safeParse(parsed);

  if (!result.success) {
    return {
      ok: false,
      reason:
        formatIssues(result.error) ||
        "Response did not match the study pack schema.",
    };
  }

  return { ok: true, data: result.data };
}
