"use client"

import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown, ChevronUp, Search } from "lucide-react"

import { cn } from "@/lib/utils"
import { matchesSearch, searchTokens } from "@/lib/option-search"

/**
 * The words being searched, for the items to test themselves against. Empty
 * when nothing is typed (or the list is not searchable), so every item shows.
 */
const SelectSearchContext = React.createContext<string[]>([])

/** The plain text of an item's children, for matching (icons and badges add nothing). */
function textOf(node: React.ReactNode): string {
  if (node == null || typeof node === "boolean") return ""
  if (typeof node === "string" || typeof node === "number") return String(node)
  if (Array.isArray(node)) return node.map(textOf).join(" ")
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return textOf(node.props.children)
  }
  return ""
}

const Select = SelectPrimitive.Root

const SelectGroup = SelectPrimitive.Group

const SelectValue = SelectPrimitive.Value

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Trigger
    ref={ref}
    className={cn(
      "flex h-10 w-full items-center justify-between gap-2 rounded-lg border border-input bg-background px-3.5 py-2 text-left text-sm shadow-sm ring-offset-background transition-shadow hover:border-primary/40 placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive data-[placeholder]:text-muted-foreground [&>span]:line-clamp-1",
      className
    )}
    {...props}
  >
    {children}
    <SelectPrimitive.Icon asChild>
      <ChevronDown className="h-4 w-4 text-muted-foreground" aria-hidden />
    </SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
))
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectScrollUpButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollUpButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollUpButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollUpButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1",
      className
    )}
    {...props}
  >
    <ChevronUp className="h-4 w-4" />
  </SelectPrimitive.ScrollUpButton>
))
SelectScrollUpButton.displayName = SelectPrimitive.ScrollUpButton.displayName

const SelectScrollDownButton = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.ScrollDownButton>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.ScrollDownButton>
>(({ className, ...props }, ref) => (
  <SelectPrimitive.ScrollDownButton
    ref={ref}
    className={cn(
      "flex cursor-default items-center justify-center py-1",
      className
    )}
    {...props}
  >
    <ChevronDown className="h-4 w-4" />
  </SelectPrimitive.ScrollDownButton>
))
SelectScrollDownButton.displayName =
  SelectPrimitive.ScrollDownButton.displayName

type SelectContentProps = React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content> & {
  /**
   * Every dropdown in the app opens with a search field above its options.
   * Pass false only where a list must not have one.
   */
  searchable?: boolean
  /** Placeholder of the search field. */
  searchPlaceholder?: string
}

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  SelectContentProps
>(({ className, children, position = "popper", searchable, searchPlaceholder, onKeyDown, ...props }, ref) => {
  // Set by the open list's body: turns a letter typed anywhere in the list
  // into a search. It sits on the listbox itself because, with nothing chosen
  // yet, Radix focuses the listbox rather than an option.
  const keyRouter = React.useRef<((event: React.KeyboardEvent<HTMLDivElement>) => void) | null>(null)
  return (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref}
      onKeyDown={(event) => {
        onKeyDown?.(event)
        // Runs before Radix's own handler, which skips a prevented event.
        if (!event.defaultPrevented) keyRouter.current?.(event)
      }}
      className={cn(
        "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-md border bg-popover text-popover-foreground shadow-md data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        position === "popper" &&
          "data-[side=bottom]:translate-y-1 data-[side=left]:-translate-x-1 data-[side=right]:translate-x-1 data-[side=top]:-translate-y-1",
        className
      )}
      position={position}
      {...props}
    >
      <SelectSearchBody
        position={position}
        searchable={searchable}
        searchPlaceholder={searchPlaceholder}
        keyRouter={keyRouter}
      >
        {children}
      </SelectSearchBody>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
  )
})

/**
 * The inside of an open list: the search field, the options and the empty
 * state. It is a child of SelectPrimitive.Content, which mounts its children
 * afresh each time the list opens, so the search starts empty every time.
 *
 * Focus stays where Radix puts it on open (the chosen option), so arrow keys
 * and Enter work exactly as before. Typing a letter while the list has focus
 * moves into the search field instead of Radix's jump-to-letter; arrow keys
 * from the field go back into the list, and Enter picks the first match.
 */
