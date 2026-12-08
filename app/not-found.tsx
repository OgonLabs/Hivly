import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page Not Found · Hivly",
  description: "The requested tool or page could not be found on Hivly.",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  openGraph: {
    title: "Page Not Found · Hivly",
    description: "The requested tool or page could not be found on Hivly.",
  },
};

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-20 text-center">
      <p className="font-mono text-xs font-semibold uppercase tracking-widest text-amber-600 dark:text-amber-400">
        404 — Not Found
      </p>
      <h1 className="font-display mt-3 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
        That page isn&apos;t in the hive
      </h1>
      <p className="mx-auto mt-4 max-w-lg text-base text-stone-600 dark:text-stone-300">
        The link may have moved or been mistyped. Browse all 925+ free client-side tools or jump back home.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-honey-400 px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-honey-300"
        >
          Back to Home
        </Link>
        <Link
          href="/tools/"
          className="rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-stone-50 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
        >
          Browse All Tools
        </Link>
      </div>
    </div>
  );
}
