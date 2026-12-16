import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/*
 * Match POE's compact sizing, rounded corners and quiet shadows while keeping
 * Alerts' theme tokens and existing variant names. Tailwind 3's shadow-sm is
 * the same shadow as POE's Tailwind 4 shadow-xs. Explicit heights preserve the
 * compact overrides used by table and toolbar actions.
 */
const buttonVariants = cva(
  [
    "inline-flex shrink-0 select-none items-center justify-center gap-1.5 rounded-md text-center font-medium",
    "touch-manipulation transition-colors motion-reduce:transition-none",
    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
    "disabled:pointer-events-none disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-sm hover:bg-primary-hover data-[state=open]:bg-primary-hover",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive-hover focus-visible:outline-destructive data-[state=open]:bg-destructive-hover",
        outline:
          "border border-border-strong bg-card text-foreground shadow-sm hover:bg-muted data-[state=open]:bg-muted",
        secondary:
          "border border-border-strong bg-card text-foreground shadow-sm hover:bg-muted data-[state=open]:bg-muted",
        /** Theme-colored file actions, shared by downloads and export menus. */
        export:
          "border border-primary/25 bg-primary/[0.06] text-primary shadow-sm hover:border-primary-hover hover:bg-primary-hover hover:text-primary-foreground data-[state=open]:border-primary-hover data-[state=open]:bg-primary-hover data-[state=open]:text-primary-foreground",
        ghost:
          "text-foreground hover:bg-muted data-[state=open]:bg-muted",
        /** Quiet delete / remove — an icon or text action inside a row or panel.
         *  Hover darkens the ink too: #DC2626 on its own 10% tint is 4.1:1. */
        "ghost-destructive":
          "text-destructive hover:bg-destructive/10 hover:text-destructive-hover focus-visible:outline-destructive data-[state=open]:bg-destructive/10",
        /** Quiet actions on the crimson brand band, like POE's inverse buttons. */
        inverse:
          "text-white hover:bg-white/10 focus-visible:outline-white aria-expanded:bg-white/10 data-[state=open]:bg-white/10",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-3.5 text-sm [&_svg]:size-4",
        sm: "h-8 px-3 text-sm [&_svg]:size-4",
        lg: "h-11 px-5 text-base [&_svg]:size-5",
        /** Table-row actions (next step, inline approve). */
        xs: "h-6 gap-1 px-2 text-[11px] [&_svg]:size-3",
        icon: "h-9 w-9 [&_svg]:size-4",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }
