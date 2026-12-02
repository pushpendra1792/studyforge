import type { KeyConcept } from "@/lib/types";

type ConceptListProps = {
  concepts: KeyConcept[];
};

export function ConceptList({ concepts }: ConceptListProps) {
  return (
    <section
      aria-labelledby="concepts-heading"
      className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <h3
        id="concepts-heading"
        className="text-base font-semibold tracking-tight text-zinc-900"
      >
        Key concepts
      </h3>
      <dl className="mt-3 divide-y divide-zinc-200">
        {concepts.map((concept, index) => (
          <div
            key={`${concept.term}-${index}`}
            className="py-3 first:pt-0 last:pb-0"
          >
            <dt className="text-sm font-semibold text-zinc-900">
              {concept.term}
            </dt>
            <dd className="mt-1 text-sm leading-6 text-zinc-700">
              {concept.definition}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
