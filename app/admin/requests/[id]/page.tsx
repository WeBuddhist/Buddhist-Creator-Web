import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OutsideLink, adminLink } from "@/components/admin/outside-link";
import { PageHeader } from "@/components/admin/page-header";
import { RequestStatusBadge } from "@/components/admin/request-status-badge";
import { Facts, Section } from "@/components/admin/section";
import { requireRole } from "@/lib/auth";
import { REQUEST_STATUS, SOMETHING_ELSE, UUID, formatDay, formatMoney, platformLabel } from "@/lib/collab";
import { getRequestForTeam } from "@/lib/collab-requests";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Request" };

export default function RequestPage(props: PageProps<"/admin/requests/[id]">) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading the request…</p>}>
      <Loaded params={props.params} />
    </Suspense>
  );
}

const mail = (email: string) => (
  <a href={`mailto:${email}`} className={adminLink}>
    <span className="min-w-0 wrap-anywhere">{email}</span>
  </a>
);

/* One request, read only: what was asked and answered, and the account on
   each side. The email and phone the two gave each other are theirs, and
   are not read for this page (getRequestForTeam). */
async function Loaded({ params }: { params: PageProps<"/admin/requests/[id]">["params"] }) {
  await requireRole("admin", "/admin/requests");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const request = await getRequestForTeam(id);
  if (!request) notFound();

  return (
    <>
      <PageHeader
        eyebrow="Request"
        title={
          <span className="wrap-anywhere">
            <bdi>{request.businessName}</bdi> to <bdi>{request.creatorName}</bdi>
          </span>
        }
        badge={<RequestStatusBadge status={request.status} />}
        description="The creator answers this. The contact details the two share with each other are not shown here."
        className="mb-6"
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <Section id="request-says-title" title="What they asked for">
          <Facts
            items={[
              { label: "Package", value: request.packageTitle ?? SOMETHING_ELSE },
              ...(request.packagePlatform
                ? [{ label: "Published on", value: platformLabel(request.packagePlatform) }]
                : []),
              request.packagePrice !== null
                ? { label: "Price", value: <span className="tabular-nums">{formatMoney(request.packagePrice, request.currency!)}</span> }
                : {
                    label: "Budget",
                    value:
                      request.budget === null ? null : (
                        <span className="tabular-nums">{formatMoney(request.budget, request.currency!)}</span>
                      ),
                  },
              { label: "Needed by", value: request.neededBy && formatDay(request.neededBy) },
              { label: "Message", value: <span className="wrap-anywhere">{request.message}</span> },
              { label: "Sent", value: formatDateTime(request.createdAt) },
              ...(request.status === "sent"
                ? []
                : [
                    { label: REQUEST_STATUS[request.status], value: formatDateTime(request.respondedAt) },
                    ...(request.status === "withdrawn"
                      ? []
                      : [
                          {
                            label: "Creator’s note",
                            value: request.replyNote && <span className="wrap-anywhere">{request.replyNote}</span>,
                          },
                        ]),
                  ]),
            ]}
          />
        </Section>
        <div className="flex min-w-0 flex-col gap-6">
          <Section id="request-business-title" title="The business">
            <Facts
              items={[
                { label: "Name", value: request.businessName },
                { label: "Website", value: request.website && <OutsideLink href={request.website} /> },
                { label: "Signed in as", value: request.business.name },
                { label: "Account email", value: mail(request.business.email) },
              ]}
            />
          </Section>
          <Section id="request-creator-title" title="The creator">
            <Facts
              items={[
                {
                  label: "Creator card",
                  value: request.cardId ? (
                    <Link href={`/admin/creator-cards/${request.cardId}`} className={adminLink}>
                      <span className="min-w-0 wrap-anywhere">{request.creatorName}</span>
                    </Link>
                  ) : (
                    request.creatorName
                  ),
                },
                { label: "Signed in as", value: request.creator.name },
                { label: "Account email", value: mail(request.creator.email) },
              ]}
            />
          </Section>
        </div>
      </div>
    </>
  );
}
