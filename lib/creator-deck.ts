import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { countryCode } from "@/lib/countries";
import { offeredPackages, type OfferedPackage } from "@/lib/collab-packages";
import { CARD_SOCIALS, type CardSocial } from "@/lib/creator-card";
import { deckRows, getMyCard, weekBefore, type DeckRow } from "@/lib/creator-cards";
import {
  BADGES,
  BADGE_TOP,
  SPOTLIGHT_BELOW,
  TIERS,
  isPromotion,
  tierOf,
  type Badge,
  type Tier,
} from "@/lib/creator-tiers";
import {
  ALL_CREATORS,
  RISING_FROM,
  WEEK_PICKS,
  isNarrowed,
  type CreatorSort,
  type CreatorsView,
  type DeckCard,
  type PickGroup,
  type WeekPick,
} from "@/lib/creators";
import { formatDate } from "@/lib/format";
import { forLog } from "@/lib/log-error";
import { presignedGetUrl } from "@/lib/s3";

/* The deck: every public creator card (approved, and with its followers
   counted: `listed` in lib/creator-cards.ts) as it is shown (DeckCard in
   lib/creators.ts), with the tier its followers put it in, this week's
   badges and the orders the directory deals it in. Made from one read of
   the cards and two weeks of readings (deckRows in lib/creator-cards.ts),
   with the packages each creator offers to businesses, which are public
   only beside their card (lib/collab-packages.ts).

   The directory, the home page, a creator's page and the header's pages
   all read it, and the reading changes once a week, so it is kept for an
   hour (DECK_TAG marks it stale sooner after a reading, an approval or a
   change to a package).
   The spotlight is picked by the day, so the day is part of what is kept.
   Photo addresses expire, so they are signed afterwards, outside the
   cache, and only for the cards a page shows. */

/** The cache tag of the deck. */
export const DECK_TAG = "creator-deck";

/** A card's photo: its own, or failing that its owner's sign-in picture.
    A picture that cannot be signed for (storage not set up, say) leaves
    the creator with the stand-in rather than taking the page down. */
export async function cardPhotoUrl(card: { photoKey: string | null; ownerPicture: string | null }) {
  try {
    return await presignedGetUrl(card.photoKey ?? card.ownerPicture);
  } catch (error) {
    console.error("[creators] could not sign a card photo", forLog(error));
    return null;
  }
}

/** What a card says of itself, wherever it comes from: the deck, or a
    creator's own card that is not approved yet (lib/creator-home.ts). */
type CardSource = Pick<
  DeckRow,
  | "id"
  | "displayName"
  | "country"
  | "tagline"
  | "socials"
  | "followers"
  | "total"
  | "claimed"
  | "coffeeLink"
  | "coffeeShown"
>;

/** A card as the browser draws it. */
export function cardView(
  card: CardSource,
  extra: Pick<
    DeckCard,
    "photoUrl" | "gain" | "rank" | "climbed" | "fresh" | "badges" | "promotedFrom" | "packages" | "verified"
  >,
): DeckCard {
  return {
    ...extra,
    id: card.id,
    displayName: card.displayName,
    country: card.country,
    countryCode: countryCode(card.country),
    tagline: card.tagline?.trim() || null,
    followers: card.total,
    tier: tierOf(card.total),
    channels: CARD_SOCIALS.flatMap((social) => {
      const link = card.socials[social.value]?.trim();
      if (!link) return [];
      const followers = "audience" in social ? card.followers[social.value] : null;
      return [{ place: social.value, label: social.label, link, followers }];
    }),
    claimed: card.claimed,
    // The browser is never given a link its owner has turned off.
    coffee: card.claimed && card.coffeeShown ? card.coffeeLink : null,
  };
}

/** A card of the deck, before its photo is signed. */
type Dealt = {
  row: DeckRow;
  rank: number | null;
  badges: Badge[];
  promotedFrom: Tier | null;
  packages: OfferedPackage[];
};

/** A number for each card that `day` shuffles, the same all that day
    (FNV-1a over the card's id and the day). */
function dayOrder(id: string, day: string) {
  let hash = 0x811c9dc5;
  for (const char of `${id} ${day}`) hash = Math.imul(hash ^ char.charCodeAt(0), 0x01000193);
  return hash >>> 0;
}

const byName = (a: DeckRow, b: DeckRow) =>
  a.displayName.toLowerCase().localeCompare(b.displayName.toLowerCase()) || a.id.localeCompare(b.id);
const mostFollowed = (a: DeckRow, b: DeckRow) => b.total - a.total || byName(a, b);
/** The week's gain as a share of last week's figure, or -1 with no gain to compare. */
const growthShare = (row: DeckRow) => (row.growth && row.growth.before > 0 ? row.growth.gain / row.growth.before : -1);

/** The ids of `lists` in turn, each once, and after them every other card, the most followed first. */
function dealOrder(rows: DeckRow[], ...lists: DeckRow[][]) {
  const ids = new Set(lists.flat().map((row) => row.id));
  return [...ids, ...rows.filter((row) => !ids.has(row.id)).sort(mostFollowed).map((row) => row.id)];
}

