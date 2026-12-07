"use client";

import { useRef, useState, useSyncExternalStore, type PointerEvent, type ReactNode, type Ref, type TransitionEvent } from "react";
import Link from "next/link";
import { ArrowClockwiseIcon, CheckCircleIcon, ExportIcon, PencilSimpleIcon } from "@phosphor-icons/react";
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
import { CREATOR_CARD, claimHref, type DeckCard } from "@/lib/creators";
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
   - TierCard: the card that turns. A press on the front turns it in 0.6
     seconds; the back has its own button to turn it back. In the
     directory's grid (components/creators/card-deck.tsx) a resting mouse
     or a tap turns it instead, and a click opens it. Each side is a real face,
     never the other mirrored: the side turned away is made invisible
     half way through the turn and inert. With reduced motion the turn is
     a fade.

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
          <RankMove row={card} className="mt-[0.375em] text-[length:max(9px,0.75em)]" />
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
        // From 12rem, where there is room; clear of the turn mark in the corner.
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
      {/* That it turns over. */}
      <ArrowClockwiseIcon
        aria-hidden
        weight="bold"
        className="absolute right-[1em] bottom-[1em] hidden size-[1.125em] text-ink/45 @min-[12rem]:block"
      />
    </div>
  );
}

/** What a reader hears for the front: who, the tier and place, the figure, the badge. */
export function faceLabel(card: DeckCard) {
  return [
    card.displayName,
    `${tierLabel(card.tier)} card`,
    card.rank !== null && `ranked ${formatCount(card.rank)}`,
    `${formatCount(card.followers)} followers`,
    card.badges[0] && badgeLabel(card.badges[0]),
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

/* A side of the turning card. The side turned away goes invisible at the
   middle of the turn (300ms in), so the browser never has to hide it by
   its back, and inert, so nothing on it is reached. */
const side = cn(
  "absolute inset-0 [backface-visibility:hidden] transition-[opacity,visibility]",
  "motion-safe:delay-300 motion-safe:duration-0 motion-reduce:duration-200",
);
const away = "invisible motion-reduce:opacity-0";

/* How long a mouse rests on a card before it turns over by itself, so a
   pointer passing across the grid does not set every card it crosses
   spinning. */
const HOVER_TURN_MS = 150;

/** The card that turns over. `own` is for the creator's own card, which
    offers its owner the form instead of a claim.

    In the directory's grid (`onOpen`), a mouse resting on the card turns
    it over by itself and leaving turns it back, so its back is a glance
    away; a click opens the card instead. Touch has no hover, so there a
    tap on the front turns it, and the back's arrow turns it back. On
    either, a press on the back outside its own links and buttons opens
    the card, and so does the keyboard on the front. */
export function TierCard({
  card,
  own = false,
  onOpen,
  className,
}: {
  card: DeckCard;
  own?: boolean;
  onOpen?: () => void;
  className?: string;
}) {
  const [turned, setTurned] = useState(false);
  const front = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  /* The side turned away is inert, so focus goes to the other side, once
     it has appeared: a side is hidden until half way through the turn,
     and a hidden element cannot take focus. A turn by hover moves no
     focus: nobody asked to go anywhere. */
  const turning = useRef(false);
  const turn = (next: boolean, moveFocus = true) => {
    turning.current = moveFocus;
    setTurned(next);
  };
  /* What pressed the front last, read on pointerdown: a click does not
     say in every browser. The keyboard sets nothing, and opens the card. */
  const pressedBy = useRef("");
  const pressFront = () => {
    const touch = pressedBy.current === "touch" || pressedBy.current === "pen";
    pressedBy.current = "";
    if (onOpen && !touch) onOpen();
    else turn(true);
  };
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /* On the stand, which does not turn: the turning card is edge-on half
     way through, and the pointer would leave it and turn it straight
     back. */
  const hover = onOpen && {
    onPointerEnter(event: PointerEvent<HTMLDivElement>) {
      if (event.pointerType !== "mouse") return;
      clearTimeout(hoverTimer.current);
      hoverTimer.current = setTimeout(() => turn(true, false), HOVER_TURN_MS);
    },
    onPointerLeave(event: PointerEvent<HTMLDivElement>) {
      if (event.pointerType !== "mouse") return;
      clearTimeout(hoverTimer.current);
      turn(false, false);
    },
  };
  const arrived = (to: "front" | "back") => (event: TransitionEvent<HTMLElement>) => {
    if (!turning.current || event.target !== event.currentTarget || event.propertyName !== "visibility") return;
    if ((to === "back") !== turned) return;
    turning.current = false;
    (to === "back" ? back : front).current?.focus();
  };

  return (
    <CardStand tier={card.tier} className={className}>
      <div {...hover}>
        <div
          className={cn(
            "relative aspect-[5/7] [transform-style:preserve-3d] motion-safe:transition-transform motion-safe:duration-600 motion-safe:ease-in-out",
            turned && "motion-safe:[transform:rotateY(180deg)]",
          )}
        >
          <button
            ref={front}
            type="button"
            inert={turned}
            onPointerDown={(event) => {
              pressedBy.current = event.pointerType;
            }}
            onClick={pressFront}
            onTransitionEnd={arrived("front")}
            aria-haspopup={onOpen ? "dialog" : undefined}
            aria-label={onOpen ? faceLabel(card) : `${faceLabel(card)}. ${CREATOR_CARD.flip}`}
            className={cn(side, "block cursor-pointer rounded-[6.25cqw]", ring, turned && away)}
          >
            <TierCardFace card={card} />
          </button>
          <div
            inert={!turned}
            onTransitionEnd={arrived("back")}
            // Only a mouse reaches the back in the grid; the keyboard opens the card from the front.
            onClick={
              onOpen &&
              ((event) => {
                if (!(event.target as HTMLElement).closest("a, button")) onOpen();
              })
            }
            className={cn(side, "motion-safe:[transform:rotateY(180deg)]", onOpen && "cursor-pointer", !turned && away)}
          >
            <TierCardBack
              card={card}
              own={own}
              turnBack={back}
              onTurnBack={() => turn(false)}
              turnBackOnTouchOnly={!!onOpen}
            />
          </div>
        </div>
      </div>
    </CardStand>
  );
}

/* The back: our cloth and the lion, then who the card is, the line about
   their work, their channels, and what to do with the card. */
function TierCardBack({
  card,
  own,
  turnBack,
  onTurnBack,
  turnBackOnTouchOnly = false,
}: {
  card: DeckCard;
  own: boolean;
  turnBack: Ref<HTMLButtonElement>;
  onTurnBack: () => void;
  /** In the grid a mouse turns the card back by leaving it, so the arrow
      is only for a touch screen, where a tap turned it. */
  turnBackOnTouchOnly?: boolean;
}) {
  return (
    <div className={cn(cardSide, "items-center overflow-y-auto overscroll-contain px-[1.75em] pt-[2em] pb-[1.5em] text-white")}>
      <div aria-hidden className="card-back absolute inset-0 rounded-[inherit]" />
      <button
        ref={turnBack}
        type="button"
        onClick={onTurnBack}
        aria-label={CREATOR_CARD.flipBack}
        className={cn(
          "absolute top-[0.75em] right-[0.75em] z-[1] flex size-11 cursor-pointer items-center justify-center rounded-full text-white/85 transition-[background-color] duration-150 ease-hover hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
          turnBackOnTouchOnly && "hidden pointer-coarse:flex",
        )}
      >
        <ArrowClockwiseIcon aria-hidden weight="bold" className="size-5 -scale-x-100" />
      </button>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoMark.src}
        alt=""
        width={530}
        height={490}
        className="relative w-[34%] shrink-0 [filter:drop-shadow(0_0_0.75em_rgb(107_204_235/0.55))]"
      />
      <p className="relative mt-[1em] text-balance wrap-anywhere font-display text-[length:max(15px,1.375em)] leading-[1.2]">
        <bdi>{card.displayName}</bdi>
      </p>
      {card.tagline && (
        <p className="relative mt-[0.5em] text-pretty wrap-anywhere text-[length:max(12px,0.875em)] leading-[1.5] text-white/85">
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
                  className="flex size-11 items-center justify-center rounded-full border border-white/45 transition-[background-color,border-color] duration-150 ease-hover hover:border-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <PlaceIcon aria-hidden className="size-5" />
                </a>
              </li>
            );
          })}
        </ul>
      )}

      <div className="relative mt-auto flex w-full items-stretch gap-[0.5em] pt-[1.25em]">
        <CardAction card={card} own={own} />
        {card.verified && (
          <ShareCard
            cardId={card.id}
            name={card.displayName}
            whose={own ? "own" : "theirs"}
            trigger={
              <button
                type="button"
                aria-label={CREATOR_CARD.share}
                className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/60 transition-[background-color] duration-150 ease-hover hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              />
            }
          >
            <ExportIcon aria-hidden weight="bold" className="size-5" />
          </ShareCard>
        )}
      </div>
    </div>
  );
}

