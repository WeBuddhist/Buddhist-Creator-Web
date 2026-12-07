import { formatCount } from "@/lib/format";

/* A creator card's tier and its badges. The tier says how big a creator
   is and is set by the followers of all their counted channels together,
   nothing else. The badges say who is doing well this week, so a small
   creator who is growing is seen before a large one who is not. Both are
   worked out from the latest weekly reading each time they are read
   (lib/creator-deck.ts), so they cannot drift out of date.

   No server imports: the card draws itself from these in the browser, and
   the share picture (lib/card-share.tsx) from the same colours. */

export type Tier = "gold" | "silver" | "bronze" | "white";

/** The tiers from the top, each from its `from` followers (inclusive) up
    to the next one's. */
export const TIERS = [
  { value: "gold", label: "Gold", from: 5_000_000 },
  { value: "silver", label: "Silver", from: 1_000_000 },
  { value: "bronze", label: "Bronze", from: 5_000 },
  { value: "white", label: "White", from: 0 },
] as const satisfies readonly { value: Tier; label: string; from: number }[];

const tierAt = (tier: Tier) => TIERS.findIndex(({ value }) => value === tier);

export const tierOf = (followers: number): Tier => TIERS.find(({ from }) => followers >= from)?.value ?? "white";

export const tierLabel = (tier: Tier) => TIERS[tierAt(tier)].label;

/** Whether `to` is a higher tier than `from`. */
export const isPromotion = (from: Tier, to: Tier) => tierAt(to) < tierAt(from);

/** The followers a tier holds, as words: "1,000,000 to 4,999,999 followers". */
export function tierRange(tier: Tier) {
  const at = tierAt(tier);
  const { from } = TIERS[at];
  const above = TIERS[at - 1];
  if (!above) return `${formatCount(from)} followers and above`;
  if (from === 0) return `Under ${formatCount(above.from)} followers`;
  return `${formatCount(from)} to ${formatCount(above.from - 1)} followers`;
}

/* What each tier looks like: the metals the leaderboard's first three
   places wore, and for White the card every creator once had, a pale cyan
   sky over pearl inside a rim of brand cyan. The colours are literals, not
   tokens, because the share picture is drawn by Satori, which reads no
   CSS: the card sets them as custom properties (cardStyle in
   lib/card-patterns.ts) for its surface (`card-surface` in
   app/globals.css), and the picture uses them as they are.

   `mid` is the metal itself, `deep` its shadow, for lines; `light` and
   `pale` are the satin the words sit on; `rim` is the flat band round the
   card's edge. Ink measures 8.6:1 or more on the gold, 7.2:1 on the
   silver and 5.7:1 on the bronze `mid`, and more on everything lighter.
   On the white card `mid` is the sky at the head of its face, `pale` the
   pearl it clears to and `deep` its lines; brand cyan, the place's
   numeral there, measures 4.2:1 on the sky's darkest top and 5.3:1 or
   better from half way down. */
export const TIER_LOOK = {
  gold: { deep: "#b0760b", mid: "#f2b130", light: "#fbdc8e", pale: "#fff6dc", rim: "#f2b130" },
  silver: { deep: "#6f7a87", mid: "#a3adb8", light: "#d9dfe6", pale: "#f5f7f9", rim: "#a3adb8" },
  bronze: { deep: "#96562a", mid: "#cf8a4f", light: "#efc7a3", pale: "#fcefe4", rim: "#cf8a4f" },
  white: { deep: "#5b93a8", mid: "#c6e3ee", light: "#e9f3f7", pale: "#fbfdfe", rim: "#3393b5" },
} as const satisfies Record<Tier, { deep: string; mid: string; light: string; pale: string; rim: string }>;

/** A place's numeral, sized by how long it is as printed ("1,204" is
    five), in the card's em: it has the 5em beside the photo. */
export function rankSize(place: string) {
  if (place.length <= 2) return 3.25;
  if (place.length === 3) return 2.375;
  if (place.length <= 5) return 1.625;
  return 1.375;
}

/** How large a name is set on the card, in its em: as large as its
    length allows, so a long one wraps rather than being cut. The card and
    its share picture both read it. */
export function nameSize(name: string) {
  if (name.length > 40) return 1.0625;
  if (name.length > 22) return 1.1875;
  return 1.3125;
}

/** The audience under which a creator can be picked for the spotlight. */
export const SPOTLIGHT_BELOW = 50_000;

/** How many creators wear each of the growth badges. */
export const BADGE_TOP = 10;

export type Badge = "spotlight" | "rising" | "gainer" | "new";

/** The badges, most important first: the card's front wears the first
    that applies, and its back lists them all. */
export const BADGES = [
  {
    value: "spotlight",
    label: "Spotlight",
    explain: `Today's pick from creators under ${formatCount(SPOTLIGHT_BELOW)} followers`,
  },
  { value: "rising", label: "Rising star", explain: "Grew fastest for their size since last week" },
  { value: "gainer", label: "Top gainer", explain: "Gained the most followers since last week" },
  { value: "new", label: "New", explain: "Counted for the first time in the last two weeks" },
] as const satisfies readonly { value: Badge; label: string; explain: string }[];

export const badgeLabel = (badge: Badge) => BADGES.find(({ value }) => value === badge)!.label;
