import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { CollabFrame, CollabLoading } from "@/components/collab/frame";
import { Banner, BannerNote } from "@/components/form/banner";
import { requireUser } from "@/lib/auth";
import { PACKAGES, PACKAGES_PATH, PACKAGE_FORM, UUID, packageHref } from "@/lib/collab";
import { getMyPackage } from "@/lib/collab-packages";
import { cardLinks } from "@/lib/creator-card";
import { getMyCard } from "@/lib/creator-cards";
import type { CollabPackage } from "@/lib/db/schema";
import { PackageForm } from "../package-form";

export const metadata: Metadata = { title: PACKAGE_FORM.editTitle, robots: { index: false } };

/* Every package has its own address and the header reads it, so there is
   no static shell to prefetch: the page blocks on the server, as a
   creator's own page does (app/(site)/creators/[id]/page.tsx). */
export const instant = false;

export default function EditPackagePage(props: PageProps<"/collaborate/packages/[id]">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<CollabLoading>{PACKAGES.loading}</CollabLoading>}>
        <EditPackage params={props.params} />
      </Suspense>
    </main>
  );
}

async function EditPackage({ params }: { params: PageProps<"/collaborate/packages/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const user = await requireUser(packageHref(id));
  const [card, pack] = await Promise.all([getMyCard(user.id), getMyPackage(user.id, id)]);
  // Nobody else's package is here, and nobody is told that it exists.
  if (!pack) notFound();
  if (!card) redirect(PACKAGES_PATH);
  const { status, platform, title, description, currency, price, deliveryDays } = pack;
  return (
    <CollabFrame title={PACKAGE_FORM.editTitle} back={{ href: PACKAGES_PATH, label: PACKAGE_FORM.back }}>
      <WhereItStands pack={pack} />
      <PackageForm
        pack={{ id: pack.id, status, platform, title, description, currency, price, deliveryDays }}
        places={cardLinks(card.socials)}
      />
    </CollabFrame>
  );
}

/* What saving will do, as the package stands now; for one that was sent
   back, our team's note, which is what the creator is here to answer. */
function WhereItStands({ pack }: { pack: CollabPackage }) {
  if (pack.status === "approved") return <Banner tone="good">{PACKAGE_FORM.approved}</Banner>;
  if (pack.status === "pending") return <Banner tone="waiting">{PACKAGE_FORM.pending}</Banner>;
  return (
    <Banner tone="bad">
      {PACKAGE_FORM.rejected}{" "}
      {pack.reviewNote && (
        <>
          {PACKAGES.note}
          <BannerNote>{pack.reviewNote}</BannerNote>
        </>
      )}
      <span className={pack.reviewNote ? "mt-2 block" : undefined}>{PACKAGE_FORM.makeChanges}</span>
    </Banner>
  );
}
