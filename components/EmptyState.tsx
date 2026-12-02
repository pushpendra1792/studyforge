export function EmptyState() {
  return (
    <div className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="mx-auto h-9 w-9 text-zinc-500"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25"
        />
      </svg>
      <h3 className="mt-4 text-base font-semibold text-zinc-900">
        Your study pack will appear here
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-zinc-600">
        Add your notes and select “Generate study pack” to see a summary, key
        concepts, and a practice quiz.
      </p>
    </div>
  );
}
