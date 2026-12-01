"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useInfiniteQuery } from "@tanstack/react-query";
import {
  ArrowRightIcon,
  ArrowsClockwiseIcon,
  ClockIcon,
  FacebookLogoIcon,
  InstagramLogoIcon,
  TiktokLogoIcon,
  WarningCircleIcon,
  YoutubeLogoIcon,
  type Icon,
} from "@phosphor-icons/react";
import { CardPhoto } from "@/components/creator-card/card-photo";
import { CardSeal } from "@/components/creator-card/card-seal";
import { framedCard, framedCardInner, label } from "@/components/convention/section-heading";
import { Flag } from "@/components/creators/flag";
import { Change, RankMove, SINCE } from "@/components/creators/movement";
import { PodiumStage, usePodiumCard } from "@/components/creators/podium/stage";
import type { Tier } from "@/components/creators/podium/tiers";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { CARD_EDIT_PATH, CARD_PATH, COUNTED_SOCIALS, type CountedSocial } from "@/lib/creator-card";
import {
  CREATORS_LEADERBOARD,
  LEADERBOARD_API,
  LEADERBOARD_KINDS,
  type Board,
  type BoardRow,
  type BoardSource,
  type BoardViewer,
  type LeaderboardKind,
  type LeaderboardPlace,
} from "@/lib/creators";
import { formatCompact, formatCount, formatFigure, formatPercent, isShortened, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

const PLACE_ICON: Record<CountedSocial, Icon> = {
  youtube: YoutubeLogoIcon,
  instagram: InstagramLogoIcon,
  tiktok: TiktokLogoIcon,
  facebook: FacebookLogoIcon,
  // Douyin has no icon of its own here; its mark is the same note as TikTok's.
  douyin: TiktokLogoIcon,
};

const placeOf = (place: CountedSocial) => COUNTED_SOCIALS.find(({ value }) => value === place)!;

/** A board's name on its tab. */
const boardLabel = (place: LeaderboardPlace) => (place === "all" ? CREATORS_LEADERBOARD.all : placeOf(place).label);

/** What a board's figures count: "followers", or "subscribers" on YouTube. */
const boardUnit = (place: LeaderboardPlace) => (place === "all" ? "followers" : placeOf(place).audience.toLowerCase());

const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/* The leaderboard: three rankings, chosen with the buttons above the
   tabs (most followed, rising stars, biggest gainers), and for each one
   tab for all channels together and one for each place a count is kept
   for. A board opens on its first ten creators;
   the list under the first three is a window of a fixed height, and the
   rest of the board, every creator with a figure on it, is brought in a
   stretch at a time as the window is scrolled.

   The first three stand apart as cards made to be kept: gold, silver and
   bronze, each with the photo, the flag, the figure set large and each
   channel's own share of it (LeadCard). The rest are rows: rank,
   photo, name and country, the figure, and the channels it was read
   from. A channel is a link to the creator there, so the board says
   where every number comes from. From the second weekly reading on, a
   creator also carries what the week did: beside the rank, the places
   gained or lost on the board (a triangle, or "New" for a first
   appearance), and beside the figure, the followers gained or lost (an
   arrow), which says "since last week" in the column's head or beside
   the number. Up is green and down is red, and each has its sign and its
   words for a screen reader, so colour is never the only carrier.

   Rank order is the order in the markup, on every screen. On a phone a
   row's figure and channels sit under the name, so a long name has the
   row's width; from md a row is one line under column heads, and on the
   board of all channels each channel keeps its own column.

   The visitor's own place (YourPlace) is held at the foot of that window,
   under the rows that scroll, so it is in view wherever they are on the
   board; and where their card is among the creators shown it is marked
   as theirs. */
export function Leaderboard({
  boards,
  viewer,
  updated,
}: {
  boards: Board[];
  viewer: BoardViewer;
  updated: { iso: string; text: string } | null;
}) {
  // A ranking with no board yet (the growth ones, before two weekly
  // readings) has no button.
  const kinds = LEADERBOARD_KINDS.filter((kind) => boards.some((board) => board.kind === kind));
  const [kind, setKind] = useState<LeaderboardKind>(kinds[0]);
  const [place, setPlace] = useState<LeaderboardPlace>(boards[0].place);
  const shown = boards.filter((entry) => entry.kind === kind);
  // The channel chosen is kept from one ranking to the next where it has a board.
  const board = shown.find((entry) => entry.place === place) ?? shown[0];

  return (
    <Tabs value={board.place} onValueChange={(value) => setPlace(value as LeaderboardPlace)}>
      {kinds.length > 1 && (
        <div role="group" aria-label="Ranking" className="mb-4 flex flex-wrap gap-2">
          {kinds.map((entry) => (
            <button
              key={entry}
              type="button"
              aria-pressed={entry === kind}
              onClick={() => setKind(entry)}
              className={cn(
                "inline-flex h-10 cursor-pointer items-center rounded-full border px-4 text-sm font-semibold",
                "transition-[background-color,border-color,color,scale] duration-150 ease-out motion-safe:active:scale-[0.96]",
                entry === kind
                  ? "border-ink bg-ink text-paper"
                  : "border-ink/25 bg-card text-foreground hover:bg-paper-deep",
                focusRing,
              )}
            >
              {CREATORS_LEADERBOARD.kinds[entry]}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <TabsList aria-label="Leaderboard by channel">
          {shown.map((board) => {
            const PlaceIcon = board.place === "all" ? null : PLACE_ICON[board.place];
            return (
              <TabsTab key={board.place} value={board.place} className="gap-1.5 px-3 sm:px-4">
                {PlaceIcon && <PlaceIcon aria-hidden className="size-[1.125rem]" />}
                {boardLabel(board.place)}
              </TabsTab>
            );
          })}
        </TabsList>
        {updated && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <ArrowsClockwiseIcon aria-hidden weight="bold" className="size-4 shrink-0 text-brand-cyan" />
            <span>
              {CREATORS_LEADERBOARD.updated}{" "}
              <time dateTime={updated.iso} className="font-medium text-foreground">
                {updated.text}
              </time>
            </span>
          </p>
        )}
      </div>
      {/* One panel, which follows the tab: the boards share it, so the
          canvas behind the first three cards is made once and kept as the
          visitor moves between them. */}
      <TabsPanel value={board.place} className="mt-6">
        <BoardPanel board={board} viewer={viewer} />
      </TabsPanel>
    </Tabs>
  );
}

/** A stretch of a board, as the API gives it: its rows, and where the
    stretch after it starts, or null at the board's end. */
type BoardStretch = { rows: BoardRow[]; next: number | null };

async function fetchStretch(kind: LeaderboardKind, place: LeaderboardPlace, offset: number): Promise<BoardStretch> {
  const response = await fetch(`${LEADERBOARD_API}?kind=${kind}&place=${place}&offset=${offset}`);
  if (!response.ok) throw new Error(`leaderboard ${response.status}`);
  return (await response.json()) as BoardStretch;
}

/** How near the end of the rows a scroll has to come, in pixels, for the
    next stretch to be asked for: about eight rows, so it is usually in
    before the end is reached. */
const LOAD_AHEAD = 600;

const endButton = cn(
  "inline-flex h-9 cursor-pointer items-center rounded-full border border-ink/25 bg-card px-4 text-sm font-medium text-foreground",
  "transition-[background-color,scale] duration-150 ease-out hover:bg-paper-deep motion-safe:active:scale-[0.96]",
  focusRing,
);

function BoardPanel({ board, viewer }: { board: Board; viewer: BoardViewer }) {
  /* The board past what the page was sent. Nothing is asked for until the
     list is scrolled (or its last button pressed), so the query never
     runs by itself. Only the board being looked at asks; a board gone
     back to still has what it had brought in. */
  const further = useInfiniteQuery({
    queryKey: ["leaderboard", board.kind, board.place, board.rows.length],
    queryFn: ({ pageParam }) => fetchStretch(board.kind, board.place, pageParam),
    initialPageParam: board.rows.length,
    getNextPageParam: (last) => last.next,
    enabled: false,
    // One more try, then the visitor is told and can ask again.
    retry: 1,
    // The counts change once a week.
    staleTime: 10 * 60 * 1000,
  });
  // A creator who moved between two stretches being read is listed once.
  const rows = [...board.rows];
  const listed = new Set(rows.map((row) => row.id));
  for (const stretch of further.data?.pages ?? []) {
    for (const row of stretch.rows) {
      if (!listed.has(row.id)) rows.push(row);
      listed.add(row.id);
    }
  }
  const hasMore = further.data ? further.hasNextPage : board.size > board.rows.length;
  const loadMore = () => {
    if (hasMore && !further.isFetching) void further.fetchNextPage();
  };

  const unit = boardUnit(board.place);
  const { kind } = board;
  // A growth board always has its change column: it is what the board ranks on.
  const moved = kind !== "followed" || rows.some((row) => row.gain);
  // Anything at all to say about last week, which the line under the board explains.
  const compared = moved || rows.some((row) => row.climbed !== null || row.fresh);
  const first = rows.slice(0, 3);
  const rest = rows.slice(3);
  // The visitor's own card, to mark where it is among the creators shown.
  const mine = viewer.state === "approved" ? viewer.id : null;

  return (
    <>
      {/* The three cards share their rows (the photo, who, the figure, the
          channels), so the figures stand on one line however long a name
          runs. Below lg they are a row that scrolls sideways,
          each a card's width; from lg they share the page's. */}
      <PodiumStage>
        <ol
          role="list"
          className="grid auto-cols-[min(16.5rem,78vw)] grid-flow-col grid-rows-[repeat(4,auto)] gap-x-4 lg:auto-cols-auto lg:grid-flow-row lg:grid-cols-3 lg:grid-rows-none lg:gap-x-5"
        >
          {first.map((row, index) => (
            <LeadCard
              // A card belongs to its board: on another one it is a new card.
              key={`${kind}:${board.place}:${row.id}`}
              row={row}
              rank={index + 1}
              unit={unit}
              kind={kind}
              board={board.place}
              own={row.id === mine}
            />
          ))}
        </ol>
      </PodiumStage>

      {/* Keyed by its board, so a board opens with its list at the top. */}
      <div key={`${kind}:${board.place}`} className={cn(framedCard, "lg:mt-5")}>
        <div className={cn(framedCardInner, "overflow-hidden")}>
          {rest.length > 0 && (
            /* The window the rows scroll in. Its height is not a whole
               number of rows, so the last one in view is cut and says
               there is more; on a short screen it takes about half the
               height, which leaves the page something to be scrolled by.
               It can be focused, so the arrow keys scroll it. */
            <div
              role="group"
              aria-label="Creators from rank 4"
              tabIndex={0}
              onScroll={(event) => {
                const list = event.currentTarget;
                // After a failure the next try is the visitor's to ask for.
                if (further.isError) return;
                if (list.scrollHeight - list.scrollTop - list.clientHeight < LOAD_AHEAD) loadMore();
              }}
              className="max-h-[min(31rem,55svh)] scroll-pt-12 overflow-y-auto [scrollbar-width:thin] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              {/* The column heads, for the eye: each cell says what it is to
                  a screen reader in its own words. They stay at the head of
                  the window, and inside it, so they are as wide as the rows
                  whatever the scrollbar takes. */}
              <div
                aria-hidden
                className={cn(
                  rowGrid(moved),
                  label,
                  "sticky top-0 z-10 hidden border-b border-border bg-card py-3 text-[0.6875rem] text-muted-foreground md:grid",
                )}
              >
                <span className="text-center">Rank</span>
                <span className="col-span-2">Creator</span>
                <span className="text-right">{unit}</span>
                {moved && (
                  <span className="text-right text-balance">
                    {kind === "followed" ? SINCE : CREATORS_LEADERBOARD.measure[kind]}
                  </span>
                )}
                <span className="pl-[0.4375rem]">Channels</span>
              </div>
              <ol role="list" start={4}>
                {rest.map((row, index) => (
                  <li
                    key={row.id}
                    className={cn(
                      rowGrid(moved),
                      "border-border py-3.5",
                      index > 0 && "border-t",
                      // The visitor's own row: the tint of their place below,
                      // and a bar of brand cyan down its leading edge.
                      row.id === mine && "bg-brand-cyan/[0.07] shadow-[inset_3px_0_0_var(--color-brand-cyan)]",
                    )}
                  >
                    <BoardRowCells
                      row={row}
                      rank={index + 4}
                      unit={unit}
                      moved={moved}
                      slots={board.place === "all"}
                      own={row.id === mine}
                      rising={kind === "rising"}
                    />
                  </li>
                ))}
              </ol>
              {/* The end of the rows while the board has more. Scrolling
                  brings the next stretch in before this is reached; the
                  button is the same thing for anyone who does not scroll. */}
              {hasMore && (
                <div className="flex min-h-14 flex-col items-center justify-center gap-2 border-t border-border px-4 py-2.5 text-center">
                  {further.isError ? (
                    <>
                      <p role="alert" className="max-w-[44ch] text-sm text-pretty text-status-rejected-text">
                        {CREATORS_LEADERBOARD.failed}
                      </p>
                      <button type="button" onClick={loadMore} className={endButton}>
                        {CREATORS_LEADERBOARD.retry}
                      </button>
                    </>
                  ) : further.isFetching ? (
                    <p className="text-sm text-muted-foreground">{CREATORS_LEADERBOARD.loading}</p>
                  ) : (
                    <button type="button" onClick={loadMore} className={endButton}>
                      {CREATORS_LEADERBOARD.more}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
          <YourPlace
            viewer={viewer}
            kind={kind}
            place={board.place}
            unit={unit}
            moved={moved}
            slots={board.place === "all"}
            joined={rest.length > 0}
          />
        </div>
      </div>
      {/* Said as the list grows, for a visitor who cannot see it grow. */}
      <p role="status" className="sr-only">
        {further.data ? `Showing the top ${rows.length}.` : ""}
      </p>

      {kind !== "followed" ? (
        <p className="mt-3 max-w-[75ch] text-sm text-pretty text-muted-foreground">
          {CREATORS_LEADERBOARD.explain[kind]}
        </p>
      ) : (
        compared && (
          <p className="mt-3 max-w-[75ch] text-sm text-pretty text-muted-foreground">{CREATORS_LEADERBOARD.change}</p>
        )
      )}
    </>
  );
}

/* A row's columns. On a phone: the rank, the photo, and everything else
   stacked beside them. From md: rank, photo, name, the figure, its change
   when any row has one, and the channels, each column the same width in
   every row so the figures line up. The visitor's own place (`own`) is a
   row in the same columns; on a phone its first is a little wider, for
   the words under the rank. */
const rowGrid = (moved: boolean, own = false) =>
  cn(
    "grid items-center gap-x-3 px-4 sm:px-5 md:gap-x-5 md:px-6",
    own ? "grid-cols-[3rem_auto_minmax(0,1fr)]" : "grid-cols-[2.25rem_auto_minmax(0,1fr)]",
    // The change's column is as wide as its head, "Since last week", from
    // lg; at md the head takes two lines and the name keeps its room.
    moved
      ? "md:grid-cols-[3rem_3rem_minmax(0,1fr)_7.5rem_5.5rem_8.5rem] lg:grid-cols-[3rem_3rem_minmax(0,1fr)_7.5rem_8.5rem_8.5rem]"
      : "md:grid-cols-[3rem_3rem_minmax(0,1fr)_7.5rem_8.5rem]",
  );

/* A row's figure: short where the count is long, to be read at a glance
   down the column, with the whole count beside it on a phone and under
   it from md, smaller, since a few followers decide a place. A screen
   reader is given the whole count alone, with what it counts. */
function Figure({ value, unit }: { value: number; unit: string }) {
  const short = isShortened(value);
  return (
    <p className="text-base leading-[1.3] font-semibold text-foreground tabular-nums md:text-right">
      <span aria-hidden={short || undefined}>{formatFigure(value)}</span>
      {short && (
        <span className="ms-2 text-xs font-normal text-muted-foreground md:ms-0 md:mt-0.5 md:block">{formatCount(value)}</span>
      )}
      <span className="sr-only"> {unit}</span>
    </p>
  );
}

function BoardRowCells({
  row,
  rank,
  unit,
  moved,
  slots,
  own,
  rising = false,
}: {
  row: BoardRow;
  rank: number;
  unit: string;
  moved: boolean;
  /** Keep a place for every channel, so each has its own column. */
  slots: boolean;
  /** The visitor's own card. */
  own: boolean;
  /** Lead the change with its share (the rising stars board). */
  rising?: boolean;
}) {
  return (
    <>
      <div className="row-span-2 flex flex-col items-center gap-1 md:row-span-1">
        <span className="font-display text-xl leading-none text-muted-foreground tabular-nums">
          <span className="sr-only">Rank </span>
          {rank}
        </span>
        <RankMove row={row} />
      </div>
      <CardPhoto src={row.photoUrl} size="row" name={row.displayName} className="row-span-2 md:row-span-1" />
      <div className="min-w-0">
        <p className="wrap-anywhere text-[0.9375rem] leading-[1.35] font-medium text-foreground">
          <bdi>{row.displayName}</bdi>
          {own && <YouTag />}
        </p>
        {row.country && <p className="mt-0.5 text-sm leading-[1.4] text-muted-foreground">{row.country}</p>}
      </div>
      {/* On a phone one line under the name; from md its parts are the
          row's own columns. */}
      <div className="col-start-3 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 md:contents">
        <Figure value={row.followers} unit={unit} />
        {moved && (
          <div className="empty:hidden md:flex md:justify-end md:empty:block">
            {!!row.gain && <Change gain={row.gain} growth={rising ? row.growth : null} since="narrow" />}
          </div>
        )}
        {/* On a phone the channels of the board of all channels take a
            line of their own, pulled left by the icon's inset so the
            first glyph starts on the text's edge. A single channel's
            icon stays beside its figure. */}
        <Channels row={row} slots={slots} className={cn(slots && "-ml-[0.4375rem] basis-full md:ml-0 md:basis-auto")} />
      </div>
    </>
  );
}

/* One of the first three: a card to be kept, as a player's card is. Its
   place is the large numeral at its head, with the country's flag across
   from it, on a crown of the place's metal (gold, silver, bronze) that
   the photo stands over, which carries the place's own pattern (a lotus
   for the first, clouds for the second, the endless knot's weave for the
   third); under the crown, on
   the metal's satin, are who, the figure and each channel's share of it.
   The numeral says the place; the metal only dresses it.

   What is here is the whole card for a reader: markup and a surface in
   CSS (`podium-surface` in app/globals.css). Where the browser can, the
   stage (components/creators/podium) draws the card's body behind the
   markup instead, a frame of real metal and a face that catches the
   light, and turns the two together toward the pointer. */
/** How each place's seal was stuck on, in degrees from straight: the
    first leans left, the second sits straight, the third leans right. */
const SEAL_TURNS = [-14, 0, 12];

function LeadCard({
  row,
  rank,
  unit,
  kind,
  board,
  own,
}: {
  row: BoardRow;
  rank: number;
  unit: string;
  kind: LeaderboardKind;
  board: LeaderboardPlace;
  /** The visitor's own card. */
  own: boolean;
}) {
  const { attach, handlers, style, metal } = usePodiumCard(`${kind}:${board}:${row.id}`, (rank - 1) as Tier);
  return (
    <li
      ref={attach}
      {...handlers}
      style={style}
      className="group/lead row-span-4 grid min-w-0 snap-start grid-rows-subgrid gap-y-0"
    >
      {/* What turns. Its children keep their own depth (the photo stands
          a little off the face), so it must not clip or fade them. */}
      <div
        data-podium-body
        className="relative row-span-4 grid grid-rows-subgrid gap-y-0 rounded-[1.25rem] px-5 pt-5 pb-6 text-center [transform-style:preserve-3d] lg:pb-10"
      >
        <div
          aria-hidden
          className="podium-surface absolute inset-0 rounded-[1.25rem] transition-opacity duration-300 ease-out group-data-[live]/lead:opacity-0"
        />
        <div className="relative flex justify-center pt-4">
          <p className="absolute top-0.5 left-1.5 font-display text-[3.25rem] leading-[0.8] tabular-nums podium-numeral">
            <span className="sr-only">Rank </span>
            {rank}
            <span className="sr-only">, {metal.metal}</span>
          </p>
          {row.countryCode && <Flag code={row.countryCode} className="absolute top-1.5 right-1.5" />}
          <div data-podium-photo className="relative rounded-full [transform:translateZ(0.625rem)]">
            <CardPhoto src={row.photoUrl} size="card" name={row.displayName} />
            {/* Our seal, stuck on the photo's edge, low and to the right,
                its middle on the circle; the name starts clear of it. Each
                was stuck on by hand, so no two sit alike. */}
            <CardSeal className="right-1 -bottom-2 size-9" turn={SEAL_TURNS[rank - 1]} />
          </div>
        </div>
        {/* From lg, where the three stand side by side, a card is given
            more room under its photo, so it is the upright shape of a card
            to be kept; the head is the same at every width, since the
            crown's arc is measured from it. */}
        <div className="relative mt-5 min-w-0 lg:mt-6">
          <p className="text-balance wrap-anywhere font-display text-[1.3125rem] leading-[1.2] text-ink">
            <bdi>{row.displayName}</bdi>
            {own && <YouTag />}
          </p>
          {row.country && <p className="mt-1 text-sm leading-[1.4] text-ink/75">{row.country}</p>}
        </div>
        <div className="relative mt-4 lg:mt-7">
          {kind === "followed" ? (
            <>
              {/* The figure to read at a glance, and under it the whole count,
                  which is what a place is decided on. A screen reader is given
                  the whole count alone. */}
              <p
                aria-hidden={isShortened(row.followers) || undefined}
                className="font-display text-[2.375rem] leading-none text-ink tabular-nums lg:text-[2.75rem]"
              >
                {formatFigure(row.followers)}
              </p>
              <p className={cn(label, "mt-2 text-[0.6875rem] text-ink/75 tabular-nums")}>
                {isShortened(row.followers) && `${formatCount(row.followers)} `}
                {unit}
              </p>
              {/* What the week did, on a line of its own: the followers gained
                  or lost, in words, and the places moved when there are any. */}
              <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 empty:hidden">
                {!!row.gain && <Change gain={row.gain} since="always" quiet="text-ink/75" />}
                <RankMove row={row} words />
              </div>
            </>
          ) : (
            <GrowthFigure row={row} kind={kind} unit={unit} />
          )}
        </div>
        <ul className="relative mt-4 flex flex-wrap content-start justify-center gap-1.5 lg:mt-7">
          {row.sources.map((source) => {
            const PlaceIcon = PLACE_ICON[source.place];
            return (
              <li key={source.place}>
                <a
                  href={source.link}
                  target="_blank"
                  // The address came from the creator or the team's sheet, not from us.
                  rel="noopener noreferrer nofollow"
                  aria-label={sourceName(row, source)}
                  className={cn(
                    "inline-flex h-8 items-center gap-1.5 rounded-full border border-ink/15 bg-white/60 px-2.5 text-[0.8125rem] font-medium text-ink tabular-nums",
                    "transition-[border-color,color,background-color] duration-150 ease-hover hover:border-brand-cyan hover:bg-white hover:text-brand-cyan",
                    focusRing,
                  )}
                >
                  <PlaceIcon aria-hidden className="size-4" />
                  {/* Each channel's share on the board of all channels;
                      on a channel's own board the figure is above. */}
                  {board === "all" ? formatCompact(source.followers) : placeOf(source.place).label}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </li>
  );
}

/* A growth board's card: what it ranks on set large (the share grown on
   the rising stars board, the followers gained on the other), in green
   with its sign, and under it the creator's whole audience, smaller. */
function GrowthFigure({
  row,
  kind,
  unit,
}: {
  row: BoardRow;
  kind: Exclude<LeaderboardKind, "followed">;
  unit: string;
}) {
  const gain = row.gain ?? 0;
  const share = kind === "rising" ? row.growth : null;
  const headline = share != null ? formatPercent(share) : formatFigure(gain);
  const followers = `${formatCount(gain)} ${plural(gain, "follower", "followers")}`;
  return (
    <>
      <p className="font-display text-[2.375rem] leading-none text-status-accepted-text tabular-nums lg:text-[2.75rem]">
        <span aria-hidden>+{headline}</span>
        <span className="sr-only">
          {share != null
            ? `Grew ${headline}, ${followers}, since last week`
            : `Gained ${followers} since last week`}
        </span>
      </p>
      <p aria-hidden className={cn(label, "mt-2 text-[0.6875rem] text-ink/75 tabular-nums")}>
        {share != null
          ? `+${formatCount(gain)} · ${CREATORS_LEADERBOARD.measure.rising}`
          : `${isShortened(gain) ? `${formatCount(gain)} ` : ""}${CREATORS_LEADERBOARD.measure.gainers}`}
      </p>
      <p className="mt-1.5 text-sm text-ink/75 tabular-nums">
        {formatCount(row.followers)} {unit}
      </p>
    </>
  );
}

/* The mark on the visitor's own card, after its name, wherever the card
   is among the creators shown. White on brand cyan is 6.2:1. */
function YouTag() {
  return (
    <span className="ms-2 inline-block rounded-full bg-brand-cyan px-1.5 py-0.5 align-middle font-sans text-[0.6875rem] leading-[1.3] font-semibold tracking-[0.08em] whitespace-nowrap text-white uppercase">
      {CREATORS_LEADERBOARD.yours.you}
    </span>
  );
}

/* The visitor's own place, because a creator comes to the leaderboard to
   see where they stand. It is the last thing in the list's box, under the
   window the rows scroll in, so it stays where it is while they move. It
   is a row in the rows' own columns, set apart by a rule and a tint of
   brand cyan and by its label.

   What it holds follows the visitor (BoardViewer):
   - nobody signed in, or no card yet: the invitation to make one;
   - a card with our team, or one sent back: where the review stands,
     with its mark where a rank would be;
   - a claim waiting on a card the team made: the same, for the claim;
   - an approved card: its rank on this board among every creator on it,
     however far down, with the figure and the channels as a row has
     them; or, when the card has no figure here, what is wanting.

   `joined` is whether rows stand above it; a board of three or fewer has
   none, and the place is then all the box holds. */
function YourPlace({
  viewer,
  kind,
  place,
  unit,
  moved,
  slots,
  joined,
}: {
  viewer: BoardViewer;
  kind: LeaderboardKind;
  place: LeaderboardPlace;
  unit: string;
  moved: boolean;
  slots: boolean;
  joined: boolean;
}) {
  const copy = CREATORS_LEADERBOARD.yours;
  const titleId = `your-place-${kind}-${place}`;
  const title = (
    <h3 id={titleId} className={cn(label, "text-[0.6875rem] text-brand-cyan")}>
      {copy.label}
    </h3>
  );
  const grid = cn(rowGrid(moved, true), "py-3.5");

  let body: ReactNode;
  if (viewer.state === "none") {
    body = (
      <div className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-6 sm:px-5 md:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-3 md:gap-5">
          {/* From sm: on a phone the words have the width. */}
          <CardPhoto src={viewer.photoUrl} size="row" className="max-sm:hidden" />
          <div className="min-w-0">
            {title}
            <p className="mt-1 font-display text-xl leading-[1.2] text-foreground">{copy.none.title}</p>
            <p className="mt-0.5 text-pretty text-sm leading-[1.45] text-muted-foreground">{copy.none.description}</p>
          </div>
        </div>
        <Button
          size="pill"
          nativeButton={false}
          className="h-11 sm:shrink-0"
          // Behind a sign-in: nothing to fetch ahead for a visitor.
          render={<Link href={CARD_EDIT_PATH} prefetch={false} />}
        >
          {copy.none.action}
          <ArrowRightIcon data-icon="inline-end" weight="bold" />
        </Button>
      </div>
    );
  } else {
    const standing = viewer.state === "approved" ? viewer.standings[kind][place] : undefined;
    /* A ranked card, or one in review, is read on the creator's own page.
       An approved card with no rank on a most followed board wants a link
       added, which is done on the form; one missing from a growth board
       has only to grow. */
    const toForm = viewer.state === "approved" && !standing && kind === "followed";
    const action = (
      <Link
        href={toForm ? CARD_EDIT_PATH : CARD_PATH}
        prefetch={false}
        className={cn(
          "inline-flex min-h-6 items-center gap-1 rounded-sm text-sm font-medium whitespace-nowrap text-brand-cyan",
          "underline decoration-brand-cyan/35 underline-offset-4 transition-[text-decoration-color] duration-150 ease-hover hover:decoration-brand-cyan",
          focusRing,
        )}
      >
        {viewer.state === "approved" && standing ? copy.approved.view : copy[viewer.state].action}
        <ArrowRightIcon aria-hidden weight="bold" className="size-3.5" />
      </Link>
    );
    if (standing) {
      const { rank, outOf, row } = standing;
      body = (
        <div className={grid}>
          <div className="row-span-2 flex flex-col items-center gap-1 md:row-span-1">
            <p className="font-display text-2xl leading-none text-brand-cyan tabular-nums">
              <span className="sr-only">Rank </span>
              {formatCount(rank)}
            </p>
            <p className="text-xs leading-[1.3] whitespace-nowrap text-muted-foreground tabular-nums">
              {copy.outOf(formatCount(outOf))}
              <span className="sr-only"> creators</span>
            </p>
            <RankMove row={row} />
          </div>
          <CardPhoto src={row.photoUrl} size="row" name={row.displayName} className="row-span-2 md:row-span-1" />
          <div className="min-w-0">
            {title}
            <p className="mt-1 wrap-anywhere text-[0.9375rem] leading-[1.35] font-medium text-foreground">
              <bdi>{row.displayName}</bdi>
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3">
              {row.country && <p className="text-sm leading-[1.4] text-muted-foreground">{row.country}</p>}
              {action}
            </div>
          </div>
          <div className="col-start-3 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 md:contents">
            <Figure value={row.followers} unit={unit} />
            {moved && (
              <div className="empty:hidden md:flex md:justify-end md:empty:block">
                {!!row.gain && (
                  <Change gain={row.gain} growth={kind === "rising" ? row.growth : null} since="narrow" />
                )}
              </div>
            )}
            {/* The creator's own channels: from md only, to keep the place
                short on a phone, where it is always on the screen. */}
            <Channels row={row} slots={slots} className="hidden md:flex" />
          </div>
        </div>
      );
    } else {
      const tone = {
        pending: { text: "text-status-submitted-text", Mark: ClockIcon },
        claim: { text: "text-status-submitted-text", Mark: ClockIcon },
        rejected: { text: "text-status-rejected-text", Mark: WarningCircleIcon },
        approved: { text: "text-muted-foreground", Mark: ClockIcon },
      }[viewer.state];
      const line =
        viewer.state !== "approved"
          ? copy[viewer.state].description
          : kind === "rising"
            ? copy.approved.notRising
            : kind === "gainers"
              ? copy.approved.notGaining
              : unrankedLine(viewer, place);
      const said = "text-pretty text-sm leading-[1.45] text-muted-foreground";
      body = (
        <div className={grid}>
          {/* Where a rank would be: the mark of how the card stands instead,
              which the words beside the name say. */}
          <div className="flex justify-center">
            <tone.Mark aria-hidden weight="bold" className={cn("size-6", tone.text)} />
          </div>
          <CardPhoto src={viewer.photoUrl} size="row" name={viewer.displayName} />
          <div className="min-w-0">
            {title}
            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <p className="wrap-anywhere text-[0.9375rem] leading-[1.35] font-medium text-foreground">
                <bdi>{viewer.displayName}</bdi>
              </p>
              <p
                className={cn(
                  "inline-flex h-6 items-center rounded-full border border-transparent bg-card px-2.5 text-xs font-semibold whitespace-nowrap shadow-border",
                  tone.text,
                )}
              >
                {copy[viewer.state].status}
              </p>
            </div>
            {/* From md the line is under the name; on a phone it is below,
                with the row's whole width. Only one of the two is shown. */}
            <p className={cn(said, "mt-1 hidden max-w-[64ch] md:block")}>{line}</p>
          </div>
          <div className="col-span-3 mt-2.5 flex flex-col items-start gap-1.5 md:col-[4/-1] md:mt-0 md:justify-self-end">
            <p className={cn(said, "md:hidden")}>{line}</p>
            {action}
          </div>
        </div>
      );
    }
  }

  return (
    <section
      aria-labelledby={titleId}
      className={cn("bg-brand-cyan/10", joined && "border-t-2 border-brand-cyan")}
    >
      {body}
    </section>
  );
}

/** Why an approved card has no rank on a board: the board's place has no
    link on the card, or the link's followers have not been read yet. */
function unrankedLine(viewer: Extract<BoardViewer, { state: "approved" }>, place: LeaderboardPlace) {
  const copy = CREATORS_LEADERBOARD.yours.approved;
  if (place === "all") return viewer.links.length > 0 ? copy.uncounted : copy.unlinked;
  const site = placeOf(place).label;
  return viewer.links.includes(place) ? copy.uncountedOn(site) : copy.unlinkedOn(site);
}

/** A channel's link, said whole: who, where, and what was read there. */
const sourceName = (row: BoardRow, source: BoardSource) => {
  const { label: site, audience } = placeOf(source.place);
  return `${row.displayName} on ${site}, ${formatCount(source.followers)} ${audience.toLowerCase()} (opens in new tab)`;
};

/* The channels a row's figure was read from, each a link to the creator
   there. An icon is 18px in a 32px target. */
function Channels({ row, slots, className }: { row: BoardRow; slots: boolean; className?: string }) {
  // From md, on the board of all channels, a channel the creator is not
  // counted in leaves its place empty, so each channel is one column.
  const places = slots ? COUNTED_SOCIALS.map(({ value }) => value) : row.sources.map(({ place }) => place);
  return (
    <ul className={cn("flex gap-0.5", className)}>
      {places.map((place) => {
        const source = row.sources.find((entry) => entry.place === place);
        if (!source) return <li key={place} aria-hidden className="hidden size-8 md:block" />;
        const PlaceIcon = PLACE_ICON[source.place];
        const { label: site, audience } = placeOf(source.place);
        return (
          <li key={source.place}>
            <a
              href={source.link}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={sourceName(row, source)}
              title={`${site}: ${formatCount(source.followers)} ${audience.toLowerCase()}`}
              className={cn(
                "inline-flex size-8 items-center justify-center rounded-full text-muted-foreground",
                "transition-[background-color,color] duration-150 ease-hover hover:bg-paper-deep hover:text-brand-cyan",
                focusRing,
              )}
            >
              <PlaceIcon aria-hidden className="size-[1.125rem]" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
