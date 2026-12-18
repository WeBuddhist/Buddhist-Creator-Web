"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { FloppyDiskIcon, PaperPlaneTiltIcon } from "@phosphor-icons/react";
import { toast } from "sonner";
import { ActionBar } from "@/components/collab/action-bar";
import { TOAST_ID, isSignedOut, orSignedOut, toastFailed, toastSignedOut, toastUnreachable } from "@/components/collab/feedback";
import { FormError, LongField, MoneyField } from "@/components/collab/fields";
import { useFormErrors } from "@/components/collab/use-form-errors";
import { ChipGroup } from "@/components/form/chip-group";
import { TextField } from "@/components/form/fields";
import { goToField } from "@/components/form/form-helpers";
import { Section } from "@/components/form/section";
import {
  DEFAULT_CURRENCY,
  NEW_PACKAGE_PATH,
  PACKAGES_PATH,
  PACKAGE_DESCRIPTION_MAX,
  PACKAGE_FORM,
  PACKAGE_TITLE_MAX,
  packageHref,
  type FieldErrors,
  type PackageField,
} from "@/lib/collab";
import type { CollabPackage } from "@/lib/db/schema";
import type { Option } from "@/lib/registration-2027";
import { savePackageAction, type PackageSaveResult } from "./actions";

export type FormPackage = Pick<
  CollabPackage,
  "id" | "status" | "platform" | "title" | "description" | "currency" | "price" | "deliveryDays"
>;

/* Each answer that can be refused, in the order of the form. */
const PROBLEM_FIELDS: readonly (readonly [PackageField, string])[] = [
  ["platform", 'input[name="platform"]'],
  ["title", "#title"],
  ["description", "#description"],
  ["currency", "#currency"],
  ["price", "#price"],
  ["deliveryDays", "#deliveryDays"],
];

function showProblems(form: HTMLFormElement | null, errors: FieldErrors<PackageField>) {
  if (errors.form) toastFailed("Could not save", errors.form);
  else toastFailed("A few answers need attention", "Fix the highlighted answers, then try again.");
  goToField(form, PROBLEM_FIELDS.find(([key]) => errors[key])?.[1]);
}

function showSaved(outcome: Extract<PackageSaveResult, { ok: true }>["outcome"]) {
  if (outcome === "unchanged") {
    toast("No changes to save", { id: TOAST_ID, description: "Your package is as it was." });
    return;
  }
  toast.success(outcome === "created" ? "Package submitted for review" : "Changes saved", {
    id: TOAST_ID,
    description: outcome === "created" ? "Our team will read it." : "Our team will read it again.",
  });
}

/* The form a package is made and changed with. It works as the creator
   card's does (app/(site)/creator-card/card-form.tsx): the fields are
   controlled, it is sent from onSubmit by a React Query mutation, and the
   mutation's callbacks act on the answer. */
export function PackageForm({ pack, places }: { pack: FormPackage | null; places: readonly Option[] }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const start = () => ({
    // With one place on the card there is nothing to choose between.
    platform: pack?.platform && places.some(({ value }) => value === pack.platform)
      ? (pack.platform as string)
      : places.length === 1
        ? places[0].value
        : "",
    title: pack?.title ?? "",
    description: pack?.description ?? "",
    currency: pack?.currency ?? DEFAULT_CURRENCY,
    price: pack ? String(pack.price) : "",
    deliveryDays: pack?.deliveryDays ? String(pack.deliveryDays) : "",
  });
  const [values, setValues] = useState(start);
  // True from a good save until the list has replaced this page. Next keeps
  // a page that was left as it was, for when it is opened again, so what
  // is over by then must not be remembered here.
  const [leaving, startLeaving] = useTransition();

  const save = useMutation({
    mutationFn: (data: FormData) => orSignedOut(savePackageAction(data)),
    onSuccess: (result) => {
      if (isSignedOut(result)) toastSignedOut(pack ? packageHref(pack.id) : NEW_PACKAGE_PATH);
      else if (!result.ok) showProblems(formRef.current, result.errors);
      else {
        showSaved(result.outcome);
        startLeaving(() => {
          // The next new package starts from an empty form.
          if (!pack) setValues(start());
          router.push(PACKAGES_PATH);
        });
      }
    },
    onError: () => toastUnreachable("Could not save"),
  });
  const busy = save.isPending || leaving;
  const { errors, answer, reset } = useFormErrors<PackageField>(
    save.data && "errors" in save.data ? save.data.errors : null,
  );
  const set = (key: PackageField) => (value: string) => {
    setValues((previous) => ({ ...previous, [key]: value }));
    answer(key);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    reset();
    save.mutate(new FormData(event.currentTarget));
  };

  const saving = pack !== null && pack.status !== "rejected";
  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex w-full min-w-0 flex-col gap-6">
      {pack && <input type="hidden" name="id" value={pack.id} />}
      <Section title={PACKAGE_FORM.about}>
        <ChipGroup
          type="radio"
          name="platform"
          legend={PACKAGE_FORM.platform}
          hint={PACKAGE_FORM.platformHint}
          required
          options={places}
          selected={values.platform ? [values.platform] : []}
          onChange={([value]) => set("platform")(value ?? "")}
          error={errors.platform}
        />
        <TextField
          id="title"
          label={PACKAGE_FORM.title}
          hint={PACKAGE_FORM.titleHint}
          required
          placeholder={PACKAGE_FORM.titleExample}
          value={values.title}
          onChange={set("title")}
          error={errors.title}
          maxLength={PACKAGE_TITLE_MAX}
          autoComplete="off"
        />
        <LongField
          id="description"
          label={PACKAGE_FORM.description}
          required
          placeholder={PACKAGE_FORM.descriptionExample}
          value={values.description}
          onChange={set("description")}
          error={errors.description}
          max={PACKAGE_DESCRIPTION_MAX}
        />
        <div className="grid items-start gap-x-5 gap-y-6 sm:grid-cols-2">
          <MoneyField
            id="price"
            label={PACKAGE_FORM.price}
            hint={PACKAGE_FORM.priceHint}
            required
            value={values.price}
            onChange={set("price")}
            currency={values.currency}
            onCurrencyChange={set("currency")}
            error={errors.price ?? errors.currency}
          />
          <TextField
            id="deliveryDays"
            label={PACKAGE_FORM.days}
            hint={PACKAGE_FORM.daysHint}
            inputMode="numeric"
            autoComplete="off"
            maxLength={6}
            value={values.deliveryDays}
            onChange={set("deliveryDays")}
            error={errors.deliveryDays}
          />
        </div>
      </Section>
      <FormError>{errors.form}</FormError>
      <ActionBar
        submit={!pack ? PACKAGE_FORM.submit : saving ? PACKAGE_FORM.save : PACKAGE_FORM.resubmit}
        icon={
          saving ? (
            <FloppyDiskIcon data-icon="inline-end" weight="bold" />
          ) : (
            <PaperPlaneTiltIcon data-icon="inline-end" weight="bold" />
          )
        }
        cancelHref={PACKAGES_PATH}
        busy={busy}
        status={saving ? "Saving…" : "Submitting…"}
        resting={saving ? PACKAGE_FORM.goesToReview : PACKAGE_FORM.teamReads}
      />
    </form>
  );
}
