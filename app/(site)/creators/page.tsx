import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRightIcon, CaretDownIcon } from "@phosphor-icons/react/dist/ssr";
import { CardDeck } from "@/components/creators/card-deck";
import { CreatorFilters } from "@/components/creators/creator-filters";
import { PageIntro } from "@/components/page-intro";
import { Button } from "@/components/ui/button";
import { CARD_EDIT_PATH } from "@/lib/creator-card";
import { directory, viewerCardId } from "@/lib/creator-deck";
import {
  ALL_CREATORS,
  CREATORS_DIRECTORY,
  CREATORS_PAGE,
  DIRECTORY_ID,
  DIRECTORY_MORE,
  creatorsHref,
  creatorsView,
  isNarrowed,
  type CreatorsView,
} from "@/lib/creators";
import crowdSelfie from "@/public/photos/crowd-selfie.webp";

export const metadata: Metadata = {
  title: "Creators",
  description: CREATORS_PAGE.description,
};

/* The creators page: every approved creator card, dealt "This week" first
   (lib/creator-deck.ts), searchable and filtered by tier, channel and
   country, twenty at a time with more on request. The intro and the
   headings are static and prerender; the cards depend on the URL, so they
   stream in behind their boundary.

   A card nobody owns yet carries a way to claim it, on its back. */
export default function CreatorsPage(props: PageProps<"/creators">) {
  return (
    <main className="flex flex-1 flex-col">
      <PageIntro
        id="creators-title"
        eyebrow={CREATORS_PAGE.eyebrow}
        title={CREATORS_PAGE.title}
        description={CREATORS_PAGE.description}
        photo={{
          src: crowdSelfie,
          alt: "A creator holding a phone up for a selfie with the whole convention behind him, a hall full of monastics and lay creators cheering with their arms raised.",
          position: "50% 45%",
        }}
      />

      <section id={DIRECTORY_ID} aria-labelledby="directory-title" className="bg-background">
        <div className="mx-auto w-full max-w-6xl px-5 pt-20 pb-24 sm:px-6 lg:pt-28 lg:pb-32">
          <h2 id="directory-title" className="font-display text-4xl leading-[1.06] text-foreground sm:text-5xl">
            {CREATORS_DIRECTORY.title}
          </h2>
          {/* The way in for a creator. The page behind it asks for a
              sign-in first and comes back. */}
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button size="pill" nativeButton={false} render={<Link href={CARD_EDIT_PATH} />}>
              {CREATORS_DIRECTORY.card.action}
              <ArrowRightIcon data-icon="inline-end" weight="bold" />
            </Button>
            <p className="max-w-[40ch] text-pretty text-sm leading-[1.5] text-muted-foreground">
              {CREATORS_DIRECTORY.card.note}
            </p>
          </div>
          <Suspense fallback={<DirectoryFallback />}>
            <Directory searchParams={props.searchParams} />
          </Suspense>
        </div>
      </section>
    </main>
  );
}

async function Directory({ searchParams }: { searchParams: PageProps<"/creators">["searchParams"] }) {
  const view = creatorsView(await searchParams);
  const [list, ownId] = await Promise.all([directory(view), viewerCardId()]);

  return (
    <CreatorFilters view={view} total={list.total} matching={list.matching} countries={list.countries}>
      {list.cards.length > 0 ? (
        <>
          <p className="mb-4 text-sm text-muted-foreground">{CREATORS_DIRECTORY.hint}</p>
          <CardDeck
            cards={list.cards}
            ownId={ownId}
            // The day's spotlight leads "This week", set large, while nothing is filtered out.
            featured={view.sort === ALL_CREATORS.sort && !isNarrowed(view) && list.cards[0].badges[0] === "spotlight"}
          />
          {list.matching > view.count && <More view={view} />}
        </>
      ) : (
        <div className="mt-4 rounded-2xl bg-paper-deep px-6 py-10 text-center sm:py-14">
          <p className="font-display text-2xl leading-[1.2] text-foreground">
            {list.total === 0 ? CREATORS_DIRECTORY.empty.title : CREATORS_DIRECTORY.none.title}
          </p>
          <p className="mx-auto mt-2 max-w-[44ch] text-pretty text-base leading-[1.6] text-muted-foreground">
            {list.total === 0 ? CREATORS_DIRECTORY.empty.description : CREATORS_DIRECTORY.none.description}
          </p>
          {list.total > 0 && (
            <Link
              href={creatorsHref({ ...ALL_CREATORS, sort: view.sort })}
              scroll={false}
              className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-full border border-ink/25 px-5 text-[0.9375rem] font-medium text-foreground transition-[background-color] duration-150 ease-hover hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {CREATORS_DIRECTORY.clear}
            </Link>
          )}
        </div>
      )}
    </CreatorFilters>
  );
}

/* The way to more cards: twelve more on a phone, where they stand two to a
   row, twenty from lg. A link, so it works without scripts and the view
   it leads to can be shared; the page keeps its place. */
function More({ view }: { view: CreatorsView }) {
  const more = (count: number, className: string) => (
    <Button
      size="pill"
      variant="outline"
      nativeButton={false}
      className={className}
      render={<Link href={creatorsHref({ ...view, count: view.count + count }, false)} scroll={false} />}
    >
      {CREATORS_DIRECTORY.more}
      <CaretDownIcon data-icon="inline-end" weight="bold" />
    </Button>
  );
  return (
    <div className="mt-10 flex justify-center">
      {more(DIRECTORY_MORE.narrow, "lg:hidden")}
      {more(DIRECTORY_MORE.wide, "max-lg:hidden")}
    </div>
  );
}

function DirectoryFallback() {
  return (
    <p className="mt-10 border-y border-border py-5 text-sm text-muted-foreground lg:mt-12" aria-busy="true">
      Loading creators…
    </p>
  );
}
