import { StatusPill, type PillTone } from "@/components/collab/status-pill";
import { REQUEST_STATUS, WAITING_FOR_YOU } from "@/lib/collab";
import type { CollabRequestStatus } from "@/lib/db/schema";

const TONE: Record<CollabRequestStatus, PillTone> = {
  sent: "waiting",
  accepted: "good",
  declined: "bad",
  withdrawn: "off",
};

/** Where a request stands, as the person on one side of it sees it. */
export function RequestStatus({ status, side }: { status: CollabRequestStatus; side: "received" | "sent" }) {
  return (
    <StatusPill tone={TONE[status]}>
      {status === "sent" && side === "received" ? WAITING_FOR_YOU : REQUEST_STATUS[status]}
    </StatusPill>
  );
}
