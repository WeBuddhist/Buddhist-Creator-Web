import { CARD_PATH, COUNTED_SOCIALS, type CardSocial, type CountedSocial } from "@/lib/creator-card";
import { BADGE_TOP, SPOTLIGHT_BELOW, TIERS, type Badge, type Tier } from "@/lib/creator-tiers";
import { formatCount } from "@/lib/format";

/* The creators page: its copy, the card every creator has, and how the
   directory of cards is being looked at. The search, the filters, the
   order and how many cards are shown live in the URL, so a view can be
   shared, reloaded and gone back to. No server imports, so the filters
   build the same links the page does. */

export const CREATORS_PATH = "/creators";

/** The id the directory scrolls back to when a filter changes. */
export const DIRECTORY_ID = "directory";

/** A creator's own page: their card, with a link of its own to share. */
export const creatorHref = (cardId: string) => `${CREATORS_PATH}/${cardId}`;

/** The packages on a creator's own page, and the way straight to them. */
export const PACKAGES_ID = "packages";
export const creatorPackagesHref = (cardId: string) => `${creatorHref(cardId)}#${PACKAGES_ID}`;

/** Where claiming a card starts: the creator card page, which asks for a
    sign-in first and comes back with the card still named. */
export const claimHref = (cardId: string) => `${CARD_PATH}?claim=${cardId}`;

export const CREATORS_PAGE = {
  eyebrow: "Creators",
  title: "The creators sharing the Dharma",
  description:
    "Monastics, teachers, lay practitioners and organizations who carry the Dharma on their own channels. Find them, follow them, and add your own card.",
} as const;

/** The audience, at last week's reading, a creator needs to wear the
    rising star badge: below it a handful of followers is a large share
    of a small count. */
export const RISING_FROM = 5_000;

/* The rankings of the creator's own page (app/(site)/creator-card): all
   counted places together, and each one by itself. */
export type RankPlace = "all" | CountedSocial;

export const RANK_PLACES: readonly RankPlace[] = ["all", ...COUNTED_SOCIALS.map(({ value }) => value)];

/** The places growth is measured in: all but Douyin, which is read every
    three months, so its week-on-week change is nothing for twelve weeks
    and then three months' worth at once. */
export const GROWTH_SOCIALS: readonly CountedSocial[] = COUNTED_SOCIALS.map(({ value }) => value).filter(
  (value) => value !== "douyin",
);

/** Names as a sentence lists them: "YouTube, Instagram and TikTok". */
const listed = (names: readonly string[]) =>
  names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : (names[0] ?? "");

const placeName = (value: CountedSocial) => COUNTED_SOCIALS.find((social) => social.value === value)!.label;

/* How the week's spotlight, rising stars and top gainers are chosen, in
   words, for the home page. Written from the same numbers the deck gives
   them out by (lib/creator-deck.ts), so the words cannot drift from it. */
export const BADGE_RULES = {
  title: "How the badges are chosen",
  badges: [
    {
      value: "spotlight",
      rule: `One creator with fewer than ${formatCount(SPOTLIGHT_BELOW)} followers, picked at random each day, so smaller creators are seen too.`,
    },
    {
      value: "rising",
      rule: `The ${BADGE_TOP} creators who grew the most since last week as a share of their followers. Only creators with ${formatCount(RISING_FROM)} followers or more can be one.`,
    },
    {
      value: "gainer",
      rule: `The ${BADGE_TOP} creators who gained the most followers since last week, whatever their size.`,
    },
  ] satisfies readonly { value: Badge; rule: string }[],
  note: `Followers are counted every week on ${listed(GROWTH_SOCIALS.map(placeName))}, and growth compares this week's count with last week's. Douyin is counted every three months, so it is left out of growth.`,
} as const;

/* The head of "This week", on the home page and at the top of the
   directory: a few creators of each kind, each kind under its own
   heading. The day's spotlight and the creator approved most lately
   stand side by side, then two of each of the rest. A creator stands in
   the first kind they are picked for, and the next of a later kind takes
   their place there. The counts are the columns a kind spans (one or
   two), and add up to two full rows of four. The spotlight picks one
   creator a day, so its count stays 1. */
export type WeekPick = "spotlight" | "newest" | "followed" | "rising" | "gainer";

