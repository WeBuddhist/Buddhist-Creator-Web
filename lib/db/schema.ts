import { relations, sql, type SQL } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { Currency } from "@/lib/collab";
import type { CardSocial, CardSocials, CountedSocial } from "@/lib/creator-card";
import type { PlatformLinks } from "@/lib/registration-2027";

/* Who may do what. `member` is everyone who has signed in; `admin` reviews
   applications; `superadmin` also manages roles. The first superadmin is set
   by hand: update users set role = 'superadmin' where email = '...'. */
export const userRole = pgEnum("user_role", ["member", "admin", "superadmin"]);

/* draft → submitted → accepted | rejected | waitlisted. An applicant may
   edit while draft or submitted, and withdraw from either. Admins may move
   a submitted application between the three decisions, or back to
   submitted. */
export const applicationStatus = pgEnum("application_status", [
  "draft",
  "submitted",
  "accepted",
  "rejected",
  "waitlisted",
  "withdrawn",
]);

/* One row of the mailing ledger (application_notifications) moves
   sending → sent | failed | uncertain. `uncertain` is a send whose outcome
   nobody knows (a timeout, a crash mid-call): it is never retried on its
   own, an admin settles it. */
export const notificationState = pgEnum("notification_state", ["sending", "sent", "failed", "uncertain"]);

/* `decision` tells an applicant a decision they have not been told;
   `resend` repeats the mail they already had, on an admin's say-so. */
export const notificationKind = pgEnum("notification_kind", ["decision", "resend"]);

/* A creator card is read by the team before it counts: pending → approved
   | rejected. An admin may change a decision or take it back to pending.
   Whenever the creator changes their card it goes back to pending, so
   nothing on an approved card is ever unread. */
export const creatorCardStatus = pgEnum("creator_card_status", ["pending", "approved", "rejected"]);

/* A claim on a card the team made is read by the team before the card
   changes hands: pending → approved | rejected. A decision is final; a
   person whose claim was rejected may send another. */
export const cardClaimStatus = pgEnum("card_claim_status", ["pending", "approved", "rejected"]);

/* A creator's package is read by the team before anybody can ask for it:
   pending → approved | rejected. As with a card, a changed package goes
   back to pending. */
export const collabPackageStatus = pgEnum("collab_package_status", ["pending", "approved", "rejected"]);

/* A request from a business to a creator: sent → accepted | declined (the
   creator's answer) | withdrawn (the business took it back). All three are
   final. The team does not decide on requests. */
export const collabRequestStatus = pgEnum("collab_request_status", ["sent", "accepted", "declined", "withdrawn"]);

/* What came of reading one account's follower count. `ok` has a figure.
   `not_found`: there is no account at the link. `unreadable`: there is
   one, or may be, but no figure can be had for it (a hidden count, a
   private account, a link that does not name an account). `error`: the
   attempt failed and is made again the next day. */
export const followerCheckStatus = pgEnum("follower_check_status", ["ok", "not_found", "unreadable", "error"]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
};

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Auth0's `sub`, e.g. "google-oauth2|1234". */
    auth0Sub: text("auth0_sub").notNull(),
    /** Lower-cased. Only verified emails get this far (lib/auth.ts). */
    email: text("email").notNull(),
    name: text("name"),
    picture: text("picture"),
    role: userRole("role").default("member").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("users_auth0_sub_idx").on(table.auth0Sub),
    uniqueIndex("users_email_idx").on(table.email),
  ],
);

