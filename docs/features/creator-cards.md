# Creator cards

A creator card says who a creator is, what they make and where to find it:
a photo, display name, country, whether they create as a monastic, lay
practitioner, organization or teacher, the languages they publish in, the
kinds of content they make, one line about their work, and their links.

A card is public once it is approved **and** at least one of its channels
has been counted (`listed` in `lib/creator-cards.ts`). Public cards are in
the directory at `/creators`, each as a collectible card whose tier comes
from its followers and whose badge says how its week went (see
[Follower counts, tiers and badges](followers-tiers-and-badges.md)).
Every public card also has a page of its own, `/creators/<card id>`,
which is the link it is shared by.

Followers are read as a card is approved, so the two usually come together
(see [The first reading](followers-tiers-and-badges.md#the-first-reading-on-approval)).
A card with only a website or X link, or whose accounts cannot be read, has
no figure and stays out. Its admin page says so, and so does the creator's
own page. A figure stays through a later reading that fails, so a listed
card does not drop out.

There are two kinds of card:

- **A creator's own card**, made by a signed-in creator and reviewed by an
  admin.
- **A team card**, made by the team for a creator it knows. It has no
  owner (`user_id` is null), is approved as it is made, and can be claimed
  by the creator.

## A creator's own card

| Route | What |
| --- | --- |
| `/creator-card` | The creator's own page. Their card, where the review stands, their place among the most followed and what the week did to it, each channel's own figure and place, how creators are spread by audience, and their part in the mission's figure. Also where a claim waits |
| `/creator-card/edit` | The form, with the card drawn beside it as they type |

The form is only for making or changing a card. Sending it ends on
`/creator-card`. The actions (Submit for review, or Save changes, and
Cancel) float at the foot of the screen.

**Every change goes back to review**, even to an approved card, so nothing
is approved unread. A review names the card's `revision` and is refused if
the creator has changed the card since. Follower counts and other ranking
data never send a card back to review; the review verifies the creator. The
one change a creator can make with no review is turning their Buy Me a
Coffee button on or off, or taking its link away.

**The photo** is the picture from the sign-in account unless the creator
uploads one. An upload is cropped square, scaled to 512 px and compressed
in the browser, checked on the server (one WebP or JPEG, at most 512 KB),
and stored as a new object under `creator-cards/<user id>/`. The object it
replaces is deleted.

**On their page** the card is the same card the directory shows, with
"Edit your card" on its back where others see "Claim". A card waiting for
review, or sent back, is drawn from the card itself, white and with no
badges, and has no place yet.

## The card

One card for every creator (`components/creator-card/tier-card.tsx`), the
shape of a trading card (5:7), dressed as the leaderboard's first three
places were. Everything on it is measured in the card's own em, a
twentieth of its width, so it is drawn alike at any size. The surfaces are
CSS (`card-surface`, `card-engraving`, `card-keyline` and `card-back` in
`app/globals.css`); the patterns are SVG made in `lib/card-patterns.ts` from
the tier's colours and served once each from `/card-patterns/<name>.svg`
(prerendered at build); both reach the card as custom properties
(`cardStyle`). The share picture draws the same SVGs. What only WebGL could
do on the leaderboard's three cards (metal that mirrors the light, a film
whose colour shifts as the card turns) is not drawn: a directory shows
twenty cards at once.

- **Front:** the tier's metal crowns the head, carrying its own pattern: a
  lotus of three rings of petals on Gold, clouds on Silver, the endless
  knot's weave on Bronze, with a dark lip on its edge (White: a sky of
  clouds). The satin under it is engraved with fine waves, with our lion
  pressed into its middle, and a keyline runs inside the rim.
  Top left the tier's name, the place among the most followed raised out
  of the metal, and the places moved since last week (▲/▼); top right the
  flag; in the middle the photo with our lion seal on its edge
  (`components/creator-card/card-seal.tsx`). Under them the week's news
  (a promotion, the badge), the name (wrapped, never cut, set smaller when
  long), the country, the followers, what the week did to them, and the
  channels the count was read from.
