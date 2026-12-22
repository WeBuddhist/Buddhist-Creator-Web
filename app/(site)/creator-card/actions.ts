"use server";

import { revalidatePath, updateTag } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { readCardPhoto } from "@/lib/card-photo-form";
import {
  CARD_PATH,
  CLAIM_NOTE_MAX,
  COUNTED_SOCIALS,
  optionalLink,
  cardFieldErrors,
  cardFormValues,
  cardPhotoType,
  cardSchema,
  type CardFieldErrors,
  type CardValues,
} from "@/lib/creator-card";
import {
  cardPhotoKey,
  cardsWithLinks,
  findClaimableCards,
  requestClaim,
  submitMyCard,
  withdrawClaim,
  type PhotoChange,
  type SubmitOutcome,
} from "@/lib/creator-cards";
import { DECK_TAG } from "@/lib/creator-deck";
import { CREATORS_PATH } from "@/lib/creators";
import { forLog } from "@/lib/log-error";
import { foundCards, type FoundCard } from "./found-cards";
import { deleteObjectQuietly, uploadBytes } from "@/lib/s3";

/** What came of a save. A good one says what it did and hands back the
    card as stored, so the form shows links the way they were kept; a
    refused one says why, field by field. `signedOut` is a session that
    ended while the form was open: the form asks the creator to sign in
    again and keeps what they typed. */
export type CardSaveResult =
  | { ok: true; outcome: SubmitOutcome; saved: CardValues }
  | { ok: false; errors: CardFieldErrors; signedOut?: true };

const NOT_SAVED: CardSaveResult = {
  ok: false,
  errors: { form: ["We could not save your card. Please try again in a moment."] },
};

/* The creator's one action: save the card and send it for review. The
   form calls it as a React Query mutation, with its own FormData. The
   session is re-read here; nothing from the browser says whose card this
   is. A failed write is reported rather than thrown, so the form can say
   what happened: a card that was not kept must not look sent. It is
   logged without the query's values, which are the creator's own words.

   A new photo goes to S3 first and the card is pointed at it second, so
   the card never names an object that is not there. Whichever object ends
   up unused, the new one after a failed save or the old one after a good
   save, is deleted. */
export async function submitCardAction(formData: FormData): Promise<CardSaveResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, errors: {}, signedOut: true };

  const parsed = cardSchema.safeParse(cardFormValues(formData));
  const photo = await readCardPhoto(formData);
  const errors: CardFieldErrors = parsed.success ? {} : cardFieldErrors(parsed.error);
  if (photo.kind === "invalid") errors.photo = [photo.message];
  if (!parsed.success || photo.kind === "invalid") return { ok: false, errors };

  let change: PhotoChange = photo.kind === "replace" ? { kind: "keep" } : photo;
  if (photo.kind === "replace") {
    const type = cardPhotoType(photo.bytes)!;
    const key = cardPhotoKey(user.id, type.extension);
    try {
      await uploadBytes({ key, body: photo.bytes, contentType: type.contentType });
    } catch (error) {
      console.error("[creator-card] photo upload failed", error);
      return {
        ok: false,
        errors: { photo: ["We could not store your photo. Please try again in a moment."] },
      };
    }
    change = { kind: "replace", key };
  }

  let outcome: SubmitOutcome;
  try {
    const saved = await submitMyCard(user.id, parsed.data, change);
    outcome = saved.outcome;
    await deleteObjectQuietly(saved.replacedPhotoKey);
  } catch (error) {
    if (change.kind === "replace") await deleteObjectQuietly(change.key);
    console.error("[creator-card] could not save", forLog(error));
    return NOT_SAVED;
  }
  if (outcome !== "unchanged") {
    revalidatePath(CARD_PATH);
    // A changed card leaves the directory until it is approved again, and a
    // coffee button that was turned off leaves the card: on the next visit,
    // not when the deck next goes stale.
    updateTag(DECK_TAG);
    revalidatePath(CREATORS_PATH);
    revalidatePath("/admin/creator-cards", "layout");
  }
  return { ok: true, outcome, saved: parsed.data };
}

