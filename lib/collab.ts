import { z } from "zod";
import { CARD_SOCIALS, line, optionalLink, type CardSocial } from "@/lib/creator-card";
import { plural } from "@/lib/format";
import { labelFor } from "@/lib/registration-2027";

/* Collaborations: creators list what they can make for a business, and a
   business asks one of them for it (docs/features/collaborations.md). This
   is the copy, the limits, the links and the schemas of both forms. No
   server imports, so the forms can use it in the browser.

   The site introduces the two and stops there. It takes no payment and
   carries no messages: once a creator accepts, each side is shown the
   other's email or phone, and they talk in their own apps. */

/** The public page: the creators who are open to work. */
export const COLLABORATE_PATH = "/collaborate";
/** A creator's own packages. */
export const PACKAGES_PATH = "/collaborate/packages";
export const NEW_PACKAGE_PATH = "/collaborate/packages/new";
/** The requests a person has received and sent. */
export const REQUESTS_PATH = "/collaborate/requests";
const NEW_REQUEST_PATH = "/collaborate/requests/new";

export const packageHref = (id: string) => `${PACKAGES_PATH}/${id}`;
export const requestHref = (id: string) => `${REQUESTS_PATH}/${id}`;

/** A person's requests from one side: those they received, or sent. */
export function requestsHref(side: "received" | "sent", page = 1) {
  const params = new URLSearchParams({ show: side });
  if (page > 1) params.set("page", String(page));
  return `${REQUESTS_PATH}?${params}`;
}

/** The request form for one creator: for a package of theirs, or, with
    none named, for something else. */
export function newRequestHref(cardId: string, packageId?: string) {
  const params = new URLSearchParams({ creator: cardId });
  if (packageId) params.set("package", packageId);
  return `${NEW_REQUEST_PATH}?${params}`;
}

export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* The limits. The tables' checks repeat the lengths and the figures
   (lib/db/schema.ts). */
export const PACKAGE_TITLE_MAX = 80;
export const PACKAGE_DESCRIPTION_MAX = 500;
const DELIVERY_DAYS_MAX = 365;
/** Enough to choose from, few enough to read. */
export const PACKAGES_MAX = 6;

export const BUSINESS_NAME_MAX = 120;
export const REQUEST_MESSAGE_MAX = 2000;
/* One limit for prices and budgets in every currency: a lot of rupees, or
   dong, is still only so much. The tables' checks repeat it. */
const MONEY_MAX = 1_000_000_000;
export const REPLY_NOTE_MAX = 1000;
/* Nobody reads a request before its creator does, so one account can only
   have so many unanswered, and send so many in a day. */
export const REQUESTS_WAITING_MAX = 10;
export const REQUESTS_A_DAY = 10;

/* ---------------------------------------------------------------------- */
/* Words                                                                   */
/* ---------------------------------------------------------------------- */

export const platformLabel = (platform: CardSocial) => labelFor(CARD_SOCIALS, platform)!;

/* The currencies a price or a budget can be in: the rupee first, then the
   currencies of the countries creators are from, and a few more where
   Buddhism is lived. ISO 4217 codes. The names are written out, not asked of
   Intl, so the server and the browser say the same. */
export const CURRENCIES = [
  { value: "INR", label: "Indian rupee" },
  { value: "AUD", label: "Australian dollar" },
  { value: "BDT", label: "Bangladeshi taka" },
  { value: "BTN", label: "Bhutanese ngultrum" },
  { value: "BRL", label: "Brazilian real" },
  { value: "GBP", label: "British pound" },
  { value: "KHR", label: "Cambodian riel" },
  { value: "CAD", label: "Canadian dollar" },
  { value: "CNY", label: "Chinese yuan" },
  { value: "CRC", label: "Costa Rican colón" },
  { value: "EUR", label: "Euro" },
  { value: "HKD", label: "Hong Kong dollar" },
  { value: "IDR", label: "Indonesian rupiah" },
  { value: "JPY", label: "Japanese yen" },
  { value: "LAK", label: "Lao kip" },
  { value: "MYR", label: "Malaysian ringgit" },
  { value: "MXN", label: "Mexican peso" },
  { value: "MNT", label: "Mongolian tögrög" },
  { value: "MMK", label: "Myanmar kyat" },
  { value: "NPR", label: "Nepalese rupee" },
  { value: "TWD", label: "New Taiwan dollar" },
  { value: "NZD", label: "New Zealand dollar" },
  { value: "PLN", label: "Polish złoty" },
  { value: "RUB", label: "Russian ruble" },
  { value: "SGD", label: "Singapore dollar" },
  { value: "KRW", label: "South Korean won" },
  { value: "LKR", label: "Sri Lankan rupee" },
  { value: "THB", label: "Thai baht" },
  { value: "USD", label: "US dollar" },
  { value: "VND", label: "Vietnamese dong" },
] as const;

