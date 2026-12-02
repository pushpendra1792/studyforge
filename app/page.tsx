"use client";

import { useEffect, useRef, useState } from "react";

import { ConceptList } from "@/components/ConceptList";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Header } from "@/components/Header";
import { LoadingState } from "@/components/LoadingState";
import { NotesForm } from "@/components/NotesForm";
import { QuizCard } from "@/components/QuizCard";
import { SummaryCard } from "@/components/SummaryCard";
import { MOCK_STUDY_PACK } from "@/lib/mock-study-pack";
import type { StudyPack } from "@/lib/types";

const MOCK_DELAY_MS = 1000;

export default function Home() {
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [studyPack, setStudyPack] = useState<StudyPack | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [packKey, setPackKey] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
      }
    };
  }, []);

  function handleGenerate() {
    if (isLoading || notes.trim().length === 0) {
      return;
    }

    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
    }

    setIsLoading(true);
    setError(null);
    setStudyPack(null);

    timerRef.current = setTimeout(() => {
      setStudyPack(MOCK_STUDY_PACK);
      setPackKey((value) => value + 1);
      setIsLoading(false);
      timerRef.current = null;
    }, MOCK_DELAY_MS);
  }

  return (
    <>
      <Header />

      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <section aria-labelledby="page-heading" className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-800">
            AI study companion
          </p>
          <h1
            id="page-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl"
          >
            Turn your notes into a study pack.
          </h1>
          <p className="mt-3 text-base leading-7 text-zinc-700">
            Get a concise summary, the key concepts worth remembering, and a
            five-question quiz with explanations.
          </p>
        </section>

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-start">
          <section
            aria-labelledby="notes-heading"
            className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6"
          >
            <h2
              id="notes-heading"
              className="text-lg font-semibold tracking-tight text-zinc-900"
            >
              Your notes
            </h2>
            <div className="mt-4">
              <NotesForm
                value={notes}
                onChange={setNotes}
                onSubmit={handleGenerate}
                isLoading={isLoading}
              />
            </div>
          </section>

          <section aria-labelledby="results-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="results-heading"
                className="text-lg font-semibold tracking-tight text-zinc-900"
              >
                Your study pack
              </h2>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-800">
                Mock preview
              </span>
            </div>

            <p className="sr-only" role="status" aria-live="polite">
              {studyPack ? "Study pack ready." : ""}
            </p>

            <div className="mt-4">
              {isLoading ? (
                <LoadingState />
              ) : error ? (
                <ErrorState message={error} />
              ) : studyPack ? (
                <div className="space-y-5">
                  <SummaryCard summary={studyPack.summary} />
                  <ConceptList concepts={studyPack.keyConcepts} />
                  <QuizCard key={packKey} quiz={studyPack.quiz} />
                </div>
              ) : (
                <EmptyState />
              )}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6">
        <div className="mx-auto w-full max-w-6xl px-4 text-sm text-zinc-600 sm:px-6 lg:px-8">
          StudyForge is showing mock data. No AI requests are made yet.
        </div>
      </footer>
    </>
  );
}
