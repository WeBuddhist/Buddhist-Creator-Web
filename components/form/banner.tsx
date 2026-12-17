import type { ReactNode } from "react";
import { CheckCircleIcon, ClockIcon, WarningCircleIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

/** What a banner is saying: something plain, that something is waiting, or
    how it was decided. */
export type BannerTone = "quiet" | "waiting" | "good" | "bad";

const icon = "mt-0.5 size-4 shrink-0";

const TONES: Record<BannerTone, { box: string; mark: ReactNode }> = {
  quiet: { box: "border-border bg-card text-muted-foreground", mark: null },
  waiting: {
    box: "border-brand-cyan/30 bg-brand-cyan/5 text-foreground",
    mark: <ClockIcon className={cn(icon, "text-brand-cyan")} weight="bold" aria-hidden />,
  },
  good: {
    box: "border-brand-forest/30 bg-brand-forest/5 text-foreground",
    mark: <CheckCircleIcon className={cn(icon, "text-brand-forest")} weight="fill" aria-hidden />,
  },
  bad: {
    box: "border-brand-maroon/30 bg-brand-maroon/5 text-foreground",
    mark: <WarningCircleIcon className={cn(icon, "text-brand-maroon")} weight="fill" aria-hidden />,
  },
};

/* The line above a form or a list that says where things stand now, and
   what pressing the button will do. */
export function Banner({ tone = "quiet", children }: { tone?: BannerTone; children: ReactNode }) {
  const { box, mark } = TONES[tone];
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-xl border px-4 py-3.5 text-sm leading-[1.5]", box)}>
      {mark}
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/* What somebody wrote to go with a decision, inside a banner. */
export function BannerNote({ good = false, children }: { good?: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        "mt-2 block whitespace-pre-line wrap-anywhere border-s-2 ps-3",
        good ? "border-brand-forest/40" : "border-brand-maroon/40",
      )}
    >
      {children}
    </span>
  );
}
