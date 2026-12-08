"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BellOff, CheckCircle, ShieldAlert, RotateCcw } from "lucide-react";

type UnsubMeta = {
  email: string;
  ticketId?: string;
  ts?: number;
};

function decodeHashToken(rawHash: string): { token: string; meta: UnsubMeta | null } {
  const token = rawHash.replace(/^#/, "").trim();
  if (!token || !token.includes(".")) return { token: "", meta: null };
  try {
    const [b64] = token.split(".");
    const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64.length % 4)) % 4);
    const json = atob(padded);
    const parsed = JSON.parse(json) as Partial<UnsubMeta>;
    if (!parsed.email) return { token, meta: null };
    return {
      token,
      meta: {
        email: String(parsed.email),
        ticketId: parsed.ticketId ? String(parsed.ticketId) : undefined,
        ts: typeof parsed.ts === "number" ? parsed.ts : undefined,
      },
    };
  } catch {
    return { token, meta: null };
  }
}

export default function UnsubscribePage() {
  const [token, setToken] = useState("");
  const [meta, setMeta] = useState<UnsubMeta | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<"idle" | "unsubscribed" | "resubscribed">("idle");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const readHash = () => {
      const { token: t, meta: m } = decodeHashToken(window.location.hash);
      setToken(t);
      setMeta(m);
      setLoaded(true);
    };
    readHash();
    window.addEventListener("hashchange", readHash);
    return () => window.removeEventListener("hashchange", readHash);
  }, []);

  const handleAction = async (action: "unsubscribe" | "resubscribe") => {
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/unsubscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || "Unable to update notification preferences.");
        return;
      }
      setStatus(action === "unsubscribe" ? "unsubscribed" : "resubscribed");
    } catch {
      setError("Network error while updating preferences.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl px-5 py-16">
      <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-xl shadow-honey-600/5 dark:border-white/10 dark:bg-stone-900/60">
        {!loaded ? (
          <div className="py-4">
            <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">
              Email Notification Preferences
            </h1>
            <p className="mt-2 text-sm text-stone-500 dark:text-stone-400">Loading preferences...</p>
          </div>
        ) : !meta ? (
          <div className="py-6 text-center">
            <ShieldAlert className="mx-auto h-11 w-11 text-amber-500" />
            <h1 className="font-display mt-4 text-2xl font-extrabold text-ink dark:text-white">
              Missing or Invalid Unsubscribe Link
            </h1>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Please use the direct unsubscribe link included in the footer of your Hivly email.
            </p>
            <Link
              href="/contact/"
              className="mt-6 inline-block rounded-xl bg-honey-400 px-5 py-2.5 text-sm font-bold text-ink transition hover:bg-honey-300"
            >
              Go to Contact Page
            </Link>
          </div>
        ) : status === "unsubscribed" ? (
          <div className="py-6 text-center">
            <CheckCircle className="mx-auto h-12 w-12 text-emerald-500" />
            <h1 className="font-display mt-4 text-2xl font-extrabold text-ink dark:text-white">
              Notifications Turned Off
            </h1>
            <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
              Automated Hivly replies to <strong className="text-ink dark:text-white">{meta.email}</strong> have been turned off.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleAction("resubscribe")}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-stone-100 disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:text-white dark:hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Turn Notifications Back On
              </button>
              <Link
                href="/"
                className="rounded-xl bg-honey-400 px-5 py-2.5 text-xs font-bold text-ink transition hover:bg-honey-300"
              >
                Back to Hivly
              </Link>
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-honey-100 text-honey-700 dark:bg-honey-400/10 dark:text-honey-300">
                <BellOff className="h-5 w-5" />
              </span>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-honey-700 dark:text-honey-300">
                  Email Preferences
                </span>
                <h1 className="font-display text-2xl font-extrabold text-ink dark:text-white">
                  Turn off Hivly notifications
                </h1>
              </div>
            </div>

            {status === "resubscribed" && (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
                Notifications have been re-enabled for {meta.email}.
              </div>
            )}

            <div className="mt-6 rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs dark:border-white/10 dark:bg-white/5">
              <div className="flex items-center justify-between py-1">
                <span className="font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">Email</span>
                <span className="font-mono font-semibold text-ink dark:text-white">{meta.email}</span>
              </div>
              {meta.ticketId && (
                <div className="mt-1 flex items-center justify-between border-t border-stone-200/70 pt-2 py-1 dark:border-white/10">
                  <span className="font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">Ticket</span>
                  <span className="font-mono font-semibold text-honey-700 dark:text-honey-300">{meta.ticketId}</span>
                </div>
              )}
            </div>

            <p className="mt-4 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
              Turning off notifications will stop automated Hivly confirmation replies to <strong className="text-ink dark:text-white">{meta.email}</strong>. Only the verified recipient holding this signed link can change this setting.
            </p>

            {error && (
              <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleAction("unsubscribe")}
              className="mt-6 w-full rounded-xl bg-honey-400 py-3.5 text-sm font-bold text-ink transition hover:bg-honey-300 disabled:opacity-60"
            >
              {submitting ? "Updating..." : "Turn Off Notifications"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
