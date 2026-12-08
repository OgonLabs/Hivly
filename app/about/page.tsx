import React from "react";
import Link from "next/link";
import { ShieldCheck, Heart, Sparkles, Terminal, ArrowRight } from "lucide-react";

export const metadata = {
  title: "About Hivly — Who Makes These Tools and Why",
  description:
    "Hivly is a modern hive of browser-based utilities designed to handle everyday file tasks quickly, securely, and completely offline on your device.",
  alternates: {
    canonical: "https://hivly.live/about/",
  },
  openGraph: {
    title: "About Hivly — Who Makes These Tools and Why",
    url: "https://hivly.live/about/",
  },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      {/* Eyebrow and Headline */}
      <div className="text-center">
        <span className="rise inline-flex items-center gap-2 rounded-full border border-honey-300/60 bg-honey-100/70 px-3.5 py-1.5 text-xs font-semibold text-honey-700 dark:border-honey-400/20 dark:bg-honey-400/10 dark:text-honey-300">
          <ShieldCheck className="h-3.5 w-3.5" /> Fast, 100% Private In-Browser Utilities
        </span>
        <h1 className="font-display mt-6 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
          About Hivly
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-stone-600 dark:text-stone-300">
          Built for speed, simplicity, and uncompromising privacy on your own device.
        </p>
      </div>

      {/* Main Content Article */}
      <div className="mt-12 space-y-8 rounded-3xl border border-stone-200 bg-white p-8 text-stone-700 shadow-xl shadow-honey-600/5 sm:p-12 dark:border-white/10 dark:bg-stone-900/60 dark:text-stone-300">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink dark:text-white">
            Why Hivly Exists
          </h2>
          <p className="mt-3 leading-relaxed">
            I started Hivly because I wanted everyday browser tools to stay simple and private. Whether you need to resize a photo, combine PDFs, format code, or design a quote card, you shouldn't have to sign up, install apps, or send personal files to a remote server. Everything here runs directly inside your browser on your own device.
          </p>
        </div>

        <div>
          <h2 className="font-display text-2xl font-bold text-ink dark:text-white">
            How Hivly Started & Independence Notice
          </h2>
          <p className="mt-3 leading-relaxed">
            I used to be a regular user of hivly.net, especially for its quote maker. When they closed the site down, I missed having those tools around, so I took the initiative to build and host them again myself.
          </p>
          <div className="mt-4 rounded-2xl border border-honey-300/50 bg-honey-50/70 p-4 text-sm text-stone-800 dark:border-honey-400/20 dark:bg-honey-400/5 dark:text-stone-200">
            <strong>To be completely clear:</strong> this website (<strong>hivly.live</strong>) has nothing to do with hivly.net or its past owners. It is an independent project created, managed, and maintained by me — a student developer. My goal is simply to keep these useful tools accessible and privacy-focused for anyone who needs them.
          </div>
        </div>

        <div>
          <h2 className="font-display text-2xl font-bold text-ink dark:text-white">
            Core Principles
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-white/5 dark:bg-white/[0.02]">
              <h3 className="font-display font-bold text-ink dark:text-white">1. Zero Server Uploads</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                Your media and documents never leave your machine. Processing runs via WebAssembly, Canvas, and Web Workers locally.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-white/5 dark:bg-white/[0.02]">
              <h3 className="font-display font-bold text-ink dark:text-white">2. No Accounts or Paywalls</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                No email prompts, no monthly subscriptions, and no trial limits. Open the page and get your task finished.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-white/5 dark:bg-white/[0.02]">
              <h3 className="font-display font-bold text-ink dark:text-white">3. Offline-First Resilience</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                Once the page assets are cached, tools keep working without an active internet connection.
              </p>
            </div>
            <div className="rounded-2xl border border-stone-100 bg-stone-50 p-4 dark:border-white/5 dark:bg-white/[0.02]">
              <h3 className="font-display font-bold text-ink dark:text-white">4. Open Verification</h3>
              <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                You do not have to take our word for it. Open your browser's DevTools Network tab and verify that 0 bytes are sent.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Open Source Card */}
      <aside className="open-source-card">
        <div>
          <span className="panel-kicker">OPEN SOURCE · OGONLABS/HIVLY</span>
          <h2>Built in public, open to your fixes.</h2>
          <p>
            Hivly has no hidden server and no private build: the source is on GitHub for anyone to read before using a tool. If something here is slow, broken or missing, open a pull request with the change — working contributions are merged and shipped, not filed away.
          </p>
        </div>
        <a
          className="button button-ghost"
          href="https://github.com/OgonLabs/Hivly"
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg
            className="github-icon"
            viewBox="0 0 16 16"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.4 7.4 0 0 1 2-.27c.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
          </svg>{" "}
          github.com/OgonLabs/Hivly
        </a>
      </aside>

      {/* Navigation CTA */}
      <div className="mt-10 flex justify-center gap-4">
        <Link
          href="/proof/"
          className="rounded-full bg-honey-400 px-6 py-3 text-sm font-semibold text-ink transition hover:bg-honey-300 dark:bg-honey-400 dark:text-ink"
        >
          Verify Privacy Proof →
        </Link>
        <Link
          href="/tools/"
          className="rounded-full border border-stone-200 bg-white px-6 py-3 text-sm font-semibold text-stone-700 transition hover:border-honey-400 hover:text-ink dark:border-white/10 dark:bg-stone-900 dark:text-stone-300"
        >
          Explore Tools
        </Link>
      </div>
    </div>
  );
}
