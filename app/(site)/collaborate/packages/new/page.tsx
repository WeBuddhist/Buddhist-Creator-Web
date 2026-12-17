import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CollabFrame, CollabLoading } from "@/components/collab/frame";
import { requireUser } from "@/lib/auth";
import { NEW_PACKAGE_PATH, PACKAGES, PACKAGES_MAX, PACKAGES_PATH, PACKAGE_FORM } from "@/lib/collab";
import { listMyPackages } from "@/lib/collab-packages";
import { cardLinks } from "@/lib/creator-card";
import { getMyCard } from "@/lib/creator-cards";
import { PackageForm } from "../package-form";

export const metadata: Metadata = { title: PACKAGE_FORM.newTitle, robots: { index: false } };

export default function NewPackagePage() {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<CollabLoading>{PACKAGES.loading}</CollabLoading>}>
        <NewPackage />
      </Suspense>
    </main>
  );
}

async function NewPackage() {
  const user = await requireUser(NEW_PACKAGE_PATH);
  const [card, packages] = await Promise.all([getMyCard(user.id), listMyPackages(user.id)]);
  // The list says what stands in the way: no card yet, or no room.
  if (!card || packages.length >= PACKAGES_MAX) redirect(PACKAGES_PATH);
  return (
    <CollabFrame title={PACKAGE_FORM.newTitle} back={{ href: PACKAGES_PATH, label: PACKAGE_FORM.back }}>
      <PackageForm pack={null} places={cardLinks(card.socials)} />
    </CollabFrame>
  );
}
