"use client";

import * as React from "react";
import NextLink from "next/link";
import { usePathname } from "next/navigation";
import { NavigationMenu } from "@base-ui/react/navigation-menu";
import { ArrowUpRightIcon, CaretDownIcon } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/navigation";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

const pill = cn(
  "relative inline-flex h-10 select-none items-center gap-1 rounded-full px-3.5 text-sm font-medium whitespace-nowrap",
  // Between md and lg the bar holds every item only with less room round each.
  "md:max-lg:px-2.5",
  // Hover is seen tens of times a day: a near-imperceptible color change only.
  "text-(--header-fg-muted) transition-[color,background-color,transform] duration-150 ease-hover",
  "hover:bg-(--header-hover) hover:text-(--header-fg) data-popup-open:bg-(--header-hover) data-popup-open:text-(--header-fg)",
  // Press feedback: the interface heard the tap.
  "active:scale-[0.97]",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--header-ring)",
);

// The current section sits on a soft pill at full text strength. The pill is
// a shape cue, so the state never rests on color alone; aria-current carries
// it to assistive tech.
const current = "bg-(--header-hover) text-(--header-fg)";


export function NavLinks() {
  const pathname = usePathname();
  const [value, setValue] = React.useState<NavigationMenu.Root.Value>(null);

  // Close the open submenu once navigation lands on the new route. Derived
  // during render rather than in an effect, so there is no extra render pass.
  const [lastPathname, setLastPathname] = React.useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setValue(null);
  }

  return (
    <NavigationMenu.Root
      aria-label="Primary"
      value={value}
      onValueChange={setValue}
    >
      <NavigationMenu.List className="flex items-center gap-1">
        {/* The featured item is the header's gold button, not a link here. */}
        {NAV_ITEMS.filter((item) => !item.featured).map((item) => {
          const active = isActive(pathname, item.href);

          if (!item.children) {
            return (
              <NavigationMenu.Item key={item.href}>
                <NavigationMenu.Link
                  render={<NextLink href={item.href} />}
                  aria-current={active ? "page" : undefined}
                  className={cn(pill, active && current)}
                >
                  {item.label}
                </NavigationMenu.Link>
              </NavigationMenu.Item>
            );
          }

          return (
            <NavigationMenu.Item key={item.href}>
              <NavigationMenu.Trigger
                className={cn(pill, "pe-2.5 md:max-lg:pe-1.5", active && current)}
              >
                {item.label}
                <NavigationMenu.Icon className="transition-transform duration-150 ease-hover data-popup-open:rotate-180">
                  <CaretDownIcon className="size-4" weight="bold" />
                </NavigationMenu.Icon>
              </NavigationMenu.Trigger>

              <NavigationMenu.Content className="w-72 p-1.5">
                <ul className="flex flex-col">
                  {item.children.map((child) => (
                    <li key={child.href}>
                      <NavigationMenu.Link
                        render={
                          child.external ? (
                            <a
                              href={child.href}
                              target="_blank"
                              rel="noopener noreferrer"
                            />
                          ) : (
                            <NextLink href={child.href} />
                          )
                        }
                        aria-current={
                          !child.external && isActive(pathname, child.href)
                            ? "page"
                            : undefined
                        }
                        className={cn(
                          "flex flex-col gap-0.5 rounded-xl px-3 py-2.5 text-sm",
                          "transition-[background-color] duration-150 ease-hover hover:bg-muted",
                          "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                        )}
                      >
                        <span className="flex items-center justify-between gap-2 font-medium text-foreground">
                          {child.label}
                          {child.external && (
                            <>
                              <ArrowUpRightIcon
                                aria-hidden
                                className="size-3.5 shrink-0 text-muted-foreground"
                                weight="bold"
                              />
                              <span className="sr-only">(opens in new tab)</span>
                            </>
                          )}
                        </span>
                        {child.description && (
                          <span className="text-pretty text-[0.8125rem] leading-[1.4] text-muted-foreground">
                            {child.description}
                          </span>
                        )}
                      </NavigationMenu.Link>
                    </li>
                  ))}
                </ul>
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          );
        })}
      </NavigationMenu.List>

      <NavigationMenu.Portal>
        <NavigationMenu.Positioner
          sideOffset={8}
          collisionPadding={16}
          className="z-50 h-(--positioner-height) w-(--positioner-width) max-w-(--available-width)"
        >
          {/* Dropdown recipe: scales out of its trigger, 200ms ease-out,
              never from scale(0). Reduced motion keeps the fade only. */}
          <NavigationMenu.Popup
            className={cn(
              "relative h-(--popup-height) w-(--popup-width) origin-(--transform-origin)",
              // Outer radius 12px = inner 8px + 4px padding (concentric with the links).
              "rounded-2xl border border-border bg-popover text-popover-foreground outline-none shadow-[0_1px_2px_rgb(18_34_42/0.06),0_12px_32px_-12px_rgb(18_34_42/0.25)]",
              "transition-[opacity,scale,width,height] duration-200 ease-out",
              "data-starting-style:scale-95 data-starting-style:opacity-0",
              "data-ending-style:scale-95 data-ending-style:opacity-0 data-ending-style:duration-150",
              "motion-reduce:data-starting-style:scale-100 motion-reduce:data-ending-style:scale-100",
            )}
          >
            <NavigationMenu.Viewport className="relative size-full overflow-hidden" />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  );
}
