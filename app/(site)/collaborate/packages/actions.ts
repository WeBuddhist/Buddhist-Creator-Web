"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import {
  COLLABORATE_PATH,
  PACKAGES_MAX,
  UUID,
  fieldErrors,
  packageFormValues,
  packageSchema,
  platformLabel,
  type FieldErrors,
  type PackageField,
} from "@/lib/collab";
import {
  deleteMyPackage,
  saveMyPackage,
  setMyPackageActive,
  type PackageSaveOutcome,
} from "@/lib/collab-packages";
import { DECK_TAG } from "@/lib/creator-deck";
import { CREATORS_PATH } from "@/lib/creators";
import { forLog } from "@/lib/log-error";
import { SIGNED_OUT } from "@/lib/session-ended";

/* A creator's own packages. Each action reads the session again: nothing
   from the browser says whose package this is, and lib/collab-packages.ts
   touches only that person's. The forms call them as React Query
   mutations. */

export type PackageSaveResult =
  | { ok: true; outcome: "created" | "resubmitted" | "unchanged" }
  | { ok: false; signedOut: true }
  | { ok: false; errors: FieldErrors<PackageField> };

/** A changed package shows, or stops showing, on the next visit: the deck
    holds the public ones beside their creator's card. */
function refresh() {
  updateTag(DECK_TAG);
  revalidatePath(COLLABORATE_PATH, "layout");
  revalidatePath(CREATORS_PATH, "layout");
  revalidatePath("/admin/packages", "layout");
}

const REFUSED: Record<Exclude<PackageSaveOutcome, "created" | "resubmitted" | "unchanged" | "no-link">, string> = {
  full: `You already have ${PACKAGES_MAX} packages. Delete one to add another.`,
  "no-card": "You need a creator card before you can offer packages.",
  missing: "This package is no longer there. It may have been deleted in another tab.",
};

export async function savePackageAction(formData: FormData): Promise<PackageSaveResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, signedOut: true };
  const given = formData.get("id");
  const id = typeof given === "string" && given ? given : null;
  if (id && !UUID.test(id)) return { ok: false, errors: { form: REFUSED.missing } };

  const parsed = packageSchema.safeParse(packageFormValues(formData));
  if (!parsed.success) return { ok: false, errors: fieldErrors<PackageField>(parsed.error) };

  let outcome: PackageSaveOutcome;
  try {
    outcome = await saveMyPackage(user.id, id, parsed.data);
  } catch (error) {
    console.error("[collab] could not save a package", forLog(error));
    return { ok: false, errors: { form: "We could not save your package. Try again in a moment." } };
  }
  if (outcome === "no-link") {
    const place = platformLabel(parsed.data.platform);
    return { ok: false, errors: { platform: `Add your ${place} link to your creator card first.` } };
  }
  if (outcome !== "created" && outcome !== "resubmitted" && outcome !== "unchanged") {
    return { ok: false, errors: { form: REFUSED[outcome] } };
  }
  if (outcome !== "unchanged") refresh();
  return { ok: true, outcome };
}

export type PackageChangeResult = { ok: true } | { ok: false; message: string };

async function change(id: string, write: (userId: string) => Promise<boolean>): Promise<PackageChangeResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: SIGNED_OUT };
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, message: REFUSED.missing };
  let done;
  try {
    done = await write(user.id);
  } catch (error) {
    console.error("[collab] could not change a package", forLog(error));
    return { ok: false, message: "Try again in a moment." };
  }
  refresh();
  return done ? { ok: true } : { ok: false, message: REFUSED.missing };
}

/* Offer a package, or stop offering it. Needs no review. */
export async function setPackageActiveAction(id: string, active: boolean): Promise<PackageChangeResult> {
  return change(id, (userId) => setMyPackageActive(userId, id, active === true));
}

export async function deletePackageAction(id: string): Promise<PackageChangeResult> {
  return change(id, (userId) => deleteMyPackage(userId, id));
}
