export function LoadingState() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center rounded-xl border border-zinc-200 bg-white p-8 text-center shadow-sm"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        className="h-9 w-9 text-indigo-700 motion-safe:animate-spin motion-reduce:animate-none"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="3"
          className="opacity-25"
        />
        <path
          d="M21 12a9 9 0 0 0-9-9"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>
      <p className="mt-4 text-base font-semibold text-zinc-900">
        Building your study pack…
      </p>
      <p className="mt-1 text-sm leading-6 text-zinc-600">
        Summarizing your notes and writing quiz questions.
      </p>
    </div>
  );
}
