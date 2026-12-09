"use client";

import { useState } from "react";
import {
  ChartLineUpIcon,
  RocketLaunchIcon,
  SparkleIcon,
  StarIcon,
  UsersThreeIcon,
  type Icon,
} from "@phosphor-icons/react";
import { label } from "@/components/convention/section-heading";
import { TierCard } from "@/components/creator-card/tier-card";
import { CREATORS_DIRECTORY, WEEK_PICKS, type DeckCard, type PickGroup, type WeekPick } from "@/lib/creators";
import { cn } from "@/lib/utils";

/* Creator cards in a grid: two to a row on a phone, three from sm, four
   from lg. Each shows its front, and turns over to its back when it is
   clicked or tapped, and back again the same way; hovering does nothing.
   One card is turned at a time: turning another turns back the one
   turned before it.

   With `picks` the grid opens with the week's picks (WEEK_PICKS in
   lib/creators.ts), each kind under a heading as wide as its cards: the
   spotlight and the newest side by side, then two of each of the rest.
   That is four rows of two, and from md two full rows of four; three to
   a row would leave gaps, so the picks skip it. The cards after them, if
   any, stand under a heading of their own. */

const gaps = "gap-x-3 sm:gap-x-5 lg:gap-x-6";
const columns = cn("grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4", gaps);
const rows = "gap-y-3 sm:gap-y-5 lg:gap-y-6";
const heading = cn(label, "flex items-center gap-2 border-t border-ink/15 pt-3 text-brand-cyan");

/* The marks the directory's orders wear (components/creators/creator-filters.tsx),
   and a star for the spotlight. */
const PICK_ICON: Record<WeekPick, Icon> = {
  spotlight: StarIcon,
  followed: UsersThreeIcon,
  rising: RocketLaunchIcon,
  gainer: ChartLineUpIcon,
  newest: SparkleIcon,
};

export function CardDeck({
  cards,
  picks = [],
  ownId = null,
  className,
}: {
  cards: DeckCard[];
  picks?: PickGroup[];
  /** The card of the person looking, who is offered its form on it. */
  ownId?: string | null;
  className?: string;
}) {
  const [turnedId, setTurnedId] = useState<string | null>(null);
  const card = (shown: DeckCard) => (
    <li key={shown.id}>
      <TierCard
        card={shown}
        own={shown.id === ownId}
        turned={turnedId === shown.id}
        // A card turned back clears only its own turn, never a newer one.
        onTurn={(next) => setTurnedId((id) => (next ? shown.id : id === shown.id ? null : id))}
      />
    </li>
  );

  return (
    <div className={className}>
      {picks.length > 0 && (
        <div className={cn("grid grid-cols-2 gap-y-8 md:grid-cols-4 lg:gap-y-10", gaps)}>
          {picks.map(({ value, cards: group }) => {
            const Mark = PICK_ICON[value];
            return (
              <section
                key={value}
                aria-labelledby={`pick-${value}`}
                className={cn("grid grid-cols-subgrid content-start gap-y-3", group.length > 1 && "col-span-2")}
              >
                <h3 id={`pick-${value}`} className={cn(heading, "col-span-full")}>
                  <Mark aria-hidden weight="bold" className="size-4 shrink-0" />
                  {WEEK_PICKS.find((pick) => pick.value === value)!.title}
                </h3>
                <ul className="col-span-full grid grid-cols-subgrid">{group.map(card)}</ul>
              </section>
            );
          })}
        </div>
      )}
      {cards.length > 0 && (
        <>
          {picks.length > 0 && <h3 className={cn(heading, "mt-10 mb-3 lg:mt-12")}>{CREATORS_DIRECTORY.rest}</h3>}
          <ul className={cn(columns, rows)}>{cards.map(card)}</ul>
        </>
      )}
    </div>
  );
}
