# Editing content

Most copy lives in typed data files in `lib/`, so it can be changed
without touching the components. TypeScript checks the shape, so `npm run
build` catches a missing field.

| File | Content |
| --- | --- |
| `lib/home.ts` | Home page copy |
| `lib/mission.ts` | The mission's goal (200 million) and year, used by the progress bar |
| `lib/get-involved.ts` | Get Involved page |
| `lib/events.ts` | Events listing |
| `lib/convention-2026.ts` | Convention 2026 page |
| `lib/convention-2027.ts` | Convention 2027 page, including the registration switch and the timetable |
| `lib/registration-2027.ts` | Registration form copy, option lists and validation |
| `lib/awards-2027.ts` | The 2027 awards, their page and the nomination form, including the nominations switch |
| `lib/team.ts` | The team |
| `lib/creators.ts` | Creators page, directory and card copy, and the directory's view in the URL |
| `lib/creator-tiers.ts` | The tiers (thresholds, names, colours) and the badges |
| `lib/creator-card.ts` | Creator card form copy, option lists and validation, and the share drawer's copy |
| `lib/collab.ts` | Collaborations: copy, limits and validation for packages and requests |
| `lib/emails/*.ts` | The three decision emails (see below), and the two notices about requests (`collaborations.ts`) |
| `lib/navigation.ts` | Site navigation, name, URL and default description |

Events are grouped by hand rather than by date, so move an entry to the
right list once it passes.

## Switches

| To | Change | Effect |
| --- | --- | --- |
| Close convention registration | `REGISTRATION.open = false` in `lib/convention-2027.ts` | The register button shows disabled |
| Close award nominations | `AWARDS_2027.open = false` in `lib/awards-2027.ts` | The form turns read-only, the server refuses changes, the pages say nominations are closed |
| Send the notices about requests | `approved: true` on each in `lib/emails/collaborations.ts`, once its wording is agreed | The live site sends them. Read [Collaborations → Emails](features/collaborations.md#emails) first |
| Stop one decision email being sent | `approved: false` in its file in `lib/emails/` | The live site will not send that email |

## Decision emails

One file per email in `lib/emails/`: `accepted.ts`, `rejected.ts`,
`waitlisted.ts`. To change one, edit its subject or paragraphs **and
change its `version`**. The version is stored with every send, so the
ledger shows which wording each person got.

A paragraph is a string, and a line break in it is kept. Besides plain
paragraphs an email can have (`EmailBlock` in `lib/emails/layout.ts`):

- **Bold words:** a list in place of the string,
  `["Please enter ", { bold: "“Donation”" }, " as the payment remark."]`.
- **A section heading:** `{ heading: "PAYMENT DETAILS" }`.
- **A link** on its own line: `{ link: { label, href } }`.
- **A picture beside text:**
  `{ picture: { src, alt, width, height }, beside: [ … ] }`. On a phone
  the picture moves under the text. The accepted email shows the UPI QR
  code this way.

A picture's file goes in `public/emails/`. Mail services fetch it from the
live site, so it only shows once it is deployed. That includes test sends
from a laptop, which use the live site's copy.

## Awards

An award's name, description, the fields its form asks for and last year's
winner are all in `AWARD_GROUPS` in `lib/awards-2027.ts`. Its photographs
are in `components/awards/photos.ts`, kept apart so the server action can
import the awards without pulling in images.

An award's `slug` is what nominations are stored under. Do not rename the
slug of an award that already has nominations; change its `title` instead.

## Adding a page

1. Add the route under `app/(site)/` for a public page.
2. Add it to `ROUTES` in `app/sitemap.ts`.
3. Give it an `opengraph-image.tsx` with `ogCard()` from `lib/og-card.tsx`
   if it should have its own social card.
4. Add it to `lib/navigation.ts` if it belongs in the menu.
