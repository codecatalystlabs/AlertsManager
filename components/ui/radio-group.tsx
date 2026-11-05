"use client"

import * as React from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"

import { cn } from "@/lib/utils"

/**
 * The radio circle, after IBM Carbon's RadioButton: an 18px ring with a 1px
 * border, an 8px dot when checked, and a 2px focus outline offset 1.5px from
 * the ring. Monochrome on purpose — the label carries the meaning, not colour.
 *
 * Styled from its parent, which must carry `group` and be the Radix radio item
 * (so `data-state`, `:disabled` and `:focus-visible` land on it). An
 * `aria-invalid="true"` anywhere above it turns the ring red.
 */
export function RadioMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-foreground bg-background",
        "group-hover:bg-muted",
        "group-focus-visible:outline group-focus-visible:outline-2 group-focus-visible:outline-offset-[1.5px] group-focus-visible:outline-ring",
        "[[aria-invalid=true]_&]:border-destructive",
        "group-disabled:border-muted-foreground/50 group-disabled:bg-background",
        className
      )}
    >
      <span className="h-2 w-2 scale-0 rounded-full bg-foreground transition-transform duration-75 ease-out group-data-[state=checked]:scale-100 group-disabled:bg-muted-foreground/50 motion-reduce:transition-none" />
    </span>
  )
}

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Root
      className={cn("grid gap-2", className)}
      {...props}
      ref={ref}
    />
  )
})
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName

/** A bare radio (label it from outside, e.g. <Label htmlFor>). */
const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, ...props }, ref) => {
  return (
    <RadioGroupPrimitive.Item
      ref={ref}
      className={cn(
        "group shrink-0 rounded-full outline-none disabled:cursor-not-allowed",
        className
      )}
      {...props}
    >
      <RadioMark />
    </RadioGroupPrimitive.Item>
  )
})
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName

export { RadioGroup, RadioGroupItem }
