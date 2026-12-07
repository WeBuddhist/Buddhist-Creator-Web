import { Suspense } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { SectionHeading, accentButton, ghostButton } from "@/components/convention/section-heading";
import { CardDeck } from "@/components/creators/card-deck";
import { Button } from "@/components/ui/button";
import { CARD_EDIT_PATH } from "@/lib/creator-card";
import { showcase } from "@/lib/creator-deck";
import { CREATORS_DIRECTORY, CREATORS_PATH, CREATORS_SHOWCASE, DIRECTORY_ID } from "@/lib/creators";
import { cn } from "@/lib/utils";

/* The creators on the home page, right under its opening photograph: the
   first cards of "This week" (the day's spotlight, set large, and the
   week's rising stars beside it), so a visitor meets someone new on each
   visit, and the way on to all of them. The heading is static and
   prerenders; the cards stream in behind the boundary.

   Under them a sheet of brand cyan asks a creator who is not here to make
   a card: the one filled button, with the way on to the whole directory
   beside it. */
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
      </div>
    </section>
  );
}

async function Cards() {
  const cards = await showcase(CREATORS_SHOWCASE.size);
  if (cards.length === 0) {
    return (
      <p className="rounded-2xl bg-paper-deep px-6 py-8 text-base leading-[1.6] text-muted-foreground">
        {CREATORS_DIRECTORY.empty.description}
      </p>
    );
  }
  return (
    <>
      <CardDeck cards={cards} featured={cards[0].badges[0] === "spotlight"} />
      <Button size="pill" variant="outline" nativeButton={false} className="mt-8" render={<Link href={CREATORS_PATH} />}>
        {CREATORS_SHOWCASE.all}
        <ArrowRightIcon data-icon="inline-end" weight="bold" />
      </Button>
    </>
  );
}
