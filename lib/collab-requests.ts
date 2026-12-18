import "server-only";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import {
  REQUESTS_A_DAY,
  REQUESTS_WAITING_MAX,
  type AcceptValues,
  type Contact,
  type Currency,
  type RequestValues,
} from "@/lib/collab";
import { offeredNow } from "@/lib/collab-packages";
import type { CardSocial } from "@/lib/creator-card";
import { listed } from "@/lib/creator-cards";
import { db, schema } from "@/lib/db";
import type { CollabRequest, CollabRequestStatus } from "@/lib/db/schema";

/* Everything that reads or writes the requests businesses send creators.
   Callers pass the current user in; the rules live here, not in the UI.

   A request goes straight to its creator, with nobody in between, and is
   answered once: every change below is made only to a request that is
   still waiting, so when the creator accepts in one tab as the business
   takes it back in another, one of the two finds nothing left to change.

   Who may see whose email and phone is decided here too. Neither side's
   leaves this file until the request is accepted (RequestView), so a page
   has nothing to hide. */

const { collabRequests, creatorCards, users } = schema;

/* ---------------------------------------------------------------------- */
/* Sending                                                                 */
/* ---------------------------------------------------------------------- */

/** What sending did. "gone": the creator is not open to work, or does not
    offer that package now. "changed": the package is not the one that was
    read. "own": they asked themselves. "waiting": this creator has not
    answered their last one. "too-many": this account has as many waiting,
    or has sent as many today, as it may. */
export type SendOutcome =
  | { outcome: "sent"; id: string }
  | { outcome: "gone" | "changed" | "own" | "waiting" | "too-many" };

const DAY_MS = 86_400_000;

/** Send a request to the creator of a card, for one of their packages or,
    with `pack` null, for something else. What was asked for is copied from
    the package as it stands, and only if it is the version the business
    read. */
export async function sendRequest(args: {
  userId: string;
  cardId: string;
  pack: { id: string; revision: number } | null;
  values: RequestValues;
}): Promise<SendOutcome> {
  return db().transaction(async (tx) => {
    // Held until this commits, so requests sent at once are counted one
    // after the other.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, args.userId)).for("no key update");

    const offers = await offeredNow(tx, args.cardId);
    if (offers.length === 0) return { outcome: "gone" };
    const { userId: creatorUserId, creatorName } = offers[0];
    if (creatorUserId === args.userId) return { outcome: "own" };
    const chosen = args.pack && offers.find(({ pack }) => pack.id === args.pack!.id)?.pack;
    if (args.pack && !chosen) return { outcome: "gone" };
    if (chosen && chosen.revision !== args.pack!.revision) return { outcome: "changed" };

    const [{ waiting, today }] = await tx
      .select({
        waiting: sql<number>`(count(*) filter (where ${collabRequests.status} = 'sent'))::int`,
        today: sql<number>`(count(*) filter (where ${gt(collabRequests.createdAt, new Date(Date.now() - DAY_MS))}))::int`,
      })
      .from(collabRequests)
      .where(eq(collabRequests.businessUserId, args.userId));
    if (waiting >= REQUESTS_WAITING_MAX || today >= REQUESTS_A_DAY) return { outcome: "too-many" };

    const { values } = args;
    const [created] = await tx
      .insert(collabRequests)
      .values({
        businessUserId: args.userId,
        creatorUserId,
        creatorName,
        packageId: chosen?.id ?? null,
        packageTitle: chosen?.title ?? null,
        packagePlatform: chosen?.platform ?? null,
        packagePrice: chosen?.price ?? null,
        businessName: values.businessName,
        website: values.website,
        message: values.message,
        // A package has its price; a budget is for anything else.
        budget: chosen ? null : values.budget,
        currency: chosen ? chosen.currency : values.budget === null ? null : values.currency,
        neededBy: values.neededBy,
        businessEmail: values.email,
        businessPhone: values.phone,
        businessWhatsapp: values.whatsapp,
      })
      // The one thing that can clash is the index on a waiting request
      // between the same two people.
      .onConflictDoNothing()
      .returning({ id: collabRequests.id });
    return created ? { outcome: "sent", id: created.id } : { outcome: "waiting" };
  });
}

