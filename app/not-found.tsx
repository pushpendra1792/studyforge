import type { Metadata } from "next";
import Link from "next/link";

import { Header } from "@/components/Header";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Page not found — StudyForge",
  description: "The page you requested could not be found.",
};

export default function NotFound() {
  return (
    <>
      <Header />

      <main
        id="main"
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
      >
        <section
          aria-labelledby="not-found-heading"
          className="max-w-2xl rounded-xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8"
        >
          <p className="text-sm font-semibold uppercase tracking-wide text-indigo-800">
            404 — Page not found
          </p>
          <h1
            id="not-found-heading"
            className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl"
          >
            We could not find that page.
          </h1>
          <p className="mt-3 text-base leading-7 text-zinc-700">
            The link may be broken, or the page may have moved. Your notes and
            study pack tools are still available on the home page.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-700 focus-visible:ring-offset-2"
          >
            Back to the start
          </Link>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
