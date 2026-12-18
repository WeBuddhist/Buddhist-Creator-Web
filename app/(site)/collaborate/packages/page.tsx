import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { PencilSimpleIcon, PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { CollabEmpty, CollabFrame, CollabLoading, CollabNav, inlineLink } from "@/components/collab/frame";
import { PackageFacts } from "@/components/collab/package-facts";
import { StatusPill, type PillTone } from "@/components/collab/status-pill";
import { cardInner } from "@/components/convention/section-heading";
import { Banner, BannerNote } from "@/components/form/banner";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import {
  NEW_PACKAGE_PATH,
  PACKAGES,
  PACKAGES_MAX,
  PACKAGES_PATH,
  formatMoney,
  packageHref,
  platformLabel,
} from "@/lib/collab";
import { listMyPackages } from "@/lib/collab-packages";
import { countMyRequests } from "@/lib/collab-requests";
import { CARD_EDIT_PATH, CARD_PATH } from "@/lib/creator-card";
import { getMyCard } from "@/lib/creator-cards";
import type { CollabPackage, CreatorCard } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { DeletePackage } from "./delete-package";
import { PackageSwitch } from "./package-switch";

export const metadata: Metadata = { title: PACKAGES.title, robots: { index: false } };

/* A creator's own packages: what each one says, where it stands, and
   whether they are offering it now. A package is made and changed on a
   page of its own (./new, ./[id]). */
export default function PackagesPage() {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<CollabLoading>{PACKAGES.loading}</CollabLoading>}>
        <Packages />
      </Suspense>
    </main>
  );
}

type PackageState = keyof typeof PACKAGES.states;

const STATE_TONE: Record<PackageState, PillTone> = {
  pending: "waiting",
  rejected: "bad",
  public: "good",
  off: "off",
  hidden: "off",
};

/** Where a package stands for its creator: a decision still to come, or,
    once approved, whether a business can see it (lib/collab-packages.ts). */
function stateOf(pack: CollabPackage, card: CreatorCard, cardPublic: boolean): PackageState {
  if (pack.status !== "approved") return pack.status;
  if (!pack.active) return "off";
  return cardPublic && card.socials[pack.platform]?.trim() ? "public" : "hidden";
}

async function Packages() {
  const user = await requireUser(PACKAGES_PATH);
  const [card, packages, requests] = await Promise.all([
    getMyCard(user.id),
    listMyPackages(user.id),
    countMyRequests(user.id),
  ]);
  const nav = <CollabNav current="packages" waiting={requests.waiting} />;

  if (!card) {
    return (
      <CollabFrame title={PACKAGES.title} nav={nav}>
        <CollabEmpty
          title={PACKAGES.noCard.title}
          action={
            <Button size="pill" nativeButton={false} render={<Link href={CARD_EDIT_PATH} />}>
              {PACKAGES.noCard.action}
            </Button>
          }
        >
          {PACKAGES.noCard.body}
        </CollabEmpty>
      </CollabFrame>
    );
  }

  const cardPublic = card.status === "approved" && Number(card.totalFollowers) > 0;
  const add = (
    <Button size="pill" nativeButton={false} render={<Link href={NEW_PACKAGE_PATH} />}>
      <PlusIcon data-icon="inline-start" weight="bold" />
      {PACKAGES.add}
    </Button>
  );

  return (
    <CollabFrame title={PACKAGES.title} intro={PACKAGES.intro} nav={nav}>
      {!cardPublic && (
        <Banner tone="waiting">
          {PACKAGES.cardWaits}{" "}
          <Link href={CARD_PATH} className={inlineLink}>
            {PACKAGES.cardLink}
          </Link>
        </Banner>
      )}
      {packages.length === 0 ? (
        <CollabEmpty title={PACKAGES.empty.title} action={add}>
          {PACKAGES.empty.body}
        </CollabEmpty>
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {packages.map((pack) => (
              <PackageRow key={pack.id} pack={pack} state={stateOf(pack, card, cardPublic)} card={card} />
            ))}
          </ul>
          {packages.length < PACKAGES_MAX ? (
            <div>{add}</div>
          ) : (
            <p className="text-sm text-muted-foreground">{PACKAGES.full}</p>
          )}
        </>
      )}
    </CollabFrame>
  );
}

function PackageRow({ pack, state, card }: { pack: CollabPackage; state: PackageState; card: CreatorCard }) {
  const titleId = `package-${pack.id}`;
  return (
    <li aria-labelledby={titleId} className={cn(cardInner, "flex flex-col gap-4 p-5 sm:p-6")}>
      <div>
        {/* A long price goes under the title where the two would not fit side by side. */}
        <div className="flex flex-wrap items-start justify-between gap-x-5 gap-y-1">
          <h2 id={titleId} className="min-w-0 flex-1 basis-40 text-pretty wrap-anywhere font-display text-2xl leading-[1.2] text-foreground">
            {pack.title}
          </h2>
          <p className="shrink-0 font-display text-2xl leading-[1.2] text-foreground tabular-nums">
            {formatMoney(pack.price, pack.currency)}
          </p>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <StatusPill tone={STATE_TONE[state]}>{PACKAGES.states[state]}</StatusPill>
          <PackageFacts platform={pack.platform} deliveryDays={pack.deliveryDays} />
        </div>
        {state === "hidden" && !card.socials[pack.platform]?.trim() && (
          <p className="mt-2.5 text-sm leading-[1.5] text-muted-foreground">
            {PACKAGES.noLink(platformLabel(pack.platform))}
          </p>
        )}
        {state === "rejected" && pack.reviewNote && (
          <div className="mt-3 text-sm leading-[1.5] text-foreground">
            {PACKAGES.note}
            <BannerNote>{pack.reviewNote}</BannerNote>
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-border pt-4">
        {/* Only an approved package has anything to turn on. */}
        {pack.status === "approved" && <PackageSwitch id={pack.id} title={pack.title} active={pack.active} />}
        <div className="ms-auto flex items-center gap-1">
          <DeletePackage id={pack.id} title={pack.title} />
          <Button
            variant="outline"
            size="pill"
            nativeButton={false}
            render={<Link href={packageHref(pack.id)} />}
            className="h-11 px-5 has-data-[icon=inline-start]:ps-4"
          >
            <PencilSimpleIcon data-icon="inline-start" weight="bold" />
            {state === "rejected" ? PACKAGES.resubmit : PACKAGES.edit}
            <span className="sr-only">: {pack.title}</span>
          </Button>
        </div>
      </div>
    </li>
  );
}
