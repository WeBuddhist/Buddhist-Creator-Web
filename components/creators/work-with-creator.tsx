import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import { label } from "@/components/convention/section-heading";
import { Button } from "@/components/ui/button";
import { COLLABORATE_PATH } from "@/lib/collab";
import { WORK_WITH_A_CREATOR } from "@/lib/creators";
import { cn } from "@/lib/utils";

/* A quiet sheet telling a business it can ask a creator for work, with the
   way to /collaborate, which has no place in the header. On the home page
   under the creators, and on the creators page above the directory. */
export function WorkWithCreator({ id, className }: { id: string; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-6 rounded-3xl bg-paper-deep px-6 py-8 sm:px-8 lg:flex-row lg:items-center lg:justify-between lg:gap-12 lg:px-12",
        className,
      )}
    >
      <div className="max-w-[60ch]">
        <p className={cn(label, "text-brand-cyan")}>{WORK_WITH_A_CREATOR.eyebrow}</p>
        <h3 id={id} className="mt-3 text-balance font-display text-2xl leading-[1.2] text-foreground sm:text-[1.75rem]">
          {WORK_WITH_A_CREATOR.title}
        </h3>
        <p className="mt-2 text-pretty text-base leading-[1.6] text-muted-foreground">
          {WORK_WITH_A_CREATOR.description}
        </p>
      </div>
      <Button
        size="pill"
        variant="outline"
        nativeButton={false}
        className="w-full shrink-0 sm:w-auto sm:self-start lg:self-center"
        render={<Link href={COLLABORATE_PATH} />}
      >
        {WORK_WITH_A_CREATOR.action}
        <ArrowRightIcon data-icon="inline-end" weight="bold" />
      </Button>
    </div>
  );
}
