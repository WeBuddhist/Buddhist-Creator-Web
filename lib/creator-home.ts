import "server-only";
import { countryCode } from "@/lib/countries";
import {
  AUDIENCE_BANDS,
  CARD_SOCIALS,
  audienceBand,
  type CardContent,
  type CardSocial,
} from "@/lib/creator-card";
import {
  audienceSpread,
  cardFollowers,
  cardLinkChecks,
  cardStandings,
  countryStanding,
  networkAudience,
  type Standing,
} from "@/lib/creator-cards";
import { cardPhotoUrl, cardView, deckCard } from "@/lib/creator-deck";
import type { DeckCard } from "@/lib/creators";
import type { CreatorCard, CreatorCardStatus, FollowerCheckStatus } from "@/lib/db/schema";
import { forLog } from "@/lib/log-error";

/* The creator's own page, as it is handed over to be drawn
   (app/(site)/creator-card): the card, where it stands, each channel's
   own figure and place, how the creators are spread around it, and what
   it adds to the network's audience. It is made for the card's owner from
   their session and goes to nobody else, so it may describe a card that
   is not public yet.

   Only an approved card stands anywhere: a card that is with our team, or
   was sent back, is on no board, so it has its details and its figures
   and no place. */

/** One of the card's links. A counted one has its figure and, once the
    card is approved, its place on that channel's board. */
export type HomeChannel = {
  place: CardSocial;
  label: string;
  link: string;
  /** What the place calls its audience, "Subscribers"; null where no count is kept. */
  audience: string | null;
  followers: number | null;
  gain: number | null;
  standing: Standing | null;
  /** Where the latest reading of this link stands; null before the first. */
  check: { status: FollowerCheckStatus; checkedAt: string } | null;
};

/** Everybody the network's creators reach, for the mission's meter. */
export type HomeNetwork = { followers: number; creators: number };

export type CardHome = {
  status: CreatorCardStatus;
  /** Written for a rejection; null otherwise. */
  reviewNote: string | null;
  submittedAt: string | null;
  card: CardContent & { countryCode: string | null };
  /** The card as it is drawn: the one the directory shows, once it is approved. */
  view: DeckCard;
  /** The followers of all counted channels together. */
  followers: number;
  /** Since last week's reading, on all channels; null with nothing to compare. */
  gain: number | null;
  /** On the board of all channels. */
  standing: Standing | null;
  /** Among the creators of the card's own country, when there is more than one. */
  inCountry: { rank: number; outOf: number } | null;
  channels: HomeChannel[];
  /** The band the card's audience is in, and how many creators each band
      holds; null for a card with no place. */
  bands: { own: number; counts: number[]; creators: number } | null;
  network: HomeNetwork | null;
  /** When the counts were last read. */
  readAt: string | null;
};

/** The network's audience for the mission's meter, or null when it cannot
    be read: the page stands without it. */
export async function homeNetwork(): Promise<HomeNetwork | null> {
  try {
    const { followers, creators } = await networkAudience();
    return followers > 0 ? { followers, creators } : null;
  } catch (error) {
    console.error("[creator-card] could not read the network's audience", forLog(error));
    return null;
  }
}

export async function cardHome(row: CreatorCard, user: { picture: string | null }): Promise<CardHome> {
  const approved = row.status === "approved";
  const [photoUrl, checks, ranked, dealt, inCountry, spread, network] = await Promise.all([
    cardPhotoUrl({ photoKey: row.photoKey, ownerPicture: user.picture }),
    cardLinkChecks(row),
    approved ? cardStandings(row.id) : null,
    approved ? deckCard(row.id) : null,
    countryStanding(row),
    approved ? audienceSpread() : null,
    homeNetwork(),
  ]);

  const figures = cardFollowers(row);
  const standings = ranked?.standings ?? {};
  const overall = standings.all ?? null;
  const followers = Number(row.totalFollowers);
  const creators = spread?.reduce((sum, count) => sum + count, 0) ?? 0;

  return {
    status: row.status,
    reviewNote: row.status === "rejected" ? row.reviewNote : null,
    submittedAt: row.submittedAt?.toISOString() ?? null,
    card: {
      photoUrl,
      displayName: row.displayName,
      country: row.country,
      countryCode: countryCode(row.country),
      creatorType: row.creatorType,
      languages: row.languages,
      languagesOther: row.languagesOther,
      contentTypes: row.contentTypes,
      contentTypesOther: row.contentTypesOther,
      tagline: row.tagline,
      socials: row.socials,
      totalFollowers: followers,
    },
    // Not in the directory yet: drawn from the card itself, with no badges.
    view:
      dealt?.card ??
      cardView(
        { ...row, followers: figures, total: followers, claimed: row.userId !== null },
        { photoUrl, gain: null, rank: null, climbed: null, fresh: false, badges: [], promotedFrom: null, packages: 0, verified: false },
      ),
    followers,
    gain: overall?.gain ?? null,
    standing: overall,
    // "First of one" says nothing.
    inCountry: inCountry && inCountry.outOf > 1 ? inCountry : null,
    channels: CARD_SOCIALS.flatMap((social): HomeChannel[] => {
      const link = row.socials[social.value]?.trim();
      if (!link) return [];
      const counted = "audience" in social ? social.value : null;
      const standing = counted ? standings[counted] : undefined;
      const check = counted ? checks[counted] : undefined;
      return [
        {
          place: social.value,
          label: social.label,
          link,
          audience: "audience" in social ? social.audience : null,
          followers: counted ? figures[counted] : null,
          gain: standing?.gain ?? null,
          standing: standing ?? null,
          check: check ? { status: check.status, checkedAt: check.checkedAt.toISOString() } : null,
        },
      ];
    }),
    bands:
      overall && spread && creators > 0
        ? { own: audienceBand(followers), counts: spread, creators }
        : null,
    network,
    readAt: ranked?.readAt?.toISOString() ?? null,
  };
}

/** How many more followers take an audience into the next band, and where
    that band starts; null in the last one. */
export function nextBand(followers: number) {
  const next = AUDIENCE_BANDS[audienceBand(followers) + 1];
  return next ? { toGo: next.from - followers, from: next.from } : null;
}
