"use client";
import { ALL_TOOLS } from "@/lib/catalog";

import React, { useState } from "react";
import Link from "next/link";
import { Menu, Moon, Sun, X, Search } from "lucide-react";
import { Logo } from "./ui";
import { useTheme } from "@/hooks/useTheme";
import { useSearchModal } from "./SearchContext";

const navLinks = [
  { href: "/#tools", label: "Workspaces" },
  { href: "/tools/", label: "All Tools" },
  { href: "/proof/", label: "Proof" },
  { href: "/about/", label: "About" },
];

export function Header({ onOpenSearch }: { onOpenSearch?: () => void }) {
  const { dark, toggle } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchModal = useSearchModal();
  const handleOpenSearch = onOpenSearch || searchModal.openSearch;

  return (
    <header className="sticky top-0 z-40 border-b border-stone-900/5 bg-comb/80 backdrop-blur-lg dark:border-white/5 dark:bg-night/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" aria-label="Hivly home" className="hover:opacity-90 transition">
          <Logo />
        </Link>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={(e) => {
                if (link.href === "/#tools" && typeof window !== "undefined" && (window.location.pathname === "/" || window.location.pathname === "")) {
                  const target = document.getElementById("tools");
                  if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth" });
                    history.pushState(null, "", "/#tools");
                  }
                }
              }}
              className="rounded-full px-3.5 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-900/5 hover:text-ink dark:text-stone-300 dark:hover:bg-white/5 dark:hover:text-white"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          {/* Global Search trigger */}
          <button
            onClick={handleOpenSearch}
            className="flex items-center gap-2 rounded-full border border-stone-200 bg-white/80 px-3 py-1.5 text-xs text-stone-500 shadow-xs transition hover:border-honey-400 hover:text-ink dark:border-white/10 dark:bg-white/5 dark:text-stone-400 dark:hover:border-honey-400 dark:hover:text-white"
            aria-label="Search tools"
          >
            <Search className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Search {ALL_TOOLS.length}+ tools...</span>
            <kbd className="hidden rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold text-stone-600 sm:inline-block dark:bg-white/10 dark:text-stone-300">
              ⌘K
            </kbd>
          </button>

          {/* Theme toggle */}
          <button
            onClick={toggle}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-9 w-9 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-900/5 dark:text-stone-300 dark:hover:bg-white/10"
          >
            {dark ? (
              <Sun className="h-[18px] w-[18px] text-honey-400" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </button>

          {/* Browse tools CTA */}
          <Link
            href="/tools/"
            className="hidden rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-800 sm:block dark:bg-honey-400 dark:text-ink dark:hover:bg-honey-300"
          >
            Browse Directory
          </Link>

          {/* Mobile hamburger */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Toggle navigation menu"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-stone-900/5 md:hidden dark:hover:bg-white/10"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav drawer */}
      {mobileOpen && (
        <nav className="border-t border-stone-900/5 px-5 py-3 md:hidden dark:border-white/5">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={(e) => {
                setMobileOpen(false);
                if (link.href === "/#tools" && typeof window !== "undefined" && (window.location.pathname === "/" || window.location.pathname === "")) {
                  const target = document.getElementById("tools");
                  if (target) {
                    e.preventDefault();
                    target.scrollIntoView({ behavior: "smooth" });
                    history.pushState(null, "", "/#tools");
                  }
                }
              }}
              className="block rounded-lg px-3 py-2.5 text-sm font-medium hover:bg-stone-900/5 dark:hover:bg-white/5"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/tools/"
            onClick={() => setMobileOpen(false)}
            className="mt-2 block w-full rounded-xl bg-honey-400 py-2.5 text-center text-sm font-bold text-ink"
          >
            Browse All {ALL_TOOLS.length}+ Tools
          </Link>
        </nav>
      )}
    </header>
  );
}
