import "server-only";
import { requestHref } from "@/lib/collab";
import { getRequestNotice } from "@/lib/collab-requests";
import { answeredRequest, newRequest } from "@/lib/emails/collaborations";
import { renderEmail, type EmailTemplate, type EmailVars } from "@/lib/emails/layout";
import { forLog } from "@/lib/log-error";
import { SITE_URL } from "@/lib/navigation";
import { EmailSendError, delivery, sendEmail } from "@/lib/ses";

/* Telling people that a request has arrived, or has been answered. These
   are a courtesy: the request and the answer are on the site either way,
   so nothing waits for an email, nothing is retried, and one that fails is
   logged and forgotten. Call them from after(), once the action's own
   answer has gone.

   Where mail may go is decided in lib/ses.ts, as for every other email
   here: nowhere unless EMAIL_DELIVERY says so, and from the live site only
   with wording that has been approved (lib/emails/collaborations.ts). */

async function send<Vars extends EmailVars>(to: string, template: EmailTemplate<Vars>, vars: Vars, notice: string) {
  const { mode } = delivery();
  if (mode !== "simulate" && mode !== "live") return;
  if (mode === "live" && !template.approved) return;
  const { subject, text, html } = renderEmail(template, vars);
  await sendEmail({ to, subject, text, html, tags: { notice } }, { simulate: mode === "simulate" });
  if (mode === "simulate") console.info(`[collab] simulated the ${notice} email`);
}

/** Runs a notice and keeps its failure to itself. SES repeats the address
    in its messages, so only the code of a refused send is logged. */
async function quietly(notice: string, run: () => Promise<void>) {
  try {
    await run();
  } catch (error) {
    console.error(
      `[collab] could not send the ${notice} email`,
      error instanceof EmailSendError ? `${error.kind} ${error.code}` : forLog(error),
    );
  }
}

const about = (id: string, packageTitle: string | null) => ({ packageTitle, link: `${SITE_URL}${requestHref(id)}` });

/** To the creator: a request is waiting for them. */
export function emailNewRequest(id: string) {
  return quietly("new-request", async () => {
    const request = await getRequestNotice(id);
    if (!request || request.status !== "sent") return;
    const { creator, packageTitle } = request;
    await send(creator.email, newRequest, { name: creator.name, ...about(id, packageTitle) }, "new-request");
  });
}

/** To the business: the creator has accepted or declined. */
export function emailAnswer(id: string) {
  return quietly("answer", async () => {
    const request = await getRequestNotice(id);
    if (!request || (request.status !== "accepted" && request.status !== "declined")) return;
    const { business, creatorName, packageTitle, status } = request;
    await send(
      business.email,
      answeredRequest,
      { name: business.name, creatorName, accepted: status === "accepted", ...about(id, packageTitle) },
      "answer",
    );
  });
}
