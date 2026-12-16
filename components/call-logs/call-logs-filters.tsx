import React, { memo, useCallback, useMemo, useState } from "react";
import { Search, RotateCcw } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { FiltersToggle } from "@/components/filters/filters-toggle";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	CALL_LOGS_INITIAL_FILTERS,
	STATUS_FILTER_OPTIONS,
	sourceFilterOptions,
	VERIFICATION_FILTER_OPTIONS,
	SEX_FILTER_OPTIONS,
	type CallLogsFilterState,
} from "@/constants/call-logs";
import {
	PRIORITY_FILTER_OPTIONS,
	TRIAGE_DECISION_FILTER_OPTIONS,
} from "@/lib/alert-triage";
import { LocationFilterFields } from "@/components/filters/location-filter-fields";
import { DateRangePresetBar } from "@/components/filters/date-range-filter";
import { useSourceOfAlertOptions } from "@/hooks/use-lookup-options";

/** The filter grid the toggle shows/hides — referenced by aria-controls. */
const FILTER_GRID_ID = "call-logs-filter-grid";

/**
 * Fields that are set but NOT visible while the grid is collapsed — the badge
 * counts these so a filter can never narrow the register out of sight.
 * Excluded:
 *  - `stage`: comes from ?stage=, a destination rather than something this bar
 *    can set or clear.
 *  - search, dates and quick filters: these stay visible in the panel header
 *    or the quick-filter rows.
 */
const HIDDEN_FILTER_EXCLUSIONS: ReadonlySet<keyof CallLogsFilterState> = new Set(
	["stage", "search", "fromDate", "toDate", "origin", "discardLevel", "confidential", "disease"]
);

function countHiddenFilters(filters: CallLogsFilterState): number {
	const keys = Object.keys(
		CALL_LOGS_INITIAL_FILTERS
	) as (keyof CallLogsFilterState)[];
	return keys.filter((key) => {
		if (HIDDEN_FILTER_EXCLUSIONS.has(key)) return false;
		const value = filters[key];
		const initial = CALL_LOGS_INITIAL_FILTERS[key];
		// A pick list counts once, however many it holds; empty is "all".
		if (Array.isArray(value)) return value.length > 0;
		return value !== initial;
	}).length;
}

interface CallLogsFiltersProps {
	filters: CallLogsFilterState;
	onFiltersChange: (filters: Partial<CallLogsFilterState>) => void;
	onClearFilters: () => void;
	/** Always-visible origin, visibility and other queue-specific controls. */
	quickFilters?: React.ReactNode;
}

