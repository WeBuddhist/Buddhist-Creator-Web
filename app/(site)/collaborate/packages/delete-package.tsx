"use client";

import { TrashIcon } from "@phosphor-icons/react";
import { ConfirmDialog } from "@/components/collab/confirm-dialog";
import { Button } from "@/components/ui/button";
import { PACKAGES } from "@/lib/collab";
import { deletePackageAction } from "./actions";

/* A package goes for good, so the bin asks first and names it. */
export function DeletePackage({ id, title }: { id: string; title: string }) {
  return (
    <ConfirmDialog
      trigger={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`${PACKAGES.remove.confirm}: ${title}`}
          className="size-11 rounded-full text-muted-foreground hover:bg-brand-maroon/8 hover:text-brand-maroon aria-expanded:bg-brand-maroon/8 aria-expanded:text-brand-maroon"
        />
      }
      title={PACKAGES.remove.title(title)}
      description={PACKAGES.remove.description}
      keep={PACKAGES.remove.keep}
      confirm={PACKAGES.remove.confirm}
      working="Deleting…"
      action={() => deletePackageAction(id)}
      done={{ title: PACKAGES.remove.done, description: title }}
    >
      <TrashIcon aria-hidden className="size-4.5" />
    </ConfirmDialog>
  );
}
