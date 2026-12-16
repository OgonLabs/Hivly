import { ALL_TOOLS } from "@/lib/catalog";
import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SearchProvider } from "@/components/SearchContext";
import { TopScrollBar } from "@/components/TopScrollBar";

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf7ec" },
    { media: "(prefers-color-scheme: dark)", color: "#120f08" },
  ],
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Hivly — A hive of small, sharp tools",
  description:
    `${ALL_TOOLS.length}+ free, private tools across 36 workspaces. Images, PDFs, code, color, calculators, video reels and more. Everything runs 100% in your browser.`,
  metadataBase: new URL("https://hivly.live"),
  keywords: [
    "utilities",
    "browser-tools",
    "privacy-first",
    "image compressor",
    "pdf tools",
    "developer tools",
    "calculators",
    "lyric video generator",
  ],
  openGraph: {
    title: "Hivly — A hive of small, sharp tools",
    description:
      `${ALL_TOOLS.length}+ free, private tools across 36 workspaces. 100% client-side, zero files uploaded.`,
    url: "https://hivly.live",
    siteName: "Hivly",
    type: "website",
    images: [
      {
        url: "https://hivly.live/og-image.png",
        width: 1200,
        height: 630,
        alt: `Hivly — ${ALL_TOOLS.length}+ Free In-Browser Tools`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hivly — A hive of small, sharp tools",
    description:
      `${ALL_TOOLS.length}+ free, private tools across 36 workspaces. 100% client-side, zero files uploaded.`,
    images: ["https://hivly.live/og-image.png"],
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&family=Inter:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
        <link rel="manifest" href="/manifest.webmanifest" />
        <link
          rel="search"
          type="application/opensearchdescription+xml"
          title="Hivly Tools"
          href="https://hivly.live/opensearch.xml"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebSite",
                  "@id": "https://hivly.live/#website",
                  url: "https://hivly.live/",
                  name: "Hivly",
                  description:
                    `${ALL_TOOLS.length}+ free, private in-browser tools across 36 workspaces. 100% client-side, zero files uploaded.`,
                  potentialAction: {
                    "@type": "SearchAction",
                    target: {
                      "@type": "EntryPoint",
                      urlTemplate: "https://hivly.live/tools/?q={search_term_string}",
                    },
                    "query-input": "required name=search_term_string",
                  },
                },
                {
                  "@type": "Organization",
                  "@id": "https://hivly.live/#organization",
                  name: "Hivly",
                  url: "https://hivly.live/",
                  logo: "https://hivly.live/icon-512.png",
                },
              ],
            }),
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("hivly:theme");if(t!=="light"){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-screen bg-comb text-ink antialiased transition-colors duration-200 dark:bg-night dark:text-stone-100">
        <TopScrollBar />
        <SearchProvider>
          <div className="flex min-h-screen flex-col overflow-x-clip">
            <Header />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
        </SearchProvider>
        <script src="/js/pwa-install.js" defer />
      </body>
    </html>
  );
}
