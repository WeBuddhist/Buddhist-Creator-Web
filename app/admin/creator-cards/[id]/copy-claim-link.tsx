"use client";

import { CopyIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

/* The link that claims a card nobody owns, for the team to send to the
   creator it was made for: it leads through sign-in to that card's claim,
   so the creator does not have to find it in the directory and turn it
   over. Shown in full, so it can be selected where the clipboard is not
   allowed. */
export function CopyClaimLink({ url }: { url: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Claim link copied", { description: "Send it to the creator this card is for." });
    } catch {
      toast("Select the link and copy it");
    }
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm leading-[1.5] text-muted-foreground">
        Send the creator this link. It takes them straight to claiming this card.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 rounded-md border border-border bg-muted/50 px-2.5 py-1.5 font-mono text-xs wrap-anywhere text-foreground select-all">
          {url}
        </code>
        <Button type="button" variant="outline" size="lg" className="px-3" onClick={copy}>
          <CopyIcon data-icon="inline-start" aria-hidden />
          Copy claim link
        </Button>
      </div>
    </div>
  );
}
