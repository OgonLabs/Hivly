import React from "react";
import Link from "next/link";
import { Shield, Lock, EyeOff, ServerOff } from "lucide-react";

export const metadata = {
  title: "Privacy Policy · Hivly",
  description: "At Hivly, we take privacy seriously by design. Zero files are ever transmitted to our servers.",
  alternates: {
    canonical: "https://hivly.live/privacy/",
  },
  openGraph: {
    title: "Privacy Policy · Hivly",
    url: "https://hivly.live/privacy/",
  },
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <div className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-honey-700 dark:text-honey-300">
          Privacy Policy
        </span>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
          Privacy by Design
        </h1>
        <p className="mt-3 text-sm text-stone-500">Last updated November 24, 2026</p>
      </div>

      <div className="mt-10 space-y-8 rounded-3xl border border-stone-200 bg-white p-8 text-sm leading-relaxed text-stone-700 shadow-xl shadow-honey-600/5 sm:p-12 dark:border-white/10 dark:bg-stone-900/60 dark:text-stone-300">
        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            1. Zero File Uploads (100% Client-Side)
          </h2>
          <p className="mt-2">
            Hivly operates on a pure client-side architecture. The images, audio tracks, PDFs, code snippets, and spreadsheets you process never leave your device. All decoding, compression, manipulation, and rendering execute locally in your web browser using HTML5 Canvas, Web Workers, Web Audio, and WebAssembly. We have no backend file storage, and your files are never transmitted to our servers.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            2. No Accounts or Personal Information
          </h2>
          <p className="mt-2">
            We do not require you to create an account, log in, or provide personal details such as your name, phone number, or physical address. You use the tools anonymously.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            3. Tool Issue Reporting &amp; Diagnostic Device Metadata
          </h2>
          <p className="mt-2">
            When you submit a bug report or tool issue via our in-app reporting modal, we collect minimal technical details (such as your browser user agent, screen resolution, viewport, operating platform, and connection type) strictly to reproduce and diagnose the error. We never sell, rent, monetize, or share this data with third parties. All bug reports and diagnostic metadata are permanently deleted once the underlying issue has been investigated and resolved.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            4. Local Browser Storage
          </h2>
          <p className="mt-2">
            Certain features—such as your theme preference (dark/light mode), pinned workspaces, and the local scratchpad board—save your preferences strictly in your browser's <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-xs text-ink dark:bg-white/10 dark:text-white">localStorage</code>. This data resides solely on your computer and is never synced to a remote server. You can clear it at any time by clearing your browser data.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            5. Zero Third-Party Advertising &amp; Trackers
          </h2>
          <p className="mt-2">
            Hivly does not display third-party advertisements and does not load advertising tracker scripts or surveillance pixels. We do not profile users or sell your data.
          </p>
        </div>

        <div>
          <h2 className="font-display text-xl font-bold text-ink dark:text-white">
            6. Contact Us
          </h2>
          <p className="mt-2">
            If you have questions about our privacy architecture or wish to request details, reach out via our{" "}
            <Link href="/contact/" className="font-semibold text-honey-600 hover:underline dark:text-honey-400">
              contact form
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
