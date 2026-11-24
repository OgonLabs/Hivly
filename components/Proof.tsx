"use client";

import React, { useRef, useState } from "react";
import {
  FileCheck2,
  Gauge,
  KeyRound,
  Lock,
  UploadCloud,
  WifiOff,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { SectionHeading } from "./ui";

async function sha256(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function fmt(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 ** 2).toFixed(1)} MB`;
}

function ProofDemo() {
  const [state, setState] = useState<{
    name: string;
    size: number;
    hash: string;
    ms: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const run = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    const t = performance.now();
    try {
      const hash = await sha256(f);
      setState({
        name: f.name,
        size: f.size,
        hash,
        ms: Math.round(performance.now() - t),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="rounded-3xl border border-stone-200 bg-white p-4 shadow-xl shadow-honey-600/5 dark:border-white/10 dark:bg-stone-900/60">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          run(e.dataTransfer.files[0]);
        }}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) =>
          (e.key === "Enter" || e.key === " ") && inputRef.current?.click()
        }
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
          over
            ? "border-honey-500 bg-honey-50 dark:bg-honey-400/10"
            : "border-stone-300 hover:border-honey-400 hover:bg-honey-50/60 dark:border-white/15 dark:hover:bg-white/5",
        )}
      >
        <UploadCloud className="h-8 w-8 text-honey-600 dark:text-honey-300" />
        <p className="font-semibold text-ink dark:text-white">
          {busy ? "Hashing locally in memory…" : "Drop any file here, or click to pick"}
        </p>
        <p className="text-xs text-stone-500">
          We will compute its SHA-256 instantly on your device.
        </p>
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          onChange={(e) => run(e.target.files?.[0])}
        />
      </div>

      {state && (
        <div className="rise mt-4 space-y-3 rounded-2xl bg-stone-50 p-4 dark:bg-white/[0.03]">
          <div className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2 font-semibold text-ink dark:text-white">
              <FileCheck2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span className="truncate">{state.name}</span>
            </span>
            <span className="shrink-0 text-xs text-stone-500">
              {fmt(state.size)} · {state.ms} ms
            </span>
          </div>
          <code className="block break-all rounded-lg bg-ink p-3 font-mono text-xs leading-relaxed text-honey-200">
            {state.hash}
          </code>
          <p className="flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Lock className="h-3.5 w-3.5" /> 0 bytes transmitted. Check your browser's DevTools Network tab!
          </p>
        </div>
      )}
    </div>
  );
}

const points = [
  {
    icon: Lock,
    title: "Nothing is uploaded",
    body: "Files are handled strictly inside your browser's memory sandbox. They never reach a remote server.",
  },
  {
    icon: KeyRound,
    title: "Free, no accounts",
    body: "No sign-up, no email verification, no monthly subscriptions. Open a tool and use it freely.",
  },
  {
    icon: Gauge,
    title: "Blazing fast",
    body: "Static client-side processing removes network upload bottlenecks. Instant computations and conversions.",
  },
  {
    icon: WifiOff,
    title: "Works offline",
    body: "Once cached, tools work completely without an internet connection. Try turning off your Wi-Fi.",
  },
];

export function Proof() {
  return (
    <section id="proof" className="relative scroll-mt-20 overflow-hidden bg-honey-50/70 py-20 dark:bg-honey-400/[0.03]">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 lg:grid-cols-2 lg:items-center">
        <div>
          <SectionHeading
            eyebrow="Don't take our word for it"
            title="Watch it work, even with your network off."
          >
            The tools run inside your browser. Your local CPU and GPU process the files directly on your computer. That is why there are no upload bars, no paywalls, and no quotas.
          </SectionHeading>
          <div className="mt-8 grid gap-5 sm:grid-cols-2">
            {points.map((p) => (
              <div key={p.title}>
                <span className="hex flex h-10 w-10 items-center justify-center bg-honey-300 text-ink">
                  <p.icon className="h-[18px] w-[18px]" />
                </span>
                <h3 className="font-display mt-3 font-bold text-ink dark:text-white">{p.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{p.body}</p>
              </div>
            ))}
          </div>
        </div>
        <ProofDemo />
      </div>
    </section>
  );
}
