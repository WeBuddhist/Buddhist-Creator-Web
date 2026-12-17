import { greeting, type EmailTemplate, type EmailVars } from "@/lib/emails/layout";

/* The two emails about a request between a business and a creator: one to
   the creator when it arrives, one to the business when it is answered.

   Each says that something is waiting on the site and links to it. Neither
   carries what the business typed, its name or its message: anybody can
   send a request, and an email in our name should hold no stranger's words
   or links. Neither carries anybody's email or phone. A package's title
   and a creator's name have been read by our team.

   To change one: edit the subject or the paragraphs and bump `version`.
   `approved: false` stops the live site sending it. */

export type RequestEmailVars = EmailVars & {
  /** The package asked for; null for something else. */
  packageTitle: string | null;
  /** The request's own page. */
  link: string;
};

const CLOSING = "Warm regards,\nBuddhist Creators";

export const newRequest: EmailTemplate<RequestEmailVars> = {
  version: "2026-12-17",
  approved: false,
  subject: () => "You have a new request",
  body: (vars) => [
    greeting(vars),
    vars.packageTitle
      ? `A business has asked for your package “${vars.packageTitle}”.`
      : "A business has asked to work with you.",
    "Read the request and accept or decline it on the website. Your contact details are shared only if you accept.",
    { link: { label: "Read the request", href: vars.link } },
    CLOSING,
  ],
};

export const answeredRequest: EmailTemplate<RequestEmailVars & { creatorName: string; accepted: boolean }> = {
  version: "2026-12-17",
  approved: false,
  subject: (vars) => `${vars.creatorName} has ${vars.accepted ? "accepted" : "declined"} your request`,
  body: (vars) => [
    greeting(vars),
    `${vars.creatorName} has ${vars.accepted ? "accepted" : "declined"} your request${vars.packageTitle ? ` for “${vars.packageTitle}”` : ""}.`,
    vars.accepted
      ? "Open the request to see how to contact them. You agree on the details and the payment between you."
      : "Other creators are open to work on our website.",
    { link: { label: "Open the request", href: vars.link } },
    CLOSING,
  ],
};
