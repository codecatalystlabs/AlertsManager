"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { CONTROL_SURFACE } from "@/components/ui/control";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
	Command,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { commandFilter } from "@/lib/option-search";

export interface MultiSelectOption {
	value: string;
	label: string;
	/** Secondary text under the label (e.g. which districts a division is in); searched too. */
	description?: string;
}

interface MultiSelectProps {
	options: MultiSelectOption[];
	/** Currently-selected values. */
	selected: string[];
	onChange: (values: string[]) => void;
	/** Trigger label shown when nothing is selected (i.e. "all"). */
	allLabel?: string;
	searchPlaceholder?: string;
	emptyText?: string;
	disabled?: boolean;
	/** Extra classes for the trigger button (e.g. a fixed width). */
	className?: string;
	/** Popover panel width. */
	contentClassName?: string;
	ariaLabel?: string;
	/** id of the trigger, for a <Label htmlFor>. */
	id?: string;
	/** Which edge of the trigger the panel lines up with. */
	align?: "start" | "center" | "end";
	/**
	 * Trigger text for two or more picks, e.g. n => `${n} districts`.
	 * Defaults to "N selected".
	 */
	countLabel?: (count: number) => string;
	/**
	 * Make the popover modal. Needed inside a Dialog, whose scroll lock would
	 * otherwise swallow wheel scrolling in the list.
	 */
	modal?: boolean;
}

/**
 * A compact popover multi-select: a searchable checklist that stays open across
 * clicks so several options can be picked in one go. Selecting nothing means
 * "all" (the caller treats an empty array as no filter). Built on the shared
 * Popover + Command primitives so it matches the rest of the UI.
 */
export function MultiSelect({
	options,
	selected,
	onChange,
	allLabel = "All",
	searchPlaceholder = "Search…",
	emptyText = "No matches.",
	disabled,
	className,
	contentClassName,
	ariaLabel,
	id,
	align = "end",
	countLabel,
	modal,
}: MultiSelectProps) {
	const [open, setOpen] = React.useState(false);
	const selectedSet = React.useMemo(() => new Set(selected), [selected]);

	function toggle(value: string) {
		const next = new Set(selectedSet);
		if (next.has(value)) next.delete(value);
		else next.add(value);
		onChange(Array.from(next));
	}

	const count = selected.length;
	const triggerText =
		count === 0
			? allLabel
			: count === 1
				? (options.find((o) => o.value === selected[0])?.label ?? selected[0])
				: countLabel
					? countLabel(count)
					: `${count} selected`;

	return (
		<Popover open={open} onOpenChange={setOpen} modal={modal}>
			<PopoverTrigger asChild>
				<Button
					type="button"
					variant="outline"
					size="sm"
					id={id}
					role="combobox"
					aria-expanded={open}
					aria-label={ariaLabel}
					disabled={disabled}
					className={cn(
						// Reads as a field, so it wears the shared control
						// surface (POE input design) rather than the outline
						// button: no hover fill, and the outline focus
						// indicator instead of Button's ring.
						CONTROL_SURFACE,
						"h-8 justify-between gap-1 px-3 text-xs font-normal hover:bg-background hover:text-foreground focus-visible:ring-0 focus-visible:ring-offset-0",
						className
					)}
				>
					<span className="truncate">{triggerText}</span>
					{count > 0 ? (
						<Badge
							variant="secondary"
							className="ml-1 shrink-0 rounded-sm px-1 text-[10px]"
						>
							{count}
						</Badge>
					) : (
						<ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
					)}
				</Button>
			</PopoverTrigger>
			<PopoverContent
				align={align}
				className={cn("w-[260px] p-0", contentClassName)}
			>
				<Command filter={commandFilter}>
					<CommandInput
						placeholder={searchPlaceholder}
						aria-label={searchPlaceholder.replace(/…$/, "")}
						className="h-9 text-base sm:text-sm"
					/>
					<CommandList>
						<CommandEmpty>{emptyText}</CommandEmpty>
						{count > 0 && (
							<CommandGroup>
								<CommandItem
									onSelect={() => onChange([])}
									className="justify-center text-xs text-muted-foreground"
								>
									Clear selection ({count})
								</CommandItem>
							</CommandGroup>
						)}
						<CommandGroup>
							{options.map((o) => {
								const checked = selectedSet.has(o.value);
								return (
									<CommandItem
										key={o.value}
										value={o.value}
										keywords={o.description ? [o.label, o.description] : [o.label]}
										onSelect={() => toggle(o.value)}
										aria-checked={checked}
										data-checked={checked || undefined}
									>
										<div
											className={cn(
												"mr-2 flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary",
												checked
													? "bg-primary text-primary-foreground"
													: "opacity-50"
											)}
										>
											{checked && <Check className="h-3 w-3" />}
										</div>
										<span className="flex min-w-0 flex-col">
											<span className="truncate">{o.label}</span>
											{o.description && (
												<span className="truncate text-[11px] text-muted-foreground">
													{o.description}
												</span>
											)}
										</span>
										{checked && <span className="sr-only">, selected</span>}
									</CommandItem>
								);
							})}
						</CommandGroup>
					</CommandList>
				</Command>
			</PopoverContent>
		</Popover>
	);
}
