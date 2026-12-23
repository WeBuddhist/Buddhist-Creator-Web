"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
} from "react";
import Link from "next/link";
import { ArrowClockwiseIcon, CheckCircleIcon, CoffeeIcon, ExportIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { label } from "@/components/convention/section-heading";
import { CardPhoto } from "@/components/creator-card/card-photo";
import { CardSeal } from "@/components/creator-card/card-seal";
import { ShareCard } from "@/components/creator-card/share-card";
import { SOCIAL_ICON } from "@/components/creator-card/social-icons";
import { Flag } from "@/components/creators/flag";
import { Change, RankMove } from "@/components/creators/movement";
import { CARD_EDIT_PATH } from "@/lib/creator-card";
import { cardStyle } from "@/lib/card-patterns";
import { TIER_LOOK, badgeLabel, nameSize, rankSize, tierLabel, type Tier } from "@/lib/creator-tiers";
import { CREATOR_CARD, claimHref, creatorPackagesHref, type DeckCard } from "@/lib/creators";
import { formatCompact, formatCount, formatFigure } from "@/lib/format";
import { cn } from "@/lib/utils";
import logoMark from "@/assets/logo-mark-white.png";

/* The creator card: one for every creator, the shape of a trading card
   (5:7), dressed as the leaderboard's first three places were. On the
   front the tier's metal (lib/creator-tiers.ts) crowns the head of the
   card, carrying its own pattern (a lotus on gold, clouds on silver, the
   endless knot's weave on bronze); the photo stands in it with our seal on
   its edge, and the place among the most followed is raised out of the
   metal, with how far it moved since last week. Under it, on the metal's
   engraved satin with our lion pressed into it, are who, the figure and
   the channels it was read from. White, the tier of every creator under
   5,000 followers, is a pale cyan sky of clouds instead. The
   back is our cloth, brand cyan with the same clouds, with the lion in the
   middle: who the card is, where to find them, and what to do with it.

   Every length is in the card's own em, a twentieth of its width, so one
   card is drawn alike at 150 pixels in a phone's directory and at 360
   opened. The surfaces are CSS (`card-surface`, `card-engraving`,
   `card-keyline` and `card-back` in app/globals.css), the patterns SVG
   (lib/card-patterns.ts); the tier's colours and patterns reach them as
   custom properties (cardStyle).

   - TierCardFace: the front alone, drawn by TierCard.
   - TierCard: the card that turns. A click or a tap on the front turns it
     in 0.6 seconds; one on the back, or the back's own button, turns it
     back. A pointer resting on it does not turn it. In the directory's
     grid (components/creators/card-deck.tsx) one card is turned at a
     time. Each side is a real face, never the other mirrored: each hides
     its own back, and they stand a hair apart, so whichever faces you is
     in front. The side turned away is inert at once and invisible once
     the turn is over. With reduced motion the turn is a fade.

   With a mouse the card leans toward the pointer, and the seal's foil
   catches the light; reduced motion keeps it still. */

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** A side of the card: its shape, and the em every length on it is in. */
const cardSide = "relative flex size-full flex-col overflow-hidden rounded-[1.25em] text-center text-[length:5cqw]";

/** How each tier's seal was stuck on, in degrees from straight. */
const SEAL_TURN: Record<Tier, number> = { gold: -14, silver: 0, bronze: 12, white: -6 };

/* The first time a browser shows a card after its creator moved up a
   tier this week, the old tier's rim fades into the new one. Each browser
   sees it once (kept in localStorage); with reduced motion, not at all. */
const seenKey = (card: DeckCard) => `promoted:${card.id}:${card.tier}`;
const noStore = () => () => {};
function seen(key: string) {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return true;
  }
}