- **Back:** our cloth, brand cyan with the same clouds, and the lion in the
  middle; the name, the line about their work, a button for each channel,
  and at the foot "Claim this card" (a card nobody owns), "Edit your
  card" (its owner), "Work with me" (a creator with public
  [packages](collaborations.md)) or "Claimed", with Share beside it, and
  between the two the creator's coffee button when they have one
  ([Buy Me a Coffee](#buy-me-a-coffee)).
- **On a narrow card** (two stand side by side on a phone, about 170 pixels
  each) the back's buttons, icons and words shrink with the card from their
  size on a 16rem one, down to a button of 24px and words of 11px. Size a
  new button there with `control` in `tier-card.tsx`, never in `rem`: it
  would not shrink. When a long description needs more room the lion gets
  smaller, and past that the back scrolls. A screen reader hears the
  creator's name with "Claim this card", and "not claimed yet" with the
  front of a card nobody owns.
- **Turning:** a press on the front turns it in 0.6 seconds, and a press
  on the back (outside its links and buttons) turns it back. Neither side
  shows a turn mark; the back has an arrow at its top for the keyboard,
  unseen until it has the keyboard's focus. Each side hides its own back,
  and the two stand 1px apart in depth, so the side facing you is always in
  front: never two sides at one depth, which Firefox drew flickering
  between them. The side turned away is inert from the start of the turn
  and hidden once it is over; hiding it half way, at a set time, made
  Firefox and Safari blink or show the front mirrored for a frame. Turned
  with the keyboard, focus follows to the other side's button (the arrow
  shows); turned with a mouse or finger, it goes to the back itself, with
  no ring. With reduced motion the turn is a fade.
- **Lean:** with a mouse the card leans toward the pointer and the seal's
  foil shows its colours; with reduced motion it keeps still.
- **In the directory** a card shows its front, and a click or a tap turns
  it over; resting the pointer on it does nothing. One card is turned at a
  time: turning another turns back the one turned before it
  (`components/creators/card-deck.tsx`). Nothing opens over the page, and
  the directory does not link to a card's own page; its address is what
  Share copies or shares.

## Buy Me a Coffee

The owner of a card, whether they made it or claimed it, can add their Buy
Me a Coffee page on the card's form (`/creator-card/edit`) and choose with a
switch whether the card shows it. A round coffee button then stands on the
back of the card, between "Claimed" and Share, and opens
their page in a new tab. A card nobody owns has no such button.

- **The link** (`coffee_link`) must be a page at `buymeacoffee.com/name` or
  `coff.ee/name`, the site's own short form (`isCoffeePage` in
  `lib/creator-card.ts`). A new or changed link goes to review like the rest
  of the card, because people are sent there to pay. The review page shows
  it and asks the admin to check that the page is the creator's own.
- **The switch** (`coffee_shown`) needs no review, and neither does taking
  the link away: the card keeps its status and revision and stays in the
  directory. While it is off the link is kept for its owner and is not sent
  to anybody's browser.
- **It never passes to anybody else.** Approving a claim and undoing one
  both clear it (`NO_COFFEE` in `lib/creator-cards.ts`), so nobody is paid
  through a card that is no longer theirs.

## Sharing a card

Any public card can be shared from the Share button on its back, from
its page, and from the owner's `/creator-card`
(`components/creator-card/share-card.tsx`). The drawer shows the picture
first. On a phone the picture button hands the file to the share sheet;
the picture can always be saved; and the link to the card's page goes to
the share sheet, or is copied where there is none.

| Shape | Route | Size |
| --- | --- | --- |
| Story | `/creators/<card id>/share/story` | 1080 × 1920 (9:16) |
| Post | `/creators/<card id>/share/post` | 1080 × 1350 (4:5) |
| Link preview | `/creators/<card id>/share/link` | 1200 × 630, the page's Open Graph image |

The picture is the card's front, drawn on the server with `next/og` in
`lib/card-share.tsx` from the same deck the directory shows, so it never
says more than the card's page. It is public and kept for an hour, as the
deck is.

Satori, which draws it, has no CSS variables, `color-mix`, grid, em
letter-spacing or serif, and cannot read WebP. Colours and tracking are
worked out by hand in that file, and photos are converted with `sharp`
before they go in. A style value that is `undefined` crashes it, so leave
such keys out. It draws a React fragment as a box of its own, so pass a
list of children where the layout matters.

## Review

Admins review at `/admin/creator-cards`: approve, or reject with a note the
creator reads on their card page.

| Page | What |
| --- | --- |
| `/admin/creator-cards` | All cards, by status, searchable by name. "Add a creator" |
| `/admin/creator-cards/[id]` | One card: review it, or decide a claim on it |
| `/admin/creator-cards/[id]/edit` | Edit a team card |
| `/admin/creator-cards/new` | Make a team card |
| `/admin/creator-cards/claims` | Claims waiting |
| `/admin/creator-cards/followers` | Links that gave no follower count |

## The team's cards

The first team cards came from the team's shared sheets, through
migrations (`0009`–`0013`, `0017`, `0026`–`0027`). Their pictures are the
creators' public profile pictures, stored under
`creator-cards/profile-pictures/`, or initials when there is none.

From the dashboard, without a migration:

- **Add a creator** makes a card from a name and at least one link.
- **Edit card** on a card nobody owns changes its name, country, line,
  links and photo. The editor never opens a card with an owner; that card
  is the creator's.
- **Remove** (superadmin only, after a confirmation).

Saving keeps the card approved, since the admin is the reviewer, and then:

- reads the follower count of each new or changed link at once
  (`readCardLinks`), so the count is on the card when it opens. YouTube is
  free; Instagram, TikTok and Facebook cost a SocialCrawl credit each and
  Douyin six. A link already read this week (this quarter for Douyin) is
  not read again;
- refuses a link another card already has, since one account is one
  creator;
- gives a card with no photo the profile picture the reading brought
  (`lib/team-card-photo.ts`), fetched only from the hosts such pictures are
  served from.

## Claims

