"use client";

import { useId, useState, type FormEvent } from "react";

import type { QuizQuestion } from "@/lib/types";

type QuizCardProps = {
  quiz: QuizQuestion[];
};

export function QuizCard({ quiz }: QuizCardProps) {
  const groupName = useId();
  const [selected, setSelected] = useState<(number | null)[]>(() =>
    quiz.map(() => null),
  );
  const [submitted, setSubmitted] = useState(false);

  const allAnswered = selected.every((value) => value !== null);
  const score = quiz.reduce((total, question, index) => {
    return total + (selected[index] === question.answerIndex ? 1 : 0);
  }, 0);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!allAnswered) {
      return;
    }

    setSubmitted(true);
  }

  return (
    <section
      aria-labelledby="quiz-heading"
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h3
        id="quiz-heading"
        className="text-base font-semibold tracking-tight text-zinc-900"
      >
        Check your understanding
      </h3>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        Answer all {quiz.length} questions, then reveal the explanations.
      </p>

      <form onSubmit={handleSubmit} className="mt-5">
        <div className="space-y-5">
          {quiz.map((question, questionIndex) => {
            const selectedIndex = selected[questionIndex];
            const isCorrect = selectedIndex === question.answerIndex;

            return (
              <fieldset
                key={`${questionIndex}-${question.question}`}
                disabled={submitted}
                className="rounded-lg border border-zinc-200 bg-zinc-50 p-4"
              >
                <legend className="px-1 text-sm font-semibold leading-6 text-zinc-900">
                  <span className="mr-2 text-indigo-800">
                    Q{questionIndex + 1}.
                  </span>
                  {question.question}
                </legend>

                <div className="mt-3 space-y-2">
                  {question.options.map((option, optionIndex) => {
                    const optionId = `${groupName}-q${questionIndex}-option-${optionIndex}`;
                    const isSelected = selectedIndex === optionIndex;
                    const isCorrectOption =
                      optionIndex === question.answerIndex;

                    let optionClasses = "border-zinc-300 bg-white";
                    if (!submitted) {
                      optionClasses += " hover:bg-zinc-100";
                    } else if (isCorrectOption) {
                      optionClasses = "border-green-700 bg-green-50";
                    } else if (isSelected) {
                      optionClasses = "border-red-700 bg-red-50";
                    }

                    return (
                      <label
                        key={optionId}
                        htmlFor={optionId}
                        className={`flex items-start gap-3 rounded-lg border px-3 py-2.5 text-sm leading-6 text-zinc-900 ${optionClasses} ${
                          submitted ? "cursor-default" : "cursor-pointer"
                        }`}
                      >
                        <input
                          id={optionId}
                          type="radio"
                          name={`${groupName}-question-${questionIndex}`}
                          value={optionIndex}
                          checked={isSelected}
                          disabled={submitted}
                          onChange={() => {
                            setSelected((current) =>
                              current.map((value, index) =>
                                index === questionIndex ? optionIndex : value,
                              ),
                            );
                          }}
                          className="mt-1 h-4 w-4 shrink-0 accent-indigo-700"
                        />
                        <span>{option}</span>
                        {submitted && isCorrectOption ? (
                          <span className="ml-auto shrink-0 rounded-full bg-green-700 px-2 py-0.5 text-xs font-semibold text-white">
                            Correct answer
                          </span>
                        ) : null}
                        {submitted && isSelected && !isCorrectOption ? (
                          <span className="ml-auto shrink-0 rounded-full bg-red-700 px-2 py-0.5 text-xs font-semibold text-white">
                            Your answer
                          </span>
                        ) : null}
                      </label>
                    );
                  })}
                </div>

                {submitted ? (
                  <div
                    className={`mt-3 rounded-lg border p-3 text-sm leading-6 ${
                      isCorrect
                        ? "border-green-300 bg-green-50 text-green-900"
                        : "border-red-300 bg-red-50 text-red-900"
                    }`}
                  >
                    <p className="font-semibold">
                      {isCorrect ? "Correct." : "Incorrect."}
                    </p>
                    {!isCorrect ? (
                      <p>
                        The correct answer is:{" "}
                        <strong>{question.options[question.answerIndex]}</strong>
                      </p>
                    ) : null}
                    <p className="mt-1">{question.explanation}</p>
                  </div>
                ) : null}
              </fieldset>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={!allAnswered || submitted}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600"
        >
          {submitted ? "Answers revealed" : "Reveal answers"}
        </button>

        <p
          role="status"
          aria-live="polite"
          className="mt-4 rounded-lg bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-900"
        >
          {submitted
            ? `You scored ${score} out of ${quiz.length}.`
            : allAnswered
              ? "All questions answered. Submit to reveal the answers."
              : `Answer all ${quiz.length} questions to submit.`}
        </p>
      </form>
    </section>
  );
}
