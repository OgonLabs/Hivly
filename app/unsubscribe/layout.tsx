import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Unsubscribe · Hivly",
  description: "Manage or unsubscribe from Hivly follow-up notifications.",
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
  alternates: {
    canonical: "https://hivly.live/unsubscribe/",
  },
};

export default function UnsubscribeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
