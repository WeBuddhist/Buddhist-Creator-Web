"use client";

import { CheckIcon } from "@phosphor-icons/react";
import { RequiredMark, errorText, field, readOnlyField } from "@/components/form/fields";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Option } from "@/lib/registration-2027";
import { cn } from "@/lib/utils";

/* A question answered by picking from a short list, drawn as chips: one of
   them (radio) or any number (checkbox). The native inputs carry the state
   and the keyboard behaviour, hidden under their labels; a chosen chip
   fills with brand cyan and gains a tick, so the choice does not rest on
   colour alone. "Other" opens a text field under the chips. */
export function ChipGroup({
  type,
  name,
  legend,
  hint,
  required,
  options,
  selected,
  onChange,
  other,
  onOtherChange,
  otherLabel,
  error,
  disabled,
}: {
  type: "radio" | "checkbox";
  name: string;
  legend: string;
  hint?: string;
  required?: boolean;
  options: readonly Option[];
  selected: string[];
  onChange: (values: string[]) => void;
  other?: string;
  onOtherChange?: (value: string) => void;
  otherLabel?: string;
  error?: string;
  /** Read-only: the answer shows, and nothing can be pressed. */
  disabled?: boolean;
}) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  const otherId = `${name}Other`;
  // The hint says how to answer, which a read-only question does not need.
  const shownHint = disabled ? undefined : hint;
  const toggle = (value: string, checked: boolean) => {
    if (type === "radio") onChange([value]);
    else onChange(checked ? [...selected, value] : selected.filter((v) => v !== value));
  };
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-3"
      aria-required={required || undefined}
      aria-invalid={!!error || undefined}
      aria-describedby={[shownHint && hintId, error && errorId].filter(Boolean).join(" ") || undefined}
      disabled={disabled}
    >
      {/* A legend sits outside the fieldset's flex flow, so the gap above
          never reaches it: the space below it is its own margin. */}
      <legend className={cn("text-sm font-medium leading-[1.3]", shownHint ? "mb-2" : "mb-3")}>
        {legend}
        {required && (
          <>
            <RequiredMark />
            <span className="sr-only">(required)</span>
          </>
        )}
      </legend>
      {shownHint && (
        <p id={hintId} className="text-sm text-muted-foreground">
          {shownHint}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const checked = selected.includes(option.value);
          return (
            <label
              key={option.value}
              className={cn(
                // Radius 1.25rem: a full pill on one line, still a soft
                // corner when a long label wraps to two on a phone.
                "inline-flex min-h-10 max-w-full select-none items-center gap-1.5 rounded-[1.25rem] border px-3.5 py-2 text-sm leading-[1.3] font-medium",
                "transition-[background-color,border-color,color] duration-150 ease-hover",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                checked ? "border-brand-cyan bg-brand-cyan text-white" : "border-input bg-card text-foreground",
                // Read-only, the choices not made step back so the answer
                // is what is read; the tick still marks it without colour.
                disabled ? !checked && "border-border text-muted-foreground/70" : "cursor-pointer",
                !disabled && !checked && "hover:border-ink/40",
              )}
            >
              <input
                type={type}
                name={name}
                value={option.value}
                checked={checked}
                onChange={(event) => toggle(option.value, event.target.checked)}
                className="sr-only"
              />
              {checked && <CheckIcon aria-hidden weight="bold" className="size-3.5 shrink-0" />}
              {option.label}
            </label>
          );
        })}
      </div>
      {onOtherChange && selected.includes("other") && (
        <div className="flex max-w-md flex-col gap-2">
          <Label htmlFor={otherId}>{otherLabel ?? "Please specify"}</Label>
          <Input
            id={otherId}
            name={otherId}
            value={other ?? ""}
            onChange={(event) => onOtherChange(event.target.value)}
            maxLength={120}
            readOnly={disabled}
            className={cn(field, disabled && readOnlyField)}
          />
        </div>
      )}
      {error && (
        <p id={errorId} className={errorText}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
