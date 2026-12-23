"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { framedCard, framedCardInner, label as eyebrow } from "@/components/convention/section-heading";
import { CardPhoto } from "@/components/creator-card/card-photo";
import { SOCIAL_ICON } from "@/components/creator-card/social-icons";
import { field } from "@/components/form/fields";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CARD_FIND, CARD_SOCIALS, FIND_MAX, FIND_MIN } from "@/lib/creator-card";
import { claimHref } from "@/lib/creators";
import { loginUrl } from "@/lib/login-url";
import { sessionEnded } from "@/lib/session-ended";
import { cn } from "@/lib/utils";
import { findCardsAction, type FindResult } from "./actions";
import type { FoundCard } from "./found-cards";

/* Asked before a creator makes a card: is there one already? Our team
   makes cards for creators it knows, and most who made a card of their own
   never knew theirs was there. It shows the cards nobody owns with the name
   on their account ("Is this you?"), and searches the rest by a name or a
   channel link. Each card found leads to its claim. Under it, the way on to
   a new card (`notHere`), since most will not find one.

   The search is a React Query mutation around a server action, which reads
   only cards nobody owns, and only what the directory shows of them. */
export function FindYourCard({
  suggested,
  notHere,
  className,
}: {
  /** Cards nobody owns with the name on the visitor's account. */
  suggested: FoundCard[];
  /** What to do if the card is not here: where the way to a new one is. */
  notHere: React.ReactNode;
  className?: string;
}) {
  const pathname = usePathname();
  const [query, setQuery] = React.useState("");
  const [tooShort, setTooShort] = React.useState(false);
  const search = useMutation({
    mutationFn: async (asked: string): Promise<FindResult & { asked: string }> => {
      try {
        return { ...(await findCardsAction(asked)), asked };
      } catch (error) {
        if (await sessionEnded()) return { ok: false, reason: "signed-out", asked };
        throw error;
      }
    },
  });
  const result = search.data;
  // Cards already suggested are not listed twice.
  const found = result?.ok ? result.cards.filter((card) => !suggested.some(({ id }) => id === card.id)) : [];
  const shownCount = result?.ok ? result.cards.length : 0;

  const status = tooShort
    ? CARD_FIND.tooShort
    : search.isPending
      ? CARD_FIND.searching
      : search.isError
        ? CARD_FIND.failed
        : result && !result.ok
          ? result.reason === "signed-out"
            ? null
            : CARD_FIND.failed
          : result
            ? shownCount > 0
              ? CARD_FIND.found(shownCount)
              : CARD_FIND.none(result.asked)
            : null;

  return (
    <section aria-labelledby="find-card-title" className={cn(framedCard, className)}>
      <div className={cn(framedCardInner, "px-5 py-6 sm:px-6")}>
        <h2 id="find-card-title" className="text-balance font-display text-2xl leading-[1.15] text-foreground">
          {CARD_FIND.title}
        </h2>
        <p className="mt-2 max-w-[60ch] text-pretty text-[0.9375rem] leading-[1.55] text-muted-foreground">
          {CARD_FIND.intro}
        </p>

        {suggested.length > 0 && (
          <div className="mt-5">
            <p className={cn(eyebrow, "text-brand-cyan")}>{CARD_FIND.suggested}</p>
            <FoundList cards={suggested} className="mt-2" />
          </div>
        )}

        <form
          role="search"
          aria-label={CARD_FIND.title}
          className="mt-5 flex flex-col gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const asked = query.trim();
            if (asked.length < FIND_MIN) {
              setTooShort(true);
              return;
            }
            setTooShort(false);
            if (!search.isPending) search.mutate(asked);
          }}
        >
          <Label htmlFor="find-card">{CARD_FIND.searchLabel}</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="find-card"
              type="search"
              name="q"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setTooShort(false);
              }}
              maxLength={FIND_MAX}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="search"
              placeholder={CARD_FIND.searchPlaceholder}
              aria-describedby="find-card-status"
              className={cn(field, "min-w-0 flex-1 bg-card")}
            />
            <Button
              type="submit"
              size="pill"
              variant="outline"
              disabled={search.isPending}
              className="h-11 shrink-0 has-data-[icon=inline-start]:ps-4"
            >
              <MagnifyingGlassIcon data-icon="inline-start" weight="bold" />
              {search.isPending ? CARD_FIND.searching : CARD_FIND.search}
            </Button>
          </div>
          {/* Always mounted, so what the search found is read out. */}
          <p id="find-card-status" role="status" aria-live="polite" className="text-sm leading-[1.5] text-muted-foreground empty:hidden">
            {status}
            {result && !result.ok && result.reason === "signed-out" && (
              <>
                {CARD_FIND.signedOut.text}{" "}
                <a
                  href={loginUrl(pathname)}
                  className="font-medium text-brand-cyan underline decoration-current/35 underline-offset-4 hover:decoration-current"
                >
                  {CARD_FIND.signedOut.action}
                </a>
              </>
            )}
          </p>
        </form>

        {found.length > 0 && <FoundList cards={found} className="mt-3" />}

        <div className="mt-5 border-t border-border pt-4 text-[0.9375rem] leading-[1.5] text-muted-foreground">
          {notHere}
        </div>
      </div>
    </section>
  );
}

/* The cards found, one to a row: the photo, the name, the country and the
   places it links to, and the way to claim it. */
function FoundList({ cards, className }: { cards: FoundCard[]; className?: string }) {
  return (
    <ul className={cn("flex flex-col divide-y divide-border rounded-xl border border-border", className)}>
      {cards.map((card) => (
        <li key={card.id} className="flex flex-wrap items-center gap-x-3 gap-y-3 px-3.5 py-3">
          <CardPhoto src={card.photoUrl} size="row" name={card.displayName} />
          <div className="min-w-0 flex-1 basis-40">
            <p className="font-medium leading-[1.3] text-foreground wrap-anywhere">
              <bdi>{card.displayName}</bdi>
            </p>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-[1.4] text-muted-foreground">
              {card.country && <span>{card.country}</span>}
              {card.places.length > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  {card.places.map((place) => {
                    const PlaceIcon = SOCIAL_ICON[place];
                    const site = CARD_SOCIALS.find(({ value }) => value === place)!.label;
                    return <PlaceIcon key={place} aria-label={site} role="img" className="size-4" />;
                  })}
                </span>
              )}
            </p>
          </div>
          <Button
            size="pill"
            nativeButton={false}
            // Behind a sign-in already, but nothing to fetch ahead: most are not pressed.
            render={<Link href={claimHref(card.id)} prefetch={false} />}
            className="h-10 w-full shrink-0 px-4 text-sm sm:w-auto"
          >
            {CARD_FIND.claim}
            <span className="sr-only">: {card.displayName}</span>
          </Button>
        </li>
      ))}
    </ul>
  );
}
