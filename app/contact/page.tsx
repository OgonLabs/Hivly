"use client";

import React, { useState } from "react";
import { Mail, CheckCircle, Bug, Sparkles, Handshake, MessageSquare } from "lucide-react";

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("bug");
  const [message, setMessage] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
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
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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

              <button
                type="submit"
                className="w-full rounded-xl bg-honey-400 py-3.5 text-sm font-bold text-ink transition hover:bg-honey-300 dark:bg-honey-400 dark:text-ink"
              >
                Send Message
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
        </div>
      </div>
    </div>
  );
}
