import { describe, expect, it } from "vitest";

import { SAMPLE_NOTES } from "@/lib/sampleNotes";

describe("SAMPLE_NOTES", () => {
  it("fits the notes form length limits", () => {
    const length = SAMPLE_NOTES.trim().length;

    expect(length).toBeGreaterThanOrEqual(50);
    expect(length).toBeLessThanOrEqual(6_000);
  });

  it("is real study content that mentions the topic", () => {
    expect(SAMPLE_NOTES).toMatch(/photosynthesis/i);
  });
});
