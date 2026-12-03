"use client";

import { useRef, useState } from "react";

import { ConceptList } from "@/components/ConceptList";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { Header } from "@/components/Header";
import { LoadingState } from "@/components/LoadingState";
import { MIN_NOTES_LENGTH, NotesForm } from "@/components/NotesForm";
import { QuizCard } from "@/components/QuizCard";
import { SummaryCard } from "@/components/SummaryCard";
import { useStudyPack } from "@/hooks/useStudyPack";
import { SAMPLE_NOTES } from "@/lib/sampleNotes";

export default function Home() {
  const [notes, setNotes] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const { state, generate } = useStudyPack();
  // A ref updates synchronously, unlike state, so two rapid Enter presses
  // cannot start two requests before the loading UI renders.
  const submittingRef = useRef(false);

  function handleGenerate() {
    if (submittingRef.current || state.status === "loading") {
      return;
    }

    if (notes.trim().length < MIN_NOTES_LENGTH) {
      return;
    }

    submittingRef.current = true;
    setAnnouncement("");

    void generate(notes).finally(() => {
      submittingRef.current = false;
    });
  }

  function handleUseSampleNotes() {
    setNotes(SAMPLE_NOTES);
    setAnnouncement(
      "Sample notes loaded. Select Generate study pack to continue.",
    );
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
                isLoading={state.status === "loading"}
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
                AI generated
              </span>
            </div>

            <p className="sr-only" role="status" aria-live="polite">
              {state.status === "success" ? "Study pack ready." : announcement}
            </p>

            <div className="mt-4">
              {state.status === "loading" ? (
                <LoadingState />
              ) : state.status === "error" ? (
                <ErrorState
                  key={state.requestId}
                  code={state.code}
                  message={state.message}
                  retryAfterSeconds={state.retryAfterSeconds}
                  onRetry={handleGenerate}
                  onUseSample={handleUseSampleNotes}
                />
              ) : state.status === "success" ? (
                <div className="space-y-5">
                  <SummaryCard summary={state.data.summary} />
                  <ConceptList concepts={state.data.keyConcepts} />
                  <QuizCard key={state.requestId} quiz={state.data.quiz} />
                </div>
              ) : (
                <EmptyState onUseSample={handleUseSampleNotes} />
              )}
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-zinc-200 bg-white py-6">
        <div className="mx-auto w-full max-w-6xl px-4 text-sm text-zinc-600 sm:px-6 lg:px-8">
          AI-generated content can be inaccurate. Review it before studying.
        </div>
      </footer>
    </>
  );
}
