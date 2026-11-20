import { Check, Grid3x3, ListChecks, NotebookPen, Pin, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { useLocalStorage } from "../hooks";
import { cn } from "../utils/cn";
import { SectionHeading } from "./ui";

interface Todo { id: number; text: string; done: boolean }

function Board() {
  const [tab, setTab] = useState<"notes" | "list">("notes");
  const [note, setNote] = useLocalStorage("hivly:note", "");
  const [todos, setTodos] = useLocalStorage<Todo[]>("hivly:todos", []);
  const [draft, setDraft] = useState("");

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setTodos((t) => [...t, { id: Date.now(), text, done: false }]);
    setDraft("");
  };

  return (
    <div className="flex flex-col rounded-3xl border border-stone-200 bg-white p-2 shadow-xl shadow-honey-600/5 lg:row-span-3 dark:border-white/10 dark:bg-stone-900/60">
      <div className="flex items-center justify-between px-4 pb-2 pt-3">
        <div className="flex gap-1 rounded-full bg-stone-100 p-1 dark:bg-white/5">
          {([["notes", "Notes", NotebookPen], ["list", "List", ListChecks]] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition",
                tab === id ? "bg-white text-ink shadow-sm dark:bg-honey-400 dark:text-ink" : "text-stone-500 hover:text-ink dark:hover:text-white",
              )}
            >
              <Icon className="h-4 w-4" /> {label}
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5 text-xs text-stone-500">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Saved on this device
        </span>
      </div>

      {tab === "notes" ? (
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Jot something down. It never leaves your browser."
          className="min-h-[260px] flex-1 resize-none rounded-2xl bg-honey-50/60 p-4 text-sm leading-relaxed outline-none placeholder:text-stone-400 focus:bg-honey-50 dark:bg-white/[0.03] dark:focus:bg-white/5"
          aria-label="Private notes"
        />
      ) : (
        <div className="flex min-h-[260px] flex-1 flex-col rounded-2xl bg-honey-50/60 p-3 dark:bg-white/[0.03]">
          <form onSubmit={add} className="flex gap-2">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Add an item"
              aria-label="New list item"
              className="h-10 min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 text-sm outline-none focus:border-honey-400 dark:border-white/10 dark:bg-stone-900"
            />
            <button className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white hover:bg-stone-700 dark:bg-honey-400 dark:text-ink" aria-label="Add">
              <Plus className="h-4 w-4" />
            </button>
          </form>
          <ul className="mt-3 flex-1 space-y-1 overflow-y-auto">
            {todos.length === 0 && <li className="py-8 text-center text-sm text-stone-400">Nothing yet. Add your first item.</li>}
            {todos.map((t) => (
              <li key={t.id} className="group flex items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-white dark:hover:bg-white/5">
                <button
                  onClick={() => setTodos((l) => l.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
                  aria-label="Toggle done"
                  className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", t.done ? "border-honey-500 bg-honey-400 text-ink" : "border-stone-300 dark:border-white/20")}
                >
                  {t.done && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </button>
                <span className={cn("flex-1 text-sm", t.done && "text-stone-400 line-through")}>{t.text}</span>
                <button onClick={() => setTodos((l) => l.filter((x) => x.id !== t.id))} aria-label="Delete" className="text-stone-400 opacity-0 hover:text-red-500 group-hover:opacity-100 focus:opacity-100">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

const mini = [
  { icon: Pin, title: "Pin your favourites", body: "Star the workspaces you reach for most. They stay pinned at the top of this page.", href: "#tools", cta: "Go pin some" },
  { icon: Grid3x3, title: "Honeycomb photo grid", body: "Arrange photos into a honeycomb layout, right here in the browser.", href: "https://hivly.live/tools/", cta: "Open it" },
  { icon: ListChecks, title: "Batch actions", body: "Run one action across a whole list of items at once.", href: "https://hivly.live/tools/", cta: "Try batch" },
];

export function LocalTools() {
  return (
    <section id="here" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
      <SectionHeading eyebrow="Tools that live right here" title="Some tools don't need a new page.">
        A few run on this page itself. Try the private board: type something, refresh, and it's still here, saved only in your browser.
      </SectionHeading>
      <div className="mt-10 grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <Board />
        {mini.map((m) => (
          <a key={m.title} href={m.href} className="group flex items-start gap-4 rounded-2xl border border-stone-200 bg-white p-5 transition hover:-translate-y-0.5 hover:border-honey-400 hover:shadow-lg dark:border-white/10 dark:bg-stone-900/60 dark:hover:border-honey-400/50">
            <span className="hex flex h-12 w-12 shrink-0 items-center justify-center bg-honey-100 text-honey-700 dark:bg-honey-400/15 dark:text-honey-300">
              <m.icon className="h-5 w-5" />
            </span>
            <span>
              <span className="font-display block text-lg font-bold">{m.title}</span>
              <span className="mt-1 block text-sm leading-relaxed text-stone-600 dark:text-stone-400">{m.body}</span>
              <span className="mt-2 inline-block text-sm font-semibold text-honey-700 group-hover:underline dark:text-honey-300">{m.cta} →</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
