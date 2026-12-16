"use client";

import React from "react";
import Link from "next/link";
import {  categories, workspaces , ALL_TOOLS } from "@/lib/catalog";
import { Logo } from "./ui";

export function Footer() {
  return (
    <footer className="border-t border-stone-900/5 bg-comb/50 dark:border-white/5 dark:bg-night/50">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            A hive of small, sharp tools. Fast, private and in-browser utilities designed for developers, creators, and everyday file tasks.
          </p>
          <div className="mt-4 flex flex-wrap gap-3 text-xs text-stone-500 dark:text-stone-400">
            <Link href="/about/" className="hover:text-ink dark:hover:text-white hover:underline">
              About
            </Link>
            <span>·</span>
            <Link href="/contact/" className="hover:text-ink dark:hover:text-white hover:underline">
              Contact
            </Link>
            <span>·</span>
            <Link href="/privacy/" className="hover:text-ink dark:hover:text-white hover:underline">
              Privacy
            </Link>
            <span>·</span>
            <Link href="/terms/" className="hover:text-ink dark:hover:text-white hover:underline">
              Terms
            </Link>
            <span>·</span>
            <Link href="/proof/" className="hover:text-ink dark:hover:text-white hover:underline">
              Proof
            </Link>
          </div>
        </div>

        {/* Directory Categories columns */}
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {categories.map((c) => (
            <div key={c.id}>
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-400 dark:text-stone-500">
                {c.label}
              </h4>
              <ul className="mt-3 space-y-2">
                {workspaces
                  .filter((w) => w.cat === c.id)
                  .slice(0, 5)
                  .map((w) => (
                    <li key={w.name}>
                      <Link
                        href={w.href}
                        className="text-xs text-stone-600 transition hover:text-ink hover:underline dark:text-stone-400 dark:hover:text-white"
                      >
                        {w.name}
                      </Link>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-stone-900/5 py-6 text-center text-xs text-stone-500 dark:border-white/5">
        © {new Date().getFullYear()} Hivly · {ALL_TOOLS.length}+ tools across 36 workspaces · 100% In-Browser Privacy.
      </div>
    </footer>
  );
}
