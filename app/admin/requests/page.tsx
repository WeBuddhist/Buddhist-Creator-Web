import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { FilterPills, filterHref } from "@/components/admin/filter-pills";
import { adminLink } from "@/components/admin/outside-link";
import { PageHeader } from "@/components/admin/page-header";
import { panel } from "@/components/admin/panel";
import { RequestStatusBadge } from "@/components/admin/request-status-badge";
import { Pagination } from "@/components/pagination";
import { requireRole } from "@/lib/auth";
import { REQUEST_STATUS, SOMETHING_ELSE, formatMoney, platformLabel } from "@/lib/collab";
import { REQUEST_STATUSES, countRequestsByStatus, listRequests, type RequestFilter } from "@/lib/collab-requests";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Requests" };

const PATH = "/admin/requests";

const FILTERS: RequestFilter[] = ["all", ...REQUEST_STATUSES];
const DEFAULT_FILTER: RequestFilter = "all";

const filterLabel = (filter: RequestFilter) => (filter === "all" ? "All" : REQUEST_STATUS[filter]);

const listHref = (filter: RequestFilter, page?: number) => filterHref(PATH, filter, DEFAULT_FILTER, page);

const EMPTY: Record<RequestFilter, string> = {
  all: "No business has sent a request yet.",
  sent: "No requests are waiting for a creator.",
  accepted: "No requests have been accepted yet.",
  declined: "No requests have been declined.",
  withdrawn: "No requests have been withdrawn.",
};

/* The requests businesses send creators. There is nothing to decide here:
   a request is between the two of them, and the team reads it when one of
   them writes to us about it. */
export default function RequestsPage(props: PageProps<"/admin/requests">) {
  return (
    <>
      <PageHeader
        title="Requests"
        description="What businesses ask creators for, newest first. The creator answers, so there is nothing to approve here. Open one if somebody writes to us about it."
        className="mb-6"
      />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading requests…</p>}>
        <RequestsList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function RequestsList({ searchParams }: { searchParams: PageProps<"/admin/requests">["searchParams"] }) {
  await requireRole("admin", PATH);
  const params = await searchParams;
  const asked = Array.isArray(params.status) ? params.status[0] : params.status;
  const filter = FILTERS.find((value) => value === asked) ?? DEFAULT_FILTER;
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const [list, counts] = await Promise.all([listRequests(filter, page), countRequestsByStatus()]);
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));
  if (page > pages) redirect(listHref(filter, pages));

  return (
    <>
      <FilterPills
        label="Filter by status"
        items={FILTERS.map((value) => ({
          href: listHref(value),
          label: filterLabel(value),
          count: value === "all" ? REQUEST_STATUSES.reduce((sum, status) => sum + counts[status], 0) : counts[value],
          current: value === filter,
        }))}
      />
      <div className={cn(panel, "overflow-x-auto")}>
        {list.rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">{EMPTY[filter]}</p>
        ) : (
          <table className="w-full min-w-[48rem] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-xs font-medium uppercase tracking-[0.05em] text-muted-foreground">
                <th scope="col" className="px-4 py-3">Business</th>
                <th scope="col" className="px-4 py-3">Creator</th>
                <th scope="col" className="px-4 py-3">Asked for</th>
                <th scope="col" className="px-4 py-3 text-right">Amount</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Sent</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map((row) => (
                <tr key={row.id} className="border-b border-border last:border-b-0 hover:bg-muted/40">
                  <td className="max-w-[16rem] px-4 py-3">
                    <Link href={`${PATH}/${row.id}`} className={cn(adminLink, "font-medium wrap-anywhere")}>
                      {row.businessName}
                    </Link>
                  </td>
                  <td className="max-w-[14rem] px-4 py-3 wrap-anywhere">{row.creatorName}</td>
                  <td className="max-w-[18rem] px-4 py-3">
                    <div className="wrap-anywhere">{row.packageTitle ?? SOMETHING_ELSE}</div>
                    {row.packagePlatform && (
                      <div className="text-xs text-muted-foreground">{platformLabel(row.packagePlatform)}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">
                    {row.amount === null ? <span className="text-muted-foreground">—</span> : formatMoney(row.amount, row.currency!)}
                  </td>
                  <td className="px-4 py-3">
                    <RequestStatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatDateTime(row.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <Pagination
        page={page}
        pages={pages}
        total={list.total}
        pageSize={list.pageSize}
        href={(n) => listHref(filter, n)}
        className="mt-4"
      />
    </>
  );
}
