"use client";

import type { ReactNode } from "react";
import { RequiredMark, TextField, errorText, field } from "@/components/form/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { COLLAB, type FieldErrors } from "@/lib/collab";
import { cn } from "@/lib/utils";

/* The fields the collaboration forms share, beside the site's own
   (components/form/fields.tsx). Each is controlled, names its input after
   its id, and says what is wrong in words under the field. */

function FieldLabel({ htmlFor, required, children }: { htmlFor: string; required?: boolean; children: ReactNode }) {
  return (
    <Label htmlFor={htmlFor}>
      {children}
      {required && (
        <>
          <RequiredMark />
          <span className="sr-only">(required)</span>
        </>
      )}
    </Label>
  );
}

const describedBy = (id: string, hint: unknown, error: unknown) =>
  [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;

/** Several lines of text, with how much of the room is used. */
export function LongField({
  id,
  label,
  hint,
  required,
  error,
  value,
  onChange,
  max,
  placeholder,
}: {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  max: number;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <Textarea
        id={id}
        name={id}
        rows={4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={max}
        placeholder={placeholder}
        aria-invalid={!!error}
        aria-describedby={describedBy(id, true, error)}
        className="min-h-28 resize-none px-3.5 py-2.5 leading-[1.5]"
      />
      <p id={`${id}-hint`} className="text-sm text-muted-foreground">
        {hint && `${hint} `}
        <span className="tabular-nums">{value.length}</span> of {max} characters.
      </p>
      {error && (
        <p id={`${id}-error`} className={errorText}>
          {error}
        </p>
      )}
    </div>
  );
}

/** A whole number of US dollars. */
export function MoneyField({
  id,
  label,
  hint,
  required,
  error,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint?: string;
  required?: boolean;
  error?: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <div className="relative">
        <span aria-hidden className="pointer-events-none absolute inset-y-0 start-3.5 flex items-center text-base text-muted-foreground md:text-sm">
          $
        </span>
        <Input
          id={id}
          name={id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          inputMode="numeric"
          autoComplete="off"
          maxLength={12}
          aria-invalid={!!error}
          aria-describedby={describedBy(id, hint, error)}
          className={cn(field, "ps-7 tabular-nums")}
        />
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className={errorText}>
          {error}
        </p>
      )}
    </div>
  );
}

/** What was wrong with the form as a whole. The toast that says it first
    goes away; this stays until the form is sent again. */
export function FormError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className={cn(errorText, "text-pretty text-base leading-[1.5]")}>
      {children}
    </p>
  );
}

export type ContactInput = { email: string; phone: string; whatsapp: boolean };

/** How one side can be reached: an email, a phone, and whether that phone
    is on WhatsApp. One of the first two is enough. */
export function ContactFields({
  value,
  onChange,
  errors,
}: {
  value: ContactInput;
  onChange: (change: Partial<ContactInput>) => void;
  errors: FieldErrors<"email" | "phone" | "contact">;
}) {
  const hasPhone = value.phone.trim() !== "";
  return (
    <div className="flex flex-col gap-5">
      <TextField
        id="email"
        label={COLLAB.contact.email}
        // Text, not type="email": the server's check says what is wrong in
        // our words, where the browser's own would stop the form first.
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        value={value.email}
        onChange={(email) => onChange({ email })}
        error={errors.email ?? errors.contact}
        maxLength={254}
      />
      <TextField
        id="phone"
        label={COLLAB.contact.phone}
        hint={COLLAB.contact.phoneHint}
        type="tel"
        autoComplete="tel"
        value={value.phone}
        onChange={(phone) => onChange({ phone })}
        error={errors.phone}
        placeholder="+91 98765 43210"
        maxLength={32}
      />
      <div className="flex items-center justify-between gap-5">
        <div className="min-w-0">
          <Label htmlFor="whatsapp" className={cn("leading-[1.4]", hasPhone && "cursor-pointer")}>
            {COLLAB.contact.whatsapp}
          </Label>
          {!hasPhone && (
            <p id="whatsapp-hint" className="mt-1 text-sm leading-[1.5] text-muted-foreground">
              {COLLAB.contact.whatsappWaits}
            </p>
          )}
        </div>
        <Switch
          id="whatsapp"
          name="whatsapp"
          checked={hasPhone && value.whatsapp}
          onCheckedChange={(whatsapp) => onChange({ whatsapp })}
          disabled={!hasPhone}
          aria-describedby={hasPhone ? undefined : "whatsapp-hint"}
        />
      </div>
    </div>
  );
}
