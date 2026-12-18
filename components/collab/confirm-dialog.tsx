"use client";

import { useState, type ReactElement, type ReactNode } from "react";
import { useMutation } from "@tanstack/react-query";
import { WarningCircleIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { TOAST_ID, toastFailed } from "@/components/collab/feedback";
import { LongField } from "@/components/collab/fields";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { settled } from "@/lib/session-ended";
import { cn } from "@/lib/utils";

/** `stale`: there is nothing left to do it to, so there is nothing to try
    again. The page behind has the latest by then. */
export type Answer = { ok: true } | { ok: false; message: string; stale?: true };

/* A question before something that cannot be taken back: deleting a
   package, or declining or withdrawing a request. The title names it, the
   buttons say what each does, and it opens with focus on the safe one.

   A refusal is said in the dialog, where the press was. Once it is done,
   or turns out to have been settled already, the button that opened the
   dialog is usually gone from the page, so focus goes to the page's title
   instead of nowhere. */
export function ConfirmDialog({
  trigger,
  children,
  title,
  description,
  note,
  keep = "Cancel",
  confirm,
  working,
  action,
  done,
}: {
  /** The button that opens it, and what is in it. */
  trigger: ReactElement;
  children: ReactNode;
  title: ReactNode;
  description: ReactNode;
  /** Offers a few words to go with it. */
  note?: { label: string; hint?: string; max: number };
  keep?: string;
  confirm: string;
  working: string;
  action: (note: string) => Promise<Answer>;
  /** What the toast says once it is done. */
  done: { title: string; description?: string };
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const run = useMutation({
    mutationFn: () => settled(action(text)),
    onSuccess: (result) => {
      if (!result.ok && !("stale" in result)) return;
      setOpen(false);
      if (!result.ok) toastFailed(result.message);
      else toast.success(done.title, { id: TOAST_ID, description: done.description });
    },
  });
  const pending = run.isPending;
  const error = !pending && run.data && !run.data.ok ? run.data.message : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        if (next) run.reset();
        setOpen(next);
      }}
      disablePointerDismissal={pending}
    >
      <DialogTrigger render={trigger}>{children}</DialogTrigger>
      <DialogContent
        className="max-w-md"
        finalFocus={() =>
          run.data && (run.data.ok || "stale" in run.data) ? document.getElementById("collab-title") : true
        }
      >
        {/* A second press while it is being sent does nothing. */}
        <form
          onSubmit={(event) => {
            event.preventDefault();
            // React passes a portal's events on to the form around it.
            event.stopPropagation();
            if (!pending) run.mutate();
          }}
          className="flex min-h-0 flex-col rounded-[inherit]"
        >
          <DialogHeader>
            <DialogTitle className="text-pretty wrap-anywhere text-lg leading-[1.3]">{title}</DialogTitle>
            <DialogDescription className="text-pretty">{description}</DialogDescription>
          </DialogHeader>
          {(note || error) && (
            <DialogBody className="flex flex-col gap-3 pt-1">
              {note && (
                <LongField
                  id="note"
                  label={note.label}
                  hint={note.hint}
                  value={text}
                  onChange={setText}
                  max={note.max}
                />
              )}
              {error && (
                <p role="alert" className="flex items-start gap-1.5 text-sm leading-[1.5] text-brand-maroon">
                  <WarningCircleIcon aria-hidden weight="fill" className="mt-0.5 size-4 shrink-0" />
                  {error}
                </p>
              )}
            </DialogBody>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="pill"
              className="h-11 px-5"
              disabled={pending}
              onClick={() => setOpen(false)}
              data-initial-focus
            >
              {keep}
            </Button>
            {/* Stays focusable while it works: a disabled button would
                drop focus out of the dialog. */}
            <Button
              type="submit"
              size="pill"
              aria-disabled={pending || undefined}
              className={cn(
                "h-11 bg-brand-maroon px-5 text-white hover:bg-brand-maroon/90",
                "aria-disabled:pointer-events-none aria-disabled:opacity-50",
              )}
            >
              {pending ? working : confirm}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
