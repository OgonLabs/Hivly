"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  Grid3x3,
  ListChecks,
  NotebookPen,
  Pin,
  Plus,
  Trash2,
  Video,
  Layers,
  ArrowRight,
} from "lucide-react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { cn } from "@/lib/cn";
import { SectionHeading } from "./ui";

interface Todo {
  id: number;
  text: string;
  done: boolean;
}

function LocalBoard() {
  const [tab, setTab] = useState<"notes" | "list">("notes");
  const [note, setNote] = useLocalStorage("hivly:note", "");
  const [todos, setTodos] = useLocalStorage<Todo[]>("hivly:todos", []);
  const [draft, setDraft] = useState("");

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setTodos((t) => [...t, { id: Date.now(), text, done: false }]);
    setDraft("");
  };

  return (
    <div className="flex flex-col rounded-3xl border border-stone-200 bg-white p-4 shadow-xl shadow-honey-600/5 lg:col-span-2 dark:border-white/10 dark:bg-stone-900/60">
      <div className="flex items-center justify-between pb-3 pt-1">
        <div className="flex gap-1 rounded-full bg-stone-100 p-1 dark:bg-white/5">
          {(
            [
              ["notes", "Private Notes", NotebookPen],
              ["list", "Checklist", ListChecks],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition",
                tab === id
                  ? "bg-white text-ink shadow-xs dark:bg-honey-400 dark:text-ink"
                  : "text-stone-500 hover:text-ink dark:hover:text-white",
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5 text-xs text-stone-500">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Saved locally
        </span>
      </div>

      {tab === "notes" ? (
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Jot down notes, snippets, or scratchpads. Text never leaves your browser."
          className="min-h-[240px] flex-1 resize-none rounded-2xl bg-honey-50/50 p-4 text-sm leading-relaxed outline-hidden placeholder:text-stone-400 focus:bg-honey-50 dark:bg-white/[0.03] dark:focus:bg-white/5"
          aria-label="Private notes"
        />
      ) : (
        <div className="flex min-h-[240px] flex-1 flex-col rounded-2xl bg-honey-50/50 p-3 dark:bg-white/[0.03]">
          <form onSubmit={add} className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add a task or item..."
              aria-label="New checklist item"
              className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 text-sm outline-hidden focus:border-honey-400 dark:border-white/10 dark:bg-stone-900"
            />
            <button
              type="submit"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white hover:bg-stone-700 dark:bg-honey-400 dark:text-ink"
              aria-label="Add item"
            >
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <ul className="mt-3 flex-1 space-y-1.5 overflow-y-auto pr-1">
            {todos.length === 0 && (
              <li className="py-8 text-center text-sm text-stone-400">
                Nothing yet. Add your first item above!
              </li>
            )}
            {todos.map((t) => (
              <li
                key={t.id}
                className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white dark:hover:bg-white/5"
              >
                <button
                  onClick={() =>
                    setTodos((l) =>
                      l.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)),
                    )
                  }
                  aria-label="Toggle completed"
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition",
                    t.done
                      ? "border-honey-500 bg-honey-400 text-ink"
                      : "border-stone-300 dark:border-white/20",
                  )}
                >
                  {t.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </button>
                <span
                  className={cn(
                    "flex-1 text-sm text-ink dark:text-white",
                    t.done && "text-stone-400 line-through dark:text-stone-500",
                  )}
                >
                  {t.text}
                </span>
                <button
                  onClick={() => setTodos((l) => l.filter((x) => x.id !== t.id))}
                  aria-label="Delete item"
                  className="text-stone-400 opacity-0 hover:text-red-500 group-hover:opacity-100 focus:opacity-100"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const quickUtilities = [
  {
    icon: Video,
    title: "Lyric Video Studio",
    body: "Generate kinetic audio slideshows, phonk reels, and synchronized lyric videos directly in your browser.",
    href: "/video/lyric-video-generator/",
    cta: "Launch Studio",
  },
  {
    icon: Grid3x3,
    title: "Honeycomb Photo Grid",
    body: "Drop photos and arrange them into a honeycomb or bento collage, ready for instant PNG download.",
    href: "/tools/honeycomb-photo-grid/",
    cta: "Make Collage",
  },
  {
    icon: Layers,
    title: "Swarm Batch Runner",
    body: "Paste a long list and run one transform action across every line simultaneously.",
    href: "/tools/swarm/",
    cta: "Open Swarm",
  },
  {
    icon: Pin,
    title: "My Hive Dashboard",
    body: "A customizable honeycomb start page featuring your pinned tools and private notes.",
    href: "/tools/my-hive/",
    cta: "Open My Hive",
  },
];

export function LocalTools() {
  return (
    <section id="here" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
      <SectionHeading
        eyebrow="Tools that live right here"
        title="Some tools don't even need a new tab."
      >
        Jot notes, manage a quick checklist, or jump straight into Hivly's in-browser creative studios.
      </SectionHeading>

      <div className="mt-10 grid gap-6 lg:grid-cols-3">
        {/* Local Board */}
        <LocalBoard />

        {/* Feature quick links */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {quickUtilities.map((item) => (
            <div
              key={item.title}
              className="group flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 transition hover:border-honey-400 hover:shadow-md dark:border-white/10 dark:bg-stone-900/60"
            >
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="hex flex h-8 w-8 items-center justify-center bg-honey-100 text-honey-700 dark:bg-honey-400/15 dark:text-honey-300">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <h4 className="font-display font-bold text-ink dark:text-white">
                    {item.title}
                  </h4>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-stone-600 dark:text-stone-400">
                  {item.body}
                </p>
              </div>
              <div className="mt-3">
                <Link
                  href={item.href}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-honey-600 hover:text-honey-700 dark:text-honey-400 dark:hover:text-honey-300"
                >
                  {item.cta} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
