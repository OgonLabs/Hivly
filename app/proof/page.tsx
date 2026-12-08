import React from "react";
import Link from "next/link";
import { Proof as ProofComponent } from "@/components/Proof";
import { ShieldCheck, CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "Privacy You Can Verify: Proof Nothing Is Uploaded · Hivly",
  description:
    "Step-by-step instructions and live interactive proof that files processed on Hivly never leave your browser.",
  alternates: {
    canonical: "https://hivly.live/proof/",
  },
  openGraph: {
    title: "Privacy You Can Verify: Proof Nothing Is Uploaded · Hivly",
    url: "https://hivly.live/proof/",
  },
};

export default function ProofPage() {
  return (
    <div>
      <div className="mx-auto max-w-4xl px-5 pt-12 text-center">
        <span className="rise inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5" /> No Trust Required · Cryptographic Proof
        </span>
        <h1 className="font-display mt-4 text-4xl font-extrabold tracking-tight text-ink sm:text-5xl dark:text-white">
          Privacy You Can Verify
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base text-stone-600 dark:text-stone-300">
          Every file site claims it is private. Words are cheap. Here is how you can prove in 30 seconds that nothing leaves your computer.
        </p>
      </div>

      {/* Interactive Hasher */}
      <ProofComponent />

      {/* Step-by-Step Instructions */}
      <div className="mx-auto max-w-4xl px-5 pb-20 pt-8">
        <div className="rounded-3xl border border-stone-200 bg-white p-8 shadow-xl shadow-honey-600/5 sm:p-12 dark:border-white/10 dark:bg-stone-900/60">
          <h2 className="font-display text-2xl font-bold text-ink dark:text-white">
            Check Us Yourself in 30 Seconds
          </h2>
          <p className="mt-2 text-sm text-stone-600 dark:text-stone-400">
            Use the developer tools that ship natively inside every browser (Chrome, Edge, Firefox, Safari).
          </p>

          <ol className="mt-8 space-y-6">
            {[
              {
                step: "1",
                title: "Open any tool on Hivly",
                desc: "Navigate to any tool (for example, the image compressor, video trimmer, or PDF merger).",
              },
              {
                step: "2",
                title: "Open your browser's Developer Tools",
                desc: "Press F12 (or right-click anywhere on the page and select 'Inspect'). Click on the 'Network' tab.",
              },
              {
                step: "3",
                title: "Clear the network request log",
                desc: "Click the small 'Clear' (🚫) icon to empty the request log so you start with a clean slate.",
              },
              {
                step: "4",
                title: "Drop a file and process it",
                desc: "Select or drop your file. Watch the Network tab closely. You will see zero outbound POST, PUT, or file payloads.",
              },
              {
                step: "5",
                title: "Disconnect your Wi-Fi (Optional)",
                desc: "Turn off your Wi-Fi or enable Airplane Mode. The tool will continue processing your files seamlessly offline.",
              },
            ].map((s) => (
              <li key={s.step} className="flex items-start gap-4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-honey-400 font-display text-sm font-bold text-ink">
                  {s.step}
                </span>
                <div>
                  <h3 className="font-display text-base font-bold text-ink dark:text-white">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{s.desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