/** The id of the request this person has waiting with the creator of a
    card; null when there is none. */
export async function waitingRequestId(userId: string, cardId: string): Promise<string | null> {
  const [row] = await db()
    .select({ id: collabRequests.id })
    .from(collabRequests)
    .innerJoin(creatorCards, eq(creatorCards.userId, collabRequests.creatorUserId))
    .where(
      and(
        eq(collabRequests.businessUserId, userId),
        eq(collabRequests.status, "sent"),
        eq(creatorCards.id, cardId),
      ),
    );
  return row?.id ?? null;
}

/** What a business said about itself last time, to fill in its next
    request; null before its first. */
export async function lastRequestDetails(userId: string) {
  const [row] = await db()
    .select({
      businessName: collabRequests.businessName,
      website: collabRequests.website,
      email: collabRequests.businessEmail,
      phone: collabRequests.businessPhone,
      whatsapp: collabRequests.businessWhatsapp,
    })
    .from(collabRequests)
    .where(eq(collabRequests.businessUserId, userId))
    .orderBy(desc(collabRequests.createdAt))
    .limit(1);
  return row ?? null;
}

/** How a creator said they can be reached the last time they accepted a
    request, to fill in the next; null before their first. */
export async function lastSharedContact(userId: string): Promise<Contact | null> {
  const [row] = await db()
    .select({
      email: collabRequests.creatorEmail,
      phone: collabRequests.creatorPhone,
      whatsapp: collabRequests.creatorWhatsapp,
    })
    .from(collabRequests)
    .where(and(eq(collabRequests.creatorUserId, userId), eq(collabRequests.status, "accepted")))
    .orderBy(desc(collabRequests.respondedAt))
    .limit(1);
  return row ?? null;
}

/* ---------------------------------------------------------------------- */
/* Reading                                                                 */
/* ---------------------------------------------------------------------- */

/** Which side of a request somebody is on. */
export type RequestSide = "received" | "sent";

const sideOf = (side: RequestSide) =>
  side === "received" ? collabRequests.creatorUserId : collabRequests.businessUserId;

export const REQUESTS_PAGE_SIZE = 20;

/** A request as a list shows it. */
export type RequestRow = {
  id: string;
  status: CollabRequestStatus;
  creatorName: string;
  businessName: string;
  packageTitle: string | null;
  packagePlatform: CardSocial | null;
  /** The package's price, or the budget named for something else, and
      what it is in. */
  amount: number | null;
  currency: Currency | null;
  createdAt: Date;
};

const listColumns = {
  id: collabRequests.id,
  status: collabRequests.status,
  creatorName: collabRequests.creatorName,
  businessName: collabRequests.businessName,
  packageTitle: collabRequests.packageTitle,
  packagePlatform: collabRequests.packagePlatform,
  amount: sql<number | null>`coalesce(${collabRequests.packagePrice}, ${collabRequests.budget})`,
  currency: collabRequests.currency,
  createdAt: collabRequests.createdAt,
};

/** One page of somebody's requests, those still waiting first, then the
    newest, with how many there are on that side in all. */
export async function listMyRequests(userId: string, side: RequestSide, page = 1) {
  const where = eq(sideOf(side), userId);
  const rows: RequestRow[] = await db()
    .select(listColumns)
    .from(collabRequests)
    .where(where)
    .orderBy(
      desc(sql`${collabRequests.status} = 'sent'`),
      desc(collabRequests.createdAt),
      desc(collabRequests.id),
    )
    .limit(REQUESTS_PAGE_SIZE)
    .offset(Math.max(0, page - 1) * REQUESTS_PAGE_SIZE);
  return rows;
}