/** What the person looking can do with the card: its owner edits it (and
    is asked to finish one that has no photo or line yet); anyone may claim
    a card nobody owns; a claimed card says so. */
function CardAction({ card, own }: { card: DeckCard; own: boolean }) {
  const button =
    "flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-saffron px-4 text-sm leading-[1.2] font-semibold text-ink transition-[background-color] duration-150 ease-hover hover:bg-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  if (own) {
    return (
      <Link href={CARD_EDIT_PATH} className={button}>
        <PencilSimpleIcon aria-hidden weight="bold" className="size-4 shrink-0" />
        {!card.tagline || !card.photoUrl ? CREATOR_CARD.complete : CREATOR_CARD.edit}
      </Link>
    );
  }
  if (!card.claimed) {
    return (
      // Behind a sign-in: nothing to fetch ahead for a visitor.
      <Link href={claimHref(card.id)} prefetch={false} rel="nofollow" className={button}>
        <span>
          <span className="font-medium">{CREATOR_CARD.claim.ask}</span> {CREATOR_CARD.claim.action}
          <span className="sr-only"> the card for {card.displayName}</span>
        </span>
      </Link>
    );
  }
  return (
    <p className="flex min-h-11 flex-1 items-center justify-center gap-1.5 text-sm font-medium text-white/85">
      <CheckCircleIcon aria-hidden weight="fill" className="size-5 shrink-0 text-gold-soft" />
      {CREATOR_CARD.claimed}
    </p>
  );
}
