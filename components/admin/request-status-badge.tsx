import { REQUEST_STATUS } from "@/lib/collab";
import type { CollabRequestStatus } from "@/lib/db/schema";
import { cn } from "@/lib/utils";

/* The card badge's recipe (components/admin/card-status-badge.tsx) for a
   request between a business and a creator. Withdrawn is nobody's
   decision, so it takes no hue. */
const tone: Record<CollabRequestStatus, { pill: string; dot: string }> = {
  sent: { pill: "bg-status-submitted-bg text-status-submitted-text", dot: "bg-status-submitted-solid" },
  accepted: { pill: "bg-status-accepted-bg text-status-accepted-text", dot: "bg-status-accepted-solid" },
  declined: { pill: "bg-status-rejected-bg text-status-rejected-text", dot: "bg-status-rejected-solid" },
  withdrawn: { pill: "bg-muted text-muted-foreground", dot: "bg-muted-foreground/60" },
};

export function RequestStatusBadge({ status }: { status: CollabRequestStatus }) {
  const { pill, dot } = tone[status];
  return (
    <span
      className={cn("inline-flex h-6 items-center gap-1.5 rounded-full ps-2 pe-2.5 text-xs font-medium whitespace-nowrap", pill)}
    >
      <span aria-hidden="true" className={cn("size-1.5 shrink-0 rounded-full", dot)} />
      {REQUEST_STATUS[status]}
    </span>
  );
}
