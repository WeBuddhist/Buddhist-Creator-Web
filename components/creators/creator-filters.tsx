"use client";

import { startTransition, useId, useMemo, useOptimistic, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Combobox } from "@base-ui/react/combobox";
import { Select } from "@base-ui/react/select";
import {
  CalendarDotsIcon,
  CaretDownIcon,
  ChartLineUpIcon,
  CheckIcon,
  MagnifyingGlassIcon,
  RocketLaunchIcon,
  SparkleIcon,
  UsersThreeIcon,
  XIcon,
  type Icon,
} from "@phosphor-icons/react";
import { SOCIAL_ICON } from "@/components/creator-card/social-icons";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { COUNTED_SOCIALS } from "@/lib/creator-card";
import { TIERS, TIER_LOOK, type Tier } from "@/lib/creator-tiers";
import {
  ALL_CREATORS,
  CREATORS_DIRECTORY,
  CREATORS_PATH,
  CREATOR_SORTS,
  DIRECTORY_FIRST,
  SEARCH_MAX,
  creatorsHref,
  isNarrowed,
  sameCreatorsView,
  type CreatorSort,
  type CreatorsView,
} from "@/lib/creators";
import { cn } from "@/lib/utils";

/* The field's look, shared with the homepage suggestion box. */
const well = cn(
  "rounded-xl border-input bg-card text-foreground placeholder:text-muted-foreground",
  "transition-[border-color,box-shadow] duration-150 ease-hover",
  "focus-visible:border-brand-cyan focus-visible:ring-3 focus-visible:ring-brand-cyan/20",
);

const ring = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/* A dropdown's button: the filter's name small above what it is set to,
   the same height and corners as the search box beside it. A filter that
   narrows the list wears a cyan edge, so what is in force shows at a
   glance; an open one takes the search box's focus glow. */
const trigger = (active: boolean) =>
  cn(
    "group flex h-12 w-full min-w-0 cursor-default items-center gap-2 rounded-xl border bg-card ps-3.5 pe-3 text-start text-foreground select-none sm:w-auto sm:min-w-36",
    "transition-[border-color,background-color,box-shadow] duration-150 ease-hover hover:border-ink/30",
    "data-popup-open:border-brand-cyan data-popup-open:ring-3 data-popup-open:ring-brand-cyan/20",
    ring,
    active ? "border-brand-cyan/70 bg-brand-cyan/[0.06]" : "border-input",
  );

/* The dropdowns' surface: the account and export menus' own
   (components/admin/export-menu.tsx), so the site's popups read as one
   family. Outer radius 12px = the items' 8px + 4px of padding. */
const surface = cn(
  "origin-(--transform-origin) rounded-xl border border-transparent bg-popover text-popover-foreground outline-none",
  "shadow-[0_0_0_1px_--alpha(var(--color-black)/6%),0_1px_2px_-1px_--alpha(var(--color-black)/6%),0_8px_24px_-8px_--alpha(var(--color-black)/12%)]",
  "transition-[opacity,scale] duration-200 ease-out",
  "data-starting-style:scale-95 data-starting-style:opacity-0",
  "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-150",
  "motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
);

/* A row of a dropdown. Hover and arrow keys highlight it with the muted
   fill; the chosen one is set bold with a tick at its end. */
const item = cn(
  "flex min-h-10 cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-foreground select-none",
  "transition-[background-color] duration-150 ease-hover data-highlighted:bg-muted data-selected:font-semibold",
  ring,
);

/* Each order's mark, so the list reads at a glance. */
const SORT_ICON: Record<CreatorSort, Icon> = {
  week: CalendarDotsIcon,
  followed: UsersThreeIcon,
  rising: RocketLaunchIcon,
  gainers: ChartLineUpIcon,
  newest: SparkleIcon,
};

/** A tier's metal, as a small coin. */
function TierCoin({ tier }: { tier: Tier }) {
  const look = TIER_LOOK[tier];
  return (
    <span
      aria-hidden
      className="size-3.5 shrink-0 rounded-full"
      style={{
        background: `linear-gradient(145deg, ${look.light}, ${look.mid} 60%, ${look.deep})`,
        boxShadow: `inset 0 0 0 1px ${look.deep}`,
      }}
    />
  );
}

/** One choice in a dropdown: what it is set to, how it reads, a mark
    before it and a count after it. */