function Promotion({ card }: { card: DeckCard }) {
  const key = seenKey(card);
  const known = useSyncExternalStore(noStore, () => seen(key), () => true);
  const [done, setDone] = useState(false);
  if (!card.promotedFrom || known || done) return null;
  return (
    <div
      aria-hidden
      onAnimationEnd={() => {
        try {
          localStorage.setItem(key, "1");
        } catch {}
        setDone(true);
      }}
      style={{ boxShadow: `inset 0 0 0 0.4375em ${TIER_LOOK[card.promotedFrom].rim}` }}
      className="absolute inset-0 animate-promote rounded-[inherit] motion-reduce:hidden"
    />
  );
}

/** The front of a card. Draws only: what presses it is its parent's. */
export function TierCardFace({ card, className }: { card: DeckCard; className?: string }) {
  const plain = card.tier === "white";
  const place = card.rank === null ? null : formatCount(card.rank);
  const counted = card.channels.filter((channel) => channel.followers);
  // Over the name: a promotion this week, and the week's badge.
  const news = [
    card.promotedFrom && CREATOR_CARD.promoted(tierLabel(card.tier)),
    card.badges[0] && badgeLabel(card.badges[0]),
  ].filter(Boolean);
  const small = cn(label, "text-[length:max(8px,0.6875em)]");

  return (
    <div data-card className={cn(cardSide, "px-[1.25em] pt-[1.25em] pb-[1.5em] text-ink", className)}>
      <div aria-hidden data-plain={plain || undefined} className="card-surface absolute inset-0 rounded-[inherit]" />
      <div aria-hidden data-plain={plain || undefined} className="card-engraving absolute inset-0" />
      {/* Our lion, pressed into the middle of the satin as a watermark is
          into a page: a wash of the metal, lit on its upper edge and shaded
          on its lower. The white card's lion is on its seal instead. */}
      {!plain && (
        <div
          aria-hidden
          className="absolute top-[12.06em] left-[3.4em] h-[12.2em] w-[13.2em] [filter:drop-shadow(-0.04em_-0.06em_0_white)_drop-shadow(0.04em_0.06em_0_rgb(0_0_0/0.45))]"
        >
          <div
            className="size-full bg-(--metal-mid) opacity-[0.13]"
            style={{ mask: `url(${logoMark.src}) center / contain no-repeat` }}
          />
        </div>
      )}
      <div aria-hidden className="card-keyline absolute inset-[0.75em]" />
      <Promotion card={card} />

      {/* The head: the tier, the place and its move; the flag; the photo. */}
      <div className="relative flex justify-center pt-[1em]">
        <div className="absolute top-0 left-[0.375em] flex flex-col items-start text-left">
          <p className={cn(small, "text-ink/75")}>{tierLabel(card.tier)}</p>
          {place && (
            <p
              className={cn("mt-[0.25em] font-display leading-[0.8] tabular-nums", plain ? "text-brand-cyan" : "card-numeral")}
              style={{ fontSize: `${rankSize(place)}em` }}
            >
              <span className="sr-only">Rank </span>
              {place}
            </p>
          )}
          {/* On a chip of white, as the channels at the foot are: on the
              metal's pattern a coloured figure this small is lost. */}
          <RankMove
            row={card}
            className="mt-[0.375em] rounded-full bg-white/85 px-[0.4em] text-[length:max(9px,0.75em)] leading-[1.4]"
          />
        </div>
        {card.countryCode && (
          <Flag code={card.countryCode} className="absolute top-[0.375em] right-[0.375em] h-[1.25em] w-[1.875em]" />
        )}
        <div className="relative rounded-full">
          <CardPhoto
            src={card.photoUrl}
            size="face"
            name={card.displayName}
            className={plain ? "border-[0.25em] border-brand-cyan" : undefined}
          />
          <CardSeal className="right-[0.25em] -bottom-[0.5em] size-[2.25em]" turn={SEAL_TURN[card.tier]} />
        </div>
      </div>

      <div className="relative mt-[1em] min-w-0">
        {news.length > 0 && (
          <p className={cn(small, "mb-[0.375em]", plain ? "text-brand-cyan" : "text-ink/80")}>{news.join(" · ")}</p>
        )}
        <p
          className="text-balance wrap-anywhere font-display leading-[1.2]"
          style={{ fontSize: `max(11px, ${nameSize(card.displayName)}em)` }}
        >
          <bdi>{card.displayName}</bdi>
        </p>
        {card.country && (
          <p className="mt-[0.25em] text-[length:max(9px,0.875em)] leading-[1.4] text-ink/75">{card.country}</p>
        )}
      </div>

      {card.followers > 0 && (
        <div className="relative mt-[1em]">
          <p className="font-display text-[2.375em] leading-none tabular-nums">{formatFigure(card.followers)}</p>
          <p className={cn(small, "mt-[0.5em] text-ink/75 tabular-nums")}>
            {formatCount(card.followers)} {CREATOR_CARD.followers}
          </p>
          {card.gain !== null && card.gain > 0 && (
            <Change gain={card.gain} className="mt-[0.375em] justify-center text-[length:max(9px,0.8125em)]" />
          )}
        </div>
      )}

      {counted.length > 0 && (
        // From 12rem, where there is room.
        <ul className="relative mt-auto hidden flex-wrap justify-center gap-[0.375em] px-[1.75em] pt-[1em] @min-[12rem]:flex">
          {counted.map(({ place: where, label: site, followers }) => {
            const PlaceIcon = SOCIAL_ICON[where];
            return (
              <li
                key={where}
                className="inline-flex h-[2em] items-center gap-[0.375em] rounded-full border border-ink/15 bg-white/60 px-[0.625em] text-[0.8125em] font-medium tabular-nums"
              >
                <PlaceIcon aria-label={site} className="size-[1.25em]" />
                {formatCompact(followers ?? 0)}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** What a reader hears for the front: who, the tier and place, the figure,
    the badge, and whether the card can still be claimed (the claim is on
    the back, where a reader would not know to look). */
export function faceLabel(card: DeckCard) {
  return [
    card.displayName,
    `${tierLabel(card.tier)} card`,
    card.rank !== null && `ranked ${formatCount(card.rank)}`,
    `${formatCount(card.followers)} followers`,
    card.badges[0] && badgeLabel(card.badges[0]),
    !card.claimed && CREATOR_CARD.unclaimed,
  ]
    .filter(Boolean)
    .join(", ");
}

/* The pointer's lean: the card turns a few degrees toward it. Written
   straight onto the element, so a frame of movement is not a render. */
const STILL = "(prefers-reduced-motion: reduce)";
function useTilt() {
  const ref = useRef<HTMLDivElement>(null);
  return {
    ref,
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      const element = ref.current;
      if (!element || event.pointerType !== "mouse" || window.matchMedia(STILL).matches) return;
      const box = element.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      element.style.setProperty("--tilt-x", `${(-y * 10).toFixed(2)}deg`);
      element.style.setProperty("--tilt-y", `${(x * 12).toFixed(2)}deg`);
    },
    onPointerLeave() {
      for (const name of ["--tilt-x", "--tilt-y"]) ref.current?.style.removeProperty(name);
    },
  };
}

/** Where a card stands: its tier's colours, the width it is measured in,
    and the pointer's lean. */
export function CardStand({ tier, className, children }: { tier: Tier; className?: string; children: ReactNode }) {
  const tilt = useTilt();
  return (
    <div className={cn("@container [perspective:1400px]", className)} style={cardStyle(tier)}>
      <div
        {...tilt}
        className="[transform:rotateX(var(--tilt-x,0deg))_rotateY(var(--tilt-y,0deg))] transition-transform duration-200 ease-out"
      >
        {children}
      </div>
    </div>
  );
}

/* A side of the turning card. Both sides are drawn while it turns, each
   hiding its own back (Safari's spelling too), and each stands 1px out
   from the middle toward its own face. So the side facing you is always
   2px in front of the other, and the browser never has to choose between
   two sides at the same depth: Firefox, choosing, flickered between
   them. The turn has no perspective of its own, so the 1px is never seen.

   Hiding the side turned away half way through, at a set time, is what
   used to keep the sides apart. The turn runs apart from the page's
   timers, in Firefox and Safari, so the swap came a frame early or late:
   the card blinked out, or showed its front mirrored. Now the side turned
   away goes invisible only once the turn is over, and is inert from its
   start, so nothing on it is reached. With reduced motion the sides fade
   instead, and nothing is in 3D. */
const side = cn(
  "absolute inset-0 [-webkit-backface-visibility:hidden] [backface-visibility:hidden] transition-[opacity,visibility]",
  "motion-safe:duration-0 motion-reduce:[transition-duration:200ms,0s]",
);
const away = "invisible motion-safe:delay-600 motion-reduce:opacity-0 motion-reduce:[transition-delay:0s,200ms]";
const frontFace = "motion-safe:[transform:rotateY(0deg)_translateZ(1px)]";
const backFace = "motion-safe:[transform:rotateY(180deg)_translateZ(1px)]";

/** How a turn was asked for: with the keyboard (Enter or Space, a click
    that counts no presses), or with a mouse or finger. */
type TurnedBy = "keys" | "pointer";
const turnedBy = (event: MouseEvent<HTMLElement>): TurnedBy => (event.detail === 0 ? "keys" : "pointer");

/** The card that turns over. `own` is for the creator's own card, which
    offers its owner the form instead of a claim.

    A click or a tap on the front turns it over; a press anywhere on the
    back outside its links and buttons turns it back. Neither side shows a
    turn mark: the back's arrow in the corner, for the keyboard, appears
    only when it has the keyboard's focus. Hovering does nothing. The card keeps which side is up itself,
    unless it is given `turned` and `onTurn`: the directory's grid does,
    so that turning one card turns back the one turned before it. */
export function TierCard({
  card,
  own = false,
  turned: shownTurned,
  onTurn,
  className,
}: {
  card: DeckCard;
  own?: boolean;
  turned?: boolean;
  onTurn?: (turned: boolean) => void;
  className?: string;
}) {
  const [ownTurned, setOwnTurned] = useState(false);
  const turned = shownTurned ?? ownTurned;
  const front = useRef<HTMLButtonElement>(null);
  const backPanel = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  /* The side turned away is inert, so focus moves to the side turned to,
     as the turn starts (that side is visible from its start). Only a turn
     this card was asked for moves it: a card the grid turns back, because
     another was turned, leaves focus where it is.

     Turned with the keyboard, focus goes to the side's own button: the
     front, or the back's arrow, which shows only then. Turned with a
     mouse or finger, it goes to the back itself, which shows no ring, and
     turning back moves none. Safari never focuses a button that is
     clicked, and took focus that the page then moved for keyboard use: it
     showed the arrow after a click. */
  const asked = useRef<TurnedBy | null>(null);
  const turn = (next: boolean, by: TurnedBy) => {
    asked.current = by;
    if (onTurn) onTurn(next);
    else setOwnTurned(next);
  };
  useEffect(() => {
    const by = asked.current;
    asked.current = null;
    if (!by) return;
    const to = turned ? (by === "keys" ? back : backPanel) : by === "keys" ? front : null;
    to?.current?.focus({ preventScroll: true });
  }, [turned]);

  return (
    <CardStand tier={card.tier} className={className}>
      <div
        className={cn(
          "relative aspect-[5/7] motion-safe:[transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-600 motion-safe:ease-in-out",
          turned && "motion-safe:[transform:rotateY(180deg)]",
        )}
      >
        <button
          ref={front}
          type="button"
          inert={turned}
          onClick={(event) => turn(true, turnedBy(event))}
          aria-label={`${faceLabel(card)}. ${CREATOR_CARD.flip}`}
          className={cn(side, frontFace, "block cursor-pointer rounded-[6.25cqw]", ring, turned && away)}
        >
          <TierCardFace card={card} />
        </button>
        <div
          ref={backPanel}
          role="group"
          aria-label={CREATOR_CARD.back(card.displayName)}
          tabIndex={-1}
          inert={!turned}
          /* A press on the back turns it back, as a press on the front
             turned it over; not one on a link or button of its own, nor in
             the share drawer (drawn elsewhere, but its clicks reach here
             through React), nor the end of selecting its text. The
             keyboard has the arrow. */
          onClick={(event) => {
            const target = event.target as HTMLElement;
            if (!event.currentTarget.contains(target) || target.closest("a, button")) return;
            if (!window.getSelection()?.isCollapsed) return;
            turn(false, "pointer");
          }}
          className={cn(side, backFace, "cursor-pointer outline-none", !turned && away)}
        >
          <TierCardBack card={card} own={own} turnBack={back} onTurnBack={(event) => turn(false, turnedBy(event))} />
        </div>
      </div>
    </CardStand>
  );
}

/* The back: our cloth and the lion, then who the card is, the line about
   their work, their channels, and what to do with the card.

   Two cards stand side by side on a phone, each about 170 pixels wide, so
   what is pressed and read here shrinks with the card too, from the size
   it has on a 16rem card, a computer's. It stops where a finger or an eye
   would miss it: a button is never under 24px (with the gap round it
   pressable as well, `reach`), nor words under 11px. These lengths are in
   cqw, hundredths of the card's width, rather than its em, since a button
   has a type size of its own. Where a long line of words still asks for
   more room than there is, the lion gives up its own first; past that the
   back scrolls. */
const backSizes = "[--control:clamp(1.5rem,17.2cqw,2.75rem)] [--control-type:clamp(0.6875rem,5.5cqw,0.875rem)]";
/** A round button on the back, with its icon in the same proportion to it. */
const control = "relative flex size-(--control) shrink-0 items-center justify-center rounded-full [&>svg]:size-[47.6%]";
/** Half the gap between two buttons, on every side, presses the nearer one
    (and the pixel of its border, which the inset is measured inside). */
const reach = "after:absolute after:-inset-[calc(0.25em+1px)] after:rounded-full after:content-['']";
const onCloth = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function TierCardBack({
  card,
  own,
  turnBack,
  onTurnBack,
}: {
  card: DeckCard;
  own: boolean;
  turnBack: Ref<HTMLButtonElement>;
  onTurnBack: (event: MouseEvent<HTMLButtonElement>) => void;
}) {
  return (
    <div className={cn(cardSide, backSizes, "items-center overflow-y-auto overscroll-contain px-[1.75em] pt-[2em] pb-[1.5em] text-white")}>
      <div aria-hidden className="card-back absolute inset-0 rounded-[inherit]" />
      <button
        ref={turnBack}
        type="button"
        onClick={onTurnBack}
        aria-label={CREATOR_CARD.flipBack}
        // Unseen but by the keyboard: a mouse or a finger turns the card back by pressing it anywhere.
        className={cn(control, onCloth, "absolute top-[0.75em] right-[0.75em] z-[1] cursor-pointer text-white/85 opacity-0 focus-visible:opacity-100")}
      >
        <ArrowClockwiseIcon aria-hidden weight="bold" className="-scale-x-100" />
      </button>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoMark.src}
        alt=""
        width={530}
        height={490}
        className="relative min-h-[2em] w-[34%] object-contain [filter:drop-shadow(0_0_0.75em_rgb(107_204_235/0.55))]"
      />
      <p className="relative mt-[1em] text-balance wrap-anywhere font-display text-[length:max(13px,1.375em)] leading-[1.2]">
        <bdi>{card.displayName}</bdi>
      </p>
      {card.tagline && (
        <p className="relative mt-[0.5em] text-pretty wrap-anywhere text-[length:max(clamp(11px,5.3cqw,12px),0.875em)] leading-[1.5] text-white/85 @max-[12rem]:leading-[1.4]">
          {card.tagline}
        </p>
      )}

      {card.channels.length > 0 && (
        <ul className="relative mt-[1em] flex flex-wrap justify-center gap-[0.5em]">
          {card.channels.map(({ place, label: site, link }) => {
            const PlaceIcon = SOCIAL_ICON[place];
            return (
              <li key={place}>
                <a
                  href={link}
                  target="_blank"
                  // The address was typed by the creator or our team, not checked by us.
                  rel="noopener noreferrer nofollow"
                  aria-label={`${card.displayName} on ${site} (opens in new tab)`}
                  className={cn(
                    control,
                    reach,
                    onCloth,
                    "border border-white/45 transition-[background-color,border-color] duration-150 ease-hover hover:border-white hover:bg-white/10",
                  )}
                >
                  <PlaceIcon aria-hidden />
                </a>
              </li>
            );
          })}
        </ul>
      )}

      <div className="relative mt-auto flex w-full items-stretch gap-[0.5em] pt-[1.25em]">
        <CardAction card={card} own={own} />
        {card.coffee && (
          <a
            href={card.coffee}
            target="_blank"
            rel="noopener noreferrer nofollow"
            aria-label={CREATOR_CARD.coffee(card.displayName)}
            className={cn(
              control,
              reach,
              onCloth,
              "self-center bg-saffron text-ink transition-[background-color] duration-150 ease-hover hover:bg-gold-soft",
            )}
          >
            <CoffeeIcon aria-hidden weight="bold" />
          </a>
        )}
        {card.verified && (
          <ShareCard
            cardId={card.id}
            name={card.displayName}
            whose={own ? "own" : "theirs"}
            trigger={
              <button
                type="button"
                aria-label={CREATOR_CARD.share}
                className={cn(
                  control,
                  reach,
                  onCloth,
                  "cursor-pointer self-center border border-white/60 transition-[background-color] duration-150 ease-hover hover:bg-white/10",
                )}
              />
            }
          >
            <ExportIcon aria-hidden weight="bold" />
          </ShareCard>
        )}
      </div>
    </div>
  );
}

/** What the person looking can do with the card: its owner edits it (and
    is asked to finish one that has no photo or line yet); anyone may claim
    a card nobody owns; a creator who offers packages can be asked for one;
    any other claimed card says so. */
function CardAction({ card, own }: { card: DeckCard; own: boolean }) {
  const shape = "flex min-h-(--control) min-w-0 flex-1 items-center justify-center gap-[0.4em] text-[length:var(--control-type)] leading-[1.2]";
  const button = cn(
    shape,
    onCloth,
    "rounded-full bg-saffron px-[clamp(0.375rem,6.25cqw,1rem)] py-[0.15em] font-semibold text-ink transition-[background-color] duration-150 ease-hover hover:bg-gold-soft",
  );
  if (own) {
    return (
      <Link href={CARD_EDIT_PATH} className={button}>
        <PencilSimpleIcon
          aria-hidden
          weight="bold"
          className={cn("size-[1.15em] shrink-0", card.coffee && "@max-[12rem]:hidden")}
        />
        {!card.tagline || !card.photoUrl ? CREATOR_CARD.complete : CREATOR_CARD.edit}
      </Link>
    );
  }
  if (!card.claimed) {
    return (
      // Behind a sign-in: nothing to fetch ahead for a visitor.
      <Link href={claimHref(card.id)} prefetch={false} rel="nofollow" className={button}>
        <span>
          {CREATOR_CARD.claim}
          <span className="sr-only">: {card.displayName}</span>
        </span>
      </Link>
    );
  }
  if (card.packages > 0) {
    return (
      <Link href={creatorPackagesHref(card.id)} className={button}>
        {CREATOR_CARD.work.action}
        <span className="sr-only">: {CREATOR_CARD.work.about(card.displayName)}</span>
      </Link>
    );
  }
  return (
    <p className={cn(shape, "font-medium text-white/85")}>
      <CheckCircleIcon
        aria-hidden
        weight="fill"
        className={cn("size-[1.43em] shrink-0 text-gold-soft", card.coffee && "@max-[9rem]:hidden")}
      />
      {CREATOR_CARD.claimed}
    </p>
  );
}
