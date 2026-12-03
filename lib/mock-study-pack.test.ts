import { expect, it } from "vitest";

import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import { StudyPackSchema } from "@/lib/schema";

it("keeps the test-only study pack fixture schema-valid", () => {
  const result = StudyPackSchema.safeParse(MOCK_STUDY_PACK);

  expect(result.success).toBe(true);
});
