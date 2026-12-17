import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";

export const adminLink =
  "inline-flex max-w-full items-baseline gap-1 rounded-sm text-foreground underline decoration-foreground/20 underline-offset-4 hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/* A link somebody gave us, spelled out in full and opened in a tab of its
   own: the reviewer is here to check where it goes. */
export function OutsideLink({ href, className }: { href: string; className?: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={cn(adminLink, className)}>
      <span className="min-w-0 wrap-anywhere">{href}</span>
      <ArrowUpRightIcon aria-hidden weight="bold" className="size-3 shrink-0 self-center text-muted-foreground" />
      <span className="sr-only">(opens in new tab)</span>
    </a>
  );
}