export type Currency = (typeof CURRENCIES)[number]["value"];

/** What a price or a budget is in until somebody chooses another. */
export const DEFAULT_CURRENCY: Currency = "INR";

const moneyFormats = new Map<string, Intl.NumberFormat>();

/** A whole amount in its currency: "₹1,20,000", "$1,200", "NPR 5,000".
    Rupees are grouped the Indian way, the rest the international way. */
export function formatMoney(amount: number, currency: string) {
  let format = moneyFormats.get(currency);
  if (!format) {
    format = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });
    moneyFormats.set(currency, format);
  }
  return format.format(amount);
}

export const packagesCount = (count: number) => `${count} ${plural(count, "package", "packages")}`;
export const daysCount = (count: number) => `${count} ${plural(count, "day", "days")}`;

const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" });

/** A day kept with no time of its own ("2027-01-31"), in words. */
export const formatDay = (value: string) => day.format(new Date(`${value}T00:00:00Z`));

/* The public page, where a business finds a creator. */
export const COLLABORATE_PAGE = {
  eyebrow: "Collaborate",
  title: "Work with a Buddhist creator",
  description:
    "Choose a creator and a package, and send a request. If they accept, you talk and arrange the payment between you.",
  list: "Open to work",
  places: "Filter by place",
  everywhere: "All",
  /* The cheapest package's price, in each currency the packages are in:
     "From ₹5,000", or rarely "From ₹5,000 or $60". */
  from: (prices: string) => `From ${prices}`,
  nonePlace: "Nobody offers a package for this place now.",
  loading: "Loading creators…",
  empty: {
    title: "No packages yet",
    body: "Creators can add what they offer now. Come back soon to see who is open to work.",
  },
  invite: {
    title: "Are you a creator?",
    body: "List what you make and what it costs. Businesses then ask you for it here.",
    action: "Add a package",
  },
} as const;

/** The public page showing packages for one place, or all of them. */
export const collaborateHref = (place?: CardSocial | null) =>
  place ? `${COLLABORATE_PATH}?place=${place}` : COLLABORATE_PATH;

/* The packages on a creator's own page. */
export const CREATOR_PACKAGES = {
  title: "Packages",
  request: "Request",
  else: { ask: "Need something else?", action: (name: string) => `Ask ${name}` },
  own: "Manage your packages",
} as const;

/* What the signed-in pages say (app/(site)/collaborate). */
export const COLLAB = {
  eyebrow: "Collaborations",
  nav: {
    received: "Received",
    waiting: (count: number) => `Received (${count} waiting)`,
    sent: "Sent",
    packages: "Packages",
  },
  readyIn: (days: number) => `Ready in ${daysCount(days)}`,
  currency: "Currency",
  contact: {
    email: "Email",
    phone: "Phone",
    phoneHint: "With the country code.",
    whatsapp: "This number is on WhatsApp",
    whatsappWaits: "Add a phone number to turn this on.",
  },
} as const;

