import { ClockIcon } from "@phosphor-icons/react/dist/ssr";
import { SOCIAL_ICON } from "@/components/creator-card/social-icons";
import { COLLAB, platformLabel } from "@/lib/collab";
import type { CardSocial } from "@/lib/creator-card";
import { cn } from "@/lib/utils";

/** Where a package is published and how long it takes, on one line. */
export function PackageFacts({
  platform,
  deliveryDays,
  className,
}: {
  platform: CardSocial;
  deliveryDays?: number | null;
  className?: string;
}) {
  const PlaceIcon = SOCIAL_ICON[platform];
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1 text-sm leading-[1.5] text-muted-foreground", className)}>
      <li className="inline-flex items-center gap-1.5">
        <PlaceIcon aria-hidden className="size-4 shrink-0" />
        {platformLabel(platform)}
      </li>
      {deliveryDays != null && (
        <li className="inline-flex items-center gap-1.5">
          <ClockIcon aria-hidden className="size-4 shrink-0" />
          {COLLAB.readyIn(deliveryDays)}
        </li>
      )}
    </ul>
  );
}
