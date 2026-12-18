import { CardPhoto } from "@/components/creator-card/card-photo";
import { PackageFacts } from "@/components/collab/package-facts";
import { cardInner } from "@/components/convention/section-heading";
import { SOMETHING_ELSE, formatMoney } from "@/lib/collab";
import type { OfferedPackage } from "@/lib/collab-packages";
import type { DeckCard } from "@/lib/creators";
import { cn } from "@/lib/utils";

/* What a request is for, above its form: the creator, and their package
   with its price, or that it is for something else. */
export function PackageSummary({ card, pack }: { card: DeckCard; pack: OfferedPackage | null }) {
  return (
    <div className={cn(cardInner, "flex items-start gap-4 p-5 sm:gap-5 sm:p-6")}>
      <CardPhoto src={card.photoUrl} size="card" name={card.displayName} className="size-14 [&>span]:text-xl" />
      <div className="min-w-0 flex-1">
        <p className="wrap-anywhere text-sm leading-[1.4] text-muted-foreground">
          <bdi>{card.displayName}</bdi>
        </p>
        <div className="mt-0.5 flex flex-wrap items-baseline justify-between gap-x-5 gap-y-1">
          <h2 className="min-w-0 text-pretty wrap-anywhere font-display text-2xl leading-[1.2] text-foreground">
            {pack?.title ?? SOMETHING_ELSE}
          </h2>
          {pack && (
            <p className="font-display text-2xl leading-[1.2] text-foreground tabular-nums">{formatMoney(pack.price, pack.currency)}</p>
          )}
        </div>
        {pack && <PackageFacts platform={pack.platform} deliveryDays={pack.deliveryDays} className="mt-2" />}
      </div>
    </div>
  );
}
