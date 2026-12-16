import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Search, ShieldCheck } from "lucide-react";
import {  workspaces, getWorkspaceBySlug, getToolsByWorkspace, type Workspace , ALL_TOOLS } from "@/lib/catalog";
import { HexIcon, hueStyles } from "@/components/ui";
import { cn } from "@/lib/cn";

export async function generateStaticParams() {
  // Exclude 'tools' because it is handled by app/tools/page.tsx
  return workspaces
    .filter((w) => w.slug !== "tools")
    .map((w) => ({
      category: w.slug,
    }));
}

export async function generateMetadata({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const ws = getWorkspaceBySlug(category);
  if (!ws) return { title: "Workspace Not Found — Hivly" };

  const url = `https://hivly.live/${category}/`;
  const title = `${ws.name} — Free & Private Browser Tools · Hivly`;
  const description = `${ws.desc} All ${ws.tools} tools run 100% locally in your web browser. Zero uploads.`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "Hivly",
      type: "website",
      images: [
        {
          url: "https://hivly.live/icon-512.png",
          width: 512,
          height: 512,
          alt: `${ws.name} · Hivly`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["https://hivly.live/icon-512.png"],
    },
  };
}

export default async function WorkspacePage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  const ws = getWorkspaceBySlug(category);

  if (!ws) {
    notFound();
  }

  const tools = getToolsByWorkspace(category);

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      {/* Breadcrumbs */}
      <nav className="mb-6 flex items-center gap-2 text-xs text-stone-500">
        <Link href="/" className="hover:text-ink dark:hover:text-white transition">
          Home
        </Link>
        <span>/</span>
        <Link href="/#tools" className="hover:text-ink dark:hover:text-white transition">
          Workspaces
        </Link>
        <span>/</span>
        <span className="font-semibold text-ink dark:text-white">{ws.name}</span>
      </nav>

      {/* Workspace Hero */}
      <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-xl shadow-honey-600/5 dark:border-white/10 dark:bg-stone-900/60 sm:p-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <HexIcon iconName={ws.icon} cat={ws.cat} size="lg" />
            <div>
              <span className={cn("text-xs font-bold uppercase tracking-wider", hueStyles[ws.cat]?.text || "text-honey-700")}>
                {ws.cat} · {tools.length} Tools
              </span>
              <h1 className="font-display mt-1 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl dark:text-white">
                {ws.name}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600 sm:text-base dark:text-stone-300">
                {ws.desc}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-2xl border border-emerald-500/20 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400">
            <ShieldCheck className="h-4 w-4" /> 100% In-Browser
          </div>
        </div>
      </div>

      {/* Tools Section Header */}
      <div className="mt-12 flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink dark:text-white">
            Available Tools
          </h2>
          <p className="mt-1 text-xs text-stone-500">
            Select any tool below to launch it directly in your browser.
          </p>
        </div>
        <Link
          href="/tools/"
          className="text-xs font-semibold text-honey-600 hover:text-honey-700 dark:text-honey-400 hover:underline"
        >
          View all {ALL_TOOLS.length}+ tools →
        </Link>
      </div>

      {/* Tools Grid */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {tools.map((t) => (
          <article key={t.url} className="flex">
            <a
              href={t.url}
              className="group flex w-full flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 transition duration-150 hover:-translate-y-1 hover:border-honey-400 hover:shadow-lg dark:border-white/10 dark:bg-stone-900/60 dark:hover:border-honey-400/50"
            >
              <div>
                <div className="flex items-start justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-honey-700 dark:text-honey-400">
                    {category}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-stone-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink dark:group-hover:text-white" />
                </div>
                <h3 className="font-display mt-2 text-base font-bold text-ink transition group-hover:text-honey-600 dark:text-white dark:group-hover:text-honey-300">
                  {t.label}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-stone-600 line-clamp-3 dark:text-stone-400">
                  {t.kw}
                </p>
              </div>

              <div className="mt-4 border-t border-stone-100 pt-3 text-[11px] font-mono text-stone-400 dark:border-white/5">
                {t.url}
              </div>
            </a>
          </article>
        ))}
      </div>

      {/* Return Navigation */}
      <div className="mt-16 flex justify-center">
        <Link
          href="/#tools"
          className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-6 py-3 text-sm font-semibold text-stone-700 transition hover:border-honey-400 hover:text-ink dark:border-white/10 dark:bg-stone-900 dark:text-stone-300 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to All Workspaces
        </Link>
      </div>
    </div>
  );
}