export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    conventionYear: integer("convention_year").default(2027).notNull(),
    status: applicationStatus("status").default("draft").notNull(),

    // Personal details. Email lives on the user, not here.
    fullName: text("full_name"),
    organization: text("organization"),
    // Names from lib/countries.ts: a listed country and one of its states.
    country: text("country"),
    state: text("state"),

    // Content creation journey. Multi-choice answers hold option slugs
    // (lib/registration-2027.ts); "other" pairs with its free-text field.
    contentTopics: text("content_topics").array(),
    contentTopicsOther: text("content_topics_other"),
    targetAudience: text("target_audience").array(),
    targetAudienceOther: text("target_audience_other"),
    audienceRegion: text("audience_region").array(),
    audienceRegionOther: text("audience_region_other"),
    audienceLanguage: text("audience_language").array(),
    audienceLanguageOther: text("audience_language_other"),
    platforms: text("platforms").array(),
    platformsOther: text("platforms_other"),
    /** The profile link for each chosen platform, keyed by its slug. */
    platformLinks: jsonb("platform_links").$type<PlatformLinks>().default({}).notNull(),

    // The intro video: a private S3 object, served through presigned URLs.
    videoKey: text("video_key"),
    videoSizeBytes: integer("video_size_bytes"),
    videoMime: text("video_mime"),
    videoUploadedAt: timestamp("video_uploaded_at", { withTimezone: true }),

    // Review.
    reviewNote: text("review_note"),
    decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
    /** The decision the applicant was last emailed, and when. Written only
        by the mailing step (lib/notifications.ts), never by a status
        change: an applicant is owed an email while `status` is a decision
        that differs from `notifiedStatus`. */
    notifiedStatus: applicationStatus("notified_status"),
    notifiedAt: timestamp("notified_at", { withTimezone: true }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    // One application per person. Widen to (user_id, convention_year) if a
    // later convention reuses the table.
    uniqueIndex("applications_user_id_idx").on(table.userId),
    check(
      "applications_notified_status_check",
      sql`${table.notifiedStatus} is null or ${table.notifiedStatus} in ('accepted', 'rejected', 'waitlisted')`,
    ),
    check(
      "applications_notified_pair_check",
      sql`(${table.notifiedStatus} is null) = (${table.notifiedAt} is null)`,
    ),
  ],
);

/* Every status change, so the dashboard can show history and the mailing
   step can see what was decided and when. */
