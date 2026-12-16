"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, X, ArrowUpRight, Wrench, Sparkles, Folder } from "lucide-react";
import {  searchTools, type ToolItem, type Workspace , ALL_TOOLS } from "@/lib/catalog";
import { HexIcon } from "./ui";
import { cn } from "@/lib/cn";

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SearchModal({ isOpen, onClose }: SearchModalProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsContainerRef = useRef<HTMLDivElement>(null);
  const activeItemRef = useRef<HTMLAnchorElement | null>(null);

  const { tools, workspaces } = useMemo(() => {
    return searchTools(query, 12);
  }, [query]);

  // Combined flat list for keyboard navigation
  const flatItems: { type: "workspace" | "tool"; item: Workspace | ToolItem }[] = useMemo(() => {
    return [
      ...workspaces.map((w) => ({ type: "workspace" as const, item: w })),
      ...tools.map((t) => ({ type: "tool" as const, item: t })),
    ];
  }, [workspaces, tools]);

  useEffect(() => {
    if (isOpen) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      setTimeout(() => inputRef.current?.focus(), 50);
      setActiveIndex(0);
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    } else {
      setQuery("");
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (resultsContainerRef.current && activeItemRef.current) {
      const container = resultsContainerRef.current;
      const item = activeItemRef.current;
      const itemTop = item.offsetTop;
      const itemBottom = itemTop + item.offsetHeight;
      if (itemTop < container.scrollTop) {
        container.scrollTop = itemTop;
      } else if (itemBottom > container.scrollTop + container.clientHeight) {
        container.scrollTop = itemBottom - container.clientHeight;
      }
    }
  }, [activeIndex]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (flatItems.length ? (prev + 1) % flatItems.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (flatItems.length ? (prev - 1 + flatItems.length) % flatItems.length : 0));
    } else if (e.key === "Enter" && flatItems[activeIndex]) {
      e.preventDefault();
      const selected = flatItems[activeIndex];
      const url = selected.type === "workspace" ? (selected.item as Workspace).href : (selected.item as ToolItem).url;
      onClose();
      router.push(url);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-16 backdrop-blur-xs sm:p-6 sm:pt-24"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl transition-all dark:border-white/10 dark:bg-stone-900"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search header */}
        <div className="flex items-center border-b border-stone-200 px-4 py-3 dark:border-white/10">
          <Search className="h-5 w-5 text-stone-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search all ${ALL_TOOLS.length}+ tools, calculators, studios, or categories...`}
            className="flex-1 bg-transparent px-3 text-base text-ink outline-hidden placeholder:text-stone-400 dark:text-white"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:hover:bg-white/10 dark:hover:text-stone-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Results area */}
        <div
          ref={resultsContainerRef}
          className="max-h-[60vh] overflow-y-auto p-2 custom-scrollbar overscroll-contain"
        >
          {query.trim().length === 0 ? (
            <div className="p-6 text-center text-sm text-stone-500">
              <Sparkles className="mx-auto mb-2 h-6 w-6 text-honey-500 opacity-80" />
              <p className="font-semibold text-ink dark:text-white">Discover tools across 36 workspaces</p>
              <p className="mt-1 text-xs">Type a keyword like "compress", "pdf", "lyric", "json", "timer", or "qr".</p>
            </div>
          ) : flatItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-stone-500">
              No tools matching "<span className="font-semibold text-ink dark:text-white">{query}</span>".
            </div>
          ) : (
            <div className="space-y-4">
              {/* Workspaces category matches */}
              {workspaces.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Workspaces ({workspaces.length})
                  </div>
                  <div className="mt-1 space-y-1">
                    {workspaces.map((w, idx) => {
                      const isSelected = activeIndex === idx;
                      return (
                        <Link
                          key={w.slug}
                          ref={isSelected ? activeItemRef : null}
                          href={w.href}
                          onClick={onClose}
                          className={cn(
                            "flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition",
                            isSelected
                              ? "bg-honey-100 text-honey-900 dark:bg-honey-400/20 dark:text-honey-200"
                              : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-white/5",
                          )}
                        >
                          <HexIcon iconName={w.icon} cat={w.cat} size="sm" />
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold">{w.name}</div>
                            <div className="truncate text-xs text-stone-500 dark:text-stone-400">{w.desc}</div>
                          </div>
                          <span className="shrink-0 text-xs text-honey-600 dark:text-honey-400">
                            {w.tools} tools
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Specific Tools matches */}
              {tools.length > 0 && (
                <div>
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">
                    Specific Tools ({tools.length})
                  </div>
                  <div className="mt-1 space-y-1">
                    {tools.map((t, idx) => {
                      const itemIndex = workspaces.length + idx;
                      const isSelected = activeIndex === itemIndex;
                      return (
                        <a
                          key={t.url}
                          ref={isSelected ? activeItemRef : null}
                          href={t.url}
                          onClick={onClose}
                          className={cn(
                            "flex items-center justify-between rounded-xl px-3 py-2 text-sm transition",
                            isSelected
                              ? "bg-honey-100 text-honey-900 dark:bg-honey-400/20 dark:text-honey-200"
                              : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-white/5",
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-medium text-ink dark:text-white">{t.label}</div>
                            <div className="truncate text-xs text-stone-500 dark:text-stone-400">{t.sub}</div>
                          </div>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-stone-400" />
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer shortcuts hint */}
        <div className="flex items-center justify-between border-t border-stone-200 bg-stone-50 px-4 py-2 text-xs text-stone-500 dark:border-white/10 dark:bg-stone-900/80">
          <div className="flex items-center gap-3">
            <span>
              <kbd className="rounded bg-stone-200 px-1 py-0.5 text-[10px] font-mono dark:bg-stone-700">↑↓</kbd> to
              navigate
            </span>
            <span>
              <kbd className="rounded bg-stone-200 px-1 py-0.5 text-[10px] font-mono dark:bg-stone-700">↵</kbd> to
              open
            </span>
            <span>
              <kbd className="rounded bg-stone-200 px-1 py-0.5 text-[10px] font-mono dark:bg-stone-700">esc</kbd> to
              close
            </span>
          </div>
          <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400">100% In-Browser</span>
        </div>
      </div>
    </div>
  );
}
