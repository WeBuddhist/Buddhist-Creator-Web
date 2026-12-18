import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CollabEmpty, CollabFrame, CollabLoading, CollabNav } from "@/components/collab/frame";
import { RequestStatus } from "@/components/collab/request-status";
import { cardInner } from "@/components/convention/section-heading";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";
import {
  COLLAB,
  COLLABORATE_PATH,
  PACKAGES_PATH,
  REQUESTS,
  REQUESTS_PATH,
  SOMETHING_ELSE,
  formatMoney,
  requestHref,
  requestsHref,
} from "@/lib/collab";
import {
  REQUESTS_PAGE_SIZE,
  countMyRequests,
  listMyRequests,
  type RequestRow,
  type RequestSide,
} from "@/lib/collab-requests";
import { getMyCard } from "@/lib/creator-cards";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: COLLAB.eyebrow, robots: { index: false } };

/* A person's requests: those businesses have sent them, or those they
   have sent creators. Somebody can be on both sides, so each is a list of
   its own; the page opens on the one they are likely to have come for. */
export default function RequestsPage(props: PageProps<"/collaborate/requests">) {
  return (
    <main className="flex flex-1 flex-col bg-background">
      <Suspense fallback={<CollabLoading>{REQUESTS.loading}</CollabLoading>}>
        <Requests searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function Requests({ searchParams }: { searchParams: PageProps<"/collaborate/requests">["searchParams"] }) {
  const params = await searchParams;
  const user = await requireUser(REQUESTS_PATH);
  const [counts, card] = await Promise.all([countMyRequests(user.id), getMyCard(user.id)]);
  const side: RequestSide =
    params.show === "received" || params.show === "sent"
      ? params.show
      : // A creator, or somebody who has been asked, has requests to answer.
        counts.received > 0 || (card && counts.sent === 0)
        ? "received"
        : "sent";
  const total = counts[side];
  const pages = Math.max(1, Math.ceil(total / REQUESTS_PAGE_SIZE));
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);
  if (page > pages) redirect(requestsHref(side, pages));
  const rows = await listMyRequests(user.id, side, page);

  return (
    <CollabFrame title={REQUESTS.titles[side]} nav={<CollabNav current={side} waiting={counts.waiting} />}>
      {rows.length === 0 ? (
        <CollabEmpty
          title={REQUESTS.empty[side].title}
          action={
            <Button
              size="pill"
              nativeButton={false}
              render={<Link href={side === "received" ? PACKAGES_PATH : COLLABORATE_PATH} />}
            >
              {REQUESTS.empty[side].action}
            </Button>
          }
        >
          {REQUESTS.empty[side].body}
        </CollabEmpty>
      ) : (
        <>
          <ul className={cn(cardInner, "divide-y divide-border overflow-hidden")}>
            {rows.map((row) => (
              <RequestItem key={row.id} row={row} side={side} />
            ))}
          </ul>
          <Pagination
            page={page}
            pages={pages}
            total={total}
            pageSize={REQUESTS_PAGE_SIZE}
            href={(n) => requestsHref(side, n)}
          />
        </>
      )}
    </CollabFrame>
  );
}

/* One request: who is on the other side, what it is for, and where it
   stands. The whole row opens it. */
function RequestItem({ row, side }: { row: RequestRow; side: RequestSide }) {
  return (
    <li className="relative p-5 transition-[background-color] duration-150 ease-hover hover:bg-muted/40 has-[a:focus-visible]:outline-2 has-[a:focus-visible]:-outline-offset-4 has-[a:focus-visible]:outline-ring sm:px-6">
      <div className="flex items-start justify-between gap-5">
        <h2 className="min-w-0 text-pretty wrap-anywhere font-display text-xl leading-[1.25] text-foreground">
          <Link
            href={requestHref(row.id)}
            className="outline-none after:absolute after:inset-0 after:content-['']"
          >
            <bdi>{side === "received" ? row.businessName : row.creatorName}</bdi>
          </Link>
        </h2>
        {row.amount !== null && (
          <p className="shrink-0 font-display text-xl leading-[1.25] text-foreground tabular-nums">
            {formatMoney(row.amount, row.currency!)}
          </p>
        )}
      </div>
      <p className="mt-1 text-pretty wrap-anywhere text-base leading-[1.5] text-muted-foreground">
        {row.packageTitle ?? SOMETHING_ELSE}
      </p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <RequestStatus status={row.status} side={side} />
        <p className="text-sm text-muted-foreground tabular-nums">{formatDate(row.createdAt)}</p>
      </div>
    </li>
  );
}