/** How many requests somebody has received and sent, and how many of those
    received are waiting for their answer. */
export async function countMyRequests(userId: string) {
  const [row] = await db()
    .select({
      received: sql<number>`(count(*) filter (where ${collabRequests.creatorUserId} = ${userId}))::int`,
      sent: sql<number>`(count(*) filter (where ${collabRequests.businessUserId} = ${userId}))::int`,
      waiting: sql<number>`(count(*) filter (where ${collabRequests.creatorUserId} = ${userId} and ${collabRequests.status} = 'sent'))::int`,
    })
    .from(collabRequests)
    .where(sql`${userId} in (${collabRequests.creatorUserId}, ${collabRequests.businessUserId})`);
  return row;
}

/** A request as one of its two sides may see it. `contact` is the other
    side's, and is there only once the request has been accepted; `shared`
    is what this side gave, which is theirs to see at any time. */
export type RequestView = {
  id: string;
  side: RequestSide;
  status: CollabRequestStatus;
  creatorName: string;
  businessName: string;
  website: string | null;
  packageTitle: string | null;
  packagePlatform: CardSocial | null;
  packagePrice: number | null;
  budget: number | null;
  currency: Currency | null;
  neededBy: string | null;
  message: string;
  replyNote: string | null;
  createdAt: string;
  respondedAt: string | null;
  contact: Contact | null;
  shared: Contact | null;
  /** The creator's card, while it is in the directory. */
  cardId: string | null;
};

const businessContact = (row: CollabRequest): Contact => ({
  email: row.businessEmail,
  phone: row.businessPhone,
  whatsapp: row.businessWhatsapp,
});
const creatorContact = (row: CollabRequest): Contact => ({
  email: row.creatorEmail,
  phone: row.creatorPhone,
  whatsapp: row.creatorWhatsapp,
});

/** One request, for a person on either side of it; null for anybody else. */
export async function getMyRequest(userId: string, id: string): Promise<RequestView | null> {
  const [found] = await db()
    .select({ row: collabRequests, cardId: creatorCards.id })
    .from(collabRequests)
    .leftJoin(creatorCards, and(eq(creatorCards.userId, collabRequests.creatorUserId), listed))
    .where(
      and(eq(collabRequests.id, id), sql`${userId} in (${collabRequests.creatorUserId}, ${collabRequests.businessUserId})`),
    );
  if (!found) return null;
  const { row, cardId } = found;
  const side: RequestSide = row.creatorUserId === userId ? "received" : "sent";
  const accepted = row.status === "accepted";
  return {
    id: row.id,
    side,
    status: row.status,
    creatorName: row.creatorName,
    businessName: row.businessName,
    website: row.website,
    packageTitle: row.packageTitle,
    packagePlatform: row.packagePlatform,
    packagePrice: row.packagePrice,
    budget: row.budget,
    currency: row.currency,
    neededBy: row.neededBy,
    message: row.message,
    replyNote: row.replyNote,
    createdAt: row.createdAt.toISOString(),
    respondedAt: row.respondedAt?.toISOString() ?? null,
    contact: !accepted ? null : side === "received" ? businessContact(row) : creatorContact(row),
    shared: side === "sent" ? businessContact(row) : accepted ? creatorContact(row) : null,
    cardId,
  };
}

/* ---------------------------------------------------------------------- */
/* Answering                                                               */
/* ---------------------------------------------------------------------- */

/** True when the answer was written. False when the request is not this
    person's to answer, or is not waiting any more. */
async function settle(
  id: string,
  side: RequestSide,
  userId: string,
  change: Partial<typeof collabRequests.$inferInsert>,
): Promise<boolean> {
  const now = new Date();
  const rows = await db()
    .update(collabRequests)
    .set({ ...change, respondedAt: now, updatedAt: now })
    .where(and(eq(collabRequests.id, id), eq(sideOf(side), userId), eq(collabRequests.status, "sent")))
    .returning({ id: collabRequests.id });
  return rows.length > 0;
}

