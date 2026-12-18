import "server-only";
import { and, desc, eq, gt, sql } from "drizzle-orm";
import { db, schema } from "@/lib/db";
import { SUGGESTION_MAX_LENGTH } from "@/lib/db/schema";

/* The homepage suggestion box: the write a signed-in person's form makes,
   and the read and the removal the dashboard makes. What arrives is
   whatever a browser, or anything else, chose to post. */

/** How many suggestions one person may send in a day, so one account
    cannot fill the box either. */
export const SUGGESTIONS_A_DAY = 10;
const DAY_MS = 86_400_000;

/* A field as the form means it. A textarea posts its line breaks as CRLF
   but counts each as one character against `maxLength`, so they are folded
   back to one before anything is measured. Postgres refuses a NUL in text. */
function field(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return "";
  return value.replace(/\r\n?/g, "\n").replaceAll("\0", "").trim();
}

/** Stores one suggestion from a signed-in person and says what came of
    it. Nothing is stored when the suggestion is empty or over the limit,
    which the form's own `required` and `maxLength` already stop a browser
    from sending, or when they have sent as many as a day allows. */
export async function saveSuggestion(
  userId: string,
  suggestion: FormDataEntryValue | null,
): Promise<"sent" | "empty" | "too-many"> {
  const body = field(suggestion);
  if (!body || body.length > SUGGESTION_MAX_LENGTH) return "empty";

  const { suggestions } = schema;
  return db().transaction(async (tx) => {
    // Held until this commits, so suggestions sent at once are counted one
    // after the other.
    await tx.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.id, userId)).for("no key update");
    const [{ today }] = await tx
      .select({ today: sql<number>`count(*)::int` })
      .from(suggestions)
      .where(and(eq(suggestions.userId, userId), gt(suggestions.createdAt, new Date(Date.now() - DAY_MS))));
    if (today >= SUGGESTIONS_A_DAY) return "too-many";
    await tx.insert(suggestions).values({ body, userId });
    return "sent";
  });
}

export const SUGGESTIONS_PAGE_SIZE = 50;

/** One page of suggestions for the dashboard, newest first, with how many
    there are in all. The caller checks the role. */
export async function listSuggestions(page = 1) {
  const { suggestions } = schema;
  const offset = Math.max(0, page - 1) * SUGGESTIONS_PAGE_SIZE;
  const [rows, [{ total }]] = await Promise.all([
    db()
      .select({
        id: suggestions.id,
        body: suggestions.body,
        createdAt: suggestions.createdAt,
        // Who sent it. One from before sign-in was asked for has no
        // account, and may have the email its writer typed.
        name: schema.users.name,
        accountEmail: schema.users.email,
        typedEmail: suggestions.email,
      })
      .from(suggestions)
      .leftJoin(schema.users, eq(schema.users.id, suggestions.userId))
      // The id settles the order of two that arrived in the same instant,
      // so a row never shows on two pages.
      .orderBy(desc(suggestions.createdAt), desc(suggestions.id))
      .limit(SUGGESTIONS_PAGE_SIZE)
      .offset(offset),
    db().select({ total: sql<number>`count(*)::int` }).from(suggestions),
  ]);
  return { rows, total, page, pageSize: SUGGESTIONS_PAGE_SIZE };
}

/** Deletes one suggestion, for good, and says whether there was one to
    delete. The caller checks the role. */
export async function deleteSuggestion(id: string): Promise<boolean> {
  const { suggestions } = schema;
  const gone = await db().delete(suggestions).where(eq(suggestions.id, id)).returning({ id: suggestions.id });
  return gone.length > 0;
}