type Option<V> = { value: V; label: string; icon?: ReactNode; count?: number };

/** The tick at the end of the chosen row, in a slot of its own so the
    counts line up whether or not a row is chosen. */
function Tick({ children }: { children: ReactNode }) {
  return <span className="flex size-4 shrink-0 items-center justify-center text-brand-cyan">{children}</span>;
}

/** What a trigger shows: the filter's name, and the choice beneath it. */
function TriggerFace({ label, option }: { label: string; option: Option<unknown> | undefined }) {
  return (
    <>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        {/* The dropdown is named by its label element; this is the same
            word, for the eye. */}
        <span aria-hidden className="text-[0.6875rem] leading-none font-medium text-muted-foreground">
          {label}
        </span>
        <span className="flex min-w-0 items-center gap-1.5 text-sm leading-tight font-semibold">
          {option?.icon}
          <span className="truncate">{option?.label}</span>
        </span>
      </span>
      <CaretDownIcon
        aria-hidden
        weight="bold"
        className="size-3.5 shrink-0 text-muted-foreground transition-[rotate] duration-150 ease-out group-data-popup-open:rotate-180 motion-reduce:transition-none"
      />
    </>
  );
}

/* A short list as a dropdown: the order, the tier, the channel. */
function FilterSelect<V extends string | null>({
  label,
  value,
  options,
  active,
  onChange,
}: {
  label: string;
  value: V;
  options: Option<V>[];
  /** Whether this filter narrows the list. */
  active: boolean;
  onChange: (value: V) => void;
}) {
  const chosen = options.find((option) => option.value === value);
  return (
    <Select.Root items={options} value={value} onValueChange={(next) => onChange(next as V)}>
      <Select.Label className="sr-only">{label}</Select.Label>
      <Select.Trigger className={trigger(active)}>
        <TriggerFace label={label} option={chosen} />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          alignItemWithTrigger={false}
          side="bottom"
          align="start"
          sideOffset={8}
          collisionPadding={16}
          className="z-50 outline-none select-none"
        >
          <Select.Popup className={cn(surface, "min-w-(--anchor-width)")}>
            <Select.List className="max-h-(--available-height) scroll-py-1 overflow-y-auto overscroll-contain p-1">
              {options.map((option) => (
                <Select.Item key={option.value ?? ""} value={option.value} className={item}>
                  {option.icon ?? <span aria-hidden className="size-3.5 shrink-0" />}
                  <Select.ItemText className="min-w-0 flex-1 truncate">{option.label}</Select.ItemText>
                  <Tick>
                    <Select.ItemIndicator>
                      <CheckIcon aria-hidden weight="bold" className="size-4" />
                    </Select.ItemIndicator>
                  </Tick>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}

/* The countries as a dropdown with a search at its head, since there can
   be many: type a few letters and the list narrows to them. */
function CountryFilter({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string | null;
  options: Option<string | null>[];
  onChange: (value: string | null) => void;
}) {
  const chosen = options.find((option) => option.value === value);
  return (
    <Combobox.Root
      items={options}
      value={chosen ?? null}
      // Picking the chosen country again would clear it; it stays.
      onValueChange={(next: Option<string | null> | null) => next && onChange(next.value)}
      isItemEqualToValue={(a: Option<string | null>, b: Option<string | null>) => a.value === b.value}
      itemToStringLabel={(option: Option<string | null>) => option.label}
      autoHighlight
    >
      <Combobox.Label className="sr-only">{label}</Combobox.Label>
      <Combobox.Trigger className={trigger(value !== null)}>
        <TriggerFace label={label} option={chosen} />
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner side="bottom" align="start" sideOffset={8} collisionPadding={16} className="z-50">
          <Combobox.Popup aria-label={label} className={cn(surface, "w-72 max-w-(--available-width)")}>
            <div className="relative p-1 pb-0">
              <MagnifyingGlassIcon
                aria-hidden
                className="pointer-events-none absolute inset-s-4 top-1/2 size-4 -translate-y-[calc(50%-2px)] text-muted-foreground"
              />
              <Combobox.Input
                placeholder="Find a country"
                className={cn(
                  "h-10 w-full rounded-lg border border-input bg-card ps-9 pe-3 text-base text-foreground outline-none sm:text-sm",
                  "placeholder:text-muted-foreground focus-visible:border-brand-cyan",
                )}
              />
            </div>
            <Combobox.Empty>
              <p className="px-3.5 pt-4 pb-3 text-sm text-muted-foreground">No creators from a country by that name.</p>
            </Combobox.Empty>
            <Combobox.List className="max-h-[min(20rem,calc(var(--available-height)-3.5rem))] scroll-py-1 overflow-y-auto overscroll-contain p-1 empty:p-0">
              {(option: Option<string | null>) => (
                <Combobox.Item key={option.value ?? ""} value={option} className={item}>
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {/* The bare number is enough to see; a screen reader
                      hears what it counts. */}
                  <span aria-hidden className="text-xs font-normal tabular-nums text-muted-foreground">
                    {option.count}
                  </span>
                  <span className="sr-only">
                    , {option.count} {option.count === 1 ? "creator" : "creators"}
                  </span>
                  <Tick>
                    <Combobox.ItemIndicator>
                      <CheckIcon aria-hidden weight="bold" className="size-4" />
                    </Combobox.ItemIndicator>
                  </Tick>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}

/* The creators directory's filters, and the cards beneath them: a name
   search beside four dropdowns, the order, the tier, the channel and the
   country. The view lives in the URL (lib/creators.ts) and the server
   deals the cards; this is the part that makes it feel immediate. A
   dropdown shows its new choice and the cards dim the moment something
   is picked or typed, and the page catches up when the navigation lands.
   The optimistic view is bound to the same transition as the navigation,
   so an interrupted one falls back on its own. Any change starts the
   list again from its first cards.

   Without scripts the search still works as a GET form, carrying the
   other filters along. */
export function CreatorFilters({
  view,
  total,
  matching,
  countries,
  children,
}: {
  /** The view the URL asks for, which the cards below were dealt for. */
  view: CreatorsView;
  /** How many creators there are, whatever the filters. */
  total: number;
  /** How many the filters leave. */
  matching: number;
  countries: { country: string; count: number }[];
  /** The cards, and the way to more of them. */
  children: ReactNode;
}) {
  const router = useRouter();
  const id = useId();
  const [shown, setShown] = useOptimistic(view);
  const pending = !sameCreatorsView(shown, view);

  /* The search box keeps what is typed, spaces and all; the URL keeps it
     trimmed. When the URL's search moves without a navigation of ours in
     flight (Back, or the "clear" link under an empty result), the box
     takes it. Derived during render, as the header does for its menu. */
  const [text, setText] = useState(view.q);
  const [urlQuery, setUrlQuery] = useState(view.q);
  if (view.q !== urlQuery) {
    setUrlQuery(view.q);
    if (!pending && view.q !== text.trim()) setText(view.q);
  }

  /** The view with `change` made, from its first cards again. */
  const changed = (change: Partial<CreatorsView>): CreatorsView => ({ ...shown, ...change, count: DIRECTORY_FIRST });

  const go = (next: CreatorsView, how: "push" | "replace" = "push") => {
    if (sameCreatorsView(next, shown)) return;
    startTransition(() => {
      setShown(next);
      // The filters stay where they are on screen; only the cards change.
      router[how](creatorsHref(next, false), { scroll: false });
    });
  };

  const search = (value: string) => {
    setText(value);
    // Typing rewrites one history entry rather than adding one a letter.
    go(changed({ q: value.replace(/\s+/g, " ").trim() }), "replace");
  };
  const clear = () => {
    setText("");
    go({ ...ALL_CREATORS, sort: shown.sort });
  };

  const all = CREATORS_DIRECTORY.all;
  const sorts: Option<CreatorSort>[] = CREATOR_SORTS.map(({ value, label }) => {
    const Mark = SORT_ICON[value];
    return { value, label, icon: <Mark aria-hidden weight="bold" className="size-3.5 shrink-0 text-brand-cyan" /> };
  });
  const tiers: Option<Tier | null>[] = [
    { value: null, label: all },
    ...TIERS.map(({ value, label }) => ({ value, label, icon: <TierCoin tier={value} /> })),
  ];
  const channels: Option<(typeof COUNTED_SOCIALS)[number]["value"] | null>[] = [
    { value: null, label: all },
    ...COUNTED_SOCIALS.map(({ value, label }) => {
      const Mark = SOCIAL_ICON[value];
      return { value, label, icon: <Mark aria-hidden weight="fill" className="size-3.5 shrink-0 text-foreground/70" /> };
    }),
  ];

  /* All of them together, then each country fullest first. A country the
     URL names that has no creators left still shows, so the choice is
     always in view. */
  const places = useMemo(() => {
    const list: Option<string | null>[] = [
      { value: null, label: CREATORS_DIRECTORY.allCountries, count: total },
      ...countries.map(({ country, count }) => ({ value: country, label: country, count })),
    ];
    if (shown.country && !countries.some(({ country }) => country === shown.country)) {
      list.push({ value: shown.country, label: shown.country, count: 0 });
    }
    return list;
  }, [countries, total, shown.country]);

  const narrowed = isNarrowed(shown);

  return (
    <div className="mt-10 lg:mt-12">
      <div className="flex flex-col gap-3 border-y border-border py-5 lg:flex-row lg:items-center">
        <form
          role="search"
          action={CREATORS_PATH}
          onSubmit={(event) => {
            event.preventDefault();
            search(text);
          }}
          className="lg:min-w-64 lg:flex-1"
        >
          <Label htmlFor={`${id}-search`} className="sr-only">
            {CREATORS_DIRECTORY.search}
          </Label>
          <div className="relative">
            <MagnifyingGlassIcon
              aria-hidden
              className="pointer-events-none absolute inset-s-3.5 top-1/2 size-4.5 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id={`${id}-search`}
              name="q"
              type="search"
              value={text}
              onChange={(event) => search(event.target.value)}
              maxLength={SEARCH_MAX}
              autoComplete="off"
              spellCheck={false}
              placeholder={`${CREATORS_DIRECTORY.search}…`}
              className={cn(well, "h-12 ps-10 pe-3.5")}
            />
          </div>
          {/* Carried along when the form is sent without scripts. */}
          {(["country", "tier", "channel", "sort"] as const).map(
            (key) =>
              shown[key] &&
              shown[key] !== ALL_CREATORS[key] && <input key={key} type="hidden" name={key} value={shown[key]} />,
          )}
        </form>

        {/* Two to a row on a phone; one row beside the search from lg. */}
        <div role="group" aria-label="Filters" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <FilterSelect
            label={CREATORS_DIRECTORY.sort}
            value={shown.sort}
            options={sorts}
            active={false}
            onChange={(sort) => go(changed({ sort }))}
          />
          <FilterSelect
            label={CREATORS_DIRECTORY.tier}
            value={shown.tier}
            options={tiers}
            active={shown.tier !== null}
            onChange={(tier) => go(changed({ tier }))}
          />
          <FilterSelect
            label={CREATORS_DIRECTORY.channel}
            value={shown.channel}
            options={channels}
            active={shown.channel !== null}
            onChange={(channel) => go(changed({ channel }))}
          />
          <CountryFilter
            label={CREATORS_DIRECTORY.country}
            value={shown.country}
            options={places}
            onChange={(country) => go(changed({ country }))}
          />
        </div>
      </div>

      {/* The count is announced as it changes; the clear button sits
          beside it once anything is narrowed. */}
      <div className="flex min-h-11 items-center justify-between gap-4 pt-5">
        <p aria-live="polite" className="text-sm text-muted-foreground">
          {narrowed ? (
            <>
              Showing <span className="font-semibold tabular-nums text-foreground">{matching}</span> of{" "}
              <span className="tabular-nums">{total}</span> creators
            </>
          ) : (
            <>
              <span className="font-semibold tabular-nums text-foreground">{total}</span>{" "}
              {total === 1 ? "creator" : "creators"}
              {countries.length > 1 && (
                <>
                  {" "}
                  from <span className="tabular-nums">{countries.length}</span> countries
                </>
              )}
            </>
          )}
        </p>
        {narrowed && (
          <button
            type="button"
            onClick={clear}
            className={cn(
              "inline-flex h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-brand-cyan underline decoration-current/35 underline-offset-[5px] transition-[text-decoration-color] duration-150 ease-hover hover:decoration-current",
              ring,
            )}
          >
            <XIcon aria-hidden weight="bold" className="size-3.5" />
            {CREATORS_DIRECTORY.clear}
          </button>
        )}
      </div>

      {/* The cards of the view that was asked for last, dimmed until the
          ones just asked for arrive. */}
      <div
        aria-busy={pending || undefined}
        className={cn("transition-opacity duration-150 ease-hover", pending && "opacity-50")}
      >
        {children}
      </div>
    </div>
  );
}