export const applicationEvents = pgTable("application_events", {
  id: uuid("id").primaryKey().defaultRandom(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => applications.id, { onDelete: "cascade" }),
  actorId: uuid("actor_id").references(() => users.id, { onDelete: "set null" }),
  fromStatus: applicationStatus("from_status"),
  toStatus: applicationStatus("to_status").notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

/* The mailing ledger: one row per attempt to email a decision. The partial
   unique index is the lock, at most one unsettled attempt per application,
   so two admins (or a double click) cannot mail the same person twice. */
export const applicationNotifications = pgTable(
  "application_notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    applicationId: uuid("application_id")
      .notNull()
      .references(() => applications.id, { onDelete: "cascade" }),
    /** The decision this mail announces. */
    status: applicationStatus("status").notNull(),
    kind: notificationKind("kind").default("decision").notNull(),
    state: notificationState("state").default("sending").notNull(),
    // Captured when the attempt starts: the address on the user can change
    // at their next sign-in.
    recipientEmail: text("recipient_email").notNull(),
    recipientName: text("recipient_name"),
    templateVersion: text("template_version"),
    subject: text("subject"),
    sesMessageId: text("ses_message_id"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    sentBy: uuid("sent_by").references(() => users.id, { onDelete: "set null" }),
    /** Groups the rows of one bulk run. */
    batchId: uuid("batch_id"),
    // Who settled an uncertain attempt, and when.
    resolvedBy: uuid("resolved_by").references(() => users.id, { onDelete: "set null" }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    /** When the attempt started. */
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    sentAt: timestamp("sent_at", { withTimezone: true }),
  },
  (table) => [
    uniqueIndex("application_notifications_in_flight_idx")
      .on(table.applicationId)
      .where(sql`${table.state} in ('sending', 'uncertain')`),
    index("application_notifications_application_idx").on(table.applicationId, table.createdAt),
    check(
      "application_notifications_status_check",
      sql`${table.status} in ('accepted', 'rejected', 'waitlisted')`,
    ),
  ],
);

/* The homepage suggestion box (components/home/feedback.tsx). Only someone
   signed in may write, and the row names them, so the team can write back
   to their account's email. Suggestions from before that rule have no
   user, and the email the writer typed, if they gave one. The limit is the
   form's `maxLength` and the check below. */
export const SUGGESTION_MAX_LENGTH = 2000;
export const SUGGESTION_EMAIL_MAX_LENGTH = 254;

export const suggestions = pgTable(
  "suggestions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    body: text("body").notNull(),
    /** Who sent it. Null for one sent before sign-in was asked for, or
        when that account has been deleted. */
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    /** As typed, on suggestions from before sign-in was asked for. Nothing
        mails it; a person reads it and writes back. */
    email: text("email"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("suggestions_user_idx").on(table.userId, table.createdAt),
    check(
      "suggestions_body_check",
      sql`char_length(${table.body}) between 1 and ${sql.raw(String(SUGGESTION_MAX_LENGTH))}`,
    ),
    check(
      "suggestions_email_check",
      sql`char_length(${table.email}) between 1 and ${sql.raw(String(SUGGESTION_EMAIL_MAX_LENGTH))}`,
    ),
  ],
);

/* Creator cards: who a creator is, what they make and where to find it.
   A signed-in creator fills one in (app/(site)/creator-card) and the team
   reviews it (app/admin/creator-cards).

   Only the name is required here. The team also makes cards for creators
   it knows, from details it only partly has (drizzle/0009 holds the first
   of them). Those are approved as they are made and have no owner:
   `userId` is null until a claim on the card (creator_card_claims) has
   been approved by the team. What
   a creator must fill in to send their own card is lib/creator-card.ts's
   business. The limits repeat that file's CARD_NAME_MAX and
   CARD_TAGLINE_MAX; drizzle-kit reads this file on its own, so they are
   written out here. */
export const creatorCards = pgTable(
  "creator_cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** The creator the card belongs to. Null for a card nobody has claimed. */
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    /** When the team approved its owner's claim on a card the team had
        made. Null for a card nobody has claimed, and for one its creator
        made themselves. */
    claimedAt: timestamp("claimed_at", { withTimezone: true }),
    status: creatorCardStatus("status").default("pending").notNull(),
    /** Counts the versions of the card's content. A review names the
        version it read, and is refused if the card has moved on. */
    revision: integer("revision").default(1).notNull(),

    displayName: text("display_name").notNull(),
    // A name from lib/countries.ts.
    country: text("country"),
    // Option slugs from lib/creator-card.ts; "other" pairs with its text.
    creatorType: text("creator_type"),
    languages: text("languages").array(),
    languagesOther: text("languages_other"),
    contentTypes: text("content_types").array(),
    contentTypesOther: text("content_types_other"),
    /** One line about the creator's work, shown on the card. */
    tagline: text("tagline"),
    /** The S3 key of the card's photo: one the creator uploaded, or, on a
        card the team made, the picture from the creator's public profile
        (PROFILE_PICTURE_PREFIX in lib/creator-card.ts). Null means the
        card shows the picture from its owner's sign-in account
        (users.picture), as the backend's avatar_url does for a social
        login. */
    photoKey: text("photo_key"),
    /** The link for each place the creator publishes, keyed by its slug. */
    socials: jsonb("socials").$type<CardSocials>().default({}).notNull(),
    /** The creator's Buy Me a Coffee page, for people to support them.
        Only a card with an owner has one, and it is that owner's: it goes
        when the card changes hands. A new one is reviewed, as the rest of
        the card is. */
    coffeeLink: text("coffee_link"),
    /** Whether the card shows it. The owner turns this on and off as they
        like: it moves neither `status` nor `revision`. */
    coffeeShown: boolean("coffee_shown").default(true).notNull(),
    /* How many people follow the creator in each place a count is kept
       for (COUNTED_SOCIALS in lib/creator-card.ts): the latest figure
       read from the place itself (creator_follower_checks below), or, on
       a card not read yet, the one the team or the creator once gave.
       Null is a figure the card does not have. They are columns rather
       than keys of `socials` so creators can be ranked in SQL, on one
       place or on all of them. They are not part of what a review reads:
       changing one moves neither `status` nor `revision`. */
    youtubeFollowers: integer("youtube_followers"),
    instagramFollowers: integer("instagram_followers"),
    tiktokFollowers: integer("tiktok_followers"),
    facebookFollowers: integer("facebook_followers"),
    douyinFollowers: integer("douyin_followers"),
    /** The counts added together, kept by the database so it cannot fall
        out of step with them. A card with no count has 0. */
    totalFollowers: bigint("total_followers", { mode: "number" })
      .generatedAlwaysAs(
        (): SQL =>
          sql`coalesce(${creatorCards.youtubeFollowers}, 0)::bigint + coalesce(${creatorCards.instagramFollowers}, 0) + coalesce(${creatorCards.tiktokFollowers}, 0) + coalesce(${creatorCards.facebookFollowers}, 0) + coalesce(${creatorCards.douyinFollowers}, 0)`,
      )
      .notNull(),

    // Review. The note is for the creator: they see it with a rejection.
    reviewNote: text("review_note"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    /** When the creator last sent the card for review. */
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    // One card per person. Any number of cards may have no owner: a unique
    // index does not compare nulls.
    uniqueIndex("creator_cards_user_id_idx").on(table.userId),
    index("creator_cards_status_idx").on(table.status, table.submittedAt),
    check("creator_cards_display_name_check", sql`char_length(${table.displayName}) between 1 and 80`),
    check("creator_cards_tagline_check", sql`char_length(${table.tagline}) <= 140`),
    check(
      "creator_cards_followers_check",
      sql`${table.youtubeFollowers} >= 0 and ${table.instagramFollowers} >= 0 and ${table.tiktokFollowers} >= 0 and ${table.facebookFollowers} >= 0 and ${table.douyinFollowers} >= 0`,
    ),
  ],
);

/* A claim: a signed-in person saying that a card the team made is theirs.
   Signing in proves an email address, not that its owner runs the channel
   on the card, so a claim changes nothing until an admin has approved it
   (lib/creator-cards.ts). What the admin checks is the code: the claimant
   puts it on the channel the card links to, where only whoever runs the
   channel can put it, and the admin looks for it there.

   Any number of people may claim the same card; approving one rejects the
   rest. A person has at most one claim waiting at a time. The note's limit
   repeats CLAIM_NOTE_MAX in lib/creator-card.ts. */
export const creatorCardClaims = pgTable(
  "creator_card_claims",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => creatorCards.id, { onDelete: "cascade" }),
    /** The person claiming. */
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    status: cardClaimStatus("status").default("pending").notNull(),
    /** The code to show on the channel, made here when the claim is. */
    code: text("code").notNull(),
    /** Whatever else the claimant says to help the team confirm it. */
    note: text("note"),
    // Review. The note is for the claimant: they see it with a rejection.
    reviewNote: text("review_note"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    // One claim waiting per person.
    uniqueIndex("creator_card_claims_pending_user_idx").on(table.userId).where(sql`${table.status} = 'pending'`),
    index("creator_card_claims_card_idx").on(table.cardId, table.createdAt),
    index("creator_card_claims_status_idx").on(table.status, table.createdAt),
    check("creator_card_claims_note_check", sql`char_length(${table.note}) <= 1000`),
  ],
);

/* A follower count as it was read from the place itself: one row for each
   card, counted place and week (lib/follower-refresh.ts). The rows are
   three things at once. They are the history a ranking by growth is worked
   out from; they say what became of the latest attempt; and the latest row
   is what marks an account as read for now: for the week, or for Douyin,
   which is read every three months, for the quarter.

   `week` is the Monday the week begins on, in UTC, so a second attempt
   later in the week writes to the same row. A place read less often than
   weekly has no row in the weeks between; its figure then is its latest
   one. `link_key` is the card's link
   as it is compared (socialLinkKey in lib/creator-card.ts): when a card's
   link changes, its earlier rows are another account's, and two figures
   are only ever set beside each other when their keys match.

   The card's own *_followers column holds the latest figure, which is
   what the directory sorts on. */
export const creatorFollowerChecks = pgTable(
  "creator_follower_checks",
  {
    cardId: uuid("card_id")
      .notNull()
      .references(() => creatorCards.id, { onDelete: "cascade" }),
    /** A COUNTED_SOCIALS slug. */
    platform: text("platform").$type<CountedSocial>().notNull(),
    week: date("week", { mode: "string" }).notNull(),
    linkKey: text("link_key").notNull(),
    status: followerCheckStatus("status").notNull(),
    /** Null unless the status is ok. */
    followers: integer("followers"),
    // The account as the place itself names it. The id outlasts a change
    // of handle; for YouTube it is also what the weekly reading asks by.
    externalId: text("external_id"),
    handle: text("handle"),
    /** The latest attempt, whatever came of it. */
    checkedAt: timestamp("checked_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    primaryKey({ name: "creator_follower_checks_pk", columns: [table.cardId, table.platform, table.week] }),
    index("creator_follower_checks_week_idx").on(table.week),
    check(
      "creator_follower_checks_platform_check",
      sql`${table.platform} in ('youtube', 'instagram', 'tiktok', 'facebook', 'douyin')`,
    ),
    check("creator_follower_checks_week_check", sql`extract(isodow from ${table.week}) = 1`),
    check(
      "creator_follower_checks_followers_check",
      sql`(${table.status} = 'ok') = (${table.followers} is not null) and ${table.followers} >= 0`,
    ),
  ],
);

/* Collaborations (app/(site)/collaborate): what creators offer to make for
   a business, and what businesses ask them for. No money passes through
   the site, and no messages: a package shows its price, and once a creator
   has accepted a request the two sides settle the rest between themselves.

   A package belongs to the person, not to their card. It is public while
   it is approved, switched on, and its owner's card is in the directory
   with a link to the package's place (lib/collab-packages.ts), so a claim
   that is undone or a card that goes back to review takes the packages
   down with nothing to write here. The limits repeat lib/collab.ts. */
export const collabPackages = pgTable(
  "collab_packages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** The creator offering it. */
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** Where it is published: a CARD_SOCIALS slug from lib/creator-card.ts. */
    platform: text("platform").$type<CardSocial>().notNull(),
    /** What the business gets, in a line: "One Instagram reel". */
    title: text("title").notNull(),
    description: text("description").notNull(),
    /** A whole amount of `currency`. */
    price: integer("price").notNull(),
    /** An ISO 4217 code from CURRENCIES in lib/collab.ts: "INR". */
    currency: text("currency").$type<Currency>().notNull(),
    /** Days from agreeing to delivery. Null when the creator names none. */
    deliveryDays: integer("delivery_days"),
    status: collabPackageStatus("status").default("pending").notNull(),
    /** Counts the versions of the package. A review, and a request, names
        the version it read, and is refused if the package has moved on. */
    revision: integer("revision").default(1).notNull(),
    /** Whether the creator is offering it now. They turn this on and off as
        they like: it moves neither `status` nor `revision`. */
    active: boolean("active").default(true).notNull(),
    // Review. The note is for the creator: they see it with a rejection.
    reviewNote: text("review_note"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    /** When this version was sent for review. */
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    index("collab_packages_user_idx").on(table.userId, table.createdAt),
    index("collab_packages_status_idx").on(table.status, table.submittedAt),
    check("collab_packages_title_check", sql`char_length(${table.title}) between 1 and 80`),
    check("collab_packages_description_check", sql`char_length(${table.description}) between 1 and 500`),
    check("collab_packages_price_check", sql`${table.price} between 1 and 1000000000`),
    check("collab_packages_currency_check", sql`${table.currency} ~ '^[A-Z]{3}$'`),
    check("collab_packages_delivery_check", sql`${table.deliveryDays} between 1 and 365`),
  ],
);

/* A business's request to a creator, for one of their packages or for
   something else (`packageId` null and no package title). It keeps its own
   copy of what was asked for, so it reads the same after the package
   changes or goes.

   Each side's email and phone are private to them until the creator
   accepts. The business gives theirs with the request, and the creator's
   are written by accepting and at no other time: the check below holds
   that in the table, and lib/collab-requests.ts decides who is sent what. */
export const collabRequests = pgTable(
  "collab_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    businessUserId: uuid("business_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    creatorUserId: uuid("creator_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    packageId: uuid("package_id").references(() => collabPackages.id, { onDelete: "set null" }),

    // As they stood when the request was sent. The last three are null
    // when the business asked for something other than a package.
    creatorName: text("creator_name").notNull(),
    packageTitle: text("package_title"),
    packagePlatform: text("package_platform").$type<CardSocial>(),
    packagePrice: integer("package_price"),

    businessName: text("business_name").notNull(),
    website: text("website"),
    message: text("message").notNull(),
    /** A whole amount of `currency`. Only on a request that names no package. */
    budget: integer("budget"),
    /** What the package's price, or the budget, is in. Null when there is
        neither. */
    currency: text("currency").$type<Currency>(),
    /** The day the business needs it by, if there is one. */
    neededBy: date("needed_by", { mode: "string" }),

    businessEmail: text("business_email"),
    /** With its country code, as typed: "+91 98765 43210". */
    businessPhone: text("business_phone"),
    /** Whether that number is on WhatsApp. */
    businessWhatsapp: boolean("business_whatsapp").default(false).notNull(),

    status: collabRequestStatus("status").default("sent").notNull(),
    /** A word from the creator with their answer. */
    replyNote: text("reply_note"),
    /** When the creator answered, or the business took it back. */
    respondedAt: timestamp("responded_at", { withTimezone: true }),
    creatorEmail: text("creator_email"),
    creatorPhone: text("creator_phone"),
    creatorWhatsapp: boolean("creator_whatsapp").default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    // One request waiting between the same two people, which also settles
    // two presses of the button.
    uniqueIndex("collab_requests_sent_pair_idx")
      .on(table.businessUserId, table.creatorUserId)
      .where(sql`${table.status} = 'sent'`),
    index("collab_requests_business_idx").on(table.businessUserId, table.createdAt),
    index("collab_requests_creator_idx").on(table.creatorUserId, table.createdAt),
    index("collab_requests_status_idx").on(table.status, table.createdAt),
    check("collab_requests_people_check", sql`${table.businessUserId} <> ${table.creatorUserId}`),
    check(
      "collab_requests_package_check",
      sql`num_nulls(${table.packageTitle}, ${table.packagePlatform}, ${table.packagePrice}) in (0, 3) and (${table.packageTitle} is null or ${table.budget} is null)`,
    ),
    check("collab_requests_business_name_check", sql`char_length(${table.businessName}) between 1 and 120`),
    check("collab_requests_website_check", sql`char_length(${table.website}) between 1 and 1000`),
    check("collab_requests_message_check", sql`char_length(${table.message}) between 1 and 2000`),
    check("collab_requests_budget_check", sql`${table.budget} between 1 and 1000000000`),
    check(
      "collab_requests_currency_check",
      sql`(${table.currency} is null) = (${table.packagePrice} is null and ${table.budget} is null) and ${table.currency} ~ '^[A-Z]{3}$'`,
    ),
    check("collab_requests_reply_note_check", sql`char_length(${table.replyNote}) between 1 and 1000`),
    // The business can always be reached; the creator's details are there
    // exactly when they accepted.
    check("collab_requests_business_contact_check", sql`num_nonnulls(${table.businessEmail}, ${table.businessPhone}) > 0`),
    check(
      "collab_requests_creator_contact_check",
      sql`(${table.status} = 'accepted') = (num_nonnulls(${table.creatorEmail}, ${table.creatorPhone}) > 0)`,
    ),
    check(
      "collab_requests_whatsapp_check",
      sql`(not ${table.businessWhatsapp} or ${table.businessPhone} is not null) and (not ${table.creatorWhatsapp} or ${table.creatorPhone} is not null)`,
    ),
    check("collab_requests_responded_check", sql`(${table.status} = 'sent') = (${table.respondedAt} is null)`),
  ],
);

/* Nominations for the convention awards (app/(site)/convention/2027/awards).
   A signed-in person fills in one ballot a year: who they are, and for each
   award they choose, the one person they put forward. The rule "one person
   per category" is the unique index on (ballot, category); leaving a
   category blank means there is no row for it.

   The category is a slug from lib/awards-2027.ts, not checked here, so a
   later year can name its own awards without a migration. The limits repeat
   that file's NOMINATION_LIMITS; drizzle-kit reads this file on its own, so
   they are written out. */
export const nominationBallots = pgTable(
  "nomination_ballots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    awardYear: integer("award_year").default(2027).notNull(),
    /** As the nominator gave it; the email is the user's. */
    nominatorName: text("nominator_name").notNull(),
    /** A name from lib/countries.ts. */
    nominatorCountry: text("nominator_country").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("nomination_ballots_user_year_idx").on(table.userId, table.awardYear),
    check("nomination_ballots_name_check", sql`char_length(${table.nominatorName}) between 1 and 200`),
    check("nomination_ballots_country_check", sql`char_length(${table.nominatorCountry}) between 1 and 100`),
  ],
);

export const nominations = pgTable(
  "nominations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ballotId: uuid("ballot_id")
      .notNull()
      .references(() => nominationBallots.id, { onDelete: "cascade" }),
    /** An award's slug, e.g. "influencer-of-the-year". */
    category: text("category").notNull(),
    nomineeName: text("nominee_name").notNull(),
    /** A link to their social media, for an award that asks for one. */
    account: text("account"),
    /** Their profile, or the video, content or music the award is for.
        Empty only for an award that takes a picture and was given one. */
    link: text("link"),
    /** A video of theirs, for an award whose link is to their profile. */
    videoLink: text("video_link"),
    /** The S3 key of the uploaded picture of the work, for an award that
        takes one (Best Painting / Visual Art). Private; read through a
        presigned URL. */
    imageKey: text("image_key"),
    reason: text("reason").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("nominations_ballot_category_idx").on(table.ballotId, table.category),
    index("nominations_category_idx").on(table.category),
    check("nominations_nominee_name_check", sql`char_length(${table.nomineeName}) between 1 and 200`),
    check("nominations_account_check", sql`char_length(${table.account}) between 1 and 1000`),
    check("nominations_link_check", sql`char_length(${table.link}) between 1 and 1000`),
    check("nominations_video_link_check", sql`char_length(${table.videoLink}) between 1 and 1000`),
    check("nominations_link_or_image_check", sql`${table.link} is not null or ${table.imageKey} is not null`),
    check("nominations_reason_check", sql`char_length(${table.reason}) between 1 and 2000`),
  ],
);

export const usersRelations = relations(users, ({ one }) => ({
  application: one(applications, {
    fields: [users.id],
    references: [applications.userId],
  }),
}));

export const creatorCardsRelations = relations(creatorCards, ({ one, many }) => ({
  user: one(users, { fields: [creatorCards.userId], references: [users.id] }),
  reviewer: one(users, { fields: [creatorCards.reviewedBy], references: [users.id] }),
  claims: many(creatorCardClaims),
}));

export const creatorCardClaimsRelations = relations(creatorCardClaims, ({ one }) => ({
  card: one(creatorCards, { fields: [creatorCardClaims.cardId], references: [creatorCards.id] }),
  claimant: one(users, { fields: [creatorCardClaims.userId], references: [users.id] }),
  reviewer: one(users, { fields: [creatorCardClaims.reviewedBy], references: [users.id] }),
}));

export const collabPackagesRelations = relations(collabPackages, ({ one }) => ({
  user: one(users, { fields: [collabPackages.userId], references: [users.id] }),
  reviewer: one(users, { fields: [collabPackages.reviewedBy], references: [users.id] }),
}));

export const collabRequestsRelations = relations(collabRequests, ({ one }) => ({
  business: one(users, { fields: [collabRequests.businessUserId], references: [users.id] }),
  creator: one(users, { fields: [collabRequests.creatorUserId], references: [users.id] }),
}));

export const applicationsRelations = relations(applications, ({ one, many }) => ({
  user: one(users, { fields: [applications.userId], references: [users.id] }),
  decider: one(users, { fields: [applications.decidedBy], references: [users.id] }),
  events: many(applicationEvents),
  notifications: many(applicationNotifications),
}));

export const applicationNotificationsRelations = relations(applicationNotifications, ({ one }) => ({
  application: one(applications, {
    fields: [applicationNotifications.applicationId],
    references: [applications.id],
  }),
  sender: one(users, { fields: [applicationNotifications.sentBy], references: [users.id] }),
}));

export const applicationEventsRelations = relations(applicationEvents, ({ one }) => ({
  application: one(applications, {
    fields: [applicationEvents.applicationId],
    references: [applications.id],
  }),
  actor: one(users, { fields: [applicationEvents.actorId], references: [users.id] }),
}));

export const nominationBallotsRelations = relations(nominationBallots, ({ one, many }) => ({
  user: one(users, { fields: [nominationBallots.userId], references: [users.id] }),
  nominations: many(nominations),
}));

export const nominationsRelations = relations(nominations, ({ one }) => ({
  ballot: one(nominationBallots, { fields: [nominations.ballotId], references: [nominationBallots.id] }),
}));

export type User = typeof users.$inferSelect;
export type UserRole = User["role"];
export type Application = typeof applications.$inferSelect;
export type ApplicationStatus = Application["status"];
export type ApplicationEvent = typeof applicationEvents.$inferSelect;
export type ApplicationNotification = typeof applicationNotifications.$inferSelect;
export type NotificationState = ApplicationNotification["state"];
export type NotificationKind = ApplicationNotification["kind"];
export type Suggestion = typeof suggestions.$inferSelect;
export type CreatorCard = typeof creatorCards.$inferSelect;
export type CreatorCardStatus = CreatorCard["status"];
export type CreatorCardClaim = typeof creatorCardClaims.$inferSelect;
export type CardClaimStatus = CreatorCardClaim["status"];
export type CreatorFollowerCheck = typeof creatorFollowerChecks.$inferSelect;
export type FollowerCheckStatus = CreatorFollowerCheck["status"];
export type CollabPackage = typeof collabPackages.$inferSelect;
export type CollabPackageStatus = CollabPackage["status"];
export type CollabRequest = typeof collabRequests.$inferSelect;
export type CollabRequestStatus = CollabRequest["status"];
export type NominationBallot = typeof nominationBallots.$inferSelect;
export type Nomination = typeof nominations.$inferSelect;
