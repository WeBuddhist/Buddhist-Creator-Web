import Link from "next/link";
import { Arrive } from "@/components/collab/arrive";
import { PackageFacts } from "@/components/collab/package-facts";
import { inlineLink } from "@/components/collab/frame";
import { cardInner } from "@/components/convention/section-heading";
import { Button } from "@/components/ui/button";
import { CREATOR_PACKAGES, PACKAGES_PATH, formatMoney, newRequestHref } from "@/lib/collab";
import type { OfferedPackage } from "@/lib/collab-packages";
import { PACKAGES_ID } from "@/lib/creators";
import { cn } from "@/lib/utils";

/* What a creator offers to make, on their own page: one row for each
   package, the cheapest first, each with its way to ask for it. The line
   under them is for anything else. Its owner sees the same list, with the
   way to change it in place of the requests. */
export function CreatorPackages({
  cardId,
  name,
  packages,
  own,
}: {
  cardId: string;
  name: string;
  packages: OfferedPackage[];
  own: boolean;
}) {
  return (
    <section
      id={PACKAGES_ID}
      aria-labelledby="packages-title"
      className="mt-20 scroll-mt-[calc(var(--header-height)+1.5rem)] lg:mt-28"
    >
      <Arrive id={PACKAGES_ID} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="packages-title" className="font-display text-3xl leading-[1.1] text-foreground sm:text-4xl">
          {CREATOR_PACKAGES.title}
        </h2>
        {own && (
          <Button variant="outline" size="pill" nativeButton={false} render={<Link href={PACKAGES_PATH} />}>
            {CREATOR_PACKAGES.own}
          </Button>
        )}
      </div>
      <ul className={cn(cardInner, "mt-6 divide-y divide-border sm:mt-8")}>
        {packages.map((pack) => (
          <li
            key={pack.id}
            className="grid gap-x-8 gap-y-5 p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:px-7 sm:py-6"
          >
            <div className="min-w-0">
              <h3 className="text-pretty wrap-anywhere font-display text-2xl leading-[1.2] text-foreground">
                {pack.title}
              </h3>
              <p className="mt-2 max-w-[62ch] text-pretty whitespace-pre-line wrap-anywhere text-base leading-[1.6] text-muted-foreground">
                {pack.description}
              </p>
              <PackageFacts platform={pack.platform} deliveryDays={pack.deliveryDays} className="mt-3" />
            </div>
            <div className="flex items-center justify-between gap-5 sm:flex-col sm:items-end sm:gap-3">
              <p className="font-display text-3xl leading-none text-foreground tabular-nums">{formatMoney(pack.price, pack.currency)}</p>
              {!own && (
                // Behind a sign-in: nothing to fetch ahead for a visitor.
                <Button
                  size="pill"
                  nativeButton={false}
                  render={<Link href={newRequestHref(cardId, pack.id)} prefetch={false} rel="nofollow" />}
                  className="h-11"
                >
                  {CREATOR_PACKAGES.request}
                  <span className="sr-only">: {pack.title}</span>
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
      {!own && (
        <p className="mt-5 text-base leading-[1.6] text-muted-foreground">
          {CREATOR_PACKAGES.else.ask}{" "}
          <Link href={newRequestHref(cardId)} prefetch={false} rel="nofollow" className={inlineLink}>
            {CREATOR_PACKAGES.else.action(name)}
          </Link>
        </p>
      )}
    </section>
  );
}
