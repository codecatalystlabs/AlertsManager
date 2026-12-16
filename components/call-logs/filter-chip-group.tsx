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
	/** Visible caption before the chips, e.g. "Received via". */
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
 * by the origin, discard-level and visibility rows.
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
		// Wrap the choices so every filter remains visible on narrow screens.
		<div className="flex min-w-0 max-w-full flex-col items-start gap-2 sm:flex-row sm:items-center sm:gap-3">
			<span className="shrink-0 text-xs font-medium text-muted-foreground">{label}</span>
			<div
				role="group"
				aria-label={ariaLabel}
				className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5"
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
								"inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3 text-xs font-medium transition-colors",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
								active
									? (activeClassName ?? "border-foreground bg-foreground text-background")
									: "border-border bg-background text-muted-foreground enabled:hover:border-border-strong enabled:hover:bg-muted enabled:hover:text-foreground",
								empty && "cursor-default opacity-50"
							)}
						>
							<Icon className="h-3.5 w-3.5" aria-hidden />
							<span>{chipLabel}</span>
							{count != null && (
								<span
									className={cn(
										"inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold leading-4 tabular-nums",
										active ? "bg-background/15 text-inherit" : "bg-muted text-muted-foreground"
									)}
								>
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
