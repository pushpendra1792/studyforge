import { describe, expect, it } from "vitest";

import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import { parseStudyPack } from "@/lib/parseStudyPack";

const VALID_JSON = JSON.stringify(MOCK_STUDY_PACK);

describe("parseStudyPack", () => {
  it("parses a plain JSON object", () => {
    const result = parseStudyPack(VALID_JSON);

    expect(result.ok).toBe(true);

    if (result.ok) {
      expect(result.data.quiz).toHaveLength(5);
      expect(result.data.summary).toBe(MOCK_STUDY_PACK.summary);
    }
  });

  it("strips Markdown fences, BOM, and think blocks", () => {
    const raw = `\uFEFF<think>internal reasoning</think>\n\`\`\`json\n${VALID_JSON}\n\`\`\``;

    const result = parseStudyPack(raw);

    expect(result.ok).toBe(true);
  });

  it("ignores prose before and after the JSON object", () => {
    const result = parseStudyPack(
      `Here is your study pack:\n${VALID_JSON}\nThanks for using StudyForge!`,
    );

    expect(result.ok).toBe(true);
  });

  it("reports a response that has no JSON object", () => {
    const result = parseStudyPack("Sorry, I cannot help with that.");

    expect(result).toEqual({
      ok: false,
      reason: "Response did not contain a complete JSON object.",
    });
  });

  it("reports malformed JSON", () => {
    const result = parseStudyPack("{ this is not json }");

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.reason).toMatch(/not valid JSON/i);
    }
  });

  it("reports schema problems with the field path", () => {
    const result = parseStudyPack(
      JSON.stringify({ summary: "", keyConcepts: [], quiz: [] }),
    );

    expect(result.ok).toBe(false);

    if (!result.ok) {
      expect(result.reason).toContain("summary");
      expect(result.reason).toContain("keyConcepts");
      expect(result.reason).toContain("quiz");
    }
  });
});
