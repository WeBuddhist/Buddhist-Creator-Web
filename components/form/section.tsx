import type { ReactNode } from "react";
import { framedCard, framedCardInner } from "@/components/convention/section-heading";
import { RequiredMark } from "@/components/form/fields";
import { cn } from "@/lib/utils";

const sectionTitle = "font-display text-2xl leading-[1.15] text-foreground";

/** One card of the form, under its title, in the double border. */
export function Section({
  title,
  description,
  required,
  children,
}: {
  title: string;
  description?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <section className={framedCard} aria-label={title}>
      <div className={cn(framedCardInner, "flex flex-col gap-6 px-5 py-6 sm:px-6 sm:py-7")}>
        <div>
          <h2 className={sectionTitle}>
            {title}
            {required && (
              <>
                <RequiredMark />
                <span className="sr-only">(required)</span>
              </>
            )}
          </h2>
          {description && (
            <p className="mt-2 max-w-[62ch] text-pretty text-sm leading-[1.5] text-muted-foreground">{description}</p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
