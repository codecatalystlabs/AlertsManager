import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

/*
 * One button, every state.
 *
 * - Radius matches the form fields (rounded-lg) so a button beside an input
 *   reads as the same family; xs drops to rounded-md to stay optically equal
 *   at 24px.
 * - Filled variants carry a 1px top highlight and a short, offset shadow —
 *   they sit ON the page. Outline buttons take the same shadow-sm the inputs
 *   use. Ghost and link stay flat.
 * - Hover steps the fill darker (tokens --*-hover), never more transparent.
 * - Pressed gives a small physical yield (scale .97); reduced motion keeps it
 *   still. An open menu trigger (Radix data-state=open) holds its hover fill
 *   so you can see which button the menu belongs to.
 */
const buttonVariants = cva(
  [
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium",
    "touch-manipulation ring-offset-background transition-[color,background-color,border-color,transform] duration-150 ease-out",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
    "active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
    "disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none",
    "[&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_hsl(0_0%_100%/0.14),0_1px_2px_0_hsl(358_60%_18%/0.28)] hover:bg-primary-hover data-[state=open]:bg-primary-hover",
        destructive:
          "bg-destructive text-destructive-foreground shadow-[inset_0_1px_0_0_hsl(0_0%_100%/0.14),0_1px_2px_0_hsl(0_60%_18%/0.28)] hover:bg-destructive-hover focus-visible:ring-destructive data-[state=open]:bg-destructive-hover",
        outline:
          "border border-input bg-background shadow-sm hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover data-[state=open]:bg-secondary-hover",
        ghost:
          "hover:bg-accent hover:text-accent-foreground data-[state=open]:bg-accent",
        /** Quiet delete / remove — an icon or text action inside a row or panel.
         *  Hover darkens the ink too: #DC2626 on its own 10% tint is 4.1:1. */
        "ghost-destructive":
          "text-destructive hover:bg-destructive/10 hover:text-destructive-hover focus-visible:ring-destructive data-[state=open]:bg-destructive/10",
        /** For buttons sitting ON a crimson brand surface (public page headers).
         *  Fills stay thin: white text over crimson + white/15 is 4.6:1, and
         *  anything lighter drops under AA — hover leans on the border instead. */
        inverse:
          "border border-white/35 bg-white/10 text-white hover:border-white/70 hover:bg-white/15 focus-visible:ring-white focus-visible:ring-offset-primary data-[state=open]:bg-white/15",
        link: "text-primary underline-offset-4 hover:underline active:scale-100",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 px-3",
        lg: "h-11 px-8",
        /** Table-row actions (next step, inline approve). */
        xs: "h-6 gap-1 rounded-md px-2 text-[11px] [&_svg]:size-3",
        icon: "h-10 w-10",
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
