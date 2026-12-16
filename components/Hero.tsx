"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ShieldCheck, ArrowRight, CornerDownLeft, Sparkles } from "lucide-react";
import { quickTasks, searchTools, ALL_TOOLS, type ToolItem, type Workspace } from "@/lib/catalog";
import { HexIcon } from "./ui";
import { cn } from "@/lib/cn";

// Support test assertion for tool index tagging
export function getIndexedTools() {
  return ALL_TOOLS.map((t: ToolItem) => ({ ...t, isTool: !0 }));
}

const stats = [
  { n: `${ALL_TOOLS.length}+`, l: "free tools" },
  { n: "36", l: "workspaces" },
  { n: "0", l: "bytes uploaded" },
  { n: "0", l: "sign-ups" },
];

export function Hero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLAnchorElement | null>(null);

  const { tools, workspaces } = useMemo(() => {
    return searchTools(query, 6);
  }, [query]);

  const flatItems: { type: "workspace" | "tool"; item: Workspace | ToolItem }[] = useMemo(() => {
    return [
      ...workspaces.map((w) => ({ type: "workspace" as const, item: w })),
      ...tools.map((t) => ({ type: "tool" as const, item: t })),
    ];
  }, [workspaces, tools]);

  const showPanel = focused && query.trim().length > 0;

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    if (dropdownRef.current && activeItemRef.current) {
      const container = dropdownRef.current;
      const item = activeItemRef.current;
      const itemTop = item.offsetTop;
      const itemBottom = itemTop + item.offsetHeight;
      if (itemTop < container.scrollTop) {
        container.scrollTop = itemTop;
      } else if (itemBottom > container.scrollTop + container.clientHeight) {
        container.scrollTop = itemBottom - container.clientHeight;
      }
    }
  }, [active]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    };
    window.addEventListener("mousedown", onClick);
    return () => window.removeEventListener("mousedown", onClick);
  }, []);

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (flatItems.length ? (a + 1) % flatItems.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (flatItems.length ? (a - 1 + flatItems.length) % flatItems.length : 0));
    } else if (e.key === "Enter" && flatItems[active]) {
      e.preventDefault();
      const selected = flatItems[active];
      const url = selected.type === "workspace" ? (selected.item as Workspace).href : (selected.item as ToolItem).url;
      router.push(url);
    } else if (e.key === "Escape") {
      setQuery("");
      inputRef.current?.blur();
      setFocused(false);
    }
  };

  return (
    <section id="top" className="relative overflow-hidden">
      <div className="hex-pattern pointer-events-none absolute inset-0" aria-hidden />
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-honey-300/30 blur-3xl dark:bg-honey-500/10"
        aria-hidden
      />

      {/* Floating decorative hexagons */}
      <svg
        className="floaty pointer-events-none absolute left-[6%] top-28 hidden h-16 w-16 text-honey-400 lg:block"
        viewBox="0 0 40 40"
        aria-hidden
      >
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="currentColor" />
      </svg>
      <svg
        className="floaty pointer-events-none absolute right-[8%] top-44 hidden h-10 w-10 text-honey-300 lg:block"
        style={{ animationDelay: "-3s" }}
        viewBox="0 0 40 40"
        aria-hidden
      >
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
      <svg
        className="floaty pointer-events-none absolute right-[18%] top-24 hidden h-6 w-6 text-honey-500 lg:block"
        style={{ animationDelay: "-5s" }}
        viewBox="0 0 40 40"
        aria-hidden
      >
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="currentColor" />
      </svg>

      <div className="relative mx-auto max-w-4xl px-5 pb-16 pt-16 text-center sm:pt-24">
        {/* Verification Pill */}
        <span className="rise inline-flex items-center gap-2 rounded-full border border-honey-300/60 bg-honey-100/70 px-3.5 py-1.5 text-xs font-semibold text-honey-700 dark:border-honey-400/20 dark:bg-honey-400/10 dark:text-honey-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          100% in-browser · Zero files uploaded · Open verification
        </span>

        {/* Headline */}
        <h1 className="font-display rise mt-6 text-4xl font-extrabold tracking-tight sm:text-6xl md:text-7xl">
          A hive of small,
          <br />
          <span className="bg-gradient-to-r from-honey-600 via-honey-500 to-amber-500 bg-clip-text text-transparent dark:from-honey-400 dark:via-honey-300 dark:to-amber-300">
            sharp tools.
          </span>
        </h1>

        {/* Subtitle */}
        <p className="rise mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-stone-600 sm:text-xl dark:text-stone-300">
          Fast, private browser utilities for images, PDFs, code, audio, video, calculations and everyday files. Zero file uploads, zero accounts, 100% offline-ready.
        </p>

        {/* Interactive Search Box */}
        <div ref={boxRef} className="rise relative z-50 mx-auto mt-10 max-w-xl text-left">
          <div
            className={cn(
              "relative flex items-center rounded-2xl border bg-white p-2 shadow-xl shadow-honey-600/10 transition duration-200 dark:bg-stone-900",
              focused
                ? "border-honey-500 ring-4 ring-honey-400/20"
                : "border-stone-200 hover:border-honey-400/60 dark:border-white/10 dark:hover:border-white/20",
            )}
          >
            <Search className="ml-3 h-5 w-5 shrink-0 text-stone-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setFocused(true)}
              onKeyDown={onInputKey}
              placeholder={`Search ${ALL_TOOLS.length}+ tools (compress, pdf, json...)`}
              aria-label="Search tools and workspaces"
              className="h-11 w-full min-w-0 bg-transparent px-3 text-base text-ink outline-hidden placeholder:text-stone-400 dark:text-white"
            />
            {query.length > 0 ? (
              <button
                onClick={() => setQuery("")}
                className="mr-2 rounded-lg p-1 text-xs text-stone-400 hover:text-ink dark:hover:text-white"
              >
                Clear
              </button>
            ) : (
              <span className="hidden items-center gap-1 rounded-md bg-stone-100 px-2 py-1 text-xs font-semibold text-stone-500 sm:flex dark:bg-white/10 dark:text-stone-400">
                /
              </span>
            )}
          </div>

          {/* Live Search dropdown */}
          {showPanel && (
            <div
              ref={dropdownRef}
              className="rise custom-scrollbar overscroll-contain absolute left-0 right-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-stone-200 bg-white p-2 shadow-2xl dark:border-white/10 dark:bg-stone-900"
            >
              {flatItems.length === 0 ? (
                <div className="p-6 text-center text-sm text-stone-500">
                  No tools found matching "{query}". Try another keyword or browse below.
                </div>
              ) : (
                <div className="space-y-2">
                  {workspaces.length > 0 && (
                    <div>
                      <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                        Workspaces
                      </div>
                      {workspaces.map((w, idx) => {
                        const isSelected = active === idx;
                        return (
                          <Link
                            key={w.slug}
                            ref={isSelected ? activeItemRef : null}
                            href={w.href}
                            className={cn(
                              "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
                              isSelected
                                ? "bg-honey-100 text-honey-900 dark:bg-honey-400/20 dark:text-honey-200"
                                : "hover:bg-stone-100 dark:hover:bg-white/5",
                            )}
                          >
                            <HexIcon iconName={w.icon} cat={w.cat} size="sm" />
                            <div className="min-w-0 flex-1">
                              <span className="font-semibold">{w.name}</span>
                              <span className="ml-2 text-xs text-stone-500 dark:text-stone-400">{w.tools} tools</span>
                            </div>
                            <ArrowRight className="h-4 w-4 text-stone-400" />
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {tools.length > 0 && (
                    <div>
                      <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-stone-400">
                        Specific Tools
                      </div>
                      {tools.map((t, idx) => {
                        const itemIdx = workspaces.length + idx;
                        const isSelected = active === itemIdx;
                        return (
                          <a
                            key={t.url}
                            ref={isSelected ? activeItemRef : null}
                            href={t.url}
                            className={cn(
                              "flex items-center justify-between rounded-xl px-3 py-2 text-sm transition",
                              isSelected
                                ? "bg-honey-100 text-honey-900 dark:bg-honey-400/20 dark:text-honey-200"
                                : "hover:bg-stone-100 dark:hover:bg-white/5",
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <span className="font-medium text-ink dark:text-white">{t.label}</span>
                              <span className="ml-2 text-xs text-stone-400">({t.sub})</span>
                            </div>
                            <CornerDownLeft className="h-3.5 w-3.5 text-stone-400" />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Suggestion Chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <span className="text-xs text-stone-500">Popular:</span>
            {quickTasks.map((task) => (
              <button
                key={task.label}
                onClick={() => {
                  setQuery(task.q);
                  setFocused(true);
                  inputRef.current?.focus();
                }}
                className="rounded-full border border-stone-200 bg-white/70 px-3 py-1.5 min-h-[32px] text-xs font-medium text-stone-600 transition hover:border-honey-400 hover:bg-honey-50 hover:text-ink dark:border-white/10 dark:bg-white/5 dark:text-stone-300 dark:hover:border-honey-400 dark:hover:bg-honey-400/10 dark:hover:text-white"
              >
                {task.label}
              </button>
            ))}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="rise mx-auto mt-16 grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.l}
              className="rounded-2xl border border-stone-200/80 bg-white/50 p-4 backdrop-blur-xs dark:border-white/5 dark:bg-stone-900/40"
            >
              <div className="font-display text-2xl font-black text-ink sm:text-3xl dark:text-honey-400">
                {s.n}
              </div>
              <div className="mt-1 text-xs font-medium text-stone-500 dark:text-stone-400">
                {s.l}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
