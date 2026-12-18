import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { PACKAGES_MAX, type Currency, type PackageValues } from "@/lib/collab";
import type { CardSocial } from "@/lib/creator-card";
import { listed } from "@/lib/creator-cards";
import { db, schema } from "@/lib/db";
import type { CollabPackage, CollabPackageStatus } from "@/lib/db/schema";

/* Everything that reads or writes creators' packages. Callers pass the
   current user in and check the role; the status rules live here, not in
   the UI. They are the creator card's (lib/creator-cards.ts): what is
   public has been read by the team in exactly that form. A creator's
   change puts the package back to pending and moves its revision on, and a
   review that read an older revision is refused. Turning a package on or
   off is the creator's own business and needs no review. */

const { collabPackages, creatorCards, users } = schema;

/* ---------------------------------------------------------------------- */
/* Creator                                                                 */
/* ---------------------------------------------------------------------- */

/** A creator's packages, in the order they were made. */
export async function listMyPackages(userId: string): Promise<CollabPackage[]> {
  return db()
    .select()
    .from(collabPackages)
    .where(eq(collabPackages.userId, userId))
    .orderBy(asc(collabPackages.createdAt), asc(collabPackages.id));
}

/** One of this creator's packages; null for anybody else's. */
export async function getMyPackage(userId: string, id: string): Promise<CollabPackage | null> {
  const [row] = await db()
    .select()
    .from(collabPackages)
    .where(and(eq(collabPackages.id, id), eq(collabPackages.userId, userId)));
  return row ?? null;
}

const CONTENT = ["platform", "title", "description", "currency", "price", "deliveryDays"] as const satisfies readonly (keyof PackageValues)[];

/** What a save did: made the package, sent a changed one back for review,
    or nothing. Refused: they have as many as a creator may ("full"), the
    card they have has no link to that place ("no-link"), they have no card
    ("no-card"), or the package is not theirs or is gone ("missing"). */
export type PackageSaveOutcome =
  | "created"
  | "resubmitted"
  | "unchanged"
  | "full"
  | "no-link"
  | "no-card"
  | "missing";

/** Save a package and send it for review. `id` null makes a new one. Every
    change sends the new version back for review; saving one exactly as it
    stands changes nothing, except that a rejected one may be sent again as
    it is. */
export async function saveMyPackage(
  userId: string,
  id: string | null,
  values: PackageValues,
): Promise<PackageSaveOutcome> {
  return db().transaction(async (tx) => {
    // Held until this commits, so two new packages sent at once are counted
    // one after the other.
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("no key update");
    const [card] = await tx
      .select({ socials: creatorCards.socials })
      .from(creatorCards)
      .where(eq(creatorCards.userId, userId));
    if (!card) return "no-card";
    if (!card.socials[values.platform]?.trim()) return "no-link";

    const now = new Date();
    if (id === null) {
      const [{ count }] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(collabPackages)
        .where(eq(collabPackages.userId, userId));
      if (count >= PACKAGES_MAX) return "full";
      await tx.insert(collabPackages).values({ userId, ...values, submittedAt: now });
      return "created";
    }

    const [current] = await tx
      .select()
      .from(collabPackages)
      .where(and(eq(collabPackages.id, id), eq(collabPackages.userId, userId)))
      .for("update");
    if (!current) return "missing";
    if (current.status !== "rejected" && CONTENT.every((key) => current[key] === values[key])) return "unchanged";
    await tx
      .update(collabPackages)
      .set({ ...values, status: "pending", revision: current.revision + 1, submittedAt: now, updatedAt: now })
      .where(eq(collabPackages.id, id));
    return "resubmitted";
  });
}

/** Offer a package, or stop offering it. False when it is not theirs. */
export async function setMyPackageActive(userId: string, id: string, active: boolean): Promise<boolean> {
  const rows = await db()
    .update(collabPackages)
    .set({ active, updatedAt: new Date() })
    .where(and(eq(collabPackages.id, id), eq(collabPackages.userId, userId)))
    .returning({ id: collabPackages.id });
  return rows.length > 0;
}

/** Delete a package. Requests for it stay, with their own copy of what was
    asked for. False when it is not theirs, or is gone already. */
export async function deleteMyPackage(userId: string, id: string): Promise<boolean> {
  const rows = await db()
    .delete(collabPackages)
    .where(and(eq(collabPackages.id, id), eq(collabPackages.userId, userId)))
    .returning({ id: collabPackages.id });
  return rows.length > 0;
}

/* ---------------------------------------------------------------------- */
/* Public                                                                  */
/* ---------------------------------------------------------------------- */

/** A package as anybody may see it. */
export type OfferedPackage = {
  id: string;
  revision: number;
  platform: CardSocial;
  title: string;
  description: string;
  price: number;
  currency: Currency;
  deliveryDays: number | null;
};

/* What makes a package public. The team has approved it, its creator is
   offering it, and the creator's own card is in the directory with a link
   to the place it is for. For a query that joins creator_cards on the
   package's owner. */
const offered = and(
  eq(collabPackages.status, "approved"),
  collabPackages.active,
  listed,
  sql`${creatorCards.socials} ->> ${collabPackages.platform} <> ''`,
);

