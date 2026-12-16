import React, { memo, useCallback, useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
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
	EIDSR_FORWARD_VERIFICATION_FILTER_OPTIONS,
	EIDSR_INITIAL_FILTERS,
	EIDSR_SEX_FILTER_OPTIONS,
	EIDSR_STATUS_FILTER_OPTIONS,
	type EidsrAlertsFilterState,
} from "@/constants/eidsr-alerts";
import { useSourceOfAlertOptions } from "@/hooks/use-lookup-options";

/** The filter grid the toggle shows/hides — referenced by aria-controls. */
const FILTER_GRID_ID = "eidsr-filter-grid";

/**
 * How many fields are narrowing the list while the grid is collapsed.
 *
 * Search and Local ID stay visible. The badge covers only the fields hidden
 * by the toggle, so a collapsed group never narrows the list silently.
 */
function countActiveFilters(filters: EidsrAlertsFilterState): number {
	const keys = Object.keys(
		EIDSR_INITIAL_FILTERS
	) as (keyof EidsrAlertsFilterState)[];
	return keys.filter(
		(key) => key !== "search" && key !== "localId" && filters[key] !== EIDSR_INITIAL_FILTERS[key]
	).length;
}

interface EidsrAlertsFiltersProps {
	filters: EidsrAlertsFilterState;
	onFiltersChange: (patch: Partial<EidsrAlertsFilterState>) => void;
	onApply: () => void;
	onClear: () => void;
	isLoading?: boolean;
	/** Always-visible record-status tabs. */
	leading?: React.ReactNode;
}

