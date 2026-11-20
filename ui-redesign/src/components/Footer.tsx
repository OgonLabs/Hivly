import { ChevronDown } from "lucide-react";
import { categories, faqs, workspaces } from "../data";
import { Logo, SectionHeading } from "./ui";

export function FAQ() {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-20">
      <SectionHeading eyebrow="Common questions" title="Quick answers." />
      <div className="mt-8 divide-y divide-stone-200 rounded-2xl border border-stone-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-stone-900/60">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
              {f.q}
              <ChevronDown className="h-5 w-5 shrink-0 text-stone-400 transition group-open:rotate-180" />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function CTA() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-20">
      <div className="relative overflow-hidden rounded-3xl bg-ink px-8 py-14 text-center text-white sm:px-16 dark:bg-honey-400 dark:text-ink">
        <div className="hex-pattern pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <h2 className="font-display relative text-3xl font-extrabold tracking-tight sm:text-5xl">Got a job in front of you?</h2>
        <p className="relative mx-auto mt-3 max-w-md text-white/70 dark:text-ink/70">Open a tool, get it done, close the tab. That's the whole idea.</p>
        <a href="#top" className="relative mt-7 inline-block rounded-full bg-honey-400 px-7 py-3.5 font-semibold text-ink transition hover:bg-honey-300 dark:bg-ink dark:text-white dark:hover:bg-stone-800">
          Search the tools
        </a>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-stone-900/5 dark:border-white/5">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-[1.2fr_2fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            A hive of small, sharp tools. Free, private and built by a working software studio.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {categories.map((c) => (
            <div key={c.id}>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-stone-500">{c.label}</h4>
              <ul className="mt-3 space-y-2">
                {workspaces.filter((w) => w.cat === c.id).slice(0, 4).map((w) => (
                  <li key={w.name}>
                    <a href={w.href} className="text-sm text-stone-600 hover:text-ink hover:underline dark:text-stone-400 dark:hover:text-white">{w.name}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-stone-900/5 py-6 text-center text-xs text-stone-500 dark:border-white/5">
        © {new Date().getFullYear()} Hivly · 819 tools, 33 workspaces, zero uploads.
      </div>
    </footer>
  );
}