export const PACKAGES = {
  title: "Your packages",
  intro: "What you offer to make for a business, and your price. Our team reads each package before it is public.",
  loading: "Loading your packages…",
  add: "Add a package",
  edit: "Edit",
  resubmit: "Edit and resubmit",
  full: `You have ${PACKAGES_MAX} packages, the most one creator can offer. Delete one to add another.`,
  open: "Open to requests",
  empty: {
    title: "No packages yet",
    body: "A package is one thing you make, for a set price: “One Instagram reel, $100”.",
  },
  noCard: {
    title: "Start with your creator card",
    body: "Businesses find you by your card, so you need one before you can offer packages.",
    action: "Create your creator card",
  },
  cardWaits: "Your packages are public once your creator card is in the directory.",
  cardLink: "See where your card stands",
  /* Where a package stands, in a word. */
  states: {
    pending: "In review",
    rejected: "Not approved",
    public: "Public",
    off: "Off",
    hidden: "Not shown",
  },
  noLink: (place: string) => `Your card has no ${place} link, so this package is not shown.`,
  note: "A note from our team:",
  remove: {
    title: (title: string) => `Delete “${title}”?`,
    description: "You can’t undo this. Requests already sent for it stay where they are.",
    keep: "Keep package",
    confirm: "Delete package",
    done: "Package deleted",
  },
} as const;

export const PACKAGE_FORM = {
  newTitle: "Add a package",
  editTitle: "Edit package",
  back: "All packages",
  about: "The package",
  platform: "Where will you publish it?",
  platformHint: "The places on your creator card.",
  title: "Title",
  titleHint: "What the business gets.",
  titleExample: "One Instagram reel",
  description: "What is included",
  descriptionExample: "A 60-second video about your project, filmed and edited by me, with a link in my bio for a week.",
  price: "Price",
  priceHint: "In rupees, or choose your own currency. You and the business arrange the payment yourselves.",
  days: "Days until it is ready",
  daysHint: "Leave it empty if it depends.",
  submit: "Submit for review",
  save: "Save changes",
  resubmit: "Resubmit for review",
  /* At the end of the bar: what the button will lead to. */
  teamReads: "Our team reads it first",
  goesToReview: "Changes go to our team for review",
  approved: "This package is approved. A changed package goes back to our team, and is not public until it is approved again.",
  pending: "This package is with our team. Saving a change sends the changed package for review in its place.",
  rejected: "This package was not approved yet.",
  makeChanges: "Make the changes and resubmit.",
} as const;

/** What a request is for, when it is for no package. */
export const SOMETHING_ELSE = "Something else";

/* Where a request stands, in a word. One that waits says so differently to
   the person it waits for. */
export const REQUEST_STATUS = {
  sent: "Waiting",
  accepted: "Accepted",
  declined: "Declined",
  withdrawn: "Withdrawn",
} as const;

/** The same, to the creator it waits for. */
export const WAITING_FOR_YOU = "Waiting for you";

export const REQUESTS = {
  titles: { received: "Requests to you", sent: "Requests you sent" },
  loading: "Loading your requests…",
  empty: {
    received: {
      title: "No requests yet",
      body: "When a business asks you for work, the request waits here for your answer.",
      action: "See your packages",
    },
    sent: {
      title: "You have not sent a request",
      body: "Choose a creator who is open to work, and ask for what you need.",
      action: "Find a creator",
    },
  },
  from: "Request to you",
  to: "Request you sent",
  back: { received: "Requests to you", sent: "Requests you sent" },
  asked: { received: "What they need", sent: "What you asked for" },
  fields: {
    package: "Package",
    price: "Price",
    budget: "Budget",
    neededBy: "Needed by",
    website: "Website",
    message: "Message",
    sent: "Sent",
    shared: "Your contact details",
  },
  /* Beside what this side gave, while the other cannot see it. */
  sharedLater: (name: string) => `${name} sees these only if they accept.`,
  note: (name: string) => `A note from ${name}:`,
  ownNote: "Your note:",
  /* Where it stands, in a sentence. `date` is when it was answered. */
  stands: {
    waiting: (name: string) => `Waiting for ${name} to answer. You will see the answer here.`,
    declinedByYou: (date: string) => `You declined this request on ${date}.`,
    declined: (name: string, date: string) => `${name} declined this request on ${date}.`,
    withdrawnByYou: (date: string) => `You withdrew this request on ${date}.`,
    withdrawn: (name: string, date: string) => `${name} withdrew this request on ${date}.`,
  },
  contact: {
    title: (name: string) => `Contact ${name}`,
    body: "Agree on the details and the payment between the two of you.",
  },
  settled: "This request has already been answered or withdrawn.",
} as const;

