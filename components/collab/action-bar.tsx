"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { framedCard, framedCardInner, primaryButton } from "@/components/convention/section-heading";
import { publishBarHeight } from "@/components/form/form-helpers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/* The bar at the foot of a collaboration form, the creator card form's
   (app/(site)/creator-card/card-form.tsx): the button that sends the form,
   the way out of it, and a line saying what is happening. It floats at the
   bottom of the screen for as long as the form is on it. */
export function ActionBar({
  submit,
  icon,
  cancelHref,
  busy,
  status,
  resting,
}: {
  submit: string;
  icon: ReactNode;
  cancelHref: string;
  busy: boolean;
  /** While it is being sent: "Submitting…". */
  status: string;
  /** The rest of the time: what sending it will do. Read, but not shown, on a phone. */
  resting: string;
}) {
  return (
    <div
      ref={publishBarHeight}
      data-action-bar
      className={cn(framedCard, "sticky bottom-[max(1rem,env(safe-area-inset-bottom,0px))] z-30")}
    >
      <div
        className={cn(
          framedCardInner,
          "flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 shadow-float sm:flex-nowrap",
        )}
      >
        <Button type="submit" size="pill" disabled={busy} className={cn(primaryButton, "w-full sm:w-auto")}>
          {submit}
          {icon}
        </Button>
        <Button
          size="pill"
          variant="outline"
          nativeButton={false}
          render={<Link href={cancelHref} />}
          className="w-full sm:w-auto"
        >
          Cancel
        </Button>
        {/* Always mounted, so screen readers announce changes to it. */}
        <p role="status" className="ms-auto text-xs text-muted-foreground sm:text-end sm:text-sm">
          {busy ? status : <span className="max-sm:sr-only">{resting}</span>}
        </p>
      </div>
    </div>
  );
}
