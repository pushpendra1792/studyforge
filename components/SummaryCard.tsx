import type { StudyPack } from "@/lib/types";

type SummaryCardProps = Pick<StudyPack, "summary">;

export function SummaryCard({ summary }: SummaryCardProps) {
  return (
    <section
      aria-labelledby="summary-heading"
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h3
        id="summary-heading"
        className="text-base font-semibold tracking-tight text-zinc-900"
      >
        Summary
      </h3>
      <p className="mt-2 text-sm leading-6 text-zinc-700">{summary}</p>
    </section>
  );
}
