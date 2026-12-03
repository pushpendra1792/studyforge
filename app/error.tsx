"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";

type ErrorPageProps = {
  error: unknown;
  retry: () => void;
};

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    // Keep the original error in the browser console for debugging.
    console.error(error);
    // Move focus to the new page content so keyboard and screen-reader users
    // do not stay on the control that triggered the failure.
    headingRef.current?.focus();
  }, [error]);

  return (
    <>
      <Header />

      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <div
          role="alert"
          aria-labelledby="error-heading"
          className="max-w-2xl rounded-xl border border-red-300 bg-red-50 p-6 text-red-900 shadow-sm sm:p-8"
        >
          <h1
            id="error-heading"
            ref={headingRef}
            tabIndex={-1}
            className="rounded text-3xl font-bold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-red-700 focus-visible:ring-offset-2 sm:text-4xl"
          >
            Something went wrong.
          </h1>
          <p className="mt-3 text-base leading-7">
            An unexpected error interrupted this page. Try again, or return to
            the start and paste your notes again.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={retry}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2"
            >
              Back to the start
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
