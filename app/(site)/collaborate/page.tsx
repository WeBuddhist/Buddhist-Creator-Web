import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { PillNav } from "@/components/collab/frame";
import { OpenCreatorTile } from "@/components/collab/open-creator";
import { PageIntro } from "@/components/page-intro";
import { Button } from "@/components/ui/button";
import { COLLABORATE_PAGE, PACKAGES_PATH, collaborateHref } from "@/lib/collab";
import { CARD_SOCIALS } from "@/lib/creator-card";
import { openToWork } from "@/lib/creator-deck";
import masterclassCircle from "@/public/photos/masterclass-circle.webp";

export const metadata: Metadata = {
  title: COLLABORATE_PAGE.eyebrow,
  description: COLLABORATE_PAGE.description,
};

/* Where a business finds a creator to work with: every creator in the
   directory who offers a package (lib/creator-deck.ts), and the places
   their packages are for. Each leads to the creator's own page, which
   lists the packages. */
export default function CollaboratePage(props: PageProps<"/collaborate">) {
  return (
    <main className="flex flex-1 flex-col">
      <PageIntro
        id="collaborate-title"
        eyebrow={COLLABORATE_PAGE.eyebrow}
        title={COLLABORATE_PAGE.title}
        description={COLLABORATE_PAGE.description}
        photo={{
          src: masterclassCircle,
          alt: "A coach talking with monastics in maroon robes and lay creators standing around the tables of a workshop room.",
          position: "62% 40%",
        }}
      />
      <section aria-labelledby="open-title" className="bg-background">
        <div className="mx-auto w-full max-w-6xl px-5 pt-20 pb-24 sm:px-6 lg:pt-28 lg:pb-32">
          <h2 id="open-title" className="font-display text-4xl leading-[1.06] text-foreground sm:text-5xl">
            {COLLABORATE_PAGE.list}
          </h2>
          <Suspense
            fallback={
              <p className="mt-10 min-h-96 text-sm text-muted-foreground" aria-busy="true">
                {COLLABORATE_PAGE.loading}
              </p>
            }
          >
            <OpenCreators searchParams={props.searchParams} />
          </Suspense>

          {/* The way in for a creator. The page behind it asks for a
              sign-in first and comes back. */}
          <div className="mt-16 grid gap-6 rounded-3xl bg-paper-deep px-6 py-8 sm:px-8 lg:mt-20 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-10 lg:px-10 lg:py-10">
            <div className="max-w-2xl">
              <h2 className="text-balance font-display text-3xl leading-[1.12] text-foreground">
                {COLLABORATE_PAGE.invite.title}
              </h2>
              <p className="mt-3 text-pretty text-lg leading-[1.6] text-muted-foreground">
                {COLLABORATE_PAGE.invite.body}
              </p>
            </div>
            <div>
              <Button size="pill" nativeButton={false} render={<Link href={PACKAGES_PATH} prefetch={false} />}>
                {COLLABORATE_PAGE.invite.action}
                <ArrowRightIcon data-icon="inline-end" weight="bold" />
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

async function OpenCreators({ searchParams }: { searchParams: PageProps<"/collaborate">["searchParams"] }) {
  const { place: asked } = await searchParams;
  const place = CARD_SOCIALS.find(({ value }) => value === asked)?.value ?? null;
  const { creators, total, places } = await openToWork(place);

  if (total === 0) {
    return (
      <div className="mt-10 rounded-2xl bg-paper-deep px-6 py-10 text-center sm:py-14">
        <p className="font-display text-2xl leading-[1.2] text-foreground">{COLLABORATE_PAGE.empty.title}</p>
        <p className="mx-auto mt-2 max-w-[44ch] text-pretty text-base leading-[1.6] text-muted-foreground">
          {COLLABORATE_PAGE.empty.body}
        </p>
      </div>
    );
  }
  return (
    <>
      {/* With one place there is nothing to choose between, unless a link
          asked for another, which then needs a way back. */}
      {(places.length > 1 || place) && (
        <PillNav
          label={COLLABORATE_PAGE.places}
          className="mt-8"
          items={[
            { href: collaborateHref(), label: COLLABORATE_PAGE.everywhere, current: !place },
            ...places.map(({ value, label }) => ({ href: collaborateHref(value), label, current: value === place })),
          ]}
        />
      )}
      {creators.length > 0 ? (
        <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {creators.map(({ card, packages }) => (
            <OpenCreatorTile key={card.id} card={card} packages={packages} />
          ))}
        </ul>
      ) : (
        <p className="mt-10 text-base text-muted-foreground">{COLLABORATE_PAGE.nonePlace}</p>
      )}
    </>
  );
}
