# Follower counts, tiers and badges

Follower counts are kept for YouTube, Instagram, TikTok, Facebook and
Douyin. Nobody types them: each link is read from the platform. They set
each creator card's tier, give out the week's badges, order the
directory and feed the mission's progress bar. They are never part of a
card's review.

## Where the counts come from

| Platform | Source | Cost | How often |
| --- | --- | --- | --- |
| YouTube | YouTube Data API v3 (`lib/youtube.ts`) | Free | Every week |
| Instagram, TikTok, Facebook | [SocialCrawl](https://www.socialcrawl.dev) profile endpoints (`lib/socialcrawl.ts`) | 1 credit per account | Every week |
| Douyin | SocialCrawl | 6 credits per account | Every three months: December, March, June, September |

YouTube rounds subscriber counts to three figures (2,970,000; 24,900), so a
large channel moves in steps.

## The daily run

`.github/workflows/follower-refresh.yml` runs every day at 01:17 UTC and
POSTs to `/api/cron/follower-refresh` with `CRON_SECRET` as a bearer
token. The work is in `lib/follower-refresh.ts`.

- **The first run of a week** (Monday, UTC) makes every YouTube, Instagram,
  TikTok and Facebook link due. **The first run of December, March, June
  and September** makes every Douyin link due.
- **Other days** read only links added since and attempts that failed.
- **One call works for about a minute** and replies with how many links are
  left. The workflow calls again, up to ten times, until none are.
- **Only approved cards are read**, since a reading costs a credit.
- **A link that cannot be read keeps the count it had** and shows at
  `/admin/creator-cards/followers`: an account that is gone, a hidden
  count, a personal Facebook profile.
- **A reading belongs to a link.** Rows store the link in the form links
  are compared in (`socialLinkKey`). A card whose link changes loses that
  platform's count until the card is approved again and the new account is
  read.

The workflow's logs are public, so the endpoint answers with totals only.

### The first reading, on approval

A card's followers are read as an admin approves it (`readCardLinks`, from
`reviewCardAction`), not at the next daily run, because a card is public
only once it has a figure. What could not be read then (a service down, no
credits) stays due, and the daily run tries it.

No link is paid for twice:

- only the review that takes a card from not approved to approved reads it.
  That is settled under a lock on the card, so two approvals at once, or
  pressing Approve again, read nothing more;
- a link already read this week (this quarter for Douyin) is left alone, so
  undoing a review and approving again costs nothing;
- a daily run that starts while a card is being read leaves that card out.
  This one is kept in the server's memory, so it holds for one instance of
  the site.

### A full reading by hand

