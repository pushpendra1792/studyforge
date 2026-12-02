// Re-export the Zod-inferred types so lib/schema.ts stays the single source of
// truth and client components never need to import Zod at runtime.
export type { KeyConcept, QuizQuestion, StudyPack } from "./schema";
