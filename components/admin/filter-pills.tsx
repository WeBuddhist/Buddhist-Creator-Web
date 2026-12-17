import Link from "next/link";
import { cn } from "@/lib/utils";

/* The row of filters over a dashboard list: one pill per state, each with
   how many it holds, the one on the page filled. */
export function FilterPills({
  label,
  items,
}: {
  label: string;
  items: readonly { href: string; label: string; count: number; current: boolean }[];
}) {
  return (
    <nav aria-label={label} className="mb-6 flex flex-wrap gap-2">
      {items.map(({ href, label: text, count, current }) => (
        <Link
          key={href}
          href={href}
          aria-current={current ? "page" : undefined}
          className={cn(
            "inline-flex h-9 select-none items-center gap-1.5 rounded-full border border-transparent bg-card px-3.5 text-sm font-medium text-foreground shadow-ring",
            "transition-[color,background-color] duration-150 ease-hover hover:bg-muted",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            current && "bg-brand-cyan text-white shadow-none hover:bg-brand-cyan",
          )}
        >
          {text}
          <span className={cn("text-xs tabular-nums", current ? "text-white/80" : "text-muted-foreground")}>{count}</span>
        </Link>
      ))}
    </nav>
  );
}

/** A list's address for one filter and page, with the plain ones left out. */
export function filterHref(path: string, filter: string, usual: string, page = 1) {
  const search = new URLSearchParams();
  if (filter !== usual) search.set("status", filter);
  if (page > 1) search.set("page", String(page));
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}
