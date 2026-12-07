import { ArrowDownIcon, ArrowUpIcon, CaretDownIcon, CaretUpIcon } from "@phosphor-icons/react/dist/ssr";
import { formatCount, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

/* What a week did to a creator, as the creator cards and the creator's
   own page show it. Up is green and down is red, and each has its sign
   and its words for a screen reader, so colour is never the only carrier.

   No "use client": the cards draw these in the browser and the
   creator's page on the server. */

/* The places a creator has gained or lost on a ranking since last week's
   reading: a filled triangle and the number, green for up and red for
   down. "New" for a first appearance, a dash for the same place, and
   nothing when last week has no place to compare with. */
export function RankMove({
  row,
  className,
}: {
  row: { climbed: number | null; fresh: boolean };
  /** Its size, where the default does not suit (a creator card). */
  className?: string;
}) {
  const small = cn("text-xs leading-[1.3] font-medium tabular-nums", className);
  if (row.fresh) {
    return (
      <span className={cn("text-[0.6875rem] leading-[1.3] font-semibold tracking-[0.08em] text-brand-cyan uppercase", className)}>
        New<span className="sr-only"> on the ranking this week</span>
      </span>
    );
  }
  if (row.climbed === null) return null;
  if (row.climbed === 0) {
    return (
      <span className={cn(small, "text-muted-foreground")}>
        <span aria-hidden>–</span>
        <span className="sr-only">Same place as last week</span>
      </span>
    );
  }
  const up = row.climbed > 0;
  const places = Math.abs(row.climbed);
  const Triangle = up ? CaretUpIcon : CaretDownIcon;
  return (
    <span
      className={cn(
        small,
        "inline-flex items-center gap-0.5",
        up ? "text-status-accepted-text" : "text-status-rejected-text",
      )}
    >
      <Triangle aria-hidden weight="fill" className="size-[1em]" />
      <span className="sr-only">{up ? "Up " : "Down "}</span>
      {places}
      <span className="sr-only"> {plural(places, "place", "places")} since last week</span>
    </span>
  );
}

/* How far a figure has moved since last week's reading: followers gained
   in green, lost in red, and the words "since last week" in the quiet
   ink, since a bare number beside a count does not say what it is. The
   arrow and the words for a screen reader say which way, so colour is
   never the only sign. */
export function Change({ gain, className }: { gain: number; className?: string }) {
  const up = gain > 0;
  const Arrow = up ? ArrowUpIcon : ArrowDownIcon;
  return (
    // Where the two do not fit on a line (a narrow card), the words go
    // under the number whole.
    <p
      className={cn(
        "flex flex-wrap items-center gap-x-1.5 font-medium tabular-nums",
        up ? "text-status-accepted-text" : "text-status-rejected-text",
        className,
      )}
    >
      <span className="inline-flex items-center gap-0.5 whitespace-nowrap">
        <Arrow aria-hidden weight="bold" className="size-[1em]" />
        <span className="sr-only">{up ? "Up " : "Down "}</span>
        {formatCount(Math.abs(gain))}
        <span className="sr-only"> followers</span>
      </span>
      <span className="font-normal whitespace-nowrap text-ink/75">since last week</span>
    </p>
  );
}
