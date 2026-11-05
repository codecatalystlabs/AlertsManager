import React from "react";
import { cn } from "@/lib/utils";

export interface FilterChip<T extends string> {
	value: T;
	label: string;
	hint: string;
	/** Rows under this chip in the current view; null while loading. */
	count: number | null;
	Icon: React.ComponentType<{ className?: string }>;
	/** Fill for the chip while it is selected; defaults to the foreground colour. */
	activeClassName?: string;
}

interface FilterChipGroupProps<T extends string> {
	/** Visible caption before the chips, e.g. "Came in via". */
	label: string;
	/** Accessible name for the group. */
	ariaLabel: string;
	chips: FilterChip<T>[];
	value: T;
	/** The "no filter" chip: never disabled, and where a second click returns to. */
	allValue: T;
	onChange: (value: T) => void;
}

/**
 * A row of one-click filter chips above the register, each carrying its count in
 * the current view so the breakdown is on the page before anyone clicks. Shared
 * by the "Came in via" and "Discarded at" rows.
 */
export function FilterChipGroup<T extends string>({
	label,
	ariaLabel,
	chips,
	value,
	allValue,
	onChange,
}: FilterChipGroupProps<T>) {
	return (
		// Same segmented track as the date presets above it, so every one-of-
		// several choice on the page looks like one: a grey track, the chosen
		// segment lifted in white. Scrolls sideways on a phone instead of
		// wrapping into a second row.
		<div className="flex min-w-0 items-center gap-1.5">
			<span className="shrink-0 text-[11px] text-muted-foreground">{label}</span>
			<div
				role="group"
				aria-label={ariaLabel}
				className="inline-flex min-w-0 max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
			>
				{chips.map(({ value: chip, label: chipLabel, hint, count, Icon, activeClassName }) => {
					const active = value === chip;
					// An empty chip stays visible (so the zero is information) but is not
					// offered as a click, unless it is the active one — which must stay
					// clickable so the user can see where they are.
					const empty = count === 0 && !active && chip !== allValue;
					return (
						<button
							key={chip}
							type="button"
							aria-pressed={active}
							disabled={empty}
							title={hint}
							onClick={() => onChange(active && chip !== allValue ? allValue : chip)}
							className={cn(
								"inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[5px] px-2 text-xs font-medium transition-colors",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								active
									? (activeClassName ?? "bg-background text-foreground shadow-sm ring-1 ring-border")
									: "text-muted-foreground hover:bg-background/60 hover:text-foreground",
								empty && "cursor-default opacity-50 hover:bg-transparent hover:text-muted-foreground"
							)}
						>
							<Icon className="h-3.5 w-3.5" aria-hidden />
							{chipLabel}
							{count != null && (
								<span className="tabular-nums text-muted-foreground">
									{count.toLocaleString()}
								</span>
							)}
						</button>
					);
				})}
			</div>
		</div>
	);
}
