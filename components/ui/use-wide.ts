import { useSyncExternalStore } from "react";

/* Whether the screen is wide enough for a drawer from its side, 48rem,
   Tailwind's md. Below that a drawer comes from the foot of the screen,
   where the thumb is (components/ui/drawer.tsx). */
const WIDE = "(min-width: 48rem)";

function onWidthChange(change: () => void) {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
}

export const useWide = () =>
  useSyncExternalStore(onWidthChange, () => window.matchMedia(WIDE).matches, () => true);