export const REQUEST_FORM = {
  title: "Send a request",
  loading: "Loading the request form…",
  back: (name: string) => `${name}’s packages`,
  yours: "Your request",
  business: "Your business or organization",
  website: "Website",
  websiteExample: "https://www.example.org",
  message: "What do you need?",
  messageExample: "We are opening a meditation centre in March and would like a reel that shows the space.",
  neededBy: "Needed by",
  budget: "Budget",
  budgetHint: "In rupees, or choose your own currency. Leave it empty to ask for a price.",
  reach: (name: string) => `How ${name} can reach you`,
  reachNote: (name: string) => `Give an email, a phone number or both. ${name} sees them only if they accept.`,
  team: "Our team can read your request. Your contact details are not shown to them.",
  submit: "Send request",
  sending: "Sending…",
  resting: (name: string) => `Goes straight to ${name}`,
  sent: { title: "Request sent", body: (name: string) => `You will see ${name}’s answer here.` },
  /* Nothing to fill in, and why. */
  closed: {
    title: (name: string | null) => (name ? `${name} is not open to work now` : "This creator is not open to work now"),
    body: "Other creators are. Choose one and ask for what you need.",
    action: "See who is open to work",
  },
  gone: {
    title: "This package is no longer offered",
    body: (name: string) => `See what ${name} offers now.`,
    action: "See the packages",
  },
  waiting: {
    title: (name: string) => `${name} has not answered your last request`,
    body: "You can have one request waiting with each creator. Withdraw it first to send a different one.",
    action: "Open your request",
  },
  /* Why a sent form was refused. */
  refused: {
    gone: "This is no longer offered. Go back to see what the creator offers now.",
    changed: "The creator has changed this package. Reload the page to read the new version, then send your request.",
    own: "This is your own package.",
    waiting: "You already have a request waiting with this creator.",
    "too-many": `You can have ${REQUESTS_WAITING_MAX} requests waiting, and send ${REQUESTS_A_DAY} in one day. Withdraw one, or try again tomorrow.`,
  },
} as const;

export const ACCEPT = {
  action: "Accept",
  title: (name: string) => `Accept ${name}’s request?`,
  body: (name: string) => `Choose how ${name} can reach you. You then see each other’s contact details.`,
  note: "Add a note",
  noteHint: "Optional.",
  confirm: "Accept and share",
  working: "Accepting…",
  done: { title: "Request accepted", body: (name: string) => `You can now contact ${name}.` },
} as const;

export const DECLINE = {
  action: "Decline",
  title: (name: string) => `Decline ${name}’s request?`,
  body: "You can’t undo this. Your contact details are not shared.",
  note: "Add a note",
  noteHint: "Optional.",
  keep: "Keep request",
  confirm: "Decline request",
  working: "Declining…",
  done: "Request declined",
} as const;

export const WITHDRAW = {
  action: "Withdraw request",
  title: (name: string) => `Withdraw your request to ${name}?`,
  body: "You can’t undo this, but you can send a new request.",
  keep: "Keep request",
  confirm: "Withdraw request",
  working: "Withdrawing…",
  done: "Request withdrawn",
} as const;

/** The first words of a message between the two sides of an accepted
    request, for whichever of them is writing. */
export function firstWords(
  request: { businessName: string; creatorName: string; packageTitle: string | null },
  side: "received" | "sent",
) {
  const { businessName, creatorName, packageTitle } = request;
  const about = packageTitle ? `: “${packageTitle}”` : "";
  return {
    subject: packageTitle ? `${packageTitle} (Buddhist Creators)` : "Our request on Buddhist Creators",
    message:
      side === "received"
        ? `Hi ${businessName}, this is ${creatorName}. I have accepted your request on Buddhist Creators${about}.`
        : `Hi ${creatorName}, this is ${businessName}. Thank you for accepting our request on Buddhist Creators${about}.`,
  };
}

/* ---------------------------------------------------------------------- */
/* Contacts                                                                */
/* ---------------------------------------------------------------------- */

/** How one side can be reached. At least one of the two is there. */
export type Contact = {
  email: string | null;
  /** With its country code, as typed. */
  phone: string | null;
  /** Whether the phone is on WhatsApp. */
  whatsapp: boolean;
};

const digitsOf = (phone: string) => phone.replace(/\D/g, "");

