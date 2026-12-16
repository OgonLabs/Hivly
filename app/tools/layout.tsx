import { ALL_TOOLS } from "@/lib/catalog";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: `All ${ALL_TOOLS.length}+ Free Browser Tools Directory · Hivly`,
  description:
    `Browse and filter all ${ALL_TOOLS.length}+ private, client-side tools across 36 Hivly workspaces. PDF, image, video, audio, dev, recovery, calculators, and more.`,
  alternates: {
    canonical: "https://hivly.live/tools/",
  },
  openGraph: {
    title: `All ${ALL_TOOLS.length}+ Free Browser Tools Directory · Hivly`,
    description:
      `Browse and filter all ${ALL_TOOLS.length}+ private, client-side tools across 36 Hivly workspaces.`,
    url: "https://hivly.live/tools/",
  },
};

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
