"use client";

import { memo, useCallback, useMemo, useState } from "react";
import { RotateCcw, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";
import { DateRangePresetBar } from "@/components/filters/date-range-filter";
import { FiltersToggle } from "@/components/filters/filters-toggle";
import { LocationFilterFields } from "@/components/filters/location-filter-fields";
import type { PoesgoPoeOption } from "@/lib/poesgo";
import {
	POESGO_LANDINGS,
	POESGO_RISKS,
	POESGO_STAGES,
	POESGO_STATUSES,
	countPoesgoFilters,
	describePoesgoFilters,
	type PoesgoFilters,
	type PoesgoListFilter,
} from "@/lib/poesgo-filters";
import { cn } from "@/lib/utils";

/** The grid the toggle shows and hides: referenced by aria-controls. */
const GRID_ID = "poesgo-filter-grid";

interface PoesgoAlertsFiltersProps {
	filters: PoesgoFilters;
	onChange: (change: Partial<PoesgoFilters>) => void;
	onClear: () => void;
	/** Every point of entry that has sent alerts, whatever the filters say. */
	poes: PoesgoPoeOption[];
}

/**
 * The filters of the poesGo alerts table, in the register's own pattern
 * (components/call-logs/call-logs-filters.tsx): the dates and the one-click
 * risk pick stay in view, the rest sit behind "Filters" with a count of what
 * is set there. Beneath, whatever is set is said in words and can be cleared
 * one at a time, so a link that arrives pre-filtered, from a dashboard bar
 * say, never narrows the table out of sight.
 *
 * Every filter is applied on the server: the rows, the page count and the
 * count on each list tab all follow it.
 */
export const PoesgoAlertsFilters = memo<PoesgoAlertsFiltersProps>(
	({ filters, onChange, onClear, poes }) => {
		const [open, setOpen] = useState(false);
		const toggle = useCallback(() => setOpen((v) => !v), []);

		const poeName = useCallback(
			(code: string) => poes.find((p) => p.code === code)?.name || code,
			[poes]
		);
		const poeOptions = useMemo(
			() => poes.map((p) => ({ value: p.code, label: p.name || p.code, description: p.name ? p.code : undefined })),
			[poes]
		);
		const chips = useMemo(() => describePoesgoFilters(filters, poeName), [filters, poeName]);
		const total = countPoesgoFilters(filters);
		// What the grid holds. The dates and the risk pick are always in view.
		const hidden = total - (filters.fromDate || filters.toDate ? 1 : 0) - (filters.risks.length ? 1 : 0);

		const toggleRisk = (value: string) =>
			onChange({
				risks: filters.risks.includes(value)
					? filters.risks.filter((r) => r !== value)
					: [...filters.risks, value],
			});

		const clearChip = (field: PoesgoListFilter | "dates") =>
			onChange(field === "dates" ? { fromDate: "", toDate: "" } : { [field]: [] });

		return (
			<section aria-label="poesGo alert filters" className="rounded-lg border border-border bg-card p-3">
				<div className="flex flex-wrap items-center gap-2">
					<DateRangePresetBar
						fromDate={filters.fromDate}
						toDate={filters.toDate}
						onChange={(range) => onChange({ fromDate: range.fromDate, toDate: range.toDate })}
					/>
					<div role="group" aria-label="poesGo risk" className="flex flex-wrap items-center gap-1">
						<span className="pr-0.5 text-xs text-muted-foreground">poesGo risk</span>
						{POESGO_RISKS.map((risk) => {
							const on = filters.risks.includes(risk.value);
							return (
								<button
									key={risk.value}
									type="button"
									aria-pressed={on}
									onClick={() => toggleRisk(risk.value)}
									className={cn(
										"inline-flex h-8 items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition-colors",
										"focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
										on
											? "border-foreground/40 bg-foreground/[0.06] text-foreground"
											: "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
									)}
								>
									<span
										aria-hidden
										className="h-2 w-2 shrink-0 rounded-full"
										style={{ backgroundColor: risk.color }}
									/>
									{risk.label}
								</button>
							);
						})}
					</div>
					<div className="ml-auto flex items-center gap-2">
						<FiltersToggle open={open} onToggle={toggle} controls={GRID_ID} activeCount={hidden} />
						<Button
							type="button"
							variant="ghost"
							size="sm"
							onClick={onClear}
							disabled={total === 0}
							className="h-8 gap-1.5 px-2 text-xs"
						>
							<RotateCcw className="h-3.5 w-3.5" aria-hidden />
							Reset
						</Button>
					</div>
				</div>

				{/* Mounted while closed, but out of the tab order and the reading order. */}
				<div id={GRID_ID} className={open ? "mt-2 space-y-2 border-t border-border pt-2" : "hidden"}>
					<fieldset className="min-w-0 space-y-1">
						<legend className="text-xs font-semibold text-foreground">Place</legend>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
							<LocationFilterFields
								idPrefix="poesgo"
								value={{ regions: filters.regions, districts: filters.districts, divisions: [] }}
								onChange={(change) =>
									onChange({
										...(change.regions ? { regions: change.regions } : {}),
										...(change.districts ? { districts: change.districts } : {}),
									})
								}
								hide={{ division: true }}
								labelClassName="text-xs"
							/>
							<div className="min-w-0 space-y-1">
								<Label htmlFor="poesgo-poe-filter" className="text-xs">
									Point of entry
								</Label>
								<MultiSelect
									id="poesgo-poe-filter"
									options={poeOptions}
									selected={filters.poes}
									onChange={(poes) => onChange({ poes })}
									allLabel="All points of entry"
									countLabel={(n) => `${n} points of entry`}
									searchPlaceholder="Search points of entry…"
									emptyText="No point of entry matches."
									align="start"
									className="h-8 w-full text-xs"
								/>
							</div>
						</div>
					</fieldset>

					<fieldset className="min-w-0 space-y-1">
						<legend className="text-xs font-semibold text-foreground">Alert</legend>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
							<div className="min-w-0 space-y-1">
								<Label htmlFor="poesgo-stage-filter" className="text-xs">
									Where it stands
								</Label>
								<MultiSelect
									id="poesgo-stage-filter"
									options={POESGO_STAGES}
									selected={filters.stages}
									onChange={(stages) => onChange({ stages })}
									allLabel="Any stage"
									countLabel={(n) => `${n} stages`}
									searchPlaceholder="Search stages…"
									align="start"
									className="h-8 w-full text-xs"
								/>
							</div>
							<div className="min-w-0 space-y-1">
								<Label htmlFor="poesgo-status-filter" className="text-xs">
									poesGo status
								</Label>
								<MultiSelect
									id="poesgo-status-filter"
									options={POESGO_STATUSES}
									selected={filters.statuses}
									onChange={(statuses) => onChange({ statuses })}
									allLabel="Any status"
									countLabel={(n) => `${n} statuses`}
									searchPlaceholder="Search statuses…"
									align="start"
									className="h-8 w-full text-xs"
								/>
							</div>
							<div className="min-w-0 space-y-1">
								<Label htmlFor="poesgo-landing-filter" className="text-xs">
									How it arrived
								</Label>
								<MultiSelect
									id="poesgo-landing-filter"
									options={POESGO_LANDINGS}
									selected={filters.landings}
									onChange={(landings) => onChange({ landings })}
									allLabel="Any way"
									countLabel={(n) => `${n} ways`}
									searchPlaceholder="Search…"
									align="start"
									className="h-8 w-full text-xs"
								/>
							</div>
						</div>
					</fieldset>
				</div>

				{chips.length > 0 && (
					<ul
						aria-label="Filters in use"
						className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5 border-t border-border pt-2"
					>
						{chips.map((chip) => (
							<li key={chip.field} className="min-w-0 max-w-full">
								<button
									type="button"
									onClick={() => clearChip(chip.field)}
									title={`Remove the ${chip.label.toLowerCase()} filter`}
									className={cn(
										"inline-flex min-h-6 max-w-full items-center gap-1 rounded-md border border-border bg-muted/50 py-0.5 pl-2 pr-1 text-xs",
										"hover:bg-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
									)}
								>
									<span className="shrink-0 text-muted-foreground">{chip.label}:</span>
									<span className="min-w-0 truncate font-medium text-foreground">{chip.text}</span>
									<X className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden />
									<span className="sr-only">Remove this filter</span>
								</button>
							</li>
						))}
					</ul>
				)}
			</section>
		);
	}
);

PoesgoAlertsFilters.displayName = "PoesgoAlertsFilters";
