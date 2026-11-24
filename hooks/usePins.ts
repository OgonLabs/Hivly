import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";

export function usePins() {
  const [pins, setPins] = useLocalStorage<string[]>("hivly:pins", []);

  const toggle = useCallback(
    (name: string) =>
      setPins((p) => (p.includes(name) ? p.filter((n) => n !== name) : [...p, name])),
    [setPins],
  );

  return { pins, toggle };
}
