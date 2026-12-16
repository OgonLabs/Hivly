"use client";

import React from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import {  faqs , ALL_TOOLS } from "@/lib/catalog";
import { SectionHeading } from "./ui";
import { useSearchModal } from "./SearchContext";

export function FAQ() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-20">
      <SectionHeading eyebrow="Frequently asked questions" title="Quick, honest answers." />
      <div className="mt-8 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-stone-900/60">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-ink dark:text-white [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown className="h-5 w-5 shrink-0 text-stone-400 transition group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CTA({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const searchModal = useSearchModal();
  const handleOpenSearch = onOpenSearch || searchModal.openSearch;
  return (
    <section className="mx-auto max-w-6xl px-5 pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-ink px-8 py-14 text-center text-white sm:px-16 dark:bg-honey-400 dark:text-ink">
        <div className="hex-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <h2 className="font-display relative text-3xl font-extrabold tracking-tight sm:text-5xl">
          Got a job in front of you?
        </h2>
        <p className="relative mx-auto mt-3 max-w-md text-white/70 dark:text-ink/70">
          Open a tool, get it done, close the tab. That is the whole idea behind Hivly.
        </p>
        <div className="relative mt-7 flex flex-wrap justify-center gap-3">
          <button
            onClick={handleOpenSearch}
            className="rounded-full bg-honey-400 px-7 py-3.5 font-semibold text-ink transition hover:bg-honey-300 dark:bg-ink dark:text-white dark:hover:bg-stone-800"
          >
            Search all {ALL_TOOLS.length}+ tools
          </button>
          <Link
            href="/tools/"
            className="rounded-full border border-white/20 px-7 py-3.5 font-semibold text-white transition hover:bg-white/10 dark:border-ink/20 dark:text-ink dark:hover:bg-ink/10"
          >
            View Master Directory
          </Link>
        </div>
      </div>
    </section>
  );
}
