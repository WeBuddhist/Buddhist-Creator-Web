import Link from "next/link";
import { CardPhoto } from "@/components/creator-card/card-photo";
import { SOCIAL_ICON } from "@/components/creator-card/social-icons";
import { cardInner } from "@/components/convention/section-heading";
import { COLLABORATE_PAGE, formatMoney, packagesCount, platformLabel } from "@/lib/collab";
import type { OfferedPackage } from "@/lib/collab-packages";
import { CARD_SOCIALS } from "@/lib/creator-card";
import { creatorPackagesHref, type DeckCard } from "@/lib/creators";
import { formatCompact, plural } from "@/lib/format";
import { cn } from "@/lib/utils";

/* A creator who is open to work, on the public page: who they are, how
   many follow them, and what their packages start at. The whole tile is
   one link, carried by the name, to the packages on the creator's page. */
export function OpenCreatorTile({ card, packages }: { card: DeckCard; packages: OfferedPackage[] }) {
  const places = CARD_SOCIALS.filter(({ value }) => packages.some((pack) => pack.platform === value));
  // The packages come by currency, the cheapest first: the first of each
  // currency is what they start at in it.
  const cheapest = new Map<string, number>();
  for (const { currency, price } of packages) if (!cheapest.has(currency)) cheapest.set(currency, price);
  const prices = [...cheapest].map(([currency, price]) => formatMoney(price, currency)).join(" or ");
  const about = [
    card.country,
    `${formatCompact(card.followers)} ${plural(card.followers, "follower", "followers")}`,
  ].filter(Boolean);
  return (
    <li
      className={cn(
        cardInner,
        "group/tile relative flex flex-col p-5 transition-[border-color] duration-150 ease-hover hover:border-ink/30 sm:p-6",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-2 has-[a:focus-visible]:outline-ring",
      )}
    >
      <div className="flex items-start gap-4">
        <CardPhoto src={card.photoUrl} size="card" name={card.displayName} className="size-16 [&>span]:text-2xl" />
        {/* As tall as the photo: a short name is level with it, a long one runs on below. */}
        <div className="flex min-h-16 min-w-0 flex-col justify-center">
          <h3 className="text-pretty wrap-anywhere font-display text-xl leading-[1.2] text-foreground">
            <Link
              href={creatorPackagesHref(card.id)}
              className="outline-none after:absolute after:inset-0 after:rounded-[inherit] after:content-['']"
            >
              <bdi>{card.displayName}</bdi>
            </Link>
          </h3>
          <p className="mt-1 text-sm leading-[1.4] text-muted-foreground">{about.join(" · ")}</p>
        </div>
      </div>
      {card.tagline && (
        <p className="mt-4 line-clamp-2 text-pretty text-base leading-[1.5] text-muted-foreground">{card.tagline}</p>
      )}
      <div className="mt-auto pt-5">
        <div className="border-t border-border pt-4">
          <p className="font-display text-2xl leading-[1.15] text-foreground tabular-nums">
            {packages.length === 1 ? prices : COLLABORATE_PAGE.from(prices)}
          </p>
          <div className="mt-0.5 flex items-center justify-between gap-4 text-muted-foreground">
            <p className="text-sm">{packagesCount(packages.length)}</p>
            <ul className="flex shrink-0 gap-2">
              {places.map(({ value }) => {
                const PlaceIcon = SOCIAL_ICON[value];
                return (
                  <li key={value}>
                    <PlaceIcon aria-hidden className="size-5" />
                    <span className="sr-only">{platformLabel(value)}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </li>
  );
}
