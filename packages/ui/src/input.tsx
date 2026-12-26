import * as React from "react"

import { cn } from "./cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      // Browser autofill/password extensions inject attributes (autofill-information,
      // autofill-prediction) onto inputs before React hydrates, causing a spurious
      // attribute-mismatch warning. The DOM wins; ignore it on this element.
      suppressHydrationWarning
      className={cn(
        "h-8 pointer-coarse:h-11 w-full min-w-0 rounded-(--ui-radius-control) border border-(--control-border,var(--input)) bg-transparent px-2.5 py-1 text-base transition-colors outline-none file:inline-flex file:h-6 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-(length:--ui-focus-ring) focus-visible:ring-ring disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-(length:--ui-focus-ring) aria-invalid:ring-destructive/20 aria-invalid:focus-visible:ring-destructive md:text-sm dark:bg-input/30 dark:disabled:bg-input/80 dark:aria-invalid:border-destructive/50 dark:aria-invalid:ring-destructive/40 dark:aria-invalid:focus-visible:ring-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
