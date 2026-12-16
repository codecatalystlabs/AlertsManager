import * as React from "react"

import { cn } from "@/lib/utils"
import { CONTROL_CLASSES } from "@/components/ui/control"

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.ComponentProps<"textarea">
>(({ className, ...props }, ref) => {
  return (
    <textarea
      className={cn(CONTROL_CLASSES, "flex min-h-20 px-3 py-2", className)}
      ref={ref}
      {...props}
    />
  )
})
Textarea.displayName = "Textarea"

export { Textarea }
