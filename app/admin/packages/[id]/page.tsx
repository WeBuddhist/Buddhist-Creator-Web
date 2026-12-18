import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CardStatusBadge, CARD_STATUS_LABEL } from "@/components/admin/card-status-badge";
import { OutsideLink, adminLink } from "@/components/admin/outside-link";
import { PageHeader } from "@/components/admin/page-header";
import { ReviewForm } from "@/components/admin/review-form";
import { Facts, Section } from "@/components/admin/section";
import { requireRole } from "@/lib/auth";
import { UUID, daysCount, formatMoney, platformLabel } from "@/lib/collab";
import { getPackage } from "@/lib/collab-packages";
import { formatDateTime } from "@/lib/format";
import { reviewPackageAction } from "./actions";

export const metadata: Metadata = { title: "Package" };

export default function PackagePage(props: PageProps<"/admin/packages/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading the package…</p>}>
      <Loaded params={props.params} />
    </Suspense>
  );
}

/* One package, for review: what it says, who offers it, and the decision. */
async function Loaded({ params }: { params: PageProps<"/admin/packages/[id]">["params"] }) {
  const viewer = await requireRole("admin", "/admin/packages");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const pack = await getPackage(id);
  if (!pack) notFound();

  const place = platformLabel(pack.platform);
  const link = pack.card?.socials[pack.platform]?.trim();
  const reviewer = pack.reviewer
    ? pack.reviewer.id === viewer.id
      ? "you"
      : (pack.reviewer.name ?? pack.reviewer.email)
    : null;
  const reviewed =
    pack.status !== "pending" && pack.reviewedAt
      ? `${CARD_STATUS_LABEL[pack.status]} ${formatDateTime(pack.reviewedAt)}${reviewer ? ` by ${reviewer}` : ""}`
      : null;
  // Approved, and yet nobody can see it: which of the reasons it is.
  const hidden =
    pack.status !== "approved"
      ? null
      : !pack.active
        ? "The creator has turned it off."
        : !pack.card?.listed
          ? "The creator’s card is not in the directory."
          : !link
            ? `The creator’s card has no ${place} link.`
            : null;

  return (
    <>
      <PageHeader
        eyebrow="Package"
        title={<span className="wrap-anywhere">{pack.title}</span>}
        badge={<CardStatusBadge status={pack.status} />}
        className="mb-6"
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="flex min-w-0 flex-col gap-6">
          <Section id="package-says-title" title="What the package says">
            <Facts
              items={[
                { label: "Title", value: pack.title },
                { label: "What is included", value: <span className="wrap-anywhere">{pack.description}</span> },
                { label: "Published on", value: place },
                { label: `Their ${place}`, value: link ? <OutsideLink href={link} /> : null },
                { label: "Price", value: <span className="tabular-nums">{formatMoney(pack.price, pack.currency)}</span> },
                { label: "Ready in", value: pack.deliveryDays ? daysCount(pack.deliveryDays) : "It depends" },
              ]}
            />
          </Section>
          <Section id="package-owner-title" title="Who offers it">
            <Facts
              items={[
                {
                  label: "Creator card",
                  value: pack.card && (
                    <Link href={`/admin/creator-cards/${pack.card.id}`} className={adminLink}>
                      <span className="min-w-0 wrap-anywhere">{pack.card.displayName}</span>
                    </Link>
                  ),
                },
                { label: "Signed in as", value: pack.user.name },
                {
                  label: "Email",
                  value: (
                    <a href={`mailto:${pack.user.email}`} className={adminLink}>
                      <span className="min-w-0 wrap-anywhere">{pack.user.email}</span>
                    </a>
                  ),
                },
                { label: "Sent for review", value: formatDateTime(pack.submittedAt) },
                { label: "Version", value: String(pack.revision) },
              ]}
            />
          </Section>
        </div>
        <div className="flex min-w-0 flex-col gap-6 lg:sticky lg:top-[calc(var(--header-height)+1.5rem)]">
          <Section id="package-review-title" title="Review" bodyClassName="p-0">
            <ReviewForm
              action={reviewPackageAction}
              id={pack.id}
              revision={pack.revision}
              status={pack.status}
              reviewNote={pack.reviewNote}
              reviewed={reviewed}
              placeholder="What needs changing before this package can be approved."
              hint="The creator reads this on their packages page when the package is rejected. It is not shown otherwise, and nothing is emailed."
            />
            {hidden && (
              <p className="border-t border-border px-5 py-3 text-xs leading-[1.5] text-pretty text-muted-foreground">
                <span className="font-medium text-foreground">Not public now.</span> {hidden}
              </p>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
