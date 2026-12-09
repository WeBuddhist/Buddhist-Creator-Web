"use client";

import { useEffect, useRef, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CircleNotchIcon } from "@phosphor-icons/react";
import { CREATORS_DIRECTORY, DIRECTORY_MORE, creatorsHref, type CreatorsView } from "@/lib/creators";

/* More cards as the directory's foot comes into view: twelve more on a
   phone, where they stand two to a row, twenty from lg. The count lives in
   the URL like the rest of the view, so the next cards come from the page
   itself (replacing the history entry, so Back leaves the directory rather
   than stepping back through every load), and a reload or a return to the
   page brings the same cards back. The page keeps its place.

   The foot is watched from a screen-height ahead, so the next cards are
   usually in before they are reached. Once they are, the foot is watched
   again and, still in reach on a tall screen, asks for more at once.
   Neither the foot nor the site's footer is ever the browser's scroll
   anchor, so cards that arrive while the foot or the footer is all that
   is in view push them down and come into view, rather than the page
   holding the foot still (which would read as reached again, and load
   every card in turn). Nothing is watched behind the screen: someone who
   jumps to the footer (End, or the scrollbar) is there to use it, and
   gets more cards on scrolling back up to them. Without scripts the plain
   link to the next view does the same job. */

/** Tailwind's lg, where the grid is four to a row. */
const WIDE = "(min-width: 64rem)";

export function MoreOnScroll({ view }: { view: CreatorsView }) {
  const router = useRouter();
  const foot = useRef<HTMLDivElement>(null);
  const [loading, startTransition] = useTransition();
  // The next views as strings, so the foot is watched afresh only when the cards change.
  const narrow = creatorsHref({ ...view, count: view.count + DIRECTORY_MORE.narrow }, false);
  const wide = creatorsHref({ ...view, count: view.count + DIRECTORY_MORE.wide }, false);

  useEffect(() => {
    const element = foot.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        const next = window.matchMedia(WIDE).matches ? wide : narrow;
        startTransition(() => {
          router.replace(next, { scroll: false });
        });
      },
      { rootMargin: "0px 0px 100% 0px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [router, narrow, wide]);

  return (
    <div ref={foot} className="mt-10 flex min-h-11 items-center justify-center [overflow-anchor:none]">
      <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
        {loading && (
          <>
            <CircleNotchIcon aria-hidden weight="bold" className="size-4 animate-spin motion-reduce:animate-none" />
            {CREATORS_DIRECTORY.loading}
          </>
        )}
      </p>
      <noscript>
        <Link
          href={wide}
          className="inline-flex h-11 items-center rounded-full border border-ink/25 px-5 text-[0.9375rem] font-medium text-foreground"
        >
          {CREATORS_DIRECTORY.more}
        </Link>
      </noscript>
    </div>
  );
}
