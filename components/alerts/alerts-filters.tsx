"use client";

import React, { memo, useCallback, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { RotateCcw } from "lucide-react";
import { FiltersToggle } from "@/components/filters/filters-toggle";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { STATUS_OPTIONS } from "@/constants/alerts";
import { LocationFilterFields } from "@/components/filters/location-filter-fields";
import { useSourceOfAlertOptions } from "@/hooks/use-lookup-options";
import { SLA_FILTER_OPTIONS } from "@/lib/alert-sla";
import { DateRangePresetBar } from "@/components/filters/date-range-filter";

export interface AlertsFilterState {
	status: string;
	/** Picked regions / districts / divisions; empty for every one. */
	regions: string[];
	districts: string[];
	divisions: string[];
	source: string;
	fromDate: string;
	toDate: string;
	/** SLA colour: "all" | "green" | "orange" | "red". See lib/alert-sla.ts. */
	sla: string;
	/** Optional disease scope carried over from the dashboard. */
	disease?: string;
}

interface AlertsFiltersProps {
	filters: AlertsFilterState;
	onFiltersChange: (filters: Partial<AlertsFilterState>) => void;
	children?: React.ReactNode;
}

/** The filter grid the toggle shows/hides — referenced by aria-controls. */
const FILTER_GRID_ID = "alerts-filter-grid";

/**
 * Fields counted by the badge while the grid is collapsed. The dates are
 * excluded: the quick-range bar stays visible above the toggle and already
 * reports them, through the active preset or the "Clear dates" button.
 */
const HIDDEN_FILTER_KEYS: readonly (keyof AlertsFilterState)[] = [
	"status",
	"regions",
	"districts",
	"divisions",
	"source",
	"sla",
];

/**
 * How many filters are set but out of sight, so collapsing the grid can never
 * narrow the list without saying so.
 *
 * "Unset" is tested against both "" and "all" rather than against a defaults
 * object: the hook seeds these as "" while the Selects write back "all", so a
 * field cleared by hand does not read as active.
 */
function countHiddenFilters(filters: AlertsFilterState): number {
	return HIDDEN_FILTER_KEYS.filter((key) => {
		const value = filters[key];
		// A pick list counts once, however many it holds; empty is "all".
		if (Array.isArray(value)) return value.length > 0;
		return value !== "" && value !== "all";
	}).length;
}

export const AlertsFilters = memo<AlertsFiltersProps>(
	({ filters, onFiltersChange, children }) => {
		// Admin-managed list (Administration -> Dropdown Options).
		const sourceOptions = useSourceOfAlertOptions();
		// Region → District → Division picks, each several at once.
		const locationPicks = useMemo(
			() => ({
				regions: filters.regions,
				districts: filters.districts,
				divisions: filters.divisions,
			}),
			[filters.regions, filters.districts, filters.divisions]
		);

		// Collapsed by default, matching the Signal Register: most visits here are
		// to read the list, not to re-filter it. The quick-range bar and the
		// "N active" badge stay visible, so nothing narrows the list silently.
		const [showFilters, setShowFilters] = useState(false);
		const toggleFilters = useCallback(
			() => setShowFilters((open) => !open),
			[]
		);
		const hiddenCount = useMemo(() => countHiddenFilters(filters), [filters]);
		const hasFilters = hiddenCount > 0 || Boolean(filters.fromDate || filters.toDate || (filters.disease && filters.disease !== "all"));
		const reset = () => onFiltersChange({
			status: "", regions: [], districts: [], divisions: [], source: "",
			fromDate: "", toDate: "", sla: "all", disease: "",
		});

		return (
			<Card>
				<CardContent className="space-y-3 py-3">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<DateRangePresetBar
							fromDate={filters.fromDate}
							toDate={filters.toDate}
							onChange={onFiltersChange}
							maxDate="2100-12-31"
						/>

						<div className="flex items-center gap-2">
							<FiltersToggle
								open={showFilters}
								onToggle={toggleFilters}
								controls={FILTER_GRID_ID}
								activeCount={hiddenCount}
							/>
							<Button type="button" variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={reset} disabled={!hasFilters}>
								<RotateCcw aria-hidden /> Reset
							</Button>
						</div>
					</div>
					{children && <div className="border-t border-border pt-3">{children}</div>}

					{/* Toggled by swapping the display utility rather than
					    unmounting: the grid stays in the DOM (so the region /
					    district cascade does not remount and refetch) but
					    display:none keeps it out of the tab order while hidden. */}
					<div
						id={FILTER_GRID_ID}
						className={showFilters ? "space-y-4 border-t border-border pt-3" : "hidden"}
					>
						<fieldset className="min-w-0 space-y-2">
							<legend className="text-xs font-semibold text-foreground">Location</legend>
							<div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
								<LocationFilterFields
									idPrefix="alerts"
									value={locationPicks}
									onChange={onFiltersChange}
									labelClassName="text-xs"
								/>
							</div>
						</fieldset>
						<fieldset className="min-w-0 space-y-2">
							<legend className="text-xs font-semibold text-foreground">Alert details</legend>
							<div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
											{STATUS_OPTIONS.map((option) => (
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
											<SelectItem value="all">
												All Sources
											</SelectItem>
											{sourceOptions.map((source) => (
												<SelectItem
													key={source}
													value={source}
												>
													{source}
												</SelectItem>
											))}
										</SelectContent>
									</Select>
								</div>

								{/*
								 * No Verification filter here: View Alerts is hard-locked to
								 * verified signals (a recorded verification outcome), so the
								 * control would either be a no-op or contradict the page.
								 * Signals still awaiting a decision live in Signal Logs.
								 */}

								<div className="space-y-1 min-w-0">
									<Label htmlFor="sla-filter" className="text-xs">
										Time in system
									</Label>
									<Select
										value={filters.sla || "all"}
										onValueChange={(value) =>
											onFiltersChange({ sla: value })
										}
									>
										<SelectTrigger id="sla-filter" className="h-8 text-xs">
											<SelectValue placeholder="All" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="all">All</SelectItem>
											{SLA_FILTER_OPTIONS.map((option) => (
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
					</div>
				</CardContent>
			</Card>
		);
	}
);

AlertsFilters.displayName = "AlertsFilters";
