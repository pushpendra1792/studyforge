"use client";

import { useId, type FormEvent } from "react";

export const MIN_NOTES_LENGTH = 50;
export const MAX_NOTES_LENGTH = 6000;

type NotesFormProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
};

export function NotesForm({
  value,
  onChange,
  onSubmit,
  isLoading,
}: NotesFormProps) {
  const textareaId = useId();
  const hintId = useId();
  const counterId = useId();

  const canSubmit =
    value.trim().length >= MIN_NOTES_LENGTH && !isLoading;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit) {
      return;
    }

    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={isLoading} className="space-y-3">
      <label
        htmlFor={textareaId}
        className="block text-sm font-semibold text-zinc-900"
      >
        Study notes or topic
      </label>
      <p id={hintId} className="text-sm leading-6 text-zinc-600">
        Paste your notes or type a topic. Between 50 and 6,000 characters.
      </p>
      <textarea
        id={textareaId}
        name="notes"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={MAX_NOTES_LENGTH}
        rows={10}
        required
        aria-describedby={`${hintId} ${counterId}`}
        placeholder="e.g. The water cycle describes how water moves between the ocean, atmosphere, and land…"
        className="block w-full resize-y rounded-lg border border-zinc-300 bg-white px-3.5 py-3 text-base leading-6 text-zinc-900 placeholder:text-zinc-600"
      />
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p
          id={counterId}
          aria-live="polite"
          className="text-sm tabular-nums text-zinc-600"
        >
          {value.length.toLocaleString("en-US")} /{" "}
          {MAX_NOTES_LENGTH.toLocaleString("en-US")} characters
        </p>
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600"
        >
          {isLoading ? "Building study pack…" : "Generate study pack"}
        </button>
      </div>
    </form>
  );
}
