"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { Search, ArrowUpRight, Grid, List, Sparkles } from "lucide-react";
import { ALL_TOOLS, categories, workspaces, type CategoryId } from "@/lib/catalog";
import { HexIcon, hueStyles } from "@/components/ui";
import { cn } from "@/lib/cn";

export default function ToolsDirectoryPage() {
  const [query, setQuery] = useState("");
  const [selectedCat, setSelectedCat] = useState<CategoryId | "all">("all");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q");
    const cat = params.get("cat") as CategoryId | "all" | null;
    if (q) setQuery(q);
    if (cat && (cat === "all" || categories.some((c) => c.id === cat))) {
      setSelectedCat(cat);
    }
  }, []);

  const filteredTools = useMemo(() => {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    return ALL_TOOLS.filter((t) => {
      if (t.t === "page") return false;

      // Filter by workspace category if selected
      if (selectedCat !== "all") {
        const prefix = t.url.split("/").filter(Boolean)[0];
        const ws = workspaces.find((w) => w.slug === prefix);
        if (ws && ws.cat !== selectedCat) return false;
      }

      if (!terms.length) return true;

      const label = t.label.toLowerCase();
      const kw = t.kw.toLowerCase();
      const sub = t.sub.toLowerCase();
      return terms.every((term) => label.includes(term) || kw.includes(term) || sub.includes(term));
    });
  }, [query, selectedCat]);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      {/* Header */}
      <div className="max-w-2xl">
        <span className="text-xs font-semibold uppercase tracking-wider text-honey-700 dark:text-honey-300">
          Master Directory
        </span>
        <h1 className="font-display mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
          All {ALL_TOOLS.length}+ Tools
        </h1>
        <p className="mt-3 text-base leading-relaxed text-stone-600 dark:text-stone-400">
          Search and browse every single utility across all 36 workspaces. Every tool runs 100% locally in your web browser.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by name, keyword, or action..."
            className="h-11 w-full rounded-2xl border border-stone-200 bg-white pl-10 pr-4 text-sm text-ink outline-hidden transition focus:border-honey-500 focus:ring-4 focus:ring-honey-400/20 dark:border-white/10 dark:bg-stone-900 dark:text-white"
          />
        </div>

        <div className="text-xs font-semibold text-stone-500">
          Showing <span className="text-ink dark:text-white">{filteredTools.length}</span> of {ALL_TOOLS.filter((t) => t.t === "tool").length} tools
        </div>
      </div>

      {/* Category Tabs */}
      <div
        className="mt-6 flex gap-2 overflow-x-auto pb-2 scrollbar-none overscroll-contain"
        style={{ WebkitOverflowScrolling: "touch" }}
        role="tablist"
      >
        {[{ id: "all" as const, label: "All Workspaces" }, ...categories].map((c) => (
          <button
            key={c.id}
            role="tab"
            aria-selected={selectedCat === c.id}
            onClick={(e) => {
              setSelectedCat(c.id);
              e.currentTarget.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
            }}
            className={cn(
              "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition",
              selectedCat === c.id
                ? "border-ink bg-ink text-white dark:border-honey-400 dark:bg-honey-400 dark:text-ink"
                : "border-stone-200 bg-white text-stone-600 hover:border-stone-400 dark:border-white/10 dark:bg-white/5 dark:text-stone-300 dark:hover:border-white/30",
            )}
          >
            {c.id !== "all" && (
              <span className={cn("h-2 w-2 rounded-full", hueStyles[c.id]?.dot || "bg-honey-400")} />
            )}
            {c.label}
          </button>
        ))}
      </div>

      {/* Tools Grid */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {filteredTools.length === 0 ? (
          <div className="col-span-full py-16 text-center text-stone-500">
            <Sparkles className="mx-auto mb-3 h-8 w-8 text-honey-500 opacity-60" />
            <p className="text-base font-semibold text-ink dark:text-white">No tools found matching your filter</p>
            <p className="mt-1 text-xs">Try clearing your search query or switching categories.</p>
          </div>
        ) : (
          filteredTools.map((t) => (
            <a
              key={t.url}
              href={t.url}
              className="group flex flex-col justify-between rounded-xl border border-stone-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-honey-400 hover:shadow-md dark:border-white/10 dark:bg-stone-900/60 dark:hover:border-honey-400/50"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-honey-700 dark:text-honey-400">
                  {t.sub}
                </span>
                <h3 className="font-display mt-1 text-sm font-bold text-ink transition group-hover:text-honey-600 dark:text-white dark:group-hover:text-honey-300">
                  {t.label}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-500 line-clamp-2 dark:text-stone-400">
                  {t.kw}
                </p>
              </div>

              <div className="mt-3 flex items-center justify-between text-xs text-stone-400">
                <span className="font-mono text-[10px] opacity-75">{t.url}</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink dark:group-hover:text-white" />
              </div>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
