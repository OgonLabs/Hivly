"use client";

import React, { useMemo, useState, useRef } from "react";
import Link from "next/link";
import { ArrowUpRight, Pin } from "lucide-react";
import { categories, workspaces, getToolsByWorkspace, type CategoryId, type Workspace } from "@/lib/catalog";
import { HexIcon, SectionHeading, hueStyles } from "./ui";
import { cn } from "@/lib/cn";

function WorkspaceCard({
  w,
  pinned,
  onPin,
}: {
  w: Workspace;
  pinned: boolean;
  onPin: () => void;
}) {
  const topTools = useMemo(() => {
    return getToolsByWorkspace(w.slug).slice(0, 3);
  }, [w.slug]);

  return (
    <article
      className={cn(
        "group relative flex flex-col rounded-2xl border border-stone-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-honey-600/10 dark:border-white/10 dark:bg-stone-900/60",
        hueStyles[w.cat]?.ring || "hover:border-honey-300",
      )}
    >
      <div className="flex items-start justify-between">
        <HexIcon iconName={w.icon} cat={w.cat} />
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onPin();
          }}
          aria-label={pinned ? `Unpin ${w.name}` : `Pin ${w.name}`}
          aria-pressed={pinned}
          className={cn(
            "relative z-10 flex h-8 w-8 items-center justify-center rounded-full transition",
            pinned
              ? "bg-honey-400 text-ink"
              : "text-stone-400 opacity-0 hover:bg-stone-100 hover:text-ink focus:opacity-100 group-hover:opacity-100 dark:hover:bg-white/10 dark:hover:text-white",
          )}
        >
          <Pin className={cn("h-4 w-4", pinned && "fill-current")} />
        </button>
      </div>

      <h3 className="font-display mt-4 text-lg font-bold leading-tight text-ink dark:text-white">
        <Link href={w.href} className="after:absolute after:inset-0 after:content-['']">
          {w.name}
        </Link>
      </h3>

      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
        {w.desc}
      </p>

      <div className="mt-4 flex items-center justify-between text-sm">
        <span className={cn("font-semibold", hueStyles[w.cat]?.text || "text-honey-700")}>
          {w.tools} tools
        </span>
        <ArrowUpRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink dark:group-hover:text-white" />
      </div>

      {topTools.length > 0 && (
        <div className="relative z-10 mt-3 flex flex-wrap gap-1.5 border-t border-stone-100 pt-2.5 dark:border-white/5">
          {topTools.map((t) => (
            <Link
              key={t.url}
              href={t.url}
              className="rounded-lg bg-stone-100 px-2.5 py-1 text-xs font-medium text-stone-700 transition hover:bg-honey-400 hover:text-ink dark:bg-white/5 dark:text-stone-300 dark:hover:bg-honey-400 dark:hover:text-ink"
            >
              {t.label} ↗
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}

export function Workspaces({
  pins,
  onPin,
}: {
  pins: string[];
  onPin: (name: string) => void;
}) {
  const [cat, setCat] = useState<CategoryId | "all">("all");
  const [sort, setSort] = useState<"default" | "tools" | "az">("default");
  const tabListRef = useRef<HTMLDivElement>(null);

  const list = useMemo(() => {
    let l = workspaces.filter((w) => cat === "all" || w.cat === cat);
    if (sort === "tools") l = [...l].sort((a, b) => b.tools - a.tools);
    if (sort === "az") l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    return l;
  }, [cat, sort]);

  const pinnedWorkspaces = workspaces.filter((w) => pins.includes(w.name));
  const count = (id: CategoryId) => workspaces.filter((w) => w.cat === id).length;

  return (
    <section id="tools" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <SectionHeading
        eyebrow="35 workspaces, one hive"
        title="Pick the workspace that fits the job."
      >
        Each workspace is its own focused suite of tools. Pin the ones you use most and they'll wait for you at the top.
      </SectionHeading>

      {/* Pinned workspaces */}
      {pinnedWorkspaces.length > 0 && (
        <div className="mt-10 rounded-2xl border border-honey-300/50 bg-honey-50 p-4 dark:border-honey-400/20 dark:bg-honey-400/5">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-honey-700 dark:text-honey-300">
            <Pin className="h-3.5 w-3.5 fill-current" /> Your pinned workspaces
          </p>
          <div className="flex flex-wrap gap-2">
            {pinnedWorkspaces.map((w) => (
              <Link
                key={w.name}
                href={w.href}
                className="flex items-center gap-2 rounded-full border border-honey-300/60 bg-white py-1.5 pl-1.5 pr-4 text-sm font-semibold transition hover:border-honey-500 dark:border-white/10 dark:bg-stone-900 dark:hover:border-honey-400"
              >
                <HexIcon iconName={w.icon} cat={w.cat} size="sm" />
                {w.name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Category Tabs & Sorting Controls */}
      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div
          ref={tabListRef}
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-none overscroll-contain lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0"
          style={{ WebkitOverflowScrolling: "touch" }}
          role="tablist"
        >
          {[
            { id: "all" as const, label: "All", n: workspaces.length },
            ...categories.map((c) => ({ id: c.id, label: c.label, n: count(c.id) })),
          ].map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={cat === c.id}
              onClick={(e) => {
                setCat(c.id);
                const btn = e.currentTarget;
                const container = tabListRef.current;
                if (container) {
                  const left = btn.offsetLeft - container.offsetWidth / 2 + btn.offsetWidth / 2;
                  container.scrollTo({ left, behavior: "smooth" });
                }
              }}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition",
                cat === c.id
                  ? "border-ink bg-ink text-white dark:border-honey-400 dark:bg-honey-400 dark:text-ink"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-400 dark:border-white/10 dark:bg-white/5 dark:text-stone-300 dark:hover:border-white/30",
              )}
            >
              {c.id !== "all" && (
                <span className={cn("h-2 w-2 rounded-full", hueStyles[c.id]?.dot || "bg-honey-400")} />
              )}
              {c.label}
              <span className="text-xs opacity-60">{c.n}</span>
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-stone-500">
          Sort:
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-sm font-medium text-stone-700 outline-hidden dark:border-white/10 dark:bg-stone-900 dark:text-stone-300"
          >
            <option value="default">Default</option>
            <option value="tools">Most tools</option>
            <option value="az">A-Z</option>
          </select>
        </label>
      </div>

      {/* Grid of Workspaces */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((w) => (
          <WorkspaceCard
            key={w.slug}
            w={w}
            pinned={pins.includes(w.name)}
            onPin={() => onPin(w.name)}
          />
        ))}
      </div>
    </section>
  );
}
