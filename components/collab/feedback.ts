import { toast } from "sonner";
import { loginUrl } from "@/lib/login-url";
import { UNREACHABLE, sessionEnded } from "@/lib/session-ended";

/* What the collaboration forms and buttons say after a press, and how they
   tell a session that has ended from any other failed request. */

/** One toast for the whole area: the latest word replaces the last. */
export const TOAST_ID = "collaborations";

export type SignedOut = { ok: false; signedOut: true };

/** An action's answer, or word that the session has ended. The proxy turns
    a signed-out request away before the action runs, so that arrives here
    as a failed request. Any other failure is the caller's onError. */
export async function orSignedOut<T>(request: Promise<T>): Promise<T | SignedOut> {
  try {
    return await request;
  } catch (error) {
    if (await sessionEnded()) return { ok: false, signedOut: true };
    throw error;
  }
}

export const isSignedOut = (result: unknown): result is SignedOut =>
  typeof result === "object" && result !== null && "signedOut" in result;

/** Offers the way back that keeps what is on the page. */
export function toastSignedOut(returnTo: string) {
  toast.error("You have been signed out", {
    id: TOAST_ID,
    description: "Sign in again, then come back to this tab and try again. What you typed is still here.",
    duration: Infinity,
    closeButton: true,
    action: { label: "Sign in", onClick: () => window.open(loginUrl(returnTo), "_blank", "noopener") },
  });
}

/** Says that something was refused, or could not be sent at all. */
export function toastFailed(title: string, description?: string) {
  toast.error(title, { id: TOAST_ID, description, duration: 8000, closeButton: true });
}

/** The request itself failed: a dropped connection, most likely. */
export const toastUnreachable = (title: string) => toastFailed(title, UNREACHABLE);
