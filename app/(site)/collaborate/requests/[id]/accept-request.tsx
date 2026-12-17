"use client";

import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { CheckIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import {
  TOAST_ID,
  isSignedOut,
  orSignedOut,
  toastFailed,
  toastSignedOut,
  toastUnreachable,
} from "@/components/collab/feedback";
import { ContactFields, FormError, LongField, type ContactInput } from "@/components/collab/fields";
import { useFormErrors } from "@/components/collab/use-form-errors";
import { goToField } from "@/components/form/form-helpers";
import { Button } from "@/components/ui/button";
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useWide } from "@/components/ui/use-wide";
import { ACCEPT, REPLY_NOTE_MAX, REQUESTS, requestHref, type AcceptField } from "@/lib/collab";
import { acceptRequestAction } from "../actions";

const PROBLEM_FIELDS: readonly (readonly [AcceptField, string])[] = [
  ["contact", "#email"],
  ["email", "#email"],
  ["phone", "#phone"],
  ["note", "#note"],
];

/* Accepting a request. It shares the creator's contact details with the
   business, so the button asks for them first, in a drawer: from the side
   on a wide screen, from the foot of the screen on a phone. They are
   filled in from the last request the creator accepted, and go nowhere
   until the drawer's own button is pressed.

   Once accepted the page shows the business's details in place of this
   button, so focus goes to the page's title. */
export function AcceptRequest({
  id,
  businessName,
  contact,
}: {
  id: string;
  businessName: string;
  contact: ContactInput;
}) {
  const wide = useWide();
  const formRef = useRef<HTMLFormElement>(null);
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(contact);
  const [note, setNote] = useState("");
  const accept = useMutation({
    mutationFn: (data: FormData) => orSignedOut(acceptRequestAction(id, data)),
    onSuccess: (result) => {
      if (isSignedOut(result)) {
        toastSignedOut(requestHref(id));
      } else if (!result.ok && "errors" in result) {
        goToField(formRef.current, PROBLEM_FIELDS.find(([key]) => result.errors[key])?.[1]);
      } else {
        setOpen(false);
        if (result.ok) toast.success(ACCEPT.done.title, { id: TOAST_ID, description: ACCEPT.done.body(businessName) });
        else toastFailed(REQUESTS.settled);
      }
    },
    onError: () => toastUnreachable("Could not accept the request"),
  });
  const pending = accept.isPending;
  const over = accept.data?.ok === true || (accept.data && "stale" in accept.data);
  const { errors, answer, reset } = useFormErrors<AcceptField>(
    accept.data && "errors" in accept.data ? accept.data.errors : null,
  );

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    reset();
    accept.mutate(new FormData(event.currentTarget));
  };

  return (
    <Drawer
      open={open}
      onOpenChange={(next) => !pending && setOpen(next)}
      swipeDirection={wide ? "right" : "down"}
      disablePointerDismissal={pending}
    >
      <DrawerTrigger render={<Button size="pill" className="max-sm:flex-1" />}>
        <CheckIcon data-icon="inline-start" weight="bold" />
        {ACCEPT.action}
      </DrawerTrigger>
      <DrawerContent
        side={wide ? "right" : "bottom"}
        locked={pending}
        finalFocus={() => (over ? document.getElementById("collab-title") : true)}
      >
        <form ref={formRef} onSubmit={submit} noValidate className="flex min-h-0 flex-1 flex-col">
          <DrawerHeader className={wide ? undefined : "pt-2"} closable={!pending}>
            <DrawerTitle className="text-pretty wrap-anywhere text-lg leading-[1.3]">
              {ACCEPT.title(businessName)}
            </DrawerTitle>
            <DrawerDescription className="text-pretty">{ACCEPT.body(businessName)}</DrawerDescription>
          </DrawerHeader>
          <DrawerBody className="flex flex-col gap-6 px-5 pt-1 pb-6">
            <ContactFields
              value={values}
              onChange={(change) => {
                setValues((previous) => ({ ...previous, ...change }));
                answer(...(Object.keys(change) as AcceptField[]), "contact");
              }}
              errors={errors}
            />
            <LongField
              id="note"
              label={ACCEPT.note}
              hint={ACCEPT.noteHint}
              value={note}
              onChange={(value) => {
                setNote(value);
                answer("note");
              }}
              error={errors.note}
              max={REPLY_NOTE_MAX}
            />
            <FormError>{errors.form}</FormError>
          </DrawerBody>
          <DrawerFooter>
            <Button
              type="button"
              variant="outline"
              size="pill"
              className="h-11 px-5"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            {/* Stays focusable while it works: a disabled button would
                drop focus out of the drawer. */}
            <Button
              type="submit"
              size="pill"
              aria-disabled={pending || undefined}
              className="h-11 px-5 aria-disabled:pointer-events-none aria-disabled:opacity-50"
            >
              {pending ? ACCEPT.working : ACCEPT.confirm}
            </Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
