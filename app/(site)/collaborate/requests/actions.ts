"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import type { Answer } from "@/components/collab/confirm-dialog";
import { getCurrentUser } from "@/lib/auth";
import {
  REQUESTS,
  REQUESTS_PATH,
  REQUEST_FORM,
  UUID,
  acceptFormValues,
  acceptSchema,
  declineSchema,
  fieldErrors,
  requestFormValues,
  requestSchema,
  type AcceptField,
  type FieldErrors,
  type RequestField,
} from "@/lib/collab";
import { emailAnswer, emailNewRequest } from "@/lib/collab-emails";
import { acceptRequest, declineRequest, sendRequest, withdrawRequest, type SendOutcome } from "@/lib/collab-requests";
import { CARD_PATH } from "@/lib/creator-card";
import { forLog } from "@/lib/log-error";
import { SIGNED_OUT } from "@/lib/session-ended";

/* Sending a request and answering one. Each action reads the session
   again: nothing from the browser says who is asking or answering, and
   lib/collab-requests.ts lets only the right side change a request that
   is still waiting. The forms call them as React Query mutations. */

const RETRY = "Try again in a moment.";

/** Both sides' lists and the request itself; and the creator's own page,
    which counts what is waiting. */
function refresh() {
  revalidatePath(REQUESTS_PATH, "layout");
  revalidatePath(CARD_PATH);
}

export type SendResult =
  | { ok: true; id: string }
  | { ok: false; signedOut: true }
  | { ok: false; errors: FieldErrors<RequestField> };

export async function sendRequestAction(formData: FormData): Promise<SendResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, signedOut: true };

  // Which creator and package the form was opened for, and the version of
  // the package that was on the page.
  const cardId = String(formData.get("cardId") ?? "");
  const packageId = String(formData.get("packageId") ?? "");
  const revision = Number(formData.get("revision"));
  if (!UUID.test(cardId) || (packageId && (!UUID.test(packageId) || !Number.isSafeInteger(revision)))) {
    return { ok: false, errors: { form: REQUEST_FORM.refused.gone } };
  }

  const parsed = requestSchema.safeParse(requestFormValues(formData));
  if (!parsed.success) return { ok: false, errors: fieldErrors<RequestField>(parsed.error) };

  let result: SendOutcome;
  try {
    result = await sendRequest({
      userId: user.id,
      cardId,
      pack: packageId ? { id: packageId, revision } : null,
      values: parsed.data,
    });
  } catch (error) {
    console.error("[collab] could not send a request", forLog(error));
    return { ok: false, errors: { form: `We could not send your request. ${RETRY}` } };
  }
  if (result.outcome !== "sent") return { ok: false, errors: { form: REQUEST_FORM.refused[result.outcome] } };
  refresh();
  const { id } = result;
  after(() => emailNewRequest(id));
  return { ok: true, id };
}

export type AcceptResult =
  | { ok: true }
  | { ok: false; signedOut: true }
  | { ok: false; stale: true }
  | { ok: false; errors: FieldErrors<AcceptField> };

export async function acceptRequestAction(id: string, formData: FormData): Promise<AcceptResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, signedOut: true };
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, stale: true };
  const parsed = acceptSchema.safeParse(acceptFormValues(formData));
  if (!parsed.success) return { ok: false, errors: fieldErrors<AcceptField>(parsed.error) };
  let done;
  try {
    done = await acceptRequest(user.id, id, parsed.data);
  } catch (error) {
    console.error("[collab] could not accept a request", forLog(error));
    return { ok: false, errors: { form: `We could not accept the request. ${RETRY}` } };
  }
  refresh();
  if (!done) return { ok: false, stale: true };
  after(() => emailAnswer(id));
  return { ok: true };
}

/** Decline or withdraw: the two answers that share nothing. */
async function close(id: string, write: (userId: string) => Promise<boolean>): Promise<Answer> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: SIGNED_OUT };
  if (typeof id !== "string" || !UUID.test(id)) return { ok: false, message: REQUESTS.settled, stale: true };
  let done;
  try {
    done = await write(user.id);
  } catch (error) {
    console.error("[collab] could not close a request", forLog(error));
    return { ok: false, message: `We could not save that. ${RETRY}` };
  }
  refresh();
  return done ? { ok: true } : { ok: false, message: REQUESTS.settled, stale: true };
}

export async function declineRequestAction(id: string, note: string): Promise<Answer> {
  const parsed = declineSchema.safeParse({ note });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const result = await close(id, (userId) => declineRequest(userId, id, parsed.data.note));
  if (result.ok) after(() => emailAnswer(id));
  return result;
}

export async function withdrawRequestAction(id: string): Promise<Answer> {
  return close(id, (userId) => withdrawRequest(userId, id));
}
