import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CollabEmpty, CollabFrame, CollabLoading } from "@/components/collab/frame";
import { PackageSummary } from "@/components/collab/package-summary";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import { COLLABORATE_PATH, PACKAGES_PATH, REQUEST_FORM, UUID, newRequestHref, requestHref } from "@/lib/collab";
import { lastRequestDetails, waitingRequestId } from "@/lib/collab-requests";
import { getMyCard } from "@/lib/creator-cards";
import { deckCard } from "@/lib/creator-deck";
import { creatorPackagesHref } from "@/lib/creators";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: REQUEST_FORM.title, robots: { index: false } };

/* The form a business asks a creator with: for the package the link
   names, or, with none, for something else. Where there is nothing to
   send, the page says why and leads to what there is. */
export default function NewRequestPage(props: PageProps<"/collaborate/requests/new">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<CollabLoading>{REQUEST_FORM.loading}</CollabLoading>}>
        <NewRequest searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function NewRequest({ searchParams }: { searchParams: PageProps<"/collaborate/requests/new">["searchParams"] }) {
  const params = await searchParams;
  const asked = (value: string | string[] | undefined) =>
    typeof value === "string" && UUID.test(value) ? value.toLowerCase() : undefined;
  const cardId = asked(params.creator);
  if (!cardId) redirect(COLLABORATE_PATH);
  const packageId = asked(params.package);

  const user = await requireUser(newRequestHref(cardId, packageId));
  const [found, myCard, waiting, last] = await Promise.all([
    deckCard(cardId),
    getMyCard(user.id),
    waitingRequestId(user.id, cardId),
    lastRequestDetails(user.id),
  ]);
  // Nobody asks themselves: these are their own packages.
  if (myCard?.id === cardId) redirect(PACKAGES_PATH);

  const name = found?.card.displayName ?? null;
  if (waiting) {
    return (
      <Nothing
        title={REQUEST_FORM.waiting.title(name ?? "The creator")}
        body={REQUEST_FORM.waiting.body}
        action={REQUEST_FORM.waiting.action}
        href={requestHref(waiting)}
      />
    );
  }
  if (!found || found.packages.length === 0) {
    const { title, body, action } = REQUEST_FORM.closed;
    return <Nothing title={title(name)} body={body} action={action} href={COLLABORATE_PATH} />;
  }
  const { card } = found;
  const pack = packageId ? found.packages.find(({ id }) => id === packageId) : null;
  if (pack === undefined) {
    const { title, body, action } = REQUEST_FORM.gone;
    return <Nothing title={title} body={body(card.displayName)} action={action} href={creatorPackagesHref(cardId)} />;
  }

  return (
    <CollabFrame
      title={REQUEST_FORM.title}
      back={{ href: creatorPackagesHref(cardId), label: REQUEST_FORM.back(card.displayName) }}
    >
      <PackageSummary card={card} pack={pack} />
      <RequestForm
        cardId={cardId}
        creatorName={card.displayName}
        pack={pack && { id: pack.id, revision: pack.revision }}
        about={{
          businessName: last?.businessName ?? "",
          website: last?.website ?? "",
          email: last ? (last.email ?? "") : user.email,
          phone: last?.phone ?? "",
          whatsapp: last?.whatsapp ?? false,
        }}
      />
    </CollabFrame>
  );
}

function Nothing({ title, body, action, href }: { title: string; body: string; action: string; href: string }) {
  return (
    <CollabFrame title={REQUEST_FORM.title}>
      <CollabEmpty
        title={title}
        action={
          <Button size="pill" nativeButton={false} render={<Link href={href} />}>
            {action}
          </Button>
        }
      >
        {body}
      </CollabEmpty>
    </CollabFrame>
  );
}
