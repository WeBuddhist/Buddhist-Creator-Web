"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { TOAST_ID, toastFailed } from "@/components/collab/feedback";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { PACKAGES } from "@/lib/collab";
import { settled } from "@/lib/session-ended";
import { setPackageActiveAction } from "./actions";

/* Whether a creator is offering a package now. It turns at once and is
   saved behind it; one that could not be saved turns back and says so. */
export function PackageSwitch({ id, title, active }: { id: string; title: string; active: boolean }) {
  const save = useMutation({
    mutationFn: (next: boolean) => settled(setPackageActiveAction(id, next)),
    onSuccess: (result, next) => {
      if (!result.ok) toastFailed("Could not change the package", result.message);
      else toast.success(next ? "Open to requests" : "Closed to requests", { id: TOAST_ID, description: title });
    },
  });
  // What was asked for, until the page has read it back.
  const shown = save.isPending || save.data?.ok ? (save.variables ?? active) : active;
  const inputId = `open-${id}`;
  return (
    <div className="flex items-center gap-3">
      <Switch
        id={inputId}
        checked={shown}
        onCheckedChange={(next) => {
          if (!save.isPending) save.mutate(next);
        }}
      />
      <Label htmlFor={inputId} className="cursor-pointer">
        {PACKAGES.open}
        <span className="sr-only">: {title}</span>
      </Label>
    </div>
  );
}
