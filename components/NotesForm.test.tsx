import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";

import {
  MAX_NOTES_LENGTH,
  MIN_NOTES_LENGTH,
  NotesForm,
} from "@/components/NotesForm";
import { axe } from "@/test-utils/axe";

function Harness({ onSubmit = vi.fn() }: { onSubmit?: () => void }) {
  const [value, setValue] = useState("");

  return (
    <NotesForm
      value={value}
      onChange={setValue}
      onSubmit={onSubmit}
      isLoading={false}
    />
  );
}

function getTextarea(): HTMLTextAreaElement {
  return screen.getByRole("textbox", { name: /study notes or topic/i });
}

describe("NotesForm", () => {
  it("shows an inline error and aria-invalid for notes below the minimum", () => {
    render(<Harness />);

    const textarea = getTextarea();
    fireEvent.change(textarea, { target: { value: "Too short" } });
    fireEvent.blur(textarea);

    const error = screen.getByText(
      new RegExp(`at least ${MIN_NOTES_LENGTH} characters`, "i"),
    );

    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(textarea.getAttribute("aria-describedby")).toContain(error.id);
    expect(
      screen.getByRole("button", { name: /generate study pack/i }),
    ).toBeDisabled();
  });

  it("accepts valid notes and submits them", () => {
    const onSubmit = vi.fn();
    render(<Harness onSubmit={onSubmit} />);

    const textarea = getTextarea();
    fireEvent.change(textarea, {
      target: { value: "Photosynthesis converts light into chemical energy." },
    });
    fireEvent.blur(textarea);

    expect(textarea).toHaveAttribute("aria-invalid", "false");
    expect(screen.queryByText(/at least 50 characters/i)).not.toBeInTheDocument();

    const submit = screen.getByRole("button", { name: /generate study pack/i });
    expect(submit).toBeEnabled();
    fireEvent.click(submit);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("reports notes over the maximum instead of silently truncating them", () => {
    render(<Harness />);

    const textarea = getTextarea();
    fireEvent.change(textarea, {
      target: { value: "a".repeat(MAX_NOTES_LENGTH + 1) },
    });

    expect(textarea).not.toHaveAttribute("maxlength");
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    expect(
      screen.getByText(/6,000 characters or fewer/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /generate study pack/i }),
    ).toBeDisabled();
  });

  it("rejects whitespace-only input", () => {
    render(<Harness />);

    const textarea = getTextarea();
    fireEvent.change(textarea, { target: { value: " ".repeat(60) } });
    fireEvent.blur(textarea);

    expect(screen.getByText(/only spaces/i)).toBeInTheDocument();
    expect(textarea).toHaveAttribute("aria-invalid", "true");
  });

  it("accepts non-English notes", () => {
    render(<Harness />);

    const textarea = getTextarea();
    const notes =
      "光合成は植物が光エネルギーを化学エネルギーに変換する過程です。葉緑素が光を吸収し、水と二酸化炭素からグルコースと酸素を作ります。";
    fireEvent.change(textarea, { target: { value: notes } });
    fireEvent.blur(textarea);

    expect(textarea).toHaveValue(notes);
    expect(textarea).toHaveAttribute("aria-invalid", "false");
    expect(
      screen.getByRole("button", { name: /generate study pack/i }),
    ).toBeEnabled();
  });

  it("has no WCAG 2.1 A/AA violations", async () => {
    const { container } = render(<Harness />);

    expect(await axe(container)).toHaveNoViolations();
  });

  it("keeps pasted HTML and Markdown as literal text", () => {
    render(<Harness />);

    const textarea = getTextarea();
    const notes =
      "<p>Photosynthesis **is** the process plants use to convert light energy.</p>";
    fireEvent.change(textarea, { target: { value: notes } });
    fireEvent.blur(textarea);

    expect(textarea).toHaveValue(notes);
    expect(textarea).toHaveAttribute("aria-invalid", "false");
    expect(
      screen.getByRole("button", { name: /generate study pack/i }),
    ).toBeEnabled();
  });
});
