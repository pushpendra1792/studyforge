export type KeyConcept = {
  term: string;
  definition: string;
};

export type QuizQuestion = {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
};

export type StudyPack = {
  summary: string;
  keyConcepts: KeyConcept[];
  quiz: QuizQuestion[];
};