const offeredColumns = {
  id: collabPackages.id,
  revision: collabPackages.revision,
  platform: collabPackages.platform,
  title: collabPackages.title,
  description: collabPackages.description,
  price: collabPackages.price,
  currency: collabPackages.currency,
  deliveryDays: collabPackages.deliveryDays,
};

const ownersCard = eq(creatorCards.userId, collabPackages.userId);

/** Every public package under its creator's card, by currency and the
    cheapest first. The deck keeps it (lib/creator-deck.ts); pages read it
    from there. */
export async function offeredPackages(): Promise<{ cardId: string; pack: OfferedPackage }[]> {
  return db()
    .select({ cardId: creatorCards.id, pack: offeredColumns })
    .from(collabPackages)
    .innerJoin(creatorCards, ownersCard)
    .where(offered)
    .orderBy(
      asc(collabPackages.currency),
      asc(collabPackages.price),
      asc(collabPackages.createdAt),
      asc(collabPackages.id),
    );
}

type Tx = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];

/** What a creator is offering at this moment, with who they are, read
    inside the transaction that sends them a request. Empty when the card
    is not in the directory, or has no public package. */
export async function offeredNow(tx: Tx, cardId: string) {
  return tx
    .select({ userId: collabPackages.userId, creatorName: creatorCards.displayName, pack: offeredColumns })
    .from(collabPackages)
    .innerJoin(creatorCards, ownersCard)
    .where(and(offered, eq(creatorCards.id, cardId)));
}

/* ---------------------------------------------------------------------- */
/* Admin                                                                   */
/* ---------------------------------------------------------------------- */

export type PackageFilter = "all" | CollabPackageStatus;

export const PACKAGE_STATUSES: readonly CollabPackageStatus[] = ["pending", "approved", "rejected"];

export const PACKAGES_PAGE_SIZE = 50;

/** One page of packages for the dashboard, the latest sent first, with how
    many the filter holds in all. */
export async function listPackages(filter: PackageFilter, page = 1) {
  const where = filter === "all" ? undefined : eq(collabPackages.status, filter);
  const offset = Math.max(0, page - 1) * PACKAGES_PAGE_SIZE;
  const [rows, [{ total }]] = await Promise.all([
    db()
      .select({
        id: collabPackages.id,
        status: collabPackages.status,
        platform: collabPackages.platform,
        title: collabPackages.title,
        price: collabPackages.price,
        currency: collabPackages.currency,
        submittedAt: collabPackages.submittedAt,
        creatorName: sql<string>`coalesce(${creatorCards.displayName}, ${users.name}, ${users.email})`,
      })
      .from(collabPackages)
      .innerJoin(users, eq(users.id, collabPackages.userId))
      .leftJoin(creatorCards, ownersCard)
      .where(where)
      .orderBy(desc(collabPackages.submittedAt), desc(collabPackages.id))
      .limit(PACKAGES_PAGE_SIZE)
      .offset(offset),
    db().select({ total: sql<number>`count(*)::int` }).from(collabPackages).where(where),
  ]);
  return { rows, total, page, pageSize: PACKAGES_PAGE_SIZE };
}

export async function countPackagesByStatus() {
  const rows = await db()
    .select({ status: collabPackages.status, count: sql<number>`count(*)::int` })
    .from(collabPackages)
    .groupBy(collabPackages.status);
  const counts: Record<CollabPackageStatus, number> = { pending: 0, approved: 0, rejected: 0 };
  for (const row of rows) counts[row.status] = row.count;
  return counts;
}

/** One package for its review page, with its owner, their card if they
    have one, and who reviewed it last. */
export async function getPackage(id: string) {
  const row = await db().query.collabPackages.findFirst({
    where: eq(collabPackages.id, id),
    with: { user: true, reviewer: true },
  });
  if (!row) return null;
  const [card] = await db()
    .select({
      id: creatorCards.id,
      displayName: creatorCards.displayName,
      status: creatorCards.status,
      socials: creatorCards.socials,
      listed: sql<boolean>`(${listed})`,
    })
    .from(creatorCards)
    .where(eq(creatorCards.userId, row.userId));
  return { ...row, card: card ?? null };
}

export type PackageReviewOutcome = "reviewed" | "changed" | "missing";

/** An admin's review: approve, reject, or take a decision back to pending.
    `revision` is the version the admin was looking at; if the creator has
    changed the package since, nothing is written. */
export async function reviewPackage(args: {
  packageId: string;
  actorId: string;
  status: CollabPackageStatus;
  revision: number;
  note: string | null;
}): Promise<PackageReviewOutcome> {
  const decided = args.status !== "pending";
  const now = new Date();
  const rows = await db()
    .update(collabPackages)
    .set({
      status: args.status,
      reviewNote: args.note,
      reviewedBy: decided ? args.actorId : null,
      reviewedAt: decided ? now : null,
      updatedAt: now,
    })
    .where(and(eq(collabPackages.id, args.packageId), eq(collabPackages.revision, args.revision)))
    .returning({ id: collabPackages.id });
  if (rows.length > 0) return "reviewed";
  const [still] = await db()
    .select({ id: collabPackages.id })
    .from(collabPackages)
    .where(eq(collabPackages.id, args.packageId));
  return still ? "changed" : "missing";
}
