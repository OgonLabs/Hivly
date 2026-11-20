import { Menu, Moon, Sun, X } from "lucide-react";
import { useState } from "react";
import { Logo } from "./ui";

const links = [
  { href: "#tools", label: "Workspaces" },
  { href: "#here", label: "On this page" },
  { href: "#proof", label: "Proof" },
  { href: "#faq", label: "FAQ" },
];

export function Header({ dark, onToggle }: { dark: boolean; onToggle: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-stone-900/5 bg-comb/80 backdrop-blur-lg dark:border-white/5 dark:bg-night/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <a href="#top" aria-label="Hivly home">
          <Logo />
        </a>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-full px-3.5 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-900/5 hover:text-ink dark:text-stone-400 dark:hover:bg-white/5 dark:hover:text-white">
              {l.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button
            onClick={onToggle}
            aria-label="Toggle dark mode"
            className="flex h-10 w-10 items-center justify-center rounded-full text-stone-600 transition hover:bg-stone-900/5 dark:text-stone-300 dark:hover:bg-white/10"
          >
            {dark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
          </button>
          <a href="#tools" className="hidden rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-stone-700 sm:block dark:bg-honey-400 dark:text-ink dark:hover:bg-honey-300">
            Browse tools
          </a>
          <button onClick={() => setOpen((o) => !o)} aria-label="Menu" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-stone-900/5 md:hidden dark:hover:bg-white/10">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-stone-900/5 px-5 py-3 md:hidden dark:border-white/5">
          {links.map((l) => (
            <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-3 text-sm font-medium hover:bg-stone-900/5 dark:hover:bg-white/5">
              {l.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