async function deck(day: string) {
  "use cache";
  cacheLife("hours");
  cacheTag(DECK_TAG);
  const [{ rows, week }, offers] = await Promise.all([deckRows(), offeredPackages()]);
  const packages = new Map<string, OfferedPackage[]>();
  for (const { cardId, pack } of offers) packages.set(cardId, [...(packages.get(cardId) ?? []), pack]);

  const rising = rows
    .filter((row) => row.growth && row.growth.gain > 0 && row.growth.before >= RISING_FROM)
    .sort((a, b) => growthShare(b) - growthShare(a) || byName(a, b));
  const gainers = rows
    .filter((row) => row.growth && row.growth.gain > 0)
    .sort((a, b) => b.growth!.gain - a.growth!.gain || byName(a, b));
  const newest = rows
    .filter((row) => row.firstWeek)
    .sort((a, b) => b.firstWeek!.localeCompare(a.firstWeek!) || mostFollowed(a, b));
  // New: first counted in the last two readings, but not in the very
  // first reading of all, whose creators are where the count began.
  const since = week && weekBefore(week);
  const start = newest.at(-1)?.firstWeek;
  const fresh = since ? newest.filter((row) => row.firstWeek! >= since && row.firstWeek !== start) : [];
  const spotlight = rows
    .filter((row) => row.total > 0 && row.total < SPOTLIGHT_BELOW)
    .sort((a, b) => dayOrder(a.id, day) - dayOrder(b.id, day))
    .slice(0, 1);
  // The newest: whoever was approved most lately, the most followed first among those approved together.
  const approved = rows
    .filter((row) => row.approvedAt)
    .sort((a, b) => b.approvedAt!.localeCompare(a.approvedAt!) || mostFollowed(a, b));
  const risingTop = rising.slice(0, BADGE_TOP);
  const gainersTop = gainers.slice(0, BADGE_TOP);

  const earned: Record<Badge, DeckRow[]> = { spotlight, rising: risingTop, gainer: gainersTop, new: fresh };
  const holders = Object.fromEntries(BADGES.map(({ value }) => [value, new Set(earned[value].map((row) => row.id))]));
  // The place among the most followed, for everybody with a count.
  const followed = rows.filter((row) => row.total > 0).sort(mostFollowed);
  const ranks = new Map(followed.map((row, index) => [row.id, index + 1]));

  /* The week's picks (WEEK_PICKS): the first few of each kind, nobody
     twice. Someone already picked gives their place to the next of the
     kind; a kind with nobody in it this week is left out. */
  const kinds: Record<WeekPick, DeckRow[]> = {
    spotlight,
    newest: approved,
    followed,
    rising: risingTop,
    gainer: gainersTop,
  };
  const taken = new Set<string>();
  const picks = WEEK_PICKS.flatMap(({ value, count }) => {
    const chosen = kinds[value].filter((row) => !taken.has(row.id)).slice(0, count);
    for (const row of chosen) taken.add(row.id);
    return chosen.length > 0 ? [{ value, rows: chosen }] : [];
  });

  const cards = new Map<string, Dealt>(
    rows.map((row) => {
      const tier = tierOf(row.total);
      // Last week's tier is this week's less what the week added.
      const before = row.gain === null ? tier : tierOf(row.total - row.gain);
      return [
        row.id,
        {
          row,
          rank: ranks.get(row.id) ?? null,
          badges: BADGES.filter(({ value }) => holders[value].has(row.id)).map(({ value }) => value),
          promotedFrom: isPromotion(before, tier) ? before : null,
          packages: packages.get(row.id) ?? [],
        },
      ];
    }),
  );

  // Within a tier, whoever grew most for their size leads.
  const byTier = TIERS.map(({ value }) =>
    rows
      .filter((row) => tierOf(row.total) === value)
      .sort((a, b) => growthShare(b) - growthShare(a) || mostFollowed(a, b)),
  );
  const orders: Record<CreatorSort, string[]> = {
    week: dealOrder(rows, ...picks.map((pick) => pick.rows), risingTop, gainersTop, fresh, ...byTier),
    followed: dealOrder(rows, followed),
    rising: dealOrder(rows, rising),
    gainers: dealOrder(rows, gainers),
    newest: dealOrder(rows, approved),
  };

  const counts = new Map<string, number>();
  for (const { country } of rows) if (country) counts.set(country, (counts.get(country) ?? 0) + 1);
  const countries = [...counts]
    .map(([country, count]) => ({ country, count }))
    .sort((a, b) => b.count - a.count || a.country.localeCompare(b.country));

  return {
    cards,
    orders,
    // The head of the week's order, kind by kind, as ids.
    picks: picks.map(({ value, rows: chosen }) => ({ value, ids: chosen.map((row) => row.id) })),
    countries,
    // The week the badges are for, as words ("23 Nov 2026").
    week: week && formatDate(week),
  };
}

/** Today's deck. Read at request time: the spotlight changes at midnight UTC. */
async function today() {
  await connection();
  return deck(new Date().toISOString().slice(0, 10));
}