/** The creator accepts, and says how they can be reached. */
export function acceptRequest(userId: string, id: string, values: AcceptValues) {
  return settle(id, "received", userId, {
    status: "accepted",
    replyNote: values.note,
    creatorEmail: values.email,
    creatorPhone: values.phone,
    creatorWhatsapp: values.whatsapp,
  });
}

/** The creator declines. */
export function declineRequest(userId: string, id: string, note: string | null) {
  return settle(id, "received", userId, { status: "declined", replyNote: note });
}

/** The business takes its request back. */
export function withdrawRequest(userId: string, id: string) {
  return settle(id, "sent", userId, { status: "withdrawn" });
}

/** Who to write to about a request, at the addresses they sign in with,
    and what the two emails say of it (lib/collab-emails.ts). */
export async function getRequestNotice(id: string) {
  const row = await db().query.collabRequests.findFirst({
    where: eq(collabRequests.id, id),
    columns: { status: true, packageTitle: true, creatorName: true },
    with: {
      business: { columns: { name: true, email: true } },
      creator: { columns: { name: true, email: true } },
    },
  });
  return row ?? null;
}

/* ---------------------------------------------------------------------- */
/* Admin                                                                   */
/* ---------------------------------------------------------------------- */

/* The team reads requests and decides nothing about them. It is shown who
   the two accounts are, and not the email and phone they gave each other. */

export type RequestFilter = "all" | CollabRequestStatus;

export const REQUEST_STATUSES: readonly CollabRequestStatus[] = ["sent", "accepted", "declined", "withdrawn"];

export const ADMIN_REQUESTS_PAGE_SIZE = 50;

/** One page of requests for the dashboard, newest first, with how many the
    filter holds in all. */
export async function listRequests(filter: RequestFilter, page = 1) {
  const where = filter === "all" ? undefined : eq(collabRequests.status, filter);
  const [rows, [{ total }]] = await Promise.all([
    db()
      .select(listColumns)
      .from(collabRequests)
      .where(where)
      .orderBy(desc(collabRequests.createdAt), desc(collabRequests.id))
      .limit(ADMIN_REQUESTS_PAGE_SIZE)
      .offset(Math.max(0, page - 1) * ADMIN_REQUESTS_PAGE_SIZE),
    db().select({ total: sql<number>`count(*)::int` }).from(collabRequests).where(where),
  ]);
  return { rows: rows as RequestRow[], total, page, pageSize: ADMIN_REQUESTS_PAGE_SIZE };
}

export async function countRequestsByStatus() {
  const rows = await db()
    .select({ status: collabRequests.status, count: sql<number>`count(*)::int` })
    .from(collabRequests)
    .groupBy(collabRequests.status);
  const counts: Record<CollabRequestStatus, number> = { sent: 0, accepted: 0, declined: 0, withdrawn: 0 };
  for (const row of rows) counts[row.status] = row.count;
  return counts;
}

/** One request, with the two accounts on it, for the dashboard. */
export async function getRequestForTeam(id: string) {
  const row = await db().query.collabRequests.findFirst({
    where: eq(collabRequests.id, id),
    columns: {
      businessEmail: false,
      businessPhone: false,
      businessWhatsapp: false,
      creatorEmail: false,
      creatorPhone: false,
      creatorWhatsapp: false,
    },
    with: {
      business: { columns: { name: true, email: true } },
      creator: { columns: { name: true, email: true } },
    },
  });
  if (!row) return null;
  const [card] = await db()
    .select({ id: creatorCards.id })
    .from(creatorCards)
    .where(eq(creatorCards.userId, row.creatorUserId));
  return { ...row, cardId: card?.id ?? null };
}
