import { z } from "zod";

export const KeyConceptSchema = z.object({
  term: z.string().trim().min(1, "Term is required."),
  definition: z.string().trim().min(1, "Definition is required."),
});

export const QuizQuestionSchema = z.object({
  question: z.string().trim().min(1, "Question is required."),
  options: z
    .array(z.string().trim().min(1, "Option cannot be empty."))
    .length(4, "Each question must have exactly 4 options."),
  answerIndex: z
    .number()
    .int("Answer index must be a whole number.")
    .min(0, "Answer index must be between 0 and 3.")
    .max(3, "Answer index must be between 0 and 3."),
  explanation: z.string().trim().min(1, "Explanation is required."),
});

export const StudyPackSchema = z.object({
  summary: z
    .string()
    .trim()
    .min(1, "Summary is required.")
    .max(800, "Summary must be 800 characters or fewer."),
  keyConcepts: z
    .array(KeyConceptSchema)
    .min(3, "Include at least 3 key concepts.")
    .max(8, "Include at most 8 key concepts."),
  quiz: z
    .array(QuizQuestionSchema)
    .length(5, "Quiz must contain exactly 5 questions."),
});

export type KeyConcept = z.infer<typeof KeyConceptSchema>;
export type QuizQuestion = z.infer<typeof QuizQuestionSchema>;
export type StudyPack = z.infer<typeof StudyPackSchema>;
