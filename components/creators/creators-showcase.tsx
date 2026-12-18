import { Suspense } from "react";
import Link from "next/link";
import type { Icon } from "@phosphor-icons/react";
import { ArrowRightIcon, ChartLineUpIcon, RocketLaunchIcon, StarIcon } from "@phosphor-icons/react/dist/ssr";
import { SectionHeading, accentButton, ghostButton, label } from "@/components/convention/section-heading";
import { CardDeck } from "@/components/creators/card-deck";
import { Button } from "@/components/ui/button";
import { COLLABORATE_PATH } from "@/lib/collab";
import { CARD_EDIT_PATH } from "@/lib/creator-card";
import { showcase } from "@/lib/creator-deck";
import { badgeLabel, type Badge } from "@/lib/creator-tiers";
import { BADGE_RULES, CREATORS_DIRECTORY, CREATORS_PATH, CREATORS_SHOWCASE, DIRECTORY_ID } from "@/lib/creators";
import { cn } from "@/lib/utils";

/* The creators on the home page, right under its opening photograph: the
   week's picks, the head of "This week" (the day's spotlight, the most
   followed, the rising stars, a top gainer and the newest, each kind
   under its heading), so a visitor meets someone new on each visit, and
   the way on to all of them. Under them, how the spotlight,
   the rising stars and the top gainers are chosen, so the badges on the
   cards say something a visitor can check. The heading and the badges'
   rules are static and prerender; the cards stream in behind the boundary.

   Under them a sheet of brand cyan asks a creator who is not here to make
   a card: the one filled button, with the way on to the whole directory
   beside it. Under that, a quieter sheet tells a business it can ask a
   creator for work (/collaborate). */
export function CreatorsShowcase({ className }: { className?: string }) {
  return (
    <section aria-labelledby="showcase-title" className="bg-background">
      <div className={cn("mx-auto w-full max-w-6xl px-5 sm:px-6", className)}>
        <SectionHeading
          id="showcase-title"
          eyebrow={CREATORS_SHOWCASE.eyebrow}
          title={CREATORS_SHOWCASE.title}
          description={CREATORS_SHOWCASE.description}
        />
        <div className="mt-8 lg:mt-10">
          <Suspense
            fallback={
              <p className="min-h-[36rem] border-y border-border py-5 text-sm text-muted-foreground" aria-busy="true">
                Loading creators…
              </p>
            }
          >
            <Cards />
          </Suspense>
        </div>
        <BadgeRules />
        <div
          data-header-tone="dark"
          className="mt-12 grid gap-8 rounded-3xl bg-brand-cyan px-6 py-10 text-white sm:px-8 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:px-12 lg:py-12"
        >
          <SectionHeading
            id="showcase-invite-title"
            level="h3"
            eyebrow={CREATORS_SHOWCASE.invite.eyebrow}
            title={CREATORS_SHOWCASE.invite.title}
            description={CREATORS_SHOWCASE.invite.description}
            onPanel
          />
          {/* The two share their edges: full width on a phone, a column of
              one width beside the words from lg. */}
          <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-start lg:flex-col lg:items-stretch">
            <Button
              size="pill"
              nativeButton={false}
              className={accentButton}
              // Behind a sign-in: nothing to fetch ahead for a visitor.
              render={<Link href={CARD_EDIT_PATH} prefetch={false} />}
            >
              {CREATORS_SHOWCASE.invite.create}
              <ArrowRightIcon data-icon="inline-end" weight="bold" />
            </Button>
            <Button
              size="pill"
              variant="outline"
              nativeButton={false}
              className={ghostButton}
              render={<Link href={`${CREATORS_PATH}#${DIRECTORY_ID}`} />}
            >
              {CREATORS_SHOWCASE.invite.browse}
            </Button>
          </div>
        </div>
        <div className="mt-4 flex flex-col gap-6 rounded-3xl bg-paper-deep px-6 py-8 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:px-12">
          <div className="max-w-[60ch]">
            <p className={cn(label, "text-brand-cyan")}>{CREATORS_SHOWCASE.work.eyebrow}</p>
            <h3
              id="showcase-work-title"
              className="mt-3 text-balance font-display text-2xl leading-[1.2] text-foreground sm:text-[1.75rem]"
            >
              {CREATORS_SHOWCASE.work.title}
            </h3>
            <p className="mt-2 text-pretty text-base leading-[1.6] text-muted-foreground">
              {CREATORS_SHOWCASE.work.description}
            </p>
          </div>
          <Button
            size="pill"
            variant="outline"
            nativeButton={false}
            className="w-full shrink-0 sm:w-auto sm:self-start lg:self-center"
            render={<Link href={COLLABORATE_PATH} />}
          >
            {CREATORS_SHOWCASE.work.action}
            <ArrowRightIcon data-icon="inline-end" weight="bold" />
          </Button>
        </div>
      </div>
    </section>
  );
}

/* The marks the directory's orders wear for the same badges
   (components/creators/creator-filters.tsx), and a star for the spotlight. */
const BADGE_ICON: Partial<Record<Badge, Icon>> = {
  spotlight: StarIcon,
  rising: RocketLaunchIcon,
  gainer: ChartLineUpIcon,
};

/** How the spotlight, the rising stars and the top gainers are chosen. */
function BadgeRules() {
  return (
    <section aria-labelledby="badge-rules-title" className="mt-12 border-t border-border pt-8 lg:mt-14 lg:pt-10">
      <h3 id="badge-rules-title" className="font-display text-2xl leading-[1.2] text-foreground sm:text-[1.75rem]">
        {BADGE_RULES.title}
      </h3>
      <dl className="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-8">
        {BADGE_RULES.badges.map(({ value, rule }) => {
          const Mark = BADGE_ICON[value] ?? StarIcon;
          return (
            <div key={value}>
              <dt className="flex items-center gap-2 text-base font-semibold text-foreground">
                <Mark aria-hidden weight="bold" className="size-4 shrink-0 text-brand-cyan" />
                {badgeLabel(value)}
              </dt>
              <dd className="mt-1.5 text-pretty text-[0.9375rem] leading-[1.6] text-muted-foreground">{rule}</dd>
            </div>
          );
        })}
      </dl>
      <p className="mt-6 max-w-[72ch] text-pretty text-sm leading-[1.6] text-muted-foreground">{BADGE_RULES.note}</p>
    </section>
  );
}

async function Cards() {
  const picks = await showcase();
  if (picks.length === 0) {
    return (
      <p className="rounded-2xl bg-paper-deep px-6 py-8 text-base leading-[1.6] text-muted-foreground">
        {CREATORS_DIRECTORY.empty.description}
      </p>
    );
  }
  return (
    <>
      <CardDeck picks={picks} cards={[]} />
      <Button size="pill" variant="outline" nativeButton={false} className="mt-8" render={<Link href={CREATORS_PATH} />}>
        {CREATORS_SHOWCASE.all}
        <ArrowRightIcon data-icon="inline-end" weight="bold" />
      </Button>
    </>
  );
}
