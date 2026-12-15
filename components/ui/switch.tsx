"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

/* A setting that is on or off. Where it stands is told by the side the
   thumb is on as well as by the colour. The transparent borders are what a
   forced-colours theme paints. */
function Switch({ className, ...props }: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border border-transparent bg-input p-0.5 transition-colors duration-150 ease-out after:absolute after:-inset-2 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="block size-5.5 rounded-full border border-transparent bg-white shadow-sm transition-transform duration-150 ease-out data-checked:translate-x-5 motion-reduce:transition-none rtl:data-checked:-translate-x-5"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
