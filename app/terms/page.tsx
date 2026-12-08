import React from "react";
import Link from "next/link";

export const metadata = {
  title: "Terms of Use · Hivly",
  description: "Terms of use and acceptable conditions for using Hivly's private browser tools.",
  alternates: {
    canonical: "https://hivly.live/terms/",
  },
  openGraph: {
    title: "Terms of Use · Hivly",
    url: "https://hivly.live/terms/",
  },
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <div className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-honey-700 dark:text-honey-300">
          Legal
        </span>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
          Terms of Use
        </h1>
        <p className="mt-3 text-sm text-stone-500">Last updated November 24, 2026</p>
      </div>

      <div className="mt-10 space-y-8 rounded-3xl border border-stone-200 bg-white p-8 text-sm leading-relaxed text-stone-700 shadow-xl shadow-honey-600/5 sm:p-12 dark:border-white/10 dark:bg-stone-900/60 dark:text-stone-300">
        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            1. Client-Side Processing & Privacy
          </h2>
          <p className="mt-2">
            All tools, converters, calculators, and media utilities on Hivly operate locally within your web browser using modern client-side Web APIs (such as WebAssembly, HTML5 Canvas, and Web Workers). Your documents, media files, and inputs are never transmitted to, processed on, or stored on our servers. You are solely responsible for keeping backups of any files you work with.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            2. Acceptable Use
          </h2>
          <p className="mt-2">
            You agree to use Hivly only for lawful, authorized purposes. You must not use the platform to process material that infringes intellectual property rights, violates applicable laws, or contains malicious payloads.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            3. Disclaimer of Warranties
          </h2>
          <p className="mt-2">
            Hivly is provided on an "as is" and "as available" basis without warranties of any kind, either express or implied. While we strive for rigorous precision across all calculations and conversions, we do not warrant that tools will be error-free or uninterrupted.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            4. Limitation of Liability
          </h2>
          <p className="mt-2">
            In no event shall Hivly or its developers be liable for any direct, indirect, incidental, or consequential damages resulting from your use or inability to use the site or its client-side tools.
          </p>
        </div>
      </div>
    </div>
  );
}
