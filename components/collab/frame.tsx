import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { framedCard, framedCardInner, label } from "@/components/convention/section-heading";
import { COLLAB, PACKAGES_PATH, requestsHref } from "@/lib/collab";
import { cn } from "@/lib/utils";

/* The frame of every signed-in collaborations page: the creator card
   form's (app/(site)/creator-card/edit/page.tsx), one centred column for
   heading and content alike, so every title and field starts on one edge. */
const column = "mx-auto w-full max-w-[calc(48rem+2.5rem)] px-5 sm:max-w-[calc(48rem+3rem)] sm:px-6";

export const inlineLink =
  "rounded-sm font-medium text-brand-cyan underline decoration-brand-cyan/35 underline-offset-4 transition-[text-decoration-color] duration-150 ease-hover hover:decoration-brand-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export function CollabFrame({
  title,
  eyebrow = COLLAB.eyebrow,
  status,
  intro,
  back,
  nav,
  children,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  /** Beside the eyebrow: where the thing on the page stands. */
  status?: ReactNode;
  intro?: ReactNode;
  back?: { href: string; label: string };
  /** Under the title, on the pages that are the area's own lists. */
  nav?: ReactNode;
  children: ReactNode;
}) {
  return (
    <>
      <section aria-labelledby="collab-title" className="border-b border-border">
        <div className={cn(column, "pt-10 pb-10 lg:pt-14 lg:pb-12")}>
          {back && (
            <Link
              href={back.href}
              className={cn(inlineLink, "mb-8 inline-flex min-h-6 items-start gap-1.5 text-sm leading-[1.5]")}
            >
              {/* As tall as a line, so it stays by the first when a long name takes several. */}
              <ArrowLeftIcon aria-hidden weight="bold" className="h-[1.5em] w-3.5 shrink-0 rtl:-scale-x-100" />
              <span className="min-w-0 wrap-anywhere">{back.label}</span>
            </Link>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className={cn(label, "text-brand-cyan")}>{eyebrow}</p>
            {status}
          </div>
          <h1
            id="collab-title"
            // Where focus goes when what had it has left the page.
            tabIndex={-1}
            className="mt-4 text-balance wrap-anywhere font-display text-4xl leading-[1.08] text-foreground outline-none sm:text-5xl"
          >
            {title}
          </h1>
          {intro && (
            <p className="mt-4 max-w-[58ch] text-pretty text-lg leading-[1.6] text-muted-foreground">{intro}</p>
          )}
          {nav}
        </div>
      </section>
      <div className="flex-1 bg-paper-deep/50">
        <div className={cn(column, "flex flex-col gap-6 pt-10 pb-16 lg:pt-14 lg:pb-24")}>{children}</div>
      </div>
    </>
  );
}

const tab = cn(
  "inline-flex h-11 items-center rounded-full border px-4.5 text-[0.9375rem] font-medium select-none",
  "transition-[background-color,border-color] duration-150 ease-hover",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
);

/** A row of pills that each lead to a list, the one on the page filled. */
export function PillNav({
  label: name,
  items,
  className,
}: {
  label: string;
  items: readonly { href: string; label: string; current: boolean }[];
  className?: string;
}) {
  return (
    <nav aria-label={name} className={className}>
      <ul className="flex flex-wrap gap-2">
        {items.map(({ href, label: text, current }) => (
          <li key={href}>
            <Link
              href={href}
              scroll={false}
              aria-current={current ? "page" : undefined}
              className={cn(
                tab,
                current
                  ? "border-brand-cyan bg-brand-cyan text-white"
                  : "border-ink/25 text-foreground hover:border-ink/40 hover:bg-ink/5",
              )}
            >
              {text}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** The way between the area's three lists. `waiting` is how many requests
    wait for this person's answer. */
export function CollabNav({ current, waiting }: { current: "received" | "sent" | "packages"; waiting: number }) {
  return (
    <PillNav
      label={COLLAB.eyebrow}
      className="mt-8"
      items={[
        {
          href: requestsHref("received"),
          label: waiting > 0 ? COLLAB.nav.waiting(waiting) : COLLAB.nav.received,
          current: current === "received",
        },
        { href: requestsHref("sent"), label: COLLAB.nav.sent, current: current === "sent" },
        { href: PACKAGES_PATH, label: COLLAB.nav.packages, current: current === "packages" },
      ]}
    />
  );
}

/** A list with nothing in it, or a page with nothing to do: what it is,
    and the one thing to do next. */
export function CollabEmpty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className={framedCard}>
      <div className={cn(framedCardInner, "px-6 py-10 text-center sm:py-14")}>
        <h2 className="text-balance font-display text-2xl leading-[1.2] text-foreground">{title}</h2>
        <p className="mx-auto mt-2 max-w-[46ch] text-pretty text-base leading-[1.6] text-muted-foreground">
          {children}
        </p>
        {action && <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div>}
      </div>
    </div>
  );
}

/** What stands in the frame while the page's own content is on its way. */
export function CollabLoading({ children }: { children: ReactNode }) {
  return (
    <div className={cn(column, "min-h-[32rem] pt-10 lg:pt-14")} aria-busy="true">
      <p className={cn(label, "text-brand-cyan")}>{COLLAB.eyebrow}</p>
      <p className="mt-4 text-lg text-muted-foreground">{children}</p>
    </div>
  );
}
