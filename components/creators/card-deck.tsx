"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRightIcon, XIcon } from "@phosphor-icons/react";
import { CardStand, TierCard, TierCardFace, faceLabel } from "@/components/creator-card/tier-card";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { CREATOR_CARD, creatorHref, type DeckCard } from "@/lib/creators";
import { cn } from "@/lib/utils";

/* Creator cards in a grid: two to a row on a phone, three from sm, four
   from lg. Each shows its front. A press opens the card, larger: a sheet
   from the foot of a phone's screen, a dialog in the middle of a wider
   one, with the page dimmed behind. There it turns over to its back, and
   it has a link to its own page.

   With `featured` the first card is the day's spotlight, set large: across
   a phone's two columns, and two columns by two rows from sm, so the
   cards beside it are the week's rising stars. */
export function CardDeck({
  cards,
  ownId = null,
  featured = false,
  className,
}: {
  cards: DeckCard[];
  /** The card of the person looking, who is offered its form on it. */
  ownId?: string | null;
  featured?: boolean;
  className?: string;
}) {
  const [opened, setOpened] = useState<DeckCard | null>(null);
  // Kept while the dialog closes, so it does not empty as it fades.
  const [shown, setShown] = useState<DeckCard | null>(null);
  if (opened && opened !== shown) setShown(opened);

  return (
    <>
      <ul className={cn("grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6", className)}>
        {cards.map((card, index) => (
          <li
            key={card.id}
            className={cn(featured && index === 0 && "col-span-2 mx-auto w-full max-w-[22rem] sm:row-span-2 sm:max-w-none")}
          >
            <CardTile card={card} onOpen={() => setOpened(card)} />
          </li>
        ))}
      </ul>

      <Dialog open={opened !== null} onOpenChange={(open) => !open && setOpened(null)}>
        <DialogContent
          className={cn(
            "max-w-[25rem] bg-paper p-5",
            // A phone: a sheet from the foot of the screen.
            "max-sm:top-auto max-sm:bottom-0 max-sm:w-full max-sm:max-w-none max-sm:translate-y-0 max-sm:rounded-b-none max-sm:pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]",
          )}
        >
          {shown && (
            <>
              <DialogTitle className="sr-only">{shown.displayName}</DialogTitle>
              <TierCard
                key={shown.id}
                card={shown}
                own={shown.id === ownId}
                className="mx-auto w-full max-w-[22.5rem]"
              />
              <div className="mt-4 flex items-center justify-between gap-3">
                <Link
                  href={creatorHref(shown.id)}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-brand-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  {CREATOR_CARD.open}
                  <ArrowRightIcon aria-hidden weight="bold" className="size-3.5" />
                </Link>
                <DialogClose
                  aria-label={CREATOR_CARD.close}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-full text-foreground hover:bg-paper-deep focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <XIcon aria-hidden weight="bold" className="size-5" />
                </DialogClose>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** A card in the grid: its front, which opens it. */
function CardTile({ card, onOpen }: { card: DeckCard; onOpen: () => void }) {
  return (
    <CardStand tier={card.tier}>
      <button
        type="button"
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-label={faceLabel(card)}
        className="block aspect-[5/7] w-full cursor-pointer rounded-[6.25cqw] text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <TierCardFace card={card} />
      </button>
    </CardStand>
  );
}
