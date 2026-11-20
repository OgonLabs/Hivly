import type { LucideIcon } from "lucide-react";
import type { CategoryId } from "../data";
import { cn } from "../utils/cn";

export const hueStyles: Record<CategoryId, { tile: string; text: string; ring: string; dot: string }> = {
  media: { tile: "bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300", text: "text-amber-700 dark:text-amber-300", ring: "hover:border-amber-300 dark:hover:border-amber-400/40", dot: "bg-amber-400" },
  dev: { tile: "bg-sky-100 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300", text: "text-sky-700 dark:text-sky-300", ring: "hover:border-sky-300 dark:hover:border-sky-400/40", dot: "bg-sky-400" },
  calc: { tile: "bg-emerald-100 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300", text: "text-emerald-700 dark:text-emerald-300", ring: "hover:border-emerald-300 dark:hover:border-emerald-400/40", dot: "bg-emerald-400" },
  docs: { tile: "bg-violet-100 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300", text: "text-violet-700 dark:text-violet-300", ring: "hover:border-violet-300 dark:hover:border-violet-400/40", dot: "bg-violet-400" },
  life: { tile: "bg-rose-100 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300", text: "text-rose-700 dark:text-rose-300", ring: "hover:border-rose-300 dark:hover:border-rose-400/40", dot: "bg-rose-400" },
  fun: { tile: "bg-orange-100 text-orange-700 dark:bg-orange-400/15 dark:text-orange-300", text: "text-orange-700 dark:text-orange-300", ring: "hover:border-orange-300 dark:hover:border-orange-400/40", dot: "bg-orange-400" },
};

export function HexIcon({ icon: Icon, cat, size = "md" }: { icon: LucideIcon; cat: CategoryId; size?: "sm" | "md" }) {
  return (
    <span
      className={cn(
        "hex flex shrink-0 items-center justify-center",
        size === "md" ? "h-12 w-12" : "h-9 w-9",
        hueStyles[cat].tile,
      )}
    >
      <Icon className={size === "md" ? "h-5 w-5" : "h-4 w-4"} strokeWidth={2} />
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden>
        <polygon points="20,2 35,11 35,29 20,38 5,29 5,11" fill="#fbbb1f" />
        <polygon points="20,10 28,14.6 28,25.4 20,30 12,25.4 12,14.6" fill="#1b1608" />
        <polygon points="20,15 24,17.3 24,22.7 20,25 16,22.7 16,17.3" fill="#fbbb1f" />
      </svg>
      <span className="font-display text-xl font-extrabold tracking-tight">Hivly</span>
    </span>
  );
}

export function SectionHeading({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-honey-700 dark:text-honey-300">{eyebrow}</p>
      <h2 className="font-display mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
      {children && <p className="mt-3 text-base leading-relaxed text-stone-600 dark:text-stone-400">{children}</p>}
    </div>
  );
}
