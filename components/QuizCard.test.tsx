import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { QuizCard } from "@/components/QuizCard";
import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import { axe } from "@/test-utils/axe";

const QUIZ = MOCK_STUDY_PACK.quiz;
const OPTIONS_PER_QUESTION = 4;

function getCorrectOption(questionIndex: number): HTMLElement {
  const question = QUIZ[questionIndex];
  return screen.getAllByRole("radio")[
    questionIndex * OPTIONS_PER_QUESTION + question.answerIndex
  ];
}

describe("QuizCard", () => {
  it("keeps submit disabled until every question is answered", async () => {
    const user = userEvent.setup();
    render(<QuizCard quiz={QUIZ} />);

    const submit = screen.getByRole("button", { name: /reveal answers/i });

    expect(submit).toBeDisabled();
    expect(
      screen.getByText(/answer all 5 questions to submit/i),
    ).toBeInTheDocument();

    await user.click(getCorrectOption(0));

    expect(submit).toBeDisabled();
    expect(
      screen.getByText(/answer all 5 questions to submit/i),
    ).toBeInTheDocument();
  });

  it("reveals correct/incorrect labels and explanations after submitting", async () => {
    const user = userEvent.setup();
    render(<QuizCard quiz={QUIZ} />);

    // Deliberately miss the first question and answer the rest correctly.
    const wrongIndex = (QUIZ[0].answerIndex + 1) % QUIZ[0].options.length;
    await user.click(screen.getAllByRole("radio")[wrongIndex]);

    for (let questionIndex = 1; questionIndex < QUIZ.length; questionIndex += 1) {
      await user.click(getCorrectOption(questionIndex));
    }

    const submit = screen.getByRole("button", { name: /reveal answers/i });

    expect(submit).toBeEnabled();
    expect(
      screen.getByText(/all questions answered\. submit to reveal/i),
    ).toBeInTheDocument();

    await user.click(submit);

    expect(
      screen.getByRole("button", { name: /answers revealed/i }),
    ).toBeDisabled();
    expect(screen.getAllByText("Correct answer")).toHaveLength(QUIZ.length);
    expect(screen.getAllByText("Correct.")).toHaveLength(QUIZ.length - 1);
    expect(screen.getByText("Incorrect.")).toBeInTheDocument();
    expect(screen.getByText("Your answer")).toBeInTheDocument();
    expect(screen.getByText(/the correct answer is:/i)).toBeInTheDocument();
    expect(screen.getByText(/you scored 4 out of 5/i)).toBeInTheDocument();

    for (const question of QUIZ) {
      expect(screen.getByText(question.explanation)).toBeInTheDocument();
    }

    for (const radio of screen.getAllByRole("radio")) {
      expect(radio).toBeDisabled();
    }
  });

  it("selects and submits answers with the keyboard", async () => {
    const user = userEvent.setup();
    render(<QuizCard quiz={QUIZ} />);

    const radios = screen.getAllByRole("radio");

    await user.tab();
    expect(radios[0]).toHaveFocus();

    await user.keyboard(" ");
    expect(radios[0]).toBeChecked();

    // Pick the first option of each remaining question with the keyboard.
    for (
      let questionIndex = 1;
      questionIndex < QUIZ.length;
      questionIndex += 1
    ) {
      const radio = radios[questionIndex * OPTIONS_PER_QUESTION];
      radio.focus();
      await user.keyboard(" ");
      expect(radio).toBeChecked();
    }

    const submit = screen.getByRole("button", { name: /reveal answers/i });
    expect(submit).toBeEnabled();

    submit.focus();
    await user.keyboard("{Enter}");

    expect(
      screen.getByRole("button", { name: /answers revealed/i }),
    ).toBeDisabled();
    expect(screen.getByText(/you scored 1 out of 5/i)).toBeInTheDocument();
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(<QuizCard quiz={QUIZ} />);

    expect(await axe(container)).toHaveNoViolations();
  });
});
