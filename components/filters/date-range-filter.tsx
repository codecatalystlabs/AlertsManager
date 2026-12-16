"use client";

import { useId, useState } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
	DATE_RANGE_PRESETS,
	describeDateRange,
	describeDateRangePreset,
	presetStep,
	rangeStepFor,
	resolveDateRangePreset,
	matchActiveDateRangePreset,
	stepDateRange,
	type DateRangePreset,
	type DateRangePresetKey,
	type RangeStep,
} from "@/lib/date-range-presets";

interface DateRange {
	fromDate: string;
	toDate: string;
}

const ROLLING = DATE_RANGE_PRESETS.filter((p) => p.group === "rolling");
const PERIODS = DATE_RANGE_PRESETS.filter((p) => p.group === "period");

/**
 * One date control for presets and custom dates. The selected period stays
 * visible beside its stepper; the full set of choices lives in the popover.
 */
export function DateRangePresetBar({
	fromDate,
	toDate,
	onChange,
	maxDate,
}: {
	fromDate: string;
	toDate: string;
	onChange: (range: DateRange) => void;
	maxDate?: string;
}) {
	const [open, setOpen] = useState(false);
	const headingId = useId();
	// The preset last clicked: when two presets give the same dates (This month
	// and This quarter early in a quarter), the one clicked is the one lit — and
	// its unit is what the stepper steps by.
	const [picked, setPicked] = useState<DateRangePresetKey | null>(null);
	const [stepHint, setStepHint] = useState<RangeStep | null>(null);
	const activePreset = matchActiveDateRangePreset(fromDate, toDate, picked);
	const step = rangeStepFor(fromDate, toDate, stepHint);
	const prev = step ? stepDateRange(fromDate, toDate, -1, step) : null;
	const next = step ? stepDateRange(fromDate, toDate, 1, step) : null;
	const label = describeDateRange(fromDate, toDate, step);
	const rangeLabel = label || (fromDate ? `From ${fromDate}` : toDate ? `Up to ${toDate}` : "All dates");

	const choose = (preset: DateRangePreset) => {
		setPicked(preset.key);
		setStepHint(presetStep(preset.key));
		const range = resolveDateRangePreset(preset.key);
		onChange({ fromDate: range.fromDate, toDate: range.toDate });
		setOpen(false);
	};
	const go = (target: DateRange | null) => {
		if (!target || !step) return;
		setStepHint(step);
		onChange(target);
	};
	const chip = (preset: DateRangePreset) => {
		const active = activePreset === preset.key;
		return (
			<button
				key={preset.key}
				type="button"
				aria-pressed={active}
				title={describeDateRangePreset(preset.key)}
				onClick={() => choose(preset)}
				className={cn(
					"h-8 rounded-md px-2 text-left text-xs font-medium transition-colors",
					"focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2",
					active
						? "bg-primary/10 text-primary"
						: "text-foreground hover:bg-muted"
				)}
			>
				{preset.label}
			</button>
		);
	};

	const clear = () => {
		setPicked(null);
		setStepHint(null);
		onChange({ fromDate: "", toDate: "" });
	};

	return (
		<div className="flex min-w-0 flex-wrap items-center gap-1">
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<Button
						type="button"
						variant="outline"
						size="sm"
						className="min-w-0 max-w-full shrink text-xs"
						aria-label={`Date range: ${rangeLabel}`}
					>
						<CalendarDays className="text-primary" aria-hidden />
						<span className="truncate tabular-nums" aria-live="polite">{rangeLabel}</span>
						<ChevronDown className="text-muted-foreground" aria-hidden />
					</Button>
				</PopoverTrigger>
				<PopoverContent
					align="start"
					aria-labelledby={headingId}
					className="w-[min(24rem,calc(100vw-2rem))] max-h-[min(34rem,80dvh)] space-y-3 overflow-y-auto p-4"
				>
					<h3 id={headingId} className="text-sm font-semibold">Date range</h3>
					<fieldset className="space-y-1">
						<legend className="text-xs font-medium text-muted-foreground">Rolling ranges</legend>
						<div className="grid grid-cols-2 gap-1 sm:grid-cols-3">{ROLLING.map(chip)}</div>
					</fieldset>
					<fieldset className="space-y-1">
						<legend className="text-xs font-medium text-muted-foreground">Reporting periods</legend>
						<div className="grid grid-cols-2 gap-1 sm:grid-cols-3">{PERIODS.map(chip)}</div>
					</fieldset>
					<div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
						<DateRangeInputs
							fromDate={fromDate}
							toDate={toDate}
							maxDate={maxDate}
							onChange={(patch) => {
								setPicked(null);
								setStepHint(null);
								onChange({ fromDate, toDate, ...patch });
							}}
						/>
					</div>
					<div className="flex items-center justify-between border-t border-border pt-3">
						<Button type="button" variant="ghost" size="sm" className="text-xs" onClick={clear} disabled={!fromDate && !toDate}>
							Clear dates
						</Button>
						<Button type="button" size="sm" className="text-xs" onClick={() => setOpen(false)}>
							Done
						</Button>
					</div>
				</PopoverContent>
			</Popover>
			{label && (
				<div role="group" aria-label="Step the range" className="flex items-center">
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-8 w-7"
						disabled={!prev}
						aria-label="Previous period"
						title={prev ? `Previous: ${describeDateRange(prev.fromDate, prev.toDate, step)}` : undefined}
						onClick={() => go(prev)}
					>
						<ChevronLeft aria-hidden />
					</Button>
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="h-8 w-7"
						disabled={!next}
						aria-label="Next period"
						title={next ? `Next: ${describeDateRange(next.fromDate, next.toDate, step)}` : "Already up to today"}
						onClick={() => go(next)}
					>
						<ChevronRight aria-hidden />
					</Button>
				</div>
			)}
			{(fromDate || toDate) && (
				<Button type="button" variant="ghost" size="icon" className="h-8 w-7 text-muted-foreground" aria-label="Clear dates" title="Clear dates" onClick={clear}>
					<X aria-hidden />
				</Button>
			)}
		</div>
	);
}

/**
 * Paired From/To `<input type="date">` fields (rendered as two grid cells).
 * `maxDate` caps both inputs (Alerts uses "2100-12-31"); `inputClassName`
 * overrides the input styling per feature.
 */
export function DateRangeInputs({
	fromDate,
	toDate,
	onChange,
	maxDate,
	inputClassName = "h-8 text-xs w-full",
}: {
	fromDate: string;
	toDate: string;
	onChange: (patch: Partial<DateRange>) => void;
	maxDate?: string;
	inputClassName?: string;
}) {
	const id = useId();
	return (
		<>
			<div className="space-y-1 min-w-0">
				<Label htmlFor={`${id}-from-date`} className="text-xs">
					From date
				</Label>
				<Input
					id={`${id}-from-date`}
					type="date"
					max={toDate || maxDate}
					value={fromDate}
					onChange={(e) => onChange({ fromDate: e.target.value })}
					className={inputClassName}
				/>
			</div>

			<div className="space-y-1 min-w-0">
				<Label htmlFor={`${id}-to-date`} className="text-xs">
					To date
				</Label>
				<Input
					id={`${id}-to-date`}
					type="date"
					min={fromDate || undefined}
					max={maxDate}
					value={toDate}
					onChange={(e) => onChange({ toDate: e.target.value })}
					className={inputClassName}
				/>
			</div>
		</>
	);
}