export const WEEK_PICKS = [
  { value: "spotlight", title: "Spotlight", count: 1 },
  { value: "newest", title: "Newest", count: 1 },
  { value: "followed", title: "Most followed", count: 2 },
  { value: "rising", title: "Rising stars", count: 2 },
  { value: "gainer", title: "Top gainers", count: 2 },
] as const satisfies readonly { value: WeekPick; title: string; count: 1 | 2 }[];

/** One kind of the week's picks, as the browser gets it. */
export type PickGroup = { value: WeekPick; cards: DeckCard[] };

/* ---------------------------------------------------------------------- */
/* The card                                                                */
/* ---------------------------------------------------------------------- */

/** One of a creator's channels, with the audience read there. */
type CardChannel = {
  place: CardSocial;
  label: string;
  link: string;
  /** Null where no count is kept (X, a website), or none is yet. */
  followers: number | null;
};

/** A creator card as the browser gets it (components/creator-card/tier-card.tsx). */
export type DeckCard = {
  id: string;
  displayName: string;
  country: string | null;
  /** The country's ISO code, for its flag; null when it has none we know. */
  countryCode: string | null;
  photoUrl: string | null;
  tagline: string | null;
  /** The followers of all counted channels together. */
  followers: number;
  /** Followers gained since last week's reading; null with nothing to compare. */
  gain: number | null;
  /** Its place among the most followed creators; null with no followers counted. */
  rank: number | null;
  /** Places gained on that ranking since last week, less than nothing for
      places lost; null with no place last week to compare with. */
  climbed: number | null;
  /** On the ranking for the first time this week. */
  fresh: boolean;
  tier: Tier;
  /** Last week's tier, when this week's reading moved the creator up. */
  promotedFrom: Tier | null;
  /** This week's badges, the most important first (BADGES). */
  badges: Badge[];
  /** Every link the card has, in the order the form lists places. */
  channels: CardChannel[];
  /** Somebody owns the card: its creator made it, or claimed the one our team made. */
  claimed: boolean;
  /** The creator's Buy Me a Coffee page; null when they have none, or have
      turned it off. */
  coffee: string | null;
  /** How many packages the creator offers to businesses (lib/collab.ts). */
  packages: number;
  /** Approved by our team and counted, so it is in the directory. */
  verified: boolean;
};

export const CREATOR_CARD = {
  followers: "Followers",
  flip: "Turn over",
  flipBack: "Turn back to the front",
  hint: "Tap the card to turn it over.",
  earnedOn: (week: string) => `week of ${week}`,
  promoted: (tier: string) => `Promoted to ${tier}`,
  claim: "Claim this card",
  claimed: "Claimed",
  /** Heard with the front of a card nobody owns yet. */
  unclaimed: "not claimed yet",
  /** The back of the card, where focus goes when a press turns it over. */
  back: (name: string) => `Back of the card for ${name}`,
  work: { action: "Work with me", about: (name: string) => `See the packages ${name} offers` },
  coffee: (name: string) => `Buy ${name} a coffee (opens in new tab)`,
  edit: "Edit your card",
  complete: "Complete your card",
  share: "Share",
} as const;

/* ---------------------------------------------------------------------- */
/* The directory                                                           */
/* ---------------------------------------------------------------------- */

/* The orders the cards can be dealt in. "This week" is the default: the
   day's spotlight, the week's rising stars and top gainers, the creators
   new to the count, then every tier from gold down, each led by whoever
   grew most for their size. So the first screen changes with every
   reading. "Most followed" is the plain ranking. */
export const CREATOR_SORTS = [
  { value: "week", label: "This week" },
  { value: "followed", label: "Most followed" },
  { value: "rising", label: "Rising stars" },
  { value: "gainers", label: "Top gainers" },
  { value: "newest", label: "Newest" },
] as const;

export type CreatorSort = (typeof CREATOR_SORTS)[number]["value"];

/** How many cards the directory opens on, and how many more it loads each
    time its foot scrolls into view: fewer on a phone, where they stand
    two to a row. */
export const DIRECTORY_FIRST = 20;
export const DIRECTORY_MORE = { narrow: 12, wide: 20 } as const;
/** No view shows more than this many, whatever its URL asks. */
const DIRECTORY_MAX = 2_000;

export const SEARCH_MAX = 80;

export type CreatorsView = {
  /** Part of a name, as typed. Empty for no search. */
  q: string;
  /** A country's name, or null for all of them. */
  country: string | null;
  tier: Tier | null;
  /** Only creators counted on this channel; null for any. */
  channel: CountedSocial | null;
  sort: CreatorSort;
  /** How many cards are shown. */
  count: number;
};