/** What came of asking for a card. `taken`: somebody else has the card,
    or it is gone. `has-card`: this person already has a card of their own.
    `has-claim`: they already have a claim waiting. */
export type ClaimResult =
  | { ok: true }
  | { ok: false; reason: "taken" | "has-card" | "has-claim" | "signed-out" | "failed" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* Ask for a card the team made. Nothing changes hands here: the claim
   goes to the team, who approve it or not (lib/creator-cards.ts). The
   session is re-read, and the browser only names the card and sends the
   claimant's note. */
export async function requestClaimAction(cardId: string, note: string): Promise<ClaimResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  if (typeof cardId !== "string" || !UUID.test(cardId)) return { ok: false, reason: "taken" };
  const said = typeof note === "string" ? note.replaceAll("\0", "").trim().slice(0, CLAIM_NOTE_MAX) : "";
  let outcome;
  try {
    outcome = await requestClaim(user.id, cardId, said || null);
  } catch (error) {
    console.error("[creator-card] could not record a claim", forLog(error));
    return { ok: false, reason: "failed" };
  }
  if (outcome !== "requested") return { ok: false, reason: outcome };
  revalidatePath(CARD_PATH);
  revalidatePath("/admin/creator-cards", "layout");
  return { ok: true };
}

/* Take back a claim that is still with the team. */
export async function withdrawClaimAction(): Promise<{ ok: true } | { ok: false; reason: "signed-out" | "failed" }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  try {
    await withdrawClaim(user.id);
  } catch (error) {
    console.error("[creator-card] could not withdraw a claim", forLog(error));
    return { ok: false, reason: "failed" };
  }
  revalidatePath(CARD_PATH);
  revalidatePath("/admin/creator-cards", "layout");
  return { ok: true };
}

/** What a search for a card to claim found. */
export type FindResult = { ok: true; cards: FoundCard[] } | { ok: false; reason: "signed-out" | "failed" };

/* Look for a card nobody owns yet, by a name or a channel link, for the
   box that asks a creator whether their card is already here. Only for a
   signed-in visitor, and only what the directory shows anyone. */
export async function findCardsAction(query: string): Promise<FindResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, reason: "signed-out" };
  if (typeof query !== "string") return { ok: true, cards: [] };
  try {
    return { ok: true, cards: await foundCards(await findClaimableCards(query)) };
  } catch (error) {
    console.error("[creator-card] could not search the cards", forLog(error));
    return { ok: false, reason: "failed" };
  }
}

/** Another card with a link typed into the form: one that can be claimed,
    named, or one that cannot. */
export type LinkMatch = { claimable: true; id: string; displayName: string } | { claimable: false };

/* Whether another card already has a channel link typed into a new card's
   form: the form says so under the link, and offers the claim where nobody
   owns that card. It is a help, never a refusal, so anything that goes
   wrong says nothing (null). */
export async function checkLinkAction(place: string, link: string): Promise<LinkMatch | null> {
  const user = await getCurrentUser();
  const counted = COUNTED_SOCIALS.find(({ value }) => value === place);
  if (!user || !counted || typeof link !== "string") return null;
  const parsed = optionalLink.safeParse(link);
  if (!parsed.success || !parsed.data) return null;
  try {
    const card = (await cardsWithLinks({ [counted.value]: parsed.data }, null))[counted.value];
    if (!card) return null;
    // A card that cannot be claimed is somebody's, or on its way to being
    // looked at again: it is not named to a stranger.
    return card.claimable ? { claimable: true, id: card.id, displayName: card.displayName } : { claimable: false };
  } catch (error) {
    console.error("[creator-card] could not check a link", forLog(error));
    return null;
  }
}