export const CallLogsFilters = memo<CallLogsFiltersProps>(
	({ filters, onFiltersChange, onClearFilters, quickFilters }) => {
		// Subscribes to the admin-managed source list so this re-renders when it
		// loads; sourceFilterOptions() then reads the freshly hydrated list.
		useSourceOfAlertOptions();
		// Region → District → Division picks, each several at once.
		const locationPicks = useMemo(
			() => ({
				regions: filters.regions,
				districts: filters.districts,
				divisions: filters.divisions,
			}),
			[filters.regions, filters.districts, filters.divisions]
		);

		// Keep advanced fields collapsed initially; search, dates, quick filters
		// and the active-filter count remain visible.
		const [showFilters, setShowFilters] = useState(false);
		const toggleFilters = useCallback(
			() => setShowFilters((open) => !open),
			[]
		);
		const hiddenCount = useMemo(() => countHiddenFilters(filters), [filters]);

		return (
			<section aria-label="Signal filters" className="rounded-lg border border-border bg-card p-3">
				<div className="flex flex-wrap items-center gap-2">
					<div className="relative min-w-0 basis-full sm:min-w-64 sm:flex-1 sm:basis-auto">
						<Label htmlFor="call-logs-search" className="sr-only">Search signals</Label>
						<Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
						<Input
							id="call-logs-search"
							placeholder="Reporter, name, contact, CIF, district…"
							value={filters.search}
							onChange={(e) => onFiltersChange({ search: e.target.value })}
							className="h-8 w-full pl-8 text-xs"
						/>
					</div>
					<DateRangePresetBar
						fromDate={filters.fromDate}
						toDate={filters.toDate}
						onChange={onFiltersChange}
					/>
					<FiltersToggle
						open={showFilters}
						onToggle={toggleFilters}
						controls={FILTER_GRID_ID}
						activeCount={hiddenCount}
					/>
					<Button type="button" variant="ghost" size="sm" onClick={onClearFilters} className="h-8 gap-1.5 px-2 text-xs">
						<RotateCcw className="h-3.5 w-3.5" aria-hidden />
						Reset
					</Button>
				</div>

				{quickFilters && (
					<div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-2">
						{quickFilters}
					</div>
				)}

				{/* Keep the controls mounted without leaving hidden fields in the tab order. */}
				<div
					id={FILTER_GRID_ID}
					className={showFilters ? "mt-2 space-y-2 border-t border-border pt-2" : "hidden"}
				>
					<fieldset className="min-w-0 space-y-1">
						<legend className="text-xs font-semibold text-foreground">Location</legend>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
							<LocationFilterFields
								idPrefix="register"
								value={locationPicks}
								onChange={onFiltersChange}
								labelClassName="text-xs"
							/>
						</div>
					</fieldset>

					<fieldset className="min-w-0 space-y-1">
						<legend className="text-xs font-semibold text-foreground">Workflow and reporting</legend>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
							<div className="space-y-1 min-w-0">
								<Label htmlFor="verification-filter" className="text-xs">
									Verification
								</Label>
								<Select
									value={filters.verification}
									onValueChange={(value) =>
										onFiltersChange({ verification: value })
									}
								>
									<SelectTrigger id="verification-filter" className="h-8 text-xs">
										<SelectValue placeholder="All" />
									</SelectTrigger>
									<SelectContent>
										{VERIFICATION_FILTER_OPTIONS.map((option) => (
											<SelectItem
												key={option.value}
												value={option.value}
											>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="source-filter" className="text-xs">
									Source
								</Label>
								<Select
									value={filters.source}
									onValueChange={(value) =>
										onFiltersChange({ source: value })
									}
								>
									<SelectTrigger id="source-filter" className="h-8 text-xs">
										<SelectValue placeholder="All" />
									</SelectTrigger>
									<SelectContent>
										{sourceFilterOptions().map((option) => (
											<SelectItem
												key={option.value}
												value={option.value}
											>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="priority-filter" className="text-xs">
									Priority
								</Label>
								<Select
									value={filters.priority}
									onValueChange={(value) =>
										onFiltersChange({ priority: value })
									}
								>
									<SelectTrigger id="priority-filter" className="h-8 text-xs">
										<SelectValue placeholder="All" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="all">All priorities</SelectItem>
										{PRIORITY_FILTER_OPTIONS.map((option) => (
											<SelectItem
												key={option.value}
												value={option.value}
											>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="triage-decision-filter" className="text-xs">
									Triage decision
								</Label>
								<Select
									value={filters.triageDecision}
									onValueChange={(value) =>
										onFiltersChange({ triageDecision: value })
									}
								>
									<SelectTrigger
										id="triage-decision-filter"
										className="h-8 text-xs"
									>
										<SelectValue placeholder="All" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="all">All decisions</SelectItem>
										{TRIAGE_DECISION_FILTER_OPTIONS.map((option) => (
											<SelectItem
												key={option.value}
												value={option.value}
											>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						</div>
					</fieldset>

					<fieldset className="min-w-0 space-y-1">
						<legend className="text-xs font-semibold text-foreground">Person</legend>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
							<div className="space-y-1 min-w-0">
								<Label htmlFor="status-filter" className="text-xs">
									Status
								</Label>
								<Select
									value={filters.status}
									onValueChange={(value) =>
										onFiltersChange({ status: value })
									}
								>
									<SelectTrigger id="status-filter" className="h-8 text-xs">
										<SelectValue placeholder="All" />
									</SelectTrigger>
									<SelectContent>
										{STATUS_FILTER_OPTIONS.map((option) => (
											<SelectItem
												key={option.value}
												value={option.value}
											>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="sex-filter" className="text-xs">
									Sex
								</Label>
								<Select
									value={filters.sex}
									onValueChange={(value) =>
										onFiltersChange({ sex: value })
									}
								>
									<SelectTrigger
										id="sex-filter"
										className="h-8 text-xs"
									>
										<SelectValue placeholder="All" />
									</SelectTrigger>
									<SelectContent>
										{SEX_FILTER_OPTIONS.map((option) => (
											<SelectItem
												key={option.value}
												value={option.value}
											>
												{option.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="age-min" className="text-xs">
									Min age
								</Label>
								<Input
									id="age-min"
									type="number"
									inputMode="numeric"
									min={0}
									placeholder="0"
									value={filters.ageMin}
									onChange={(e) =>
										onFiltersChange({ ageMin: e.target.value })
									}
									className="h-8 text-xs w-full"
								/>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="age-max" className="text-xs">
									Max age
								</Label>
								<Input
									id="age-max"
									type="number"
									inputMode="numeric"
									min={0}
									placeholder="120"
									value={filters.ageMax}
									onChange={(e) =>
										onFiltersChange({ ageMax: e.target.value })
									}
									className="h-8 text-xs w-full"
								/>
							</div>
						</div>
					</fieldset>

					<fieldset className="min-w-0 space-y-1">
						<legend className="text-xs font-semibold text-foreground">Staff</legend>
						<div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
							<div className="space-y-1 min-w-0">
								<Label htmlFor="call-taker" className="text-xs">
									Call taker
								</Label>
								<Input
									id="call-taker"
									placeholder="Call taker name"
									value={filters.callTaker}
									onChange={(e) =>
										onFiltersChange({ callTaker: e.target.value })
									}
									className="h-8 text-xs w-full"
								/>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="assigned-to" className="text-xs">
									Assigned to
								</Label>
								<Input
									id="assigned-to"
									placeholder="Assigned user"
									value={filters.assignedTo}
									onChange={(e) =>
										onFiltersChange({ assignedTo: e.target.value })
									}
									className="h-8 text-xs w-full"
								/>
							</div>
							<div className="space-y-1 min-w-0">
								<Label htmlFor="verified-by" className="text-xs">
									Verified by
								</Label>
								<Input
									id="verified-by"
									placeholder="Verifying user"
									value={filters.verifiedBy}
									onChange={(e) =>
										onFiltersChange({ verifiedBy: e.target.value })
									}
									className="h-8 text-xs w-full"
								/>
							</div>
						</div>
					</fieldset>
				</div>
			</section>
		);
	}
);

CallLogsFilters.displayName = "CallLogsFilters";
