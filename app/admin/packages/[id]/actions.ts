"use server";

import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import type { ReviewResult } from "@/components/admin/review-form";
import { assertRole, Unauthorized } from "@/lib/auth";
import { COLLABORATE_PATH } from "@/lib/collab";
import { PACKAGE_STATUSES, reviewPackage, type PackageReviewOutcome } from "@/lib/collab-packages";
import { DECK_TAG } from "@/lib/creator-deck";
import { CREATORS_PATH } from "@/lib/creators";
import type { CollabPackageStatus } from "@/lib/db/schema";
import { forLog } from "@/lib/log-error";

const schema = z.object({
  packageId: z.uuid(),
  status: z.enum(PACKAGE_STATUSES as [CollabPackageStatus, ...CollabPackageStatus[]]),
  // The version of the package on the page when the button was pressed.
  revision: z.coerce.number().int().positive(),
  note: z
    .string()
    .max(2000)
    .transform((value) => value.replaceAll("\0", "").trim() || null),
});

/* Admins and superadmins review. The role is checked here again: the page
   that rendered the form is not a guard. */
export async function reviewPackageAction(formData: FormData): Promise<ReviewResult> {
  let actor;
  try {
    actor = await assertRole("admin");
  } catch (error) {
    if (error instanceof Unauthorized) return { ok: false, message: "You are not allowed to do that." };
    throw error;
  }
  const parsed = schema.safeParse({
    packageId: formData.get("id"),
    status: formData.get("status"),
    revision: formData.get("revision"),
    note: formData.get("note") ?? "",
  });
  if (!parsed.success) return { ok: false, message: "That review could not be read." };

  let outcome: PackageReviewOutcome;
  try {
    outcome = await reviewPackage({ ...parsed.data, actorId: actor.id });
  } catch (error) {
    console.error("[collab] could not save a package review", forLog(error));
    return { ok: false, message: "We could not save the review. Try again in a moment." };
  }
  // After a refusal as well: it shows the reviewer what is there now.
  revalidatePath("/admin/packages", "layout");
  if (outcome === "changed") {
    return {
      ok: false,
      message: "The creator changed this package after you opened it. Read the new version, then decide.",
    };
  }
  if (outcome === "missing") return { ok: false, message: "The creator has deleted this package." };
  // The public pages read packages from the deck, and the creator's own
  // page shows where each one stands.
  updateTag(DECK_TAG);
  revalidatePath(COLLABORATE_PATH, "layout");
  revalidatePath(CREATORS_PATH, "layout");
  return { ok: true, at: new Date().toISOString() };
}
