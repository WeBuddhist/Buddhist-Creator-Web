# Collaborations

Creators list what they make for a business, with a price. A business
asks for a package, or for something else, and the creator accepts or
declines. Once accepted, each side sees how to reach the other.

Three things are kept off the site on purpose:

- **Money.** A package shows a whole price in Indian rupees, or in another
  currency its creator chooses from `CURRENCIES` in `lib/collab.ts`. A
  business's budget works the same way. The two sides settle the payment
  themselves.
- **Chat.** After a request is accepted, buttons open the person's own
  WhatsApp, phone or email app.
- **Contact details**, until a request is accepted. See
  [Who sees whose contact details](#who-sees-whose-contact-details).

```mermaid
flowchart LR
    A[Creator adds a package] --> B{Team reviews it}
    B -->|approved| C[Public on /collaborate and the creator's page]
    B -->|rejected, with a note| A
    C --> D[Business sends a request]
    D --> E{Creator answers}
    E -->|accepts| F[Each sees the other's contact details]
    E -->|declines| G[Closed]
    D -->|business withdraws| G
```

## Pages

| Route | What |
| --- | --- |
| `/collaborate` | Every creator with a public package, filtered by channel, with what their packages start at |
| `/creators/<card id>#packages` | The creator's packages, each with "Request", and a line for anything else |
| `/collaborate/packages`, `/new`, `/<id>` | A creator's own packages, and the form (sign-in required) |
| `/collaborate/requests` | Requests received and sent (sign-in required) |
| `/collaborate/requests/new?creator=<card id>&package=<id>` | The request form. Without `package`, for something else |
| `/collaborate/requests/<id>` | One request: accept, decline or withdraw, and the contact buttons |
| `/admin/packages`, `/<id>` | The team's review |
| `/admin/requests`, `/<id>` | Every request, to read only, for when somebody writes to us about one |

They are not in the header. They are reached from a short "For businesses"
card under the creators on the home page and above the list on `/creators`,
the account menu, a line on
`/creator-card`, and "Work with me" on the back of a creator's card.

## Packages

A package is public only while all of these hold (`offered` in
`lib/collab-packages.ts`):

- the team has approved it;
- its creator has it switched on;
- the creator's own card is in the directory;
- that card has a link for the channel the package is for.

A package belongs to the person, not to the card. If a claim is undone, or
the card goes back to review, its packages leave the public pages with
nothing to update. A team card that nobody owns has none.

- **Any change goes back to review.** The switch does not, and neither
  does deleting. A review names the package's `revision`, as a card's
  does, and is refused if the creator has changed it since.
- **At most six for each creator** (`PACKAGES_MAX` in `lib/collab.ts`).
- **Public packages are read with the deck** (`lib/creator-deck.ts`),
  which is cached. Every action that changes a package must call
  `updateTag(DECK_TAG)`.

## Requests

A request goes straight to the creator. Nobody on the team approves it,
so two limits stand in for a reviewer: one waiting request for each
business and creator (a unique index, which also stops a double click),
and ten for each business, both waiting at once and sent in a day.

The package's title, channel, price and currency are copied onto the request. What
was asked for does not change when the package later does. The form names
the version it showed, and is refused if the package has changed since.

| Status | Means |
| --- | --- |
| `sent` | Waiting for the creator |
| `accepted` | The creator shared a way to reach them |
| `declined` | The creator said no, with a note if they wrote one |
| `withdrawn` | The business took it back |

A request is answered once. Accept, decline and withdraw each change only
a request that is still `sent`, so two tabs cannot both win.

### Who sees whose contact details

Each side gives an email address, a phone number or both, and says whether
the number is on WhatsApp. The email is filled in from the account and can
be changed, because an address from Sign in with Apple may not take mail
from others.

- Neither side's details leave the server before the request is accepted.
  `getMyRequest` in `lib/collab-requests.ts` leaves them out, so a page has
  nothing to hide.
- The database holds the same rule for the creator's: they are there
  exactly when the status is `accepted`.
- The team's pages never show them.
- A person who is on neither side gets the not-found page.

Phone numbers are kept with their country code, which WhatsApp links need.

## Emails

Two short notices (`lib/emails/collaborations.ts`): one to the creator when
a request arrives, one to the business when it is answered. Each goes to
the address the person signs in with, and links to the request. They carry
nothing the business typed and no contact details.

**They are off.** Both say `approved: false`, so the live site does not
send them. To turn them on:

1. Read the wording, and change it if needed (change `version` too).
2. Check that Amazon SES allows live sending, and tell Amazon about these
   notices: our request described decision emails only. See
   [Domain and email setup](../setup/domain-and-email-setup.md).
3. Set `approved: true` on each.

Until then a creator sees a new request only by opening the site: in
the account menu under "Collaborations", or on `/creator-card`.

A notice is sent after the action has answered (`after()`), is never tried
again, and a failure is logged without the address. The request stands
either way. To see one locally, use `EMAIL_DELIVERY=simulate` with a local
database.

## Where things are

| Piece | Where |
| --- | --- |
| Copy, limits, validation, links | `lib/collab.ts` |
| Reading, writing and reviewing packages | `lib/collab-packages.ts` |
| Reading, sending and answering requests | `lib/collab-requests.ts` |
| Emails: when, and the wording | `lib/collab-emails.ts`, `lib/emails/collaborations.ts` |
| The signed-in pages and the public list | `app/(site)/collaborate/` |
| Their shared pieces | `components/collab/` |
| Packages on a creator's page | `components/collab/creator-packages.tsx` |
| The team's pages | `app/admin/packages/`, `app/admin/requests/` |
| The review form, shared with creator cards | `components/admin/review-form.tsx` |
| Tables | `collab_packages`, `collab_requests` in `lib/db/schema.ts` (migration `0034`) |
