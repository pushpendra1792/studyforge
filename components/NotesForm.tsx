"use client";

import { useId, useState, type FormEvent } from "react";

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
  const errorId = useId();

  const [touched, setTouched] = useState(false);

  const trimmedLength = value.trim().length;
  const overLimit = trimmedLength > MAX_NOTES_LENGTH;
  const onlyWhitespace = value.length > 0 && trimmedLength === 0;
  const tooShort = trimmedLength > 0 && trimmedLength < MIN_NOTES_LENGTH;

  let errorMessage: string | null = null;

  if (onlyWhitespace && touched) {
    errorMessage = `Notes cannot be only spaces. Add at least ${MIN_NOTES_LENGTH} characters.`;
  } else if (overLimit) {
    errorMessage = `Notes must be ${MAX_NOTES_LENGTH.toLocaleString(
      "en-US",
    )} characters or fewer (currently ${trimmedLength.toLocaleString("en-US")}).`;
  } else if (tooShort && touched) {
    errorMessage = `Notes must be at least ${MIN_NOTES_LENGTH} characters (currently ${trimmedLength}).`;
  } else if (touched && trimmedLength === 0) {
    errorMessage = `Enter at least ${MIN_NOTES_LENGTH} characters of notes.`;
  }

  const hasError = errorMessage !== null;
  const canSubmit =
    trimmedLength >= MIN_NOTES_LENGTH &&
    trimmedLength <= MAX_NOTES_LENGTH &&
    !isLoading;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setTouched(true);

    if (!canSubmit) {
      return;
    }

    onSubmit();
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={isLoading} noValidate className="space-y-3">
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
        onBlur={() => setTouched(true)}
        rows={10}
        required
        aria-describedby={
          hasError
            ? `${hintId} ${counterId} ${errorId}`
            : `${hintId} ${counterId}`
        }
        aria-invalid={hasError}
        placeholder="e.g. The water cycle describes how water moves between the ocean, atmosphere, and land…"
        className={`block w-full resize-y rounded-lg border bg-white px-3.5 py-3 text-base leading-6 text-zinc-900 placeholder:text-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
          hasError
            ? "border-red-700 focus-visible:ring-red-700"
            : "border-zinc-300 focus-visible:ring-indigo-700"
        }`}
      />
      {errorMessage ? (
        <p
          id={errorId}
          aria-live="polite"
          className="text-sm font-medium leading-6 text-red-800"
        >
          {errorMessage}
        </p>
      ) : null}
      <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
        <p
          id={counterId}
          aria-live="polite"
          className={`text-sm tabular-nums ${
            overLimit ? "font-medium text-red-800" : "text-zinc-600"
          }`}
        >
          {value.length.toLocaleString("en-US")} /{" "}
          {MAX_NOTES_LENGTH.toLocaleString("en-US")} characters
        </p>
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600"
        >
          {isLoading ? "Building study pack…" : "Generate study pack"}
        </button>
      </div>
    </form>
  );
}