A team card can be claimed. **A claim is a request, never a transfer.**
Signing in proves an email address, not that its owner runs the channel,
so nothing changes hands until an admin approves.

1. **Claim.** "Claim this card" leads, through sign-in, to a screen that
   shows the card and takes the claim, with an optional note. It is on
   the back of the card, in the [search for a card](#finding-a-card-to-claim),
   under a matching link in a new card's form, and in the link the team
   can send. The claim is stored in `creator_card_claims` with a code made on
   the server (`BC-` and eight characters). The card stays unowned and
   listed.
2. **Prove.** The claimant's `/creator-card` page shows the claim waiting
   and the code to put in the bio or description of the channel on the
   card. Only whoever runs the channel can put it there, and the team can
   see it without being sent anything. The claimant can withdraw.
3. **Decide.** Admins see claims at `/admin/creator-cards/claims` and
   decide each on the card's page, beside its links: approve, or reject
   with a note. Approving (`reviewClaim`) makes the claimant the owner,
   keeps the card approved, and rejects every other claim on it. From then
   on edits go to review like any other card.
4. **Undo.** "Undo approval" on the card's admin page
   (`undoClaimApproval`) takes the owner off, and their Buy Me a Coffee link
   with them. The card can be claimed
   again, the claim becomes rejected with a note, and the claims that
   approval turned away go back to waiting. If the person changed the card
   while it was theirs, it goes back to pending and out of the directory
   until reviewed. A card a creator made themselves has no claim to undo.

Several people may claim one card. A person has one claim waiting at a
time, and none while they own a card. Nothing is emailed at any step.

### Finding a card to claim

Most creators who make a card of their own never knew the team had made
one for them. So the way to a new card asks first.

- **"Is your card already here?"** A signed-in person with no card and no
  claim waiting sees this box on `/creator-card` and at the top of the new
  card's form (`app/(site)/creator-card/find-your-card.tsx`). Every "Create
  your creator card" button leads to one of the two. It shows the cards
  nobody owns with the whole name on their account ("Is this you?"; a
  single first name alone finds nothing), and searches the rest by a name
  (every word, no case, no accents on Latin letters) or a channel link (the
  same account however it is written, as `socialLinkKey` compares links).
  Up to five, the most followed first (`findClaimableCards`,
  `claimableCardsNamed` in `lib/creator-cards.ts`). A card that is found
  shows only what the directory shows.
- **In the form.** When a creator leaves a YouTube, Instagram, TikTok,
  Facebook or Douyin field on a new card, the form checks the link
  (`checkLinkAction`). If a card nobody owns has it, the form names that
  card under the link and offers its claim. If someone owns it, the form
  says another card has the link, without naming it, and gives the
  contact address. Neither stops the card from being sent.
- **For the team.** A card's admin page lists any other card with one of
  its channels ("Same channel as another card"), so a reviewer can point a
  creator to the team's card instead. A team card nobody owns has a **Copy
  claim link** under "Whose it is": the site's address and
  `/creator-card?claim=<id>`, to send to the creator.

## The card on the dashboard and the claim screen

The dashboard's review page, the team's card editor and the claim screen
show the card's details as a plain framed card
(`components/creator-card/creator-card.tsx`): the photo, the name, the
country and follower total, the links, the line about the creator's work,
and what they make and the languages they publish in. An approved card
carries the verification mark on the edge of its photo
(`components/creator-card/verified-mark.tsx`), which says "Verified by
Buddhist Creators" when pointed at or tapped.

## Where things are

| Piece | Where |
| --- | --- |
| Option lists, copy, validation, photo rules | `lib/creator-card.ts` |
| Reads, writes, status and claim rules | `lib/creator-cards.ts` |
| The creator's page data | `lib/creator-home.ts` |
| The creator card, front and back | `components/creator-card/tier-card.tsx`, `card-seal.tsx`; `lib/card-seal.ts` and `lib/card-patterns.ts` (shared with the share picture), `app/card-patterns/[name]/route.ts` |
| The plain card (dashboard, form, claim) | `components/creator-card/creator-card.tsx` |
| Photo preparation in the browser | `components/creator-card/photo.ts` |
| The creator's page | `app/(site)/creator-card/page.tsx`, `card-home.tsx` |
| The form | `app/(site)/creator-card/edit/`, `card-form.tsx`, `card-fields.tsx`; what it shares with the packages form is in `components/form/` |
| Claiming | `app/(site)/creator-card/claim-card.tsx` |
| Sharing | `components/creator-card/share-card.tsx`, `lib/card-share.tsx`, `app/(site)/creators/[id]/share/[format]/route.ts` |
| A card's own page | `app/(site)/creators/[id]/page.tsx` |
| Review and claims | `app/admin/creator-cards/`; the review form is `components/admin/review-form.tsx`, shared with packages |
| The team's cards | `app/admin/creator-cards/card-editor.tsx`, `editor-actions.ts`, `lib/team-card-photo.ts` |
| The directory | `app/(site)/creators/`, `components/creators/card-deck.tsx`, `creator-filters.tsx` |
