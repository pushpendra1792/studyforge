import type { ZodError } from "zod";

import { StudyPackSchema } from "@/lib/schema";
import type { StudyPack } from "@/lib/types";

export type ParseStudyPackResult =
  | { ok: true; data: StudyPack }
  | { ok: false; reason: string };

const JSON_FENCE_PATTERN = /^```(?:json)?\s*([\s\S]*?)\s*```$/i;

function formatIssues(error: ZodError): string {
  return error.issues
    .map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join(".") : "response";
      return `${path}: ${issue.message}`;
    })
    .join("; ");
}

export function parseStudyPack(raw: string): ParseStudyPackResult {
  const withoutBom = raw.replace(/^\uFEFF/, "").trim();
  const fenced = withoutBom.match(JSON_FENCE_PATTERN);
  const candidate = (fenced?.[1] ?? withoutBom).trim();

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