function SelectSearchBody({
  children,
  position,
  searchable,
  searchPlaceholder = "Search…",
  keyRouter,
}: {
  children: React.ReactNode
  position: SelectContentProps["position"]
  searchable?: boolean
  searchPlaceholder?: string
  keyRouter: React.MutableRefObject<((event: React.KeyboardEvent<HTMLDivElement>) => void) | null>
}) {
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [query, setQuery] = React.useState("")
  // How many options the search leaves showing, counted from the DOM after
  // each render so options inside custom components count too.
  const [matches, setMatches] = React.useState(-1)
  const tokens = React.useMemo(() => searchTokens(query), [query])
  const showSearch = searchable ?? true

  React.useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const visible = body.querySelectorAll(
      '[role="option"]:not([data-search-hidden])'
    ).length
    if (visible !== matches) setMatches(visible)
  })

  const pickFirstMatch = () => {
    const first = bodyRef.current?.querySelector<HTMLElement>(
      '[role="option"]:not([data-search-hidden]):not([data-disabled])'
    )
    if (!first) return
    // Radix selects on Enter from the focused option.
    first.focus()
    first.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }))
  }

  keyRouter.current = (event) => {
    if (!showSearch || event.target === inputRef.current) return
    // A letter typed while an option (or the list) has focus starts a
    // search, instead of Radix's jump-to-letter. Space with nothing typed
    // still picks the focused option, as it always has.
    const typed =
      event.key.length === 1 &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      !(event.key === " " && query === "")
    if (typed || (event.key === "Backspace" && query !== "")) {
      event.preventDefault()
      setQuery((q) => (typed ? q + event.key : q.slice(0, -1)))
      inputRef.current?.focus()
    }
  }

  return (
    <div ref={bodyRef} className="flex min-h-0 flex-1 flex-col">
      {showSearch && (
        <div className="flex shrink-0 items-center gap-2 border-b px-3">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              // Keys that edit the text stay in the field; arrows, Escape and
              // Tab go on to the list (Radix moves focus into the options).
              if (event.key === "Enter") {
                event.preventDefault()
                event.stopPropagation()
                pickFirstMatch()
                return
              }
              if (!["ArrowDown", "ArrowUp", "Escape", "Tab"].includes(event.key)) {
                event.stopPropagation()
              }
            }}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder.replace(/…$/, "")}
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="h-10 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground sm:text-sm"
          />
        </div>
      )}
      <SelectScrollUpButton />
      <SelectPrimitive.Viewport
        className={cn(
          "p-1",
          position === "popper" &&
            "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]"
        )}
      >
        <SelectSearchContext.Provider value={showSearch ? tokens : []}>
          {children}
        </SelectSearchContext.Provider>
        {showSearch && tokens.length > 0 && matches === 0 && (
          <p role="status" className="px-2 py-4 text-center text-sm text-muted-foreground">
            No matches for “{query.trim()}”
          </p>
        )}
      </SelectPrimitive.Viewport>
      <SelectScrollDownButton />
    </div>
  )
}
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectLabel = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => {
  // Group headings say nothing about a filtered list; they hide while searching.
  const searching = React.useContext(SelectSearchContext).length > 0
  return (
    <SelectPrimitive.Label
      ref={ref}
      className={cn("py-1.5 pl-8 pr-2 text-sm font-semibold", searching && "hidden", className)}
      {...props}
    />
  )
})
SelectLabel.displayName = SelectPrimitive.Label.displayName

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, disabled, textValue, ...props }, ref) => {
  const tokens = React.useContext(SelectSearchContext)
  // Hidden, not unmounted: Radix reads the chosen option's text from its
  // mounted item to show in the trigger. Disabled as well, so arrow keys
  // skip what the search has hidden. An item whose label is drawn by a
  // component (no plain text to read) is matched on its value.
  const filteredOut =
    tokens.length > 0 &&
    !matchesSearch(textValue ?? (textOf(children).trim() || props.value), tokens)
  return (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
      className,
      filteredOut && "hidden"
    )}
    disabled={disabled || filteredOut}
    textValue={textValue}
    data-search-hidden={filteredOut ? "" : undefined}
    aria-hidden={filteredOut || undefined}
    {...props}
  >
    <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator>
        <Check className="h-4 w-4" />
      </SelectPrimitive.ItemIndicator>
    </span>

    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
  )
})
SelectItem.displayName = SelectPrimitive.Item.displayName

const SelectSeparator = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => {
  const searching = React.useContext(SelectSearchContext).length > 0
  return (
    <SelectPrimitive.Separator
      ref={ref}
      className={cn("-mx-1 my-1 h-px bg-muted", searching && "hidden", className)}
      {...props}
    />
  )
})
SelectSeparator.displayName = SelectPrimitive.Separator.displayName

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectScrollUpButton,
  SelectScrollDownButton,
}
