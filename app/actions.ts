"use server";

import { redirect, unstable_rethrow } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { FEEDBACK_HREF } from "@/lib/home";
import { forLog } from "@/lib/log-error";
import { loginUrl } from "@/lib/login-url";
import { saveSuggestion } from "@/lib/suggestions";

/* What the suggestion box is told came of a send: stored, nothing to store,
   too many today, nobody signed in, or the write failed. */
export type FeedbackState = { status: "idle" | "sent" | "empty" | "too-many" | "signed-out" | "failed" };

/* Suggestion box on the homepage. Only someone signed in may send one: the
   form posts `suggestion` (required), and the row names who sent it.

   The form calls this as a React Query mutation and reads the outcome, so
   a failed write is reported rather than thrown: a suggestion that was
   not kept must not look sent. It is logged without the query, whose
   parameters are the visitor's words and do not belong in the host's
   logs. */
export async function submitFeedback(formData: FormData): Promise<FeedbackState> {
  try {
    const user = await getCurrentUser();
    if (!user) return { status: "signed-out" };
    return { status: await saveSuggestion(user.id, formData.get("suggestion")) };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[suggestions] could not save", forLog(error));
    return { status: "failed" };
  }
}

/* The same save as the form's own `action`, for a post made before the
   page's scripts have loaded, or without them: the suggestion is stored
   and the page comes back with the form empty. Someone not signed in is
   sent to sign in, and back to the box. */
export async function postFeedback(formData: FormData): Promise<void> {
  const { status } = await submitFeedback(formData);
  if (status === "signed-out") redirect(loginUrl(FEEDBACK_HREF));
}
