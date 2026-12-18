import { SITE_NAME, SITE_URL } from "@/lib/navigation";

/* What an email from the site is made of. A template says who it greets and
   what it says, as paragraphs, headings, the odd link and picture; this
   file turns that into the two bodies every message carries, plain text
   and HTML, so the wording lives in one place and is never written as
   markup. */

export type EmailVars = {
  /** The reader's name as they gave it, or null. */
  name: string | null;
};

/** Words in a paragraph: plain, or in bold. Line breaks are kept. */
export type EmailRun = string | { bold: string };

/** A picture from the site's public folder: its path ("/emails/…"), what
    it shows in words (the plain-text body and a blocked image show that),
    and the size it is drawn at, in pixels. */
export type EmailPicture = { src: string; alt: string; width: number; height: number };

/** One block of an email:
    - a string: a paragraph (line breaks are kept);
    - a list of runs: a paragraph with some of its words in bold;
    - `heading`: a section's title, in bold, written as it should show;
    - `link`: a link on its own line;
    - `picture` and `beside`: blocks with a picture to their right, which
      goes under them on a screen too narrow for both. */
export type EmailBlock =
  | string
  | EmailRun[]
  | { heading: string }
  | { link: { label: string; href: string } }
  | { picture: EmailPicture; beside: EmailBlock[] };

/** A template, and what it needs to know: the reader's name, and whatever
    else its own words are about. */
export type EmailTemplate<Vars extends EmailVars = EmailVars> = {
  /** Stored with every decision sent. Change it whenever the wording changes. */
  version: string;
  /** False while the wording is a placeholder. The live site refuses to
      send from a template that is not approved. */
  approved: boolean;
  subject: (vars: Vars) => string;
  body: (vars: Vars) => EmailBlock[];
};

export type RenderedEmail = { subject: string; text: string; html: string; version: string };