export const EidsrAlertsFilters = memo<EidsrAlertsFiltersProps>(
	({ filters, onFiltersChange, onApply, onClear, isLoading = false, leading }) => {
		const localIdActive = filters.localId.trim().length > 0;
		// Admin-managed list (Administration -> Dropdown Options).
		const sourceOptions = useSourceOfAlertOptions();

		// Search and exact lookup remain visible; secondary filters start closed.
		const [showFilters, setShowFilters] = useState(false);
		const toggleFilters = useCallback(
			() => setShowFilters((open) => !open),
			[]
		);
		const activeCount = useMemo(() => countActiveFilters(filters), [filters]);

		return (
			<Card className="border-border bg-card">
				<CardContent className="p-0">
					<div className="flex flex-wrap items-end gap-3 p-3">
						<div className="flex min-w-0 flex-1 basis-full items-end gap-3 sm:basis-80">
							<div className="min-w-0 flex-1 space-y-1">
								<Label htmlFor="eidsr-search" className="text-xs">
									Search
								</Label>
								<Input
									id="eidsr-search"
									placeholder="Reporter, phone, message, location…"
									value={filters.search}
									onChange={(e) =>
										onFiltersChange({ search: e.target.value })
									}
									onKeyDown={(e) => {
										if (e.key === "Enter" && !isLoading) onApply();
									}}
									disabled={localIdActive}
									className="h-8 text-xs"
								/>
							</div>
							<div className="w-32 shrink-0 space-y-1">
								<Label htmlFor="eidsr-local-id" className="text-xs">
									Local ID lookup
								</Label>
								<Input
									id="eidsr-local-id"
									aria-describedby={localIdActive ? "eidsr-local-id-notice" : undefined}
									type="number"
									min={1}
									placeholder="e.g. 1"
									value={filters.localId}
									onChange={(e) =>
										onFiltersChange({ localId: e.target.value })
									}
									className="h-8 text-xs"
								/>
							</div>
						</div>
						<FiltersToggle
							open={showFilters}
							onToggle={toggleFilters}
							controls={FILTER_GRID_ID}
							activeCount={activeCount}
						/>
					</div>

					<div className="flex flex-wrap items-center gap-3 border-t border-border px-3 py-2.5">
						{leading && <div className="min-w-0 flex-1 basis-full lg:basis-auto">{leading}</div>}
						<div className="ml-auto flex shrink-0 items-center gap-2">
							<Button type="button" size="sm" variant="ghost" onClick={onClear} disabled={isLoading}>
								Clear
							</Button>
							<Button type="button" size="sm" onClick={onApply} disabled={isLoading}>
								Apply filters
							</Button>
						</div>
					</div>

					{localIdActive && (
						<p id="eidsr-local-id-notice" className="border-t border-border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
							Local ID set — loads a single SMS message. Other filters are ignored.
						</p>
					)}

					{/* Keep drafts mounted when the groups are collapsed. */}
					<div id={FILTER_GRID_ID} hidden={!showFilters} className="border-t border-border p-3">
						<div className="grid gap-4 lg:grid-cols-2">
							<fieldset className="min-w-0">
								<legend className="mb-2 text-xs font-semibold text-foreground">Location</legend>
								<div className="grid gap-3 sm:grid-cols-2">
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-district" className="text-xs">
											District / location
										</Label>
										<Input
											id="eidsr-district"
											placeholder="e.g. Kampala"
											value={filters.district}
											onChange={(e) =>
												onFiltersChange({ district: e.target.value })
											}
											disabled={localIdActive}
											className="h-8 text-xs"
										/>
									</div>
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-division" className="text-xs">
											Division
										</Label>
										<Input
											id="eidsr-division"
											placeholder="e.g. Kawempe"
											value={filters.division}
											onChange={(e) =>
												onFiltersChange({ division: e.target.value })
											}
											disabled={localIdActive}
											className="h-8 text-xs"
										/>
									</div>
								</div>
							</fieldset>
							<fieldset className="min-w-0">
								<legend className="mb-2 text-xs font-semibold text-foreground">Dates</legend>
								<div className="grid gap-3 sm:grid-cols-3">
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-from-date" className="text-xs">
											Event from
										</Label>
										<Input
											id="eidsr-from-date"
											type="date"
											value={filters.fromDate}
											onChange={(e) =>
												onFiltersChange({ fromDate: e.target.value })
											}
											disabled={localIdActive}
											className="h-8 text-xs"
										/>
									</div>
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-to-date" className="text-xs">
											Event to
										</Label>
										<Input
											id="eidsr-to-date"
											type="date"
											value={filters.toDate}
											onChange={(e) =>
												onFiltersChange({ toDate: e.target.value })
											}
											disabled={localIdActive}
											className="h-8 text-xs"
										/>
									</div>
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-updated-after" className="text-xs">
											Updated after
										</Label>
										<Input
											id="eidsr-updated-after"
											type="date"
											value={filters.updatedAfter}
											onChange={(e) =>
												onFiltersChange({ updatedAfter: e.target.value })
											}
											disabled={localIdActive}
											className="h-8 text-xs"
										/>
									</div>
								</div>
							</fieldset>
							<fieldset className="min-w-0 border-t border-border pt-3 lg:col-span-2">
								<legend className="mb-2 pr-2 text-xs font-semibold text-foreground">Record details</legend>
								<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-status" className="text-xs">
											Status
										</Label>
										<Select
											value={filters.status}
											onValueChange={(value) =>
												onFiltersChange({ status: value })
											}
											disabled={localIdActive}
										>
											<SelectTrigger id="eidsr-status" className="h-8 text-xs">
												<SelectValue placeholder="All" />
											</SelectTrigger>
											<SelectContent>
												{EIDSR_STATUS_FILTER_OPTIONS.map((option) => (
													<SelectItem key={option.value} value={option.value}>
														{option.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-disease" className="text-xs">
											Disease / syndrome
										</Label>
										<Input
											id="eidsr-disease"
											placeholder="e.g. Measles, Cholera"
											value={filters.disease}
											onChange={(e) =>
												onFiltersChange({ disease: e.target.value })
											}
											disabled={localIdActive}
											className="h-8 text-xs"
										/>
									</div>
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-sex" className="text-xs">
											Sex
										</Label>
										<Select
											value={filters.sex}
											onValueChange={(value) => onFiltersChange({ sex: value })}
											disabled={localIdActive}
										>
											<SelectTrigger id="eidsr-sex" className="h-8 text-xs">
												<SelectValue placeholder="Any sex" />
											</SelectTrigger>
											<SelectContent>
												{EIDSR_SEX_FILTER_OPTIONS.map((option) => (
													<SelectItem key={option.value} value={option.value}>
														{option.label}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-1 min-w-0">
										<Label htmlFor="eidsr-source" className="text-xs">
											Source of alert
										</Label>
										<Select
											value={filters.source}
											onValueChange={(value) =>
												onFiltersChange({ source: value })
											}
											disabled={localIdActive}
										>
											<SelectTrigger id="eidsr-source" className="h-8 text-xs">
												<SelectValue placeholder="Any source" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="all">Any source</SelectItem>
												{sourceOptions.map((option) => (
													<SelectItem key={option} value={option}>
														{option}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-1 min-w-0">
										<Label
											htmlFor="eidsr-forward-verification"
											className="text-xs"
										>
											Forwarding
										</Label>
										<Select
											value={filters.forwardVerification}
											onValueChange={(value) =>
												onFiltersChange({ forwardVerification: value })
											}
											disabled={localIdActive}
										>
											<SelectTrigger
												id="eidsr-forward-verification"
												className="h-8 text-xs"
											>
												<SelectValue placeholder="Any forwarding" />
											</SelectTrigger>
											<SelectContent>
												{EIDSR_FORWARD_VERIFICATION_FILTER_OPTIONS.map(
													(option) => (
														<SelectItem
															key={option.value}
															value={option.value}
														>
															{option.label}
														</SelectItem>
													)
												)}
											</SelectContent>
										</Select>
									</div>
								</div>
							</fieldset>
						</div>
					</div>

				</CardContent>
			</Card>
		);
	}
);

EidsrAlertsFilters.displayName = "EidsrAlertsFilters";
