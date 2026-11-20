import { useCallback, useEffect, useState } from "react";

export function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  }, [key, value]);
  return [value, setValue] as const;
}

export function useTheme() {
  const [dark, setDark] = useState(() => {
    try {
      const saved = localStorage.getItem("hivly:theme");
      if (saved) return saved === "dark";
    } catch {}
    return true; // Default to dark mode
  });
  const toggle = useCallback(() => {
    setDark((d) => {
      const next = !d;
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem("hivly:theme", next ? "dark" : "light");
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);
  return { dark, toggle };
}

export function usePins() {
  const [pins, setPins] = useLocalStorage<string[]>("hivly:pins", []);
  const toggle = useCallback(
    (name: string) => setPins((p) => (p.includes(name) ? p.filter((n) => n !== name) : [...p, name])),
    [setPins],
  );
  return { pins, toggle };
}