export const ALL_CREATORS: CreatorsView = {
  q: "",
  country: null,
  tier: null,
  channel: null,
  sort: "week",
  count: DIRECTORY_FIRST,
};

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

/** The view a URL asks for. Anything it does not name, or names wrong, is
    the default. */
export function creatorsView(params: Record<string, string | string[] | undefined>): CreatorsView {
  const count = Math.floor(Number(first(params.count)));
  return {
    q: first(params.q).replace(/\s+/g, " ").trim().slice(0, SEARCH_MAX),
    country: first(params.country).trim().slice(0, SEARCH_MAX) || null,
    tier: TIERS.find(({ value }) => value === first(params.tier))?.value ?? null,
    channel: COUNTED_SOCIALS.find(({ value }) => value === first(params.channel))?.value ?? null,
    sort: CREATOR_SORTS.find(({ value }) => value === first(params.sort))?.value ?? ALL_CREATORS.sort,
    count: Number.isFinite(count) ? Math.min(Math.max(count, DIRECTORY_FIRST), DIRECTORY_MAX) : DIRECTORY_FIRST,
  };
}

export function sameCreatorsView(a: CreatorsView, b: CreatorsView) {
  return (Object.keys(ALL_CREATORS) as (keyof CreatorsView)[]).every((key) => a[key] === b[key]);
}

/** Whether a view leaves any creator out. The order and the count do not. */
export const isNarrowed = (view: CreatorsView) => !!(view.q || view.country || view.tier || view.channel);

/** The URL for a view. Whatever is the default is left out, so the whole
    directory stays at /creators. `anchor` lands on the directory rather
    than the top of the page. */
export function creatorsHref(view: Partial<CreatorsView>, anchor = true) {
  const params = new URLSearchParams();
  for (const key of Object.keys(ALL_CREATORS) as (keyof CreatorsView)[]) {
    const value = typeof view[key] === "string" ? (view[key] as string).trim() : view[key];
    if (value != null && value !== "" && value !== ALL_CREATORS[key]) params.set(key, String(value));
  }
  const query = params.toString();
  return `${CREATORS_PATH}${query ? `?${query}` : ""}${anchor ? `#${DIRECTORY_ID}` : ""}`;
}

export const CREATORS_DIRECTORY = {
  title: "Find a creator",
  /* The invitation to make a creator card (app/(site)/creator-card). */
  card: {
    action: "Create your creator card",
    note: "Share the Dharma on your own channel? Tell us who you are and what you make. Our team reads every card.",
  },
  hint: "Click or tap a card to turn it over to the creator's channels.",
  /** Over everyone after the week's picks. */
  rest: "More creators",
  search: "Search by name",
  sort: "Order",
  tier: "Tier",
  channel: "Channel",
  country: "Country",
  all: "All",
  allCountries: "All countries",
  clear: "Clear filters",
  /** Where scripts do not run, so the cards cannot load as they scroll in. */
  more: "Show more creators",
  loading: "Loading more creators…",
  empty: {
    title: "No creators here yet",
    description: "Creator cards appear here once our team has approved them and counted their followers.",
  },
  none: {
    title: "No creator matches",
    description: "Try part of a name, or take a filter off.",
  },
} as const;

/* On the home page: the week's picks (WEEK_PICKS), and the way on to the
   rest; under them the invitation to a creator who has no card. */
export const CREATORS_SHOWCASE = {
  eyebrow: "Creators",
  title: "Buddhist creators this week",
  description:
    "Every creator has a card. Its colour comes from their followers: gold, silver, bronze and white. Its badge says who is growing this week, whatever their size.",
  all: "See all creators",
  invite: {
    eyebrow: "For creators",
    title: "Not on the list yet?",
    description:
      "If you share the Dharma on your own channel, create your creator card. Our team reads every card. Once yours is approved we count your followers, and you are in the directory. We count them again every week.",
    create: "Create your creator card",
    browse: "Browse all Buddhist creators",
  },
} as const;

/* The way to /collaborate, which has no place in the header: on the home
   page and the creators page (components/creators/work-with-creator.tsx). */
export const WORK_WITH_A_CREATOR = {
  eyebrow: "For businesses",
  title: "Work with a Buddhist creator",
  description:
    "Creators list what they can make for you, with a price. Choose one and send a request. If they say yes, you get each other’s contact details.",
  action: "See what creators offer",
} as const;
