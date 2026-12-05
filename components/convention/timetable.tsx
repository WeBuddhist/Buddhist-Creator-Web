"use client";

import { CalendarBlankIcon, CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { accentButton, card, cardInner, label } from "@/components/convention/section-heading";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { CONVENTION_2027, TIMETABLE } from "@/lib/convention-2027";

/* The programme timetable as a banner in the Canva design's colours: the
   title in gold on the brand cyan, and the banners' gold button. The day
   cards open inside the banner, one per day: four across on a desktop,
   two on a tablet, one under another on a phone, and always at full
   height, so the page scrolls rather than the timetable. The closed panel
   stays in the HTML, hidden until found, so search engines read it. */
export function Timetable({ className }: { className?: string }) {
  const { eyebrow, title, description, showLabel, hideLabel, days } = TIMETABLE;

  return (
    <Collapsible
      render={<section aria-labelledby="timetable-title" />}
      className={cn("rounded-3xl bg-brand-cyan text-white", className)}
    >
      <div className="grid gap-8 px-6 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10 lg:px-12 lg:py-14">
        <div>
          <p className={cn(label, "flex items-center gap-2 text-gold-soft")}>
            <CalendarBlankIcon aria-hidden weight="bold" className="size-4" />
            {eyebrow}
          </p>
          <h2
            id="timetable-title"
            className="mt-4 text-balance font-display text-4xl leading-[1.06] text-saffron sm:text-5xl lg:text-6xl"
          >
            {title}
          </h2>
          <p className="mt-5 max-w-[46ch] text-pretty text-lg leading-[1.5] text-white sm:text-xl">
            {description}
          </p>
          <p className="mt-2 text-base text-white/85">
            <time dateTime={CONVENTION_2027.dates.start}>{CONVENTION_2027.dates.label}</time>
            <span aria-hidden className="mx-2 opacity-60">
              ·
            </span>
            {CONVENTION_2027.location}
          </p>
        </div>

        <CollapsibleTrigger
          render={<Button size="pill" className={cn(accentButton, "w-full sm:w-auto sm:justify-self-start")} />}
        >
          <span className="group-data-panel-open/button:hidden">{showLabel}</span>
          <span className="hidden group-data-panel-open/button:inline">{hideLabel}</span>
          <CaretDownIcon
            aria-hidden
            data-icon="inline-end"
            weight="bold"
            className="transition-transform duration-200 ease-out group-data-panel-open/button:rotate-180 motion-reduce:transition-none"
          />
        </CollapsibleTrigger>
      </div>

      <CollapsibleContent hiddenUntilFound className="px-4 pb-4 sm:px-6 sm:pb-6 lg:px-8 lg:pb-8">
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {days.map((day) => (
            <li key={day.date.value} className={card}>
              <section
                aria-labelledby={`timetable-${day.date.value}`}
                className={cn(cardInner, "h-full overflow-hidden border-transparent")}
              >
                {/* The day on the deep cyan, darker than the banner, over a
                    gold rule, as the design has it. */}
                <header className="border-b-[3px] border-saffron bg-sky-deep px-5 py-5 text-white">
                  <p className={cn(label, "text-gold-soft")}>{day.label}</p>
                  <h3
                    id={`timetable-${day.date.value}`}
                    className="mt-1.5 font-display text-[1.75rem] leading-[1.12]"
                  >
                    {day.title}
                  </h3>
                  <p className="mt-1 text-[0.9375rem] text-white/85">
                    <time dateTime={day.date.value}>{day.date.label}</time>
                  </p>
                </header>

                <ol className="py-3">
                  {day.items.map(({ time, title, highlight, quiet }) => (
                    <li
                      key={`${time} ${title}`}
                      className={cn(
                        "relative grid grid-cols-[4.75rem_minmax(0,1fr)] gap-x-3 px-5 py-3",
                        /* The gold bar at the card's edge marks a main
                           session, as in the design. */
                        highlight && "before:absolute before:inset-y-1.5 before:start-0 before:w-1 before:bg-saffron",
                      )}
                    >
                      <p className="whitespace-nowrap pt-0.5 text-[0.9375rem] font-medium tabular-nums text-brand-cyan">
                        {time}
                      </p>
                      <p
                        className={cn(
                          "text-pretty text-base leading-[1.4]",
                          quiet ? "text-muted-foreground" : "font-semibold text-foreground",
                        )}
                      >
                        {title}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>
            </li>
          ))}
        </ol>
      </CollapsibleContent>
    </Collapsible>
  );
}