"Run workflow" on the Actions tab, with its box ticked, reads every link
again now except Douyin's, and writes over the week's rows. It costs a
SocialCrawl credit for each Instagram, TikTok and Facebook link. See
[Operations](../operations.md#follower-refresh).

## How readings are stored

One row per card, platform and week in `creator_follower_checks`, the week
named by its Monday (UTC): the figure, the outcome (`ok`, `not_found`,
`unreadable`, `error`), and the account's own id and handle. This is the
history week-on-week change is worked out from. The card's `*_followers`
column holds the latest figure, and the database adds them up in
`total_followers`.

Douyin has no row in the weeks it is not read; its figure then is its
latest. The first readings, of November 2026, were kept by month and moved
to the week they were taken in, 16 November (migration `0030`).

## Tiers

A card's tier says how big the creator is, by the followers of all their
counted channels together, and nothing else. It is worked out from the
latest reading each time the cards are dealt, never stored, so a creator
moves up or down with the next weekly reading (`tierOf` in
`lib/creator-tiers.ts`).

| Tier | Followers | Card |
| --- | --- | --- |
| Gold | 5,000,000 and above | A gold crown with a lotus, and a gold rim, as the leaderboard's first place wore |
| Silver | 1,000,000 to 4,999,999 | A silver crown with clouds, and a silver rim |
| Bronze | 5,000 to 999,999 | A bronze crown with the endless knot's weave, and a bronze rim |
| White | Under 5,000 | A pale sky of clouds over pearl, in a brand-cyan rim |

Each boundary belongs to the tier above it: exactly 1,000,000 is Silver.
The tier's name is written on the card, so colour never carries it alone.
Each tier's colours (`TIER_LOOK`) are literals, measured for contrast in
that file, because the share picture is drawn by Satori and reads no CSS;
its patterns are made from them (`lib/card-patterns.ts`).

**Rank.** Every card with a count carries its place among the most
followed (the "Most followed" order), raised out of the crown, with the
places it moved since last week under it: a green ▲ and the number for a
climb, a red ▼ for a fall, a dash for the same place, "New" for a first
week. Last week's place is worked out from last week's readings, for the
links the card has now (`ranksFrom` in `lib/creator-cards.ts`).

**Promotion.** When this week's reading moves a creator up a tier
(the total less the week's gain was in a lower one), the card says
"Promoted to Silver" for the week, and the first time a browser shows it
the old tier's rim fades into the new one (once per browser, kept in
localStorage; not at all with reduced motion). A creator who moves down
gets no message.

## Badges

Badges say who is doing well this week, whatever their size. The front of
a card wears the most important that applies; the back lists them all.

| Badge, most important first | Who wears it |
| --- | --- |
| Spotlight | One creator a day with under 50,000 followers (`SPOTLIGHT_BELOW`), picked by a hash of the card and the UTC date, so the same for everybody that day |
| Rising star | The 10 (`BADGE_TOP`) who grew most since last week as a share of last week's figure, among creators who had 5,000 followers or more then (`RISING_FROM`) |
| Top gainer | The 10 who gained the most followers since last week |
| New | Creators first counted in the last two weekly readings, other than those of the very first reading, which is where the count began |

- **One week.** Growth compares the latest weekly reading with the one
  before, for the link the card has now. A channel added this week has no
  reading from last week, so it does not count as growth.
- **No Douyin in growth.** It is read every three months, so its weekly
  change is nothing for twelve weeks and then a quarter's worth at once.
  The growth badges leave it out (`GROWTH_SOCIALS`); the week's change on
  the card counts it.
- **Until there are two readings** nobody has a growth badge.
- **YouTube's rounding** shows here: a channel of 1.5 million moves in
  steps of 10,000, so it can be a top gainer in a week it crosses one.
- **Said on the home page.** Under the week's cards, "How the badges are
  chosen" puts the spotlight's, the rising stars' and the top gainers'
  rules into words (`BADGE_RULES` in `lib/creators.ts`). The words are
  built from `SPOTLIGHT_BELOW`, `BADGE_TOP` and `RISING_FROM`, so changing
  a number changes what the page says.

## The directory

Every public card (approved, and counted), at `/creators`, twenty at first and then twelve more
(on a phone) or twenty more (from `lg`) each time the foot of the list
scrolls within a screen of view (`components/creators/more-on-scroll.tsx`).
The search, the filters, the order and how many are shown are all in the
URL (`creatorsView` in `lib/creators.ts`), so a view can be shared; a load
replaces the history entry rather than adding one. Neither the list's foot
nor the site footer is a scroll anchor (`overflow-anchor: none`), so cards
that arrive while someone has scrolled into the footer come into view.
Without scripts a "Show more creators" link does the same.

| Order (`?sort=`) | Cards in this order |
| --- | --- |
| This week (default) | The week's picks (below), then the rest of the rising stars, the top gainers and the new creators, then every tier from Gold down, each led by whoever grew most for their size |
| Most followed (`followed`) | Followers now, the plain ranking |
| Rising stars (`rising`) | Growth as a share, then everyone else by followers |
| Top gainers (`gainers`) | Followers gained, then everyone else by followers |
| Newest (`newest`) | When each card was last approved (`reviewed_at`), latest first; a team card is approved as it is made |

Filters: name (`q`), `tier`, `channel` (counted there) and `country`.

**The week's picks.** In the default order with nothing filtered, the
directory opens with a few creators of each kind, each kind under its
own heading (`WEEK_PICKS` in `lib/creators.ts`): the day's spotlight and
the newest card side by side, then the 2 most followed, 2 rising stars
and 2 top gainers. That is two full rows of four from `md` and four rows
of two below it (three to a row would leave gaps, so the picks skip it).
The newest is the card approved most lately, as in the Newest order; a
creator's own card approved again after a change counts as approved then.
Nobody is picked twice: someone already shown under an earlier heading
gives their place to the next of the later kind, so the top gainers shown
are often not the week's two biggest, who tend to be among the most
followed. A card under a badge's heading wears that badge on its front.
Everyone else follows under "More creators". The home page shows the
picks alone.

**The deck is cached for an hour** (`lib/creator-deck.ts`, tag
`creator-deck`), since every view reads every public card and two weeks
of readings. The follower run, a card review and a change to the team's
cards mark it stale. Photos are signed after the cache, because their
addresses expire. The week's change on a card is the figure now less the
figure at the end of last week, for the same account (`figuresAsOf`), so
Douyin moves only in the week it is read.

**The creator's own page** still says where they stand by followers
("You are ranked #12 of 469"), on all channels and on each one, with the
places gained or lost since last week (`cardStandings`, `ranksBefore`).

## The mission's progress bar

On the home page (`components/mission.tsx`): the same counts added up
(`networkAudience`) against the mission's goal of 200 million by 2030
(`lib/mission.ts`). It counts followers, so someone who follows two
creators is counted twice.

## Setup

On the site: `YOUTUBE_API_KEY` (a Google Cloud key with the YouTube Data
API v3 enabled), `SOCIALCRAWL_API_KEY`, `CRON_SECRET`.

On the GitHub repository, as secrets: `CRON_SECRET` (same value) and
`FOLLOWER_REFRESH_URL` (the full address of `/api/cron/follower-refresh`).

## Where things are

| Piece | Where |
| --- | --- |
| What is due, and the run | `lib/follower-refresh.ts`, `lib/follower-reading.ts` |
| The two services | `lib/youtube.ts`, `lib/socialcrawl.ts` |
| The endpoint the schedule calls | `app/api/cron/follower-refresh/route.ts` |
| The schedule | `.github/workflows/follower-refresh.yml` |
| Two weeks of readings for every public card | `deckRows` in `lib/creator-cards.ts` |
| A creator's own ranks | `cardStandings` in `lib/creator-cards.ts` |
| Tiers, badges, their colours | `lib/creator-tiers.ts` |
| Badges given out, the orders, the cache | `lib/creator-deck.ts` |
| The directory's view in the URL | `lib/creators.ts` |
| Links that gave no count | `app/admin/creator-cards/followers/page.tsx` |
