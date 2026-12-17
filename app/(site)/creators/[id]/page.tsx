import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon } from "@phosphor-icons/react/dist/ssr";
import { CreatorPackages } from "@/components/collab/creator-packages";
import { label } from "@/components/convention/section-heading";
import { ShareCard } from "@/components/creator-card/share-card";
import { TierCard } from "@/components/creator-card/tier-card";
import { deckCard, viewerCardId } from "@/lib/creator-deck";
import { BADGES, tierLabel, tierRange } from "@/lib/creator-tiers";
import { CREATOR_CARD, CREATORS_PATH, creatorHref } from "@/lib/creators";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

/* One creator's card on a page of its own: the link a card is shared by.
   The card turns over as it does in the directory, and the page's preview,
   on WhatsApp, Facebook, X and the rest, is a picture of its front
   (./share/link). Only a card in the directory has a page: approved, and
   with its followers counted. A creator who is open to work has their
   packages under the card, where a business asks for one. */

/* Every card has its own address and the header reads it, so there is no
   static shell to prefetch for an unknown card: let the page block on the
   server, as the dashboard does (app/admin/layout.tsx). */
export const instant = false;

export async function generateMetadata(props: PageProps<"/creators/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const found = await deckCard(id);
  if (!found) return { title: "Creator" };
  const { card } = found;
  const description =
    card.tagline ?? `${card.displayName}: a ${tierLabel(card.tier)} card, ${formatCount(card.followers)} followers.`;
  const image = { url: `${creatorHref(id)}/share/link`, width: 1200, height: 630, alt: `The creator card of ${card.displayName}` };
  return {
    title: card.displayName,
    description,
    openGraph: { title: card.displayName, description, images: [image] },
    twitter: { card: "summary_large_image", images: [image] },
  };
}

export default function CreatorPage(props: PageProps<"/creators/[id]">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <div className="mx-auto w-full max-w-6xl px-5 pt-8 pb-24 sm:px-6 lg:pt-12 lg:pb-32">
        <Link
          href={CREATORS_PATH}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm font-medium text-brand-cyan focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeftIcon aria-hidden weight="bold" className="size-4" />
          All creators
        </Link>
        <Suspense fallback={<p className="mt-8 min-h-[32rem] text-sm text-muted-foreground">Loading the card…</p>}>
          <Creator params={props.params} />
        </Suspense>
      </div>
    </main>
  );
}

async function Creator({ params }: { params: PageProps<"/creators/[id]">["params"] }) {
  const { id } = await params;
  const [found, ownId] = await Promise.all([deckCard(id), viewerCardId()]);
  if (!found) notFound();
  const { card, week, packages } = found;
  const own = ownId === card.id;

  return (
    <>
      <div className="mt-6 grid gap-10 lg:grid-cols-[22.5rem_minmax(0,1fr)] lg:items-center lg:gap-20">
        <TierCard card={card} own={own} className="mx-auto w-full max-w-[22.5rem] lg:order-last" />
        <div className="min-w-0">
          <p className={cn(label, "text-brand-cyan")}>
            {tierLabel(card.tier)} · {tierRange(card.tier)}
          </p>
          <h1 className="mt-4 text-balance font-display text-4xl leading-[1.06] text-foreground sm:text-5xl">
            <bdi>{card.displayName}</bdi>
          </h1>
          {card.badges.length > 0 && (
            <ul className="mt-5 flex flex-col gap-1 text-lg leading-[1.5] text-muted-foreground">
              {BADGES.filter(({ value }) => card.badges.includes(value)).map(({ value, label: badge, explain }) => (
                <li key={value}>
                  <span className="font-medium text-foreground">{badge}</span>: {explain.toLowerCase()}
                  {week && `, ${CREATOR_CARD.earnedOn(week)}`}.
                </li>
              ))}
            </ul>
          )}
          <p className="mt-5 max-w-[52ch] text-pretty text-base leading-[1.6] text-muted-foreground">{CREATOR_CARD.hint}</p>
          <div className="mt-8">
            <ShareCard cardId={card.id} name={card.displayName} whose={own ? "own" : "theirs"} />
          </div>
        </div>
      </div>
      {packages.length > 0 && (
        <CreatorPackages cardId={card.id} name={card.displayName} packages={packages} own={own} />
      )}
    </>
  );
}
