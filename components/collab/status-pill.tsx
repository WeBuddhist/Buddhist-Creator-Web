import type { ReactNode } from "react";
import {
  CheckCircleIcon,
  ClockIcon,
  MinusCircleIcon,
  WarningCircleIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export type PillTone = "waiting" | "good" | "bad" | "off";

const TONES: Record<PillTone, { Mark: Icon; tone: string; weight: "fill" | "bold" }> = {
  waiting: { Mark: ClockIcon, tone: "bg-status-submitted-bg text-status-submitted-text", weight: "bold" },
  good: { Mark: CheckCircleIcon, tone: "bg-status-accepted-bg text-status-accepted-text", weight: "fill" },
  bad: { Mark: WarningCircleIcon, tone: "bg-status-rejected-bg text-status-rejected-text", weight: "fill" },
  off: { Mark: MinusCircleIcon, tone: "bg-ink/7 text-muted-foreground", weight: "bold" },
};

/* Where a package or a request stands: the creator card page's pill. An
   icon and the word, so colour is not what says it. */
export function StatusPill({ tone, children, className }: { tone: PillTone; children: ReactNode; className?: string }) {
  const { Mark, tone: colours, weight } = TONES[tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-transparent py-0.5 ps-1.5 pe-2.5 text-[0.8125rem] leading-[1.4] font-medium whitespace-nowrap",
        colours,
        className,
      )}
    >
      <Mark aria-hidden weight={weight} className="size-3.5 shrink-0" />
      {children}
    </span>
  );
}