/** "Dear Tenzin," or, with no name on file, "Hello,". */
export function greeting(vars: EmailVars) {
  const name = vars.name?.trim();
  return name ? `Dear ${name},` : "Hello,";
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* Mail clients ignore stylesheets and rem, so the HTML is a table with
   inline pixel sizes. Every value from an applicant or a template passes
   through escapeHtml: a name is something a stranger typed. */
const FONT = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const TEXT = `font-family:${FONT};font-size:16px;line-height:1.6;color:#1f2933;`;

/** The width the message is set in, in pixels. */
const WIDTH = 560;

/* Pictures are fetched by the reader's mail service, so they have to sit
   at a public address: a laptop's localhost would show a broken image in
   a test send, so a test from a laptop uses the live site's copy, which is
   only there once the picture is deployed. The logo is the JPEG, not the
   transparent mark, and is cut to a circle, so the black lines keep a
   white ground when a client darkens the page. */
const ASSET_ORIGIN = /\/\/(localhost|127\.0\.0\.1)(:|$)/.test(SITE_URL) ? "https://buddhistcreators.com" : SITE_URL;
const assetUrl = (path: string) => `${ASSET_ORIGIN}${path}`;
const LOGO_URL = assetUrl("/logo.jpg");
const LOGO_SIZE = 72;

/** Escaped, with its line breaks kept. */
const lines = (value: string) => escapeHtml(value).replace(/\r?\n/g, "<br>");

const runs = (block: EmailRun[]) =>
  block.map((run) => (typeof run === "string" ? lines(run) : `<strong style="font-weight:700;">${lines(run.bold)}</strong>`)).join("");

/* A picture beside text: two columns that sit side by side where the
   message is its full width and wrap, the picture under the text, where it
   is not, with no media query (many clients drop them). Outlook on Windows
   lays out neither, so it gets a table in its conditional comments. */
function beside(picture: EmailPicture, blocks: EmailBlock[]) {
  // The text column leaves a little room, so the two never wrap by a pixel.
  const textWidth = WIDTH - picture.width - 10;
  // The picture's top meets the first line of text: a heading there gives
  // the space above it to the table, so the picture starts level with it.
  const headed = typeof blocks[0] === "object" && "heading" in blocks[0];
  const image = `<img src="${escapeHtml(assetUrl(picture.src))}" width="${picture.width}" height="${picture.height}" alt="${escapeHtml(picture.alt)}" style="display:block;width:${picture.width}px;max-width:100%;height:auto;border:0;font-family:${FONT};font-size:13px;line-height:1.3;color:#1f2933;">`;
  return [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:${headed ? HEADING_SPACE : 0}px 0 16px;"><tr><td>`,
    `<!--[if mso]><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="${textWidth}" valign="top"><![endif]-->`,
    `<div style="display:inline-block;width:100%;max-width:${textWidth}px;vertical-align:top;"><div style="padding-right:20px;">${blocks.map((block, index) => htmlBlock(block, index === 0)).join("\n")}</div></div>`,
    `<!--[if mso]></td><td width="${picture.width}" valign="top"><![endif]-->`,
    `<div style="display:inline-block;width:100%;max-width:${picture.width}px;vertical-align:top;">${image}</div>`,
    `<!--[if mso]></td></tr></table><![endif]-->`,
    `</td></tr></table>`,
  ].join("");
}

/** The space above a section's heading, in pixels. */
const HEADING_SPACE = 28;

/** `top`: the block starts a column, so a heading has no space above it. */
function htmlBlock(block: EmailBlock, top = false): string {
  if (typeof block === "string") return htmlBlock([block]);
  if (Array.isArray(block)) return `<p style="margin:0 0 16px;${TEXT}">${runs(block)}</p>`;
  if ("heading" in block) return `<p style="margin:${top ? 0 : HEADING_SPACE}px 0 8px;${TEXT}font-weight:700;">${lines(block.heading)}</p>`;
  if ("picture" in block) return beside(block.picture, block.beside);
  const href = /^(https?:|mailto:)/i.test(block.link.href) ? block.link.href : "#";
  return `<p style="margin:0 0 16px;font-family:${FONT};font-size:16px;line-height:1.6;"><a href="${escapeHtml(href)}" style="color:#136986;text-decoration:underline;">${escapeHtml(block.link.label)}</a></p>`;
}

/* The plain-text body: the same words, without the bold, and a picture as
   what it shows and where to see it. */
function textBlock(block: EmailBlock): string {
  if (typeof block === "string") return block;
  if (Array.isArray(block)) return block.map((run) => (typeof run === "string" ? run : run.bold)).join("");
  if ("heading" in block) return block.heading;
  if ("picture" in block) return [...block.beside.map(textBlock), `${block.picture.alt}: ${assetUrl(block.picture.src)}`].join("\n\n");
  return `${block.link.label}: ${block.link.href}`;
}

export function renderEmail<Vars extends EmailVars>(template: EmailTemplate<Vars>, vars: Vars): RenderedEmail {
  const subject = template.subject(vars).replace(/[\r\n]+/g, " ").trim();
  const blocks = template.body(vars);
  const text = `${blocks.map(textBlock).join("\n\n")}\n`;
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:0;background-color:#ffffff;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#ffffff;">
<tr><td align="center" style="padding:32px 16px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:${WIDTH}px;">
<tr><td align="center" style="padding:0 0 28px;"><img src="${escapeHtml(LOGO_URL)}" width="${LOGO_SIZE}" height="${LOGO_SIZE}" alt="${escapeHtml(SITE_NAME)}" style="display:block;margin:0 auto;width:${LOGO_SIZE}px;height:${LOGO_SIZE}px;border:0;border-radius:50%;font-family:${FONT};font-size:13px;line-height:1.3;color:#1f2933;"></td></tr>
<tr><td>
${blocks.map((block) => htmlBlock(block)).join("\n")}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
  return { subject, text, html, version: template.version };
}
