"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { PaperPlaneTiltIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { ActionBar } from "@/components/collab/action-bar";
import {
  TOAST_ID,
  isSignedOut,
  orSignedOut,
  toastFailed,
  toastSignedOut,
  toastUnreachable,
} from "@/components/collab/feedback";
import { ContactFields, FormError, LongField, MoneyField, type ContactInput } from "@/components/collab/fields";
import { useFormErrors } from "@/components/collab/use-form-errors";
import { TextField } from "@/components/form/fields";
import { goToField } from "@/components/form/form-helpers";
import { Section } from "@/components/form/section";
import {
  BUSINESS_NAME_MAX,
  DEFAULT_CURRENCY,
  REQUEST_FORM,
  REQUEST_MESSAGE_MAX,
  newRequestHref,
  requestHref,
  type FieldErrors,
  type RequestField,
} from "@/lib/collab";
import { creatorPackagesHref } from "@/lib/creators";
import { sendRequestAction } from "../actions";

/* Each answer that can be refused, in the order of the form. */
const PROBLEM_FIELDS: readonly (readonly [RequestField, string])[] = [
  ["businessName", "#businessName"],
  ["website", "#website"],
  ["message", "#message"],
  ["currency", "#currency"],
  ["budget", "#budget"],
  ["neededBy", "#neededBy"],
  ["contact", "#email"],
  ["email", "#email"],
  ["phone", "#phone"],
];

function showProblems(form: HTMLFormElement | null, errors: FieldErrors<RequestField>) {
  if (errors.form) toastFailed("Could not send", errors.form);
  else toastFailed("A few answers need attention", "Fix the highlighted answers, then try again.");
  goToField(form, PROBLEM_FIELDS.find(([key]) => errors[key])?.[1]);
}

type Values = ContactInput & {
  businessName: string;
  website: string;
  message: string;
  currency: string;
  budget: string;
  neededBy: string;
};

/* A business asks a creator for a package of theirs or, with `pack` null,
   for something else, which then has a budget in place of a price. It
   works as the package form does (../../packages/package-form.tsx). */
export function RequestForm({
  cardId,
  creatorName,
  pack,
  about,
}: {
  cardId: string;
  creatorName: string;
  /** The package as it was read: the send is refused if it has moved on. */
  pack: { id: string; revision: number } | null;
  /** What the business said about itself last time, or its account's email. */
  about: Omit<Values, "message" | "currency" | "budget" | "neededBy">;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Values>({
    ...about,
    message: "",
    currency: DEFAULT_CURRENCY,
    budget: "",
    neededBy: "",
  });
  // True from a good send until the request has replaced this page, and not
  // kept after that: see the package form.
  const [leaving, startLeaving] = useTransition();

  const send = useMutation({
    mutationFn: (data: FormData) => orSignedOut(sendRequestAction(data)),
    onSuccess: (result) => {
      if (isSignedOut(result)) toastSignedOut(newRequestHref(cardId, pack?.id));
      else if (!result.ok) showProblems(formRef.current, result.errors);
      else {
        toast.success(REQUEST_FORM.sent.title, { id: TOAST_ID, description: REQUEST_FORM.sent.body(creatorName) });
        startLeaving(() => {
          // Another request to this creator says who is asking, and no more.
          setValues((previous) => ({ ...previous, message: "", budget: "", neededBy: "" }));
          // In place of the form: going back to it would only say that a
          // request is waiting.
          router.replace(requestHref(result.id));
        });
      }
    },
    onError: () => toastUnreachable("Could not send"),
  });
  const busy = send.isPending || leaving;
  const { errors, answer, reset } = useFormErrors<RequestField>(
    send.data && "errors" in send.data ? send.data.errors : null,
  );
  const set = (key: Exclude<keyof Values, keyof ContactInput>) => (value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    answer(key);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    reset();
    send.mutate(new FormData(event.currentTarget));
  };

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex w-full min-w-0 flex-col gap-6">
      <input type="hidden" name="cardId" value={cardId} />
      {pack && (
        <>
          <input type="hidden" name="packageId" value={pack.id} />
          <input type="hidden" name="revision" value={pack.revision} />
        </>
      )}
      <Section title={REQUEST_FORM.yours}>
        <div className="grid items-start gap-x-5 gap-y-6 sm:grid-cols-2">
          <TextField
            id="businessName"
            label={REQUEST_FORM.business}
            required
            value={values.businessName}
            onChange={set("businessName")}
            error={errors.businessName}
            maxLength={BUSINESS_NAME_MAX}
            autoComplete="organization"
          />
          <TextField
            id="website"
            label={REQUEST_FORM.website}
            inputMode="url"
            autoComplete="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder={REQUEST_FORM.websiteExample}
            value={values.website}
            onChange={set("website")}
            error={errors.website}
          />
        </div>
        <LongField
          id="message"
          label={REQUEST_FORM.message}
          required
          placeholder={REQUEST_FORM.messageExample}
          value={values.message}
          onChange={set("message")}
          error={errors.message}
          max={REQUEST_MESSAGE_MAX}
        />
        <div className="grid items-start gap-x-5 gap-y-6 sm:grid-cols-2">
          {!pack && (
            <MoneyField
              id="budget"
              label={REQUEST_FORM.budget}
              hint={REQUEST_FORM.budgetHint}
              value={values.budget}
              onChange={set("budget")}
              currency={values.currency}
              onCurrencyChange={set("currency")}
              error={errors.budget ?? errors.currency}
            />
          )}
          <TextField
            id="neededBy"
            label={REQUEST_FORM.neededBy}
            type="date"
            value={values.neededBy}
            onChange={set("neededBy")}
            error={errors.neededBy}
          />
        </div>
      </Section>
      <Section title={REQUEST_FORM.reach(creatorName)} description={REQUEST_FORM.reachNote(creatorName)} required>
        <ContactFields
          value={values}
          onChange={(change) => {
            setValues((previous) => ({ ...previous, ...change }));
            // Either of the two answers "at least one".
            answer(...(Object.keys(change) as RequestField[]), "contact");
          }}
          errors={errors}
        />
        <p className="border-t border-border pt-5 text-pretty text-sm leading-[1.5] text-muted-foreground">
          {REQUEST_FORM.team}
        </p>
      </Section>
      <FormError>{errors.form}</FormError>
      <ActionBar
        submit={REQUEST_FORM.submit}
        icon={<PaperPlaneTiltIcon data-icon="inline-end" weight="bold" />}
        cancelHref={creatorPackagesHref(cardId)}
        busy={busy}
        status={REQUEST_FORM.sending}
        resting={REQUEST_FORM.resting(creatorName)}
      />
    </form>
  );
}
