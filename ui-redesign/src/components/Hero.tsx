import { ArrowRight, CornerDownLeft, Search, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { quickTasks, workspaces, type Workspace } from "../data";
import { cn } from "../utils/cn";
import { HexIcon, hueStyles } from "./ui";

function search(q: string): Workspace[] {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  return workspaces
    .map((w) => {
      const name = w.name.toLowerCase();
      const kw = w.keywords.toLowerCase();
      const desc = w.desc.toLowerCase();
      let score = 0;
      for (const t of terms) {
        if (name.includes(t)) score += 10;
        else if (kw.includes(t)) score += 6;
        else if (desc.includes(t)) score += 3;
        else return { w, score: 0 };
      }
      return { w, score };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || b.w.tools - a.w.tools)
    .map((r) => r.w);
}

const stats = [
  { n: "819", l: "free tools" },
  { n: "33", l: "workspaces" },
  { n: "0", l: "bytes uploaded" },
  { n: "0", l: "sign-ups" },
];

export function Hero() {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const results = useMemo(() => search(q), [q]);
  const showPanel = focused && q.trim().length > 0;

  useEffect(() => setActive(0), [q]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /input|textarea/i.test((e.target as HTMLElement)?.tagName ?? "");
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    };
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setFocused(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, Math.min(results.length, 6) - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter" && results[active]) {
      window.open(results[active].href, "_self");
    } else if (e.key === "Escape") {
      setQ("");
      inputRef.current?.blur();
    }
  };

  return (
    <section id="top" className="relative overflow-hidden">
      <div className="hex-pattern pointer-events-none absolute inset-0" aria-hidden />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[480px] w-[900px] -translate-x-1/2 rounded-full bg-honey-300/30 blur-3xl dark:bg-honey-500/10" aria-hidden />

      {/* floating hexes */}
      <svg className="floaty pointer-events-none absolute left-[6%] top-28 hidden h-16 w-16 text-honey-400 lg:block" viewBox="0 0 40 40" aria-hidden>
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="currentColor" />
      </svg>
      <svg className="floaty pointer-events-none absolute right-[8%] top-44 hidden h-10 w-10 text-honey-300 lg:block" style={{ animationDelay: "-3s" }} viewBox="0 0 40 40" aria-hidden>
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
      <svg className="floaty pointer-events-none absolute right-[18%] top-24 hidden h-6 w-6 text-honey-500 lg:block" style={{ animationDelay: "-5s" }} viewBox="0 0 40 40" aria-hidden>
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="currentColor" />
      </svg>

      <div className="relative mx-auto max-w-4xl px-5 pb-16 pt-16 text-center sm:pt-24">
        <span className="rise inline-flex items-center gap-2 rounded-full border border-honey-300/60 bg-honey-100/70 px-3.5 py-1.5 text-xs font-semibold text-honey-700 dark:border-honey-400/20 dark:bg-honey-400/10 dark:text-honey-300">
          <ShieldCheck className="h-3.5 w-3.5" />
          Runs in your browser. Nothing is uploaded.
        </span>

        <h1 className="rise font-display mt-6 text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-7xl" style={{ animationDelay: "60ms" }}>
          A hive of <span className="relative whitespace-nowrap"><span className="relative z-10">small, sharp</span><span className="absolute -bottom-1 left-0 -z-0 h-3 w-full -skew-x-6 rounded bg-honey-300/80 dark:bg-honey-400/40" aria-hidden /></span> tools.
        </h1>

        <p className="rise mx-auto mt-6 max-w-xl text-lg leading-relaxed text-stone-600 dark:text-stone-400" style={{ animationDelay: "120ms" }}>
          Quick, private utilities for images, PDFs, code, color and the math behind your money and health. Open one, get it done, close the tab.
        </p>

        {/* search */}
        <div ref={boxRef} className="rise relative mx-auto mt-9 max-w-2xl text-left" style={{ animationDelay: "180ms" }}>
          <div className={cn(
            "flex items-center gap-3 rounded-2xl border bg-white px-5 shadow-lg shadow-honey-600/5 transition dark:bg-stone-900",
            focused ? "border-honey-400 ring-4 ring-honey-300/40 dark:ring-honey-400/20" : "border-stone-200 dark:border-white/10",
          )}>
            <Search className="h-5 w-5 shrink-0 text-stone-400" />
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setFocused(true)}
              onKeyDown={onInputKey}
              placeholder="What do you want to do? Try “compress” or “loan”"
              aria-label="Search tools"
              className="h-16 w-full bg-transparent text-base outline-none placeholder:text-stone-400"
            />
            <kbd className="hidden rounded-md border border-stone-200 bg-stone-50 px-2 py-1 text-xs font-medium text-stone-500 sm:block dark:border-white/10 dark:bg-white/5">/</kbd>
          </div>

          {showPanel && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-stone-200 bg-white p-2 shadow-2xl shadow-stone-900/10 dark:border-white/10 dark:bg-stone-900">
              {results.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-stone-500">No matches. Try a task word like “compress” or “loan”.</p>
              ) : (
                <>
                  <ul role="listbox">
                    {results.slice(0, 6).map((w, i) => (
                      <li key={w.name} role="option" aria-selected={i === active}>
                        <a
                          href={w.href}
                          onMouseEnter={() => setActive(i)}
                          className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 transition", i === active && "bg-honey-50 dark:bg-white/5")}
                        >
                          <HexIcon icon={w.icon} cat={w.cat} size="sm" />
                          <span className="min-w-0 flex-1">
                            <span className="block text-sm font-semibold">{w.name}</span>
                            <span className="block truncate text-xs text-stone-500">{w.desc}</span>
                          </span>
                          <span className={cn("text-xs font-medium", hueStyles[w.cat].text)}>{w.tools} tools</span>
                          {i === active && <CornerDownLeft className="h-4 w-4 text-stone-400" />}
                        </a>
                      </li>
                    ))}
                  </ul>
                  {results.length > 6 && <p className="px-4 pb-2 pt-1 text-xs text-stone-500">+{results.length - 6} more workspaces match</p>}
                </>
              )}
            </div>
          )}
        </div>

        {/* quick tasks */}
        <div className="rise mt-5 flex flex-wrap items-center justify-center gap-2" style={{ animationDelay: "240ms" }}>
          {quickTasks.map((t) => (
            <button
              key={t.label}
              onClick={() => {
                setQ(t.q);
                setFocused(true);
                inputRef.current?.focus();
              }}
              className="rounded-full border border-stone-200 bg-white/70 px-3.5 py-1.5 text-sm text-stone-600 transition hover:border-honey-400 hover:bg-honey-50 hover:text-ink dark:border-white/10 dark:bg-white/5 dark:text-stone-300 dark:hover:border-honey-400/50 dark:hover:bg-honey-400/10 dark:hover:text-white"
            >
              {t.label}
            </button>
          ))}
        </div>

        <a href="#tools" className="rise mt-9 inline-flex items-center gap-2 text-sm font-semibold text-honey-700 hover:gap-3 dark:text-honey-300" style={{ animationDelay: "300ms", transition: "gap .2s" }}>
          Or browse all 33 workspaces <ArrowRight className="h-4 w-4" />
        </a>

        <dl className="mx-auto mt-14 grid max-w-2xl grid-cols-2 gap-px overflow-hidden rounded-2xl border border-stone-900/5 bg-stone-900/5 sm:grid-cols-4 dark:border-white/5 dark:bg-white/5">
          {stats.map((s) => (
            <div key={s.l} className="bg-comb px-4 py-5 dark:bg-night">
              <dt className="sr-only">{s.l}</dt>
              <dd className="font-display text-3xl font-extrabold">{s.n}</dd>
              <p className="mt-0.5 text-xs font-medium uppercase tracking-wider text-stone-500">{s.l}</p>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
