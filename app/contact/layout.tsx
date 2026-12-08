import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Hivly — Bug Reports, Feedback & Partnerships",
  description:
    "Send a bug report, feature suggestion, or general message to Hivly.",
  alternates: {
    canonical: "https://hivly.live/contact/",
  },
  openGraph: {
    title: "Contact Hivly — Bug Reports, Feedback & Partnerships",
    description: "Send a bug report, feature suggestion, or general message to Hivly.",
    url: "https://hivly.live/contact/",
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
