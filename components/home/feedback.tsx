import { Suspense } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { SignInIcon } from "@phosphor-icons/react/dist/ssr";
import { FeedbackForm } from "@/components/home/feedback-form";
import { label, panel, primaryButton } from "@/components/convention/section-heading";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth";
import { SUGGESTION_MAX_LENGTH } from "@/lib/db/schema";
import { FEEDBACK, FEEDBACK_HREF, FEEDBACK_ID } from "@/lib/home";
import { forLog } from "@/lib/log-error";
import { loginUrl } from "@/lib/login-url";
import { cn } from "@/lib/utils";

/* The suggestion box, on a sheet of brand cyan like the mission: the
   invitation on the left, its last word in gold italic as the mission's
   figure is, and on a white card on the right the form, for someone signed
   in, or the way to sign in, for anyone else. The invitation is static
   and prerenders; the card reads the session, so it streams in behind the
   boundary, with the signed-out card meanwhile. */
export function Feedback() {
  return (
    <section
      id={FEEDBACK_ID}
      aria-labelledby="feedback-title"
      data-header-tone="dark"
      className={cn(panel, "bg-brand-cyan text-white")}
    >
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-20 sm:px-6 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-28">
        <div className="max-w-xl">
          <p className={cn(label, "text-gold-soft")}>{FEEDBACK.eyebrow}</p>
          <h2
            id="feedback-title"
            className="mt-5 text-balance font-display text-[clamp(2.75rem,5vw,4.5rem)] leading-[1.04]"
          >
            {FEEDBACK.title} <em className="italic text-saffron">{FEEDBACK.highlight}</em>
          </h2>
          <p className="mt-7 max-w-[58ch] text-pretty text-lg leading-[1.6] text-white/85 sm:text-xl sm:leading-[1.55]">
            {FEEDBACK.description}
          </p>
        </div>

        <div className="rounded-3xl bg-card p-6 text-foreground shadow-[0_24px_48px_-24px_rgb(4_32_44/0.45)] sm:p-8">
          <Suspense fallback={<SignInToSuggest />}>
            <FeedbackCard />
          </Suspense>
        </div>
      </div>
    </section>
  );
}

/* The form for someone signed in. Anyone else, or anyone at all when the
   session or the database cannot be read, gets the way to sign in. The
   server action checks again. */
async function FeedbackCard() {
  await connection();
  let signedIn = false;
  try {
    signedIn = (await getCurrentUser()) !== null;
  } catch (error) {
    unstable_rethrow(error);
    console.error("Feedback: could not read the session", forLog(error));
  }
  // The length is the table's own limit.
  return signedIn ? <FeedbackForm suggestionMaxLength={SUGGESTION_MAX_LENGTH} /> : <SignInToSuggest />;
}

/** Sign-in comes back to the box. */
function SignInToSuggest() {
  const { signedOut } = FEEDBACK;
  return (
    <div className="flex flex-col items-start gap-5">
      <div>
        <p className="font-display text-2xl leading-[1.2] text-foreground sm:text-[1.75rem]">{signedOut.title}</p>
        <p className="mt-2 max-w-[44ch] text-pretty text-base leading-[1.6] text-muted-foreground">
          {signedOut.description}
        </p>
      </div>
      <Button
        size="pill"
        nativeButton={false}
        className={primaryButton}
        render={<Link href={loginUrl(FEEDBACK_HREF)} />}
      >
        {signedOut.action}
        <SignInIcon data-icon="inline-end" weight="bold" />
      </Button>
    </div>
  );
}
