"use client";

import { useEffect, useState } from "react";

export function TopScrollBar() {
  const [pct, setPct] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
      setVisible(max > 20);
      setPct(max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    update();
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <style>{`
        html, body { scrollbar-width: none; -ms-overflow-style: none; }
        html::-webkit-scrollbar, body::-webkit-scrollbar { display: none; width: 0; height: 0; }
      `}</style>
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          height: "3px",
          zIndex: 99998,
          pointerEvents: "none",
          background: "rgba(255,255,255,0.06)",
          opacity: visible ? 1 : 0,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${pct.toFixed(2)}%`,
            background: "linear-gradient(90deg,#f59e0b,#fbbf24,#fde68a)",
            boxShadow: "0 0 10px rgba(245,158,11,0.55)",
            transition: "width 80ms linear",
            borderRadius: "0 2px 2px 0",
          }}
        />
      </div>
    </>
  );
}