export type ContactLink = { kind: "whatsapp" | "phone" | "email"; label: string; value: string; href: string };

/** The ways to reach somebody, each a link that opens the reader's own
    app. WhatsApp and email open with their first words already written. */
export function contactLinks(contact: Contact, words: { subject: string; message: string }): ContactLink[] {
  const links: ContactLink[] = [];
  if (contact.phone) {
    const digits = digitsOf(contact.phone);
    if (contact.whatsapp) {
      links.push({
        kind: "whatsapp",
        label: "Chat on WhatsApp",
        value: contact.phone,
        href: `https://wa.me/${digits}?text=${encodeURIComponent(words.message)}`,
      });
    }
    links.push({ kind: "phone", label: "Call", value: contact.phone, href: `tel:+${digits}` });
  }
  if (contact.email) {
    const query = `subject=${encodeURIComponent(words.subject)}&body=${encodeURIComponent(words.message)}`;
    links.push({
      kind: "email",
      label: "Send email",
      value: contact.email,
      href: `mailto:${encodeURIComponent(contact.email).replace("%40", "@")}?${query}`,
    });
  }
  return links;
}

/* ---------------------------------------------------------------------- */
/* Validation                                                              */
/* ---------------------------------------------------------------------- */

const REQUIRED = "This answer is required";

/* Several lines of text. A browser posts a line break as two characters
   and counts it as one against maxLength, so it is made one here before
   the length is checked. Postgres refuses a NUL in text. */
const lines = z.string().transform((value) => value.replaceAll("\0", "").replace(/\r\n?/g, "\n").trim());

/** A whole number as people type it: "$1,200" is 1200. Empty is null. */
const wholeNumber = (words: string) =>
  z
    .string()
    .transform((value) => value.replace(/[\s,$₹€£¥]/g, ""))
    .refine((value) => /^\d*$/.test(value), words)
    .transform((value) => (value ? Number(value) : null));

const between = (value: number | null, min: number, max: number) => value === null || (value >= min && value <= max);

/* A phone number somebody abroad can call and WhatsApp can open, so it
   carries its country code. It is kept as it was typed, spaces and all,
   which is how its owner reads it. "00" is how some write "+". */
const phone = line
  .transform((value) => value.replace(/^00/, "+"))
  .refine((value) => value === "" || (/^\+[\d\s().-]+$/.test(value) && /^[1-9]\d{6,14}$/.test(digitsOf(value)) && value.length <= 32), {
    message: "Start with + and your country code, like +91 98765 43210",
  })
  .transform((value) => value || null);

const email = line
  .refine((value) => value === "" || (value.length <= 254 && z.email().safeParse(value).success), {
    message: "Enter an email address, like name@example.com",
  })
  .transform((value) => value || null);

const contactShape = { email, phone, whatsapp: z.boolean() };

/* Zod skips a check across fields once any single field has failed, which
   would hold its message back until the rest was fixed. `when` runs it
   regardless, so it reads only what it can trust to be there. */
const NEEDS_CONTACT = {
  path: ["contact"],
  message: "Add an email address or a phone number",
  when: () => true,
};
const reachable = (data: { email?: unknown; phone?: unknown }) => data.email !== null || data.phone !== null;
/** A ticked WhatsApp box says nothing without a number. */
const tidyContact = <T extends Contact>(data: T): T => ({ ...data, whatsapp: data.whatsapp && data.phone !== null });

const places = CARD_SOCIALS.map(({ value }) => value) as [CardSocial, ...CardSocial[]];

const currency = z.enum(CURRENCIES.map(({ value }) => value) as [Currency, ...Currency[]], "Choose a currency");
const MONEY_MAX_TEXT = MONEY_MAX.toLocaleString("en-US");

