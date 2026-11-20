import { ArrowUpRight, Pin } from "lucide-react";
import { useMemo, useState } from "react";
import { categories, workspaces, type CategoryId, type Workspace } from "../data";
import { cn } from "../utils/cn";
import { HexIcon, SectionHeading, hueStyles } from "./ui";

function Card({ w, pinned, onPin }: { w: Workspace; pinned: boolean; onPin: () => void }) {
  return (
    <div className={cn(
      "group relative flex flex-col rounded-2xl border border-stone-200 bg-white p-5 transition duration-200 hover:-translate-y-1 hover:shadow-xl hover:shadow-honey-600/10 dark:border-white/10 dark:bg-stone-900/60",
      hueStyles[w.cat].ring,
    )}>
      <div className="flex items-start justify-between">
        <HexIcon icon={w.icon} cat={w.cat} />
        <button
          onClick={onPin}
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
      <h3 className="font-display mt-4 text-lg font-bold leading-tight">
        <a href={w.href} className="after:absolute after:inset-0 after:content-['']">{w.name}</a>
      </h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-stone-600 dark:text-stone-400">{w.desc}</p>
      <div className="mt-4 flex items-center justify-between text-sm">
        <span className={cn("font-semibold", hueStyles[w.cat].text)}>{w.tools} tools</span>
        <ArrowUpRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink dark:group-hover:text-white" />
      </div>
    </div>
  );
}

export function Workspaces({ pins, onPin }: { pins: string[]; onPin: (name: string) => void }) {
  const [cat, setCat] = useState<CategoryId | "all">("all");
  const [sort, setSort] = useState<"default" | "tools" | "az">("default");

  const list = useMemo(() => {
    let l = workspaces.filter((w) => cat === "all" || w.cat === cat);
    if (sort === "tools") l = [...l].sort((a, b) => b.tools - a.tools);
    if (sort === "az") l = [...l].sort((a, b) => a.name.localeCompare(b.name));
    return l;
  }, [cat, sort]);

  const pinned = workspaces.filter((w) => pins.includes(w.name));
  const count = (id: CategoryId) => workspaces.filter((w) => w.cat === id).length;

  return (
    <section id="tools" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-20">
      <SectionHeading eyebrow="33 workspaces, one hive" title="Pick the one that fits the job.">
        Each workspace is its own focused site. Pin the ones you use most and they'll wait for you here.
      </SectionHeading>

      {pinned.length > 0 && (
        <div className="mt-10 rounded-2xl border border-honey-300/50 bg-honey-50 p-4 dark:border-honey-400/20 dark:bg-honey-400/5">
          <p className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-honey-700 dark:text-honey-300">
            <Pin className="h-3.5 w-3.5 fill-current" /> Your pinned workspaces
          </p>
          <div className="flex flex-wrap gap-2">
            {pinned.map((w) => (
              <a key={w.name} href={w.href} className="flex items-center gap-2 rounded-full border border-honey-300/60 bg-white py-1.5 pl-1.5 pr-4 text-sm font-semibold transition hover:border-honey-500 dark:border-white/10 dark:bg-stone-900 dark:hover:border-honey-400">
                <HexIcon icon={w.icon} cat={w.cat} size="sm" />
                {w.name}
              </a>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" role="tablist">
          {[{ id: "all" as const, label: "All", n: workspaces.length }, ...categories.map((c) => ({ id: c.id, label: c.label, n: count(c.id) }))].map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={cat === c.id}
              onClick={() => setCat(c.id)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition",
                cat === c.id
                  ? "border-ink bg-ink text-white dark:border-honey-400 dark:bg-honey-400 dark:text-ink"
                  : "border-stone-200 bg-white text-stone-600 hover:border-stone-400 dark:border-white/10 dark:bg-white/5 dark:text-stone-300 dark:hover:border-white/30",
              )}
            >
              {c.id !== "all" && <span className={cn("h-2 w-2 rounded-full", hueStyles[c.id].dot)} />}
              {c.label}
              <span className="text-xs opacity-60">{c.n}</span>
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 text-sm text-stone-500">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as typeof sort)}
            className="rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm text-ink outline-none focus:border-honey-400 dark:border-white/10 dark:bg-stone-900 dark:text-white"
          >
            <option value="default">Curated</option>
            <option value="tools">Most tools</option>
            <option value="az">A to Z</option>
          </select>
        </label>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((w) => (
          <Card key={w.name} w={w} pinned={pins.includes(w.name)} onPin={() => onPin(w.name)} />
        ))}
      </div>
    </section>
  );
}
