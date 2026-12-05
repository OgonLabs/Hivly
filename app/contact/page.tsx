"use client";

import React, { useState, useEffect, useRef } from "react";
import { Mail, CheckCircle, Bug, Sparkles, Handshake } from "lucide-react";

const TURNSTILE_SITE_KEY = "0x4AAAAAAGhVDpWFDTOlPXPZ";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [reason, setReason] = useState("bug");
  const [tool, setTool] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [loadedAt] = useState(() => Date.now());
  const [turnstileToken, setTurnstileToken] = useState("");
  const turnstileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = window as unknown as {
      onHivlyTurnstile?: (token: string) => void;
      onHivlyTurnstileExpired?: () => void;
      turnstile?: { render: (el: HTMLElement, opts: Record<string, unknown>) => void; reset: () => void };
    };
    w.onHivlyTurnstile = (token: string) => setTurnstileToken(token);
    w.onHivlyTurnstileExpired = () => setTurnstileToken("");

    if (document.getElementById("cf-turnstile-script")) {
      if (w.turnstile && turnstileRef.current && turnstileRef.current.childElementCount === 0) {
        w.turnstile.render(turnstileRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: "onHivlyTurnstile",
          "expired-callback": "onHivlyTurnstileExpired",
        });
      }
      return;
    }
    const script = document.createElement("script");
    script.id = "cf-turnstile-script";
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js";
    script.async = true;
    script.defer = true;
    document.head.appendChild(script);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!turnstileToken) {
      setError("Please complete the verification checkbox.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, reason, tool, message, website, loadedAt, turnstileToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setError(data.error || `Failed to send message (HTTP ${res.status}). Please email support@hivly.live directly.`);
        setTurnstileToken("");
        (window as unknown as { turnstile?: { reset: () => void } }).turnstile?.reset();
        return;
      }
      setTicketId(data.ticketId || null);
      setSubmitted(true);
    } catch {
      setError("Network error. Please email support@hivly.live directly.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-5 py-16">
      <div className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-honey-700 dark:text-honey-300">
          Get in Touch
        </span>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
          Say hello, or report a snag.
        </h1>
        <p className="mt-3 text-base leading-relaxed text-stone-600 dark:text-stone-300">
          A real person reads every message. Bugs get investigated and resolved, and good ideas often become the next tool in the hive.
        </p>
      </div>

      <div className="mt-12 grid gap-10 lg:grid-cols-[1.5fr_1fr]">
        {/* Contact Form */}
        <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-xl shadow-honey-600/5 dark:border-white/10 dark:bg-stone-900/60">
          {submitted ? (
            <div className="py-12 text-center">
              <CheckCircle className="mx-auto h-12 w-12 text-emerald-500" />
              <h3 className="font-display mt-4 text-2xl font-bold text-ink dark:text-white">
                Message Received!
              </h3>
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
                Thank you, {name || "friend"}. We will review your message and get back to you shortly.
              </p>
              {ticketId && (
                <p className="mt-3 inline-block rounded-lg border border-honey-300/60 bg-honey-100/70 px-3 py-1 font-mono text-xs font-bold text-honey-700 dark:border-honey-400/30 dark:bg-honey-400/10 dark:text-honey-300">
                  Ticket: {ticketId}
                </p>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <input
                type="text"
                name="website"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                aria-hidden="true"
                className="hidden"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Alex Smith"
                    className="mt-1.5 h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm text-ink outline-hidden focus:border-honey-500 focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-stone-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm text-ink outline-hidden focus:border-honey-500 focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. PDF merge stops at 90%"
                  className="mt-1.5 h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm text-ink outline-hidden focus:border-honey-500 focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-stone-900"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Reason
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="mt-1.5 h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-3 text-sm text-ink outline-hidden focus:border-honey-500 focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-stone-900"
                  >
                    <option value="bug">Report a Bug / Tool Snag</option>
                    <option value="request">Request a New Tool</option>
                    <option value="partnership">Press & Partnerships</option>
                    <option value="other">Something Else</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                    Tool / Page (optional)
                  </label>
                  <input
                    type="text"
                    value={tool}
                    onChange={(e) => setTool(e.target.value)}
                    placeholder="/pdf/merge-pdf/"
                    className="mt-1.5 h-11 w-full rounded-xl border border-stone-200 bg-stone-50 px-4 text-sm text-ink outline-hidden focus:border-honey-500 focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-stone-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                  Message
                </label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe what happened or the tool you'd like to see..."
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm text-ink outline-hidden focus:border-honey-500 focus:bg-white dark:border-white/10 dark:bg-white/5 dark:text-white dark:focus:bg-stone-900"
                />
              </div>

              <div
                ref={turnstileRef}
                className="cf-turnstile"
                data-sitekey={TURNSTILE_SITE_KEY}
                data-callback="onHivlyTurnstile"
                data-expired-callback="onHivlyTurnstileExpired"
              />

              {error && (
                <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-honey-400 py-3.5 text-sm font-bold text-ink transition hover:bg-honey-300 disabled:opacity-60 dark:bg-honey-400 dark:text-ink"
              >
                {submitting ? "Sending..." : "Send Message"}
              </button>
            </form>
          )}
        </div>

        {/* Guidance points */}
        <div className="space-y-6">
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-700 dark:bg-red-400/10 dark:text-red-400">
              <Bug className="h-4 w-4" />
            </span>
            <div>
              <h4 className="font-display font-bold text-ink dark:text-white">Found a Bug?</h4>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Tell us which browser you were using and the steps to reproduce it. We aim to fix regressions within 24 hours.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-honey-100 text-honey-700 dark:bg-honey-400/10 dark:text-honey-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h4 className="font-display font-bold text-ink dark:text-white">Request a Tool</h4>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Need a specific offline calculator, converter, or generator? Most of Hivly's tools were built from user requests.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-100 text-sky-700 dark:bg-sky-400/10 dark:text-sky-400">
              <Handshake className="h-4 w-4" />
            </span>
            <div>
              <h4 className="font-display font-bold text-ink dark:text-white">Partnerships</h4>
              <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
                Press inquiries, studio collaborations, or open-source integrations.
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 dark:border-white/10 dark:bg-stone-900/60">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-400">
                <Mail className="h-4 w-4" />
              </span>
              <h4 className="font-display font-bold text-ink dark:text-white">Direct Email</h4>
            </div>
            <ul className="mt-3 space-y-2 text-xs text-stone-600 dark:text-stone-400">
              <li className="flex items-center justify-between gap-2">
                <span>Support &amp; Bugs</span>
                <a href="mailto:support@hivly.live" className="font-medium text-honey-700 hover:underline dark:text-honey-300">
                  support@hivly.live
                </a>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Owner &amp; General</span>
                <a href="mailto:owner@hivly.live" className="font-medium text-honey-700 hover:underline dark:text-honey-300">
                  owner@hivly.live
                </a>
              </li>
              <li className="flex items-center justify-between gap-2">
                <span>Legal &amp; DMCA</span>
                <a href="mailto:legal@hivly.live" className="font-medium text-honey-700 hover:underline dark:text-honey-300">
                  legal@hivly.live
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
