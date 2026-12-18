import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CardStatusBadge, CARD_STATUS_LABEL } from "@/components/admin/card-status-badge";
import { FilterPills, filterHref } from "@/components/admin/filter-pills";
import { adminLink } from "@/components/admin/outside-link";
import { PageHeader } from "@/components/admin/page-header";
import { panel } from "@/components/admin/panel";
import { Pagination } from "@/components/pagination";
import { requireRole } from "@/lib/auth";
import { formatMoney, platformLabel } from "@/lib/collab";
import { PACKAGE_STATUSES, countPackagesByStatus, listPackages, type PackageFilter } from "@/lib/collab-packages";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Packages" };

const PATH = "/admin/packages";

/* The page opens on the packages waiting for a decision, as the card
   claims do: that is the work to be done here. */
const FILTERS: PackageFilter[] = ["pending", "approved", "rejected", "all"];
const DEFAULT_FILTER: PackageFilter = "pending";

const filterLabel = (filter: PackageFilter) =>
  filter === "all" ? "All" : filter === "pending" ? "Waiting" : CARD_STATUS_LABEL[filter];

const listHref = (filter: PackageFilter, page?: number) => filterHref(PATH, filter, DEFAULT_FILTER, page);

const EMPTY: Record<PackageFilter, string> = {
  pending: "No packages are waiting for a decision.",
  approved: "No packages have been approved yet.",
  rejected: "No packages have been rejected.",
  all: "No creator has made a package yet.",
};

/* What creators offer to make for businesses. A package is read here
   before it is public, and again each time its creator changes it. */
export default function PackagesPage(props: PageProps<"/admin/packages">) {
  return (
    <>
      <PageHeader
        title="Packages"
        description="What creators offer to make for a business, and their price. A package is public once it is approved and its creator's card is in the directory."
        className="mb-6"
      />
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading packages…</p>}>
        <PackagesList searchParams={props.searchParams} />
      </Suspense>
    </>
  );
}

async function PackagesList({ searchParams }: { searchParams: PageProps<"/admin/packages">["searchParams"] }) {
  await requireRole("admin", PATH);
  const params = await searchParams;
  const asked = Array.isArray(params.status) ? params.status[0] : params.status;
  const filter = FILTERS.find((value) => value === asked) ?? DEFAULT_FILTER;
  const page = Math.max(1, Math.floor(Number(params.page)) || 1);

  const [list, counts] = await Promise.all([listPackages(filter, page), countPackagesByStatus()]);
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));
  if (page > pages) redirect(listHref(filter, pages));

  return (
    <>
      <FilterPills
        label="Filter by status"
        items={FILTERS.map((value) => ({
          href: listHref(value),
          label: filterLabel(value),
          count: value === "all" ? PACKAGE_STATUSES.reduce((sum, status) => sum + counts[status], 0) : counts[value],
          current: value === filter,
        }))}
      />
      <div className={cn(panel, "overflow-x-auto")}>
        {list.rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">{EMPTY[filter]}</p>
        ) : (
          <table className="w-full min-w-[44rem] text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60 text-left text-xs font-medium uppercase tracking-[0.05em] text-muted-foreground">
                <th scope="col" className="px-4 py-3">Package</th>
                <th scope="col" className="px-4 py-3">Creator</th>
                <th scope="col" className="px-4 py-3 text-right">Price</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Sent</th>
              </tr>
            </thead>
            <tbody>
              {list.rows.map((row) => (
                <tr key={row.id} className="border-b border-border last:border-b-0 hover:bg-muted/40">
                  <td className="max-w-[22rem] px-4 py-3">
                    <Link href={`${PATH}/${row.id}`} className={cn(adminLink, "font-medium wrap-anywhere")}>
                      {row.title}
                    </Link>
                    <div className="text-xs text-muted-foreground">{platformLabel(row.platform)}</div>
                  </td>
                  <td className="max-w-[16rem] px-4 py-3 wrap-anywhere">{row.creatorName}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums">{formatMoney(row.price, row.currency)}</td>
                  <td className="px-4 py-3">
                    <CardStatusBadge status={row.status} />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground tabular-nums">
                    {formatDateTime(row.submittedAt)}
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
