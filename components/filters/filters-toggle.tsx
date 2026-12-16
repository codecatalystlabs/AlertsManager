"use client";

import { memo } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface FiltersToggleProps {
	/** Whether the filter grid this button controls is currently visible. */
	open: boolean;
	onToggle: () => void;
	/** id of the grid, for aria-controls. */
	controls: string;
	/** Number of active filters in the panel, visible even when it is closed. */
	activeCount?: number;
}

/**
 * One labelled control for the advanced panel, with its active count inside.
 */
export const FiltersToggle = memo<FiltersToggleProps>(
	({ open, onToggle, controls, activeCount = 0 }) => {
		return (
			<Button
				type="button"
				variant="outline"
				size="sm"
				onClick={onToggle}
				aria-expanded={open}
				aria-controls={controls}
				className={cn(
					"text-xs",
					(open || activeCount > 0) && "border-primary/30 bg-primary/5 text-primary hover:bg-primary/10"
				)}
			>
				<SlidersHorizontal aria-hidden />
				Filters
				{activeCount > 0 && (
					<span className="rounded bg-primary/10 px-1.5 text-[11px] font-semibold tabular-nums">
						{activeCount}<span className="sr-only"> active</span>
					</span>
				)}
				<ChevronDown className={cn("transition-transform motion-reduce:transition-none", open && "rotate-180")} aria-hidden />
			</Button>
		);
	}
);

FiltersToggle.displayName = "FiltersToggle";