export const packageSchema = z.object({
  platform: z.enum(places, "Choose where you will publish it"),
  title: line.pipe(
    z.string().min(1, REQUIRED).max(PACKAGE_TITLE_MAX, `Keep the title under ${PACKAGE_TITLE_MAX} characters`),
  ),
  description: lines.pipe(
    z
      .string()
      .min(1, REQUIRED)
      .max(PACKAGE_DESCRIPTION_MAX, `Keep this under ${PACKAGE_DESCRIPTION_MAX} characters`),
  ),
  currency,
  price: wholeNumber("Enter a whole number, like 5000")
    .refine((value) => value !== null, REQUIRED)
    .refine((value) => between(value, 1, MONEY_MAX), `Enter a price from 1 to ${MONEY_MAX_TEXT}`)
    .transform((value) => value!),
  deliveryDays: wholeNumber("Enter a number of days, like 7").refine(
    (value) => between(value, 1, DELIVERY_DAYS_MAX),
    `Enter a number of days from 1 to ${DELIVERY_DAYS_MAX}`,
  ),
});

export type PackageValues = z.infer<typeof packageSchema>;

/* The day a business needs the work by. The reader's day can be behind the
   server's, so yesterday is let through. */
const DAY_MS = 86_400_000;
const neededBy = z
  .string()
  .trim()
  .refine((value) => value === "" || z.iso.date().safeParse(value).success, "Choose a date")
  .refine((value) => {
    if (!value || Number.isNaN(Date.parse(value))) return true;
    const at = Date.parse(`${value}T00:00:00Z`);
    return at > Date.now() - 2 * DAY_MS && at < Date.now() + 730 * DAY_MS;
  }, "Choose a date from today on, within two years")
  .transform((value) => value || null);

export const requestSchema = z
  .object({
    businessName: line.pipe(
      z.string().min(1, REQUIRED).max(BUSINESS_NAME_MAX, `Keep the name under ${BUSINESS_NAME_MAX} characters`),
    ),
    website: optionalLink,
    message: lines.pipe(
      z.string().min(1, REQUIRED).max(REQUEST_MESSAGE_MAX, `Keep this under ${REQUEST_MESSAGE_MAX} characters`),
    ),
    currency,
    budget: wholeNumber("Enter a whole number, like 5000").refine(
      (value) => between(value, 1, MONEY_MAX),
      `Enter a budget from 1 to ${MONEY_MAX_TEXT}`,
    ),
    neededBy,
    ...contactShape,
  })
  .refine(reachable, NEEDS_CONTACT)
  .transform(tidyContact);

export type RequestValues = z.infer<typeof requestSchema>;

const replyNote = lines
  .pipe(z.string().max(REPLY_NOTE_MAX, `Keep this under ${REPLY_NOTE_MAX} characters`))
  .transform((value) => value || null);

/** What a creator sends to accept: how to reach them, and a word with it. */
export const acceptSchema = z
  .object({ note: replyNote, ...contactShape })
  .refine(reachable, NEEDS_CONTACT)
  .transform(tidyContact);

export type AcceptValues = z.infer<typeof acceptSchema>;

/** What a creator sends to decline: a word with it, if they like. */
export const declineSchema = z.object({ note: replyNote });

export type PackageField = keyof PackageValues;
export type RequestField = keyof RequestValues | "contact";
export type AcceptField = keyof AcceptValues | "contact";

/** A refused form as one message per field; "form" is for what is nobody
    field's fault. */
export type FieldErrors<Field extends string> = Partial<Record<Field | "form", string>>;

export function fieldErrors<Field extends string>(error: z.ZodError): FieldErrors<Field> {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return errors as FieldErrors<Field>;
}

const textOf = (formData: FormData) => (name: string) => {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
};

export function packageFormValues(formData: FormData) {
  const text = textOf(formData);
  return {
    platform: text("platform"),
    title: text("title"),
    description: text("description"),
    currency: text("currency"),
    price: text("price"),
    deliveryDays: text("deliveryDays"),
  };
}

const contactFormValues = (text: (name: string) => string) => ({
  email: text("email"),
  phone: text("phone"),
  whatsapp: text("whatsapp") === "on",
});

export function requestFormValues(formData: FormData) {
  const text = textOf(formData);
  return {
    businessName: text("businessName"),
    website: text("website"),
    message: text("message"),
    // A request for a package has no budget, and so no currency to choose.
    currency: text("currency") || DEFAULT_CURRENCY,
    budget: text("budget"),
    neededBy: text("neededBy"),
    ...contactFormValues(text),
  };
}

export function acceptFormValues(formData: FormData) {
  const text = textOf(formData);
  return { note: text("note"), ...contactFormValues(text) };
}