async function shown({ row, rank, badges, promotedFrom, packages }: Dealt): Promise<DeckCard> {
  return cardView(row, {
    photoUrl: await cardPhotoUrl(row),
    gain: row.gain,
    rank,
    climbed: rank !== null && row.rankBefore !== null ? row.rankBefore - rank : null,
    fresh: rank !== null && row.newToRanking,
    badges,
    promotedFrom,
    packages: packages.length,
    verified: true,
  });
}

/* The badge a kind of pick is for. A card picked for it wears that badge
   on its front, under the kind's heading, rather than its most important
   one: a top gainer who is also a rising star says "Top gainer" there. */
const PICK_BADGE: Partial<Record<WeekPick, Badge>> = {
  spotlight: "spotlight",
  rising: "rising",
  gainer: "gainer",
  newest: "new",
};

/** The week's picks, kind by kind, with their photos signed. */
function pickGroups(picks: { value: WeekPick; ids: string[] }[], cards: Map<string, Dealt>): Promise<PickGroup[]> {
  return Promise.all(
    picks.map(async ({ value, ids }) => {
      const lead = PICK_BADGE[value];
      const group = await Promise.all(
        ids.map(async (id) => {
          const card = await shown(cards.get(id)!);
          if (!lead || !card.badges.includes(lead)) return card;
          return { ...card, badges: [lead, ...card.badges.filter((badge) => badge !== lead)] };
        }),
      );
      return { value, cards: group };
    }),
  );
}

/** The cards a view of the directory shows, and what its filters need:
    how many cards the view holds and the deck holds, and the countries
    with the most cards first. "This week" with nothing filtered out opens
    with the week's picks, kind by kind (`picks`), and `cards` is everyone
    after them; they count toward the view's number. Any other view is
    `cards` alone. */
export async function directory(view: CreatorsView) {
  const { cards, orders, picks, countries } = await today();
  if (view.sort === ALL_CREATORS.sort && !isNarrowed(view)) {
    // The week's order begins with the picks, in turn.
    const head = picks.reduce((sum, { ids }) => sum + ids.length, 0);
    const [groups, rest] = await Promise.all([
      pickGroups(picks, cards),
      Promise.all(orders.week.slice(head, Math.max(head, view.count)).map((id) => shown(cards.get(id)!))),
    ]);
    return { picks: groups, cards: rest, matching: cards.size, total: cards.size, countries };
  }
  const q = view.q.toLowerCase();
  const matching = orders[view.sort]
    .map((id) => cards.get(id)!)
    .filter(
      ({ row }) =>
        (!q || row.displayName.toLowerCase().includes(q)) &&
        (!view.country || row.country === view.country) &&
        (!view.tier || tierOf(row.total) === view.tier) &&
        (!view.channel || (row.followers[view.channel] ?? 0) > 0),
    );
  return {
    picks: [] as PickGroup[],
    cards: await Promise.all(matching.slice(0, view.count).map(shown)),
    matching: matching.length,
    total: cards.size,
    countries,
  };
}

/** The week's picks, kind by kind, for the home page. */
export async function showcase() {
  const { cards, picks } = await today();
  return pickGroups(picks, cards);
}

/** One public card, for its own page and its pictures, with the week
    its badges are for and the packages its creator offers; null when there
    is no such card in the deck. */
export async function deckCard(id: string) {
  const { cards, week } = await today();
  const dealt = cards.get(id);
  return dealt ? { card: await shown(dealt), week, packages: dealt.packages } : null;
}

/** A creator who is open to work, with what they offer. */
export type OpenCreator = { card: DeckCard; packages: OfferedPackage[] };

/** The creators with packages, in this week's order, and the places their
    packages are for, in the order the card lists places. With a `place`,
    only the creators with a package for it, and only those packages. */
export async function openToWork(place: CardSocial | null) {
  const { cards, orders } = await today();
  const open = orders.week.map((id) => cards.get(id)!).filter((dealt) => dealt.packages.length > 0);
  const creators = open
    .map((dealt) => ({
      dealt,
      packages: place ? dealt.packages.filter((pack) => pack.platform === place) : dealt.packages,
    }))
    .filter(({ packages }) => packages.length > 0);
  return {
    creators: await Promise.all(
      creators.map(async ({ dealt, packages }): Promise<OpenCreator> => ({ card: await shown(dealt), packages })),
    ),
    total: open.length,
    places: CARD_SOCIALS.filter(({ value }) =>
      open.some((dealt) => dealt.packages.some((pack) => pack.platform === value)),
    ).map(({ value, label }) => ({ value, label })),
  };
}

/** The approved card of the person looking, so their own card offers them
    its form rather than a claim; null for anybody else. The cards are
    public: without a session they are shown as to a visitor. */
export async function viewerCardId(): Promise<string | null> {
  try {
    const user = await getCurrentUser();
    const card = user ? await getMyCard(user.id) : null;
    return card?.status === "approved" ? card.id : null;
  } catch (error) {
    unstable_rethrow(error);
    console.error("[creators] could not read the session", forLog(error));
    return null;
  }
}
