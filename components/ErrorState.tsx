"use client";

import { useEffect, useId, useRef, useState } from "react";

import { getUserMessage, type ErrorCode } from "@/lib/errors";

type ErrorStateProps = {
  code: ErrorCode;
  message?: string;
  retryAfterSeconds?: number | null;
  onRetry?: () => void;
  onUseSample?: () => void;
};

const primaryButtonClasses =
  "inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-600";

const secondaryButtonClasses =
  "inline-flex min-h-11 items-center justify-center rounded-lg border border-red-700 bg-white px-5 py-2.5 text-sm font-semibold text-red-800 transition-colors hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2";

export function ErrorState({
  code,
  message,
  retryAfterSeconds = null,
  onRetry,
  onUseSample,
}: ErrorStateProps) {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const friendly = getUserMessage(code);

  const [secondsRemaining, setSecondsRemaining] = useState(
    retryAfterSeconds ?? 0,
  );

  // The component mounts when an error appears. Focusing the heading moves
  // screen-reader and keyboard users to the new content instead of leaving
  // focus on the submit button.
  useEffect(() => {
    headingRef.current?.focus();
  }, [code, message]);

  useEffect(() => {
    if (retryAfterSeconds === null || retryAfterSeconds <= 0) {
      return;
    }

    const intervalId = window.setInterval(() => {
      setSecondsRemaining((current) => (current <= 1 ? 0 : current - 1));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [retryAfterSeconds]);

  const retryBlocked = code === "RATE_LIMITED" && secondsRemaining > 0;
  const showRetry = friendly.retryable && onRetry !== undefined;

  return (
    <div
      role="alert"
      aria-labelledby={headingId}
      className="rounded-xl border border-red-300 bg-red-50 p-6 text-red-900"
    >
      <h3
        id={headingId}
        ref={headingRef}
        tabIndex={-1}
        className="rounded text-base font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2"
      >
        Something went wrong
      </h3>
      <p className="mt-2 text-sm leading-6">{message ?? friendly.message}</p>

      {code === "RATE_LIMITED" && secondsRemaining > 0 ? (
        <>
          <p aria-hidden="true" className="mt-2 text-sm font-medium">
            You can try again in {secondsRemaining}{" "}
            {secondsRemaining === 1 ? "second" : "seconds"}.
          </p>
          {/* Static text while counting down so assistive tech does not
              announce a new message every second. */}
          <p role="status" aria-live="polite" className="sr-only">
            Rate limited. You can try again in{" "}
            {retryAfterSeconds ?? secondsRemaining} seconds.
          </p>
        </>
      ) : null}

      {code === "RATE_LIMITED" && secondsRemaining === 0 ? (
        <p role="status" aria-live="polite" className="mt-2 text-sm font-medium">
          You can try again now.
        </p>
      ) : null}

      {showRetry || onUseSample ? (
        <div className="mt-4 flex flex-wrap gap-3">
          {showRetry ? (
            <button
              type="button"
              onClick={onRetry}
              disabled={retryBlocked}
              className={primaryButtonClasses}
            >
              Try again
            </button>
          ) : null}
          {onUseSample ? (
            <button
              type="button"
              onClick={onUseSample}
              className={secondaryButtonClasses}
            >
              Try with sample notes
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
