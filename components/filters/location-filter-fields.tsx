"use client";

import { useEffect } from "react";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";
import { useLocationFilterOptions } from "@/hooks/use-location-filter-options";
import { describePicks, prunePicks, sameList, type LocationPicks } from "@/lib/location-filter";
import { cn } from "@/lib/utils";

interface LocationFilterFieldsProps {
	value: LocationPicks;
	onChange: (change: Partial<LocationPicks>) => void;
	/** Prefix for the trigger ids, unique per page ("register", "alerts", …). */
	idPrefix: string;
	/** Leave a level out, e.g. region for a user locked to one district. */
	hide?: { region?: boolean; district?: boolean; division?: boolean };
	/** Classes for each field's wrapper, to fit the host grid. */
	fieldClassName?: string;
	/** Classes for each field's label. */
	labelClassName?: string;
	/** Classes for each trigger. */
	triggerClassName?: string;
	/** A regional (REOC) account's area: the lists offer only that. */
	area?: { regions: readonly string[]; districts: readonly string[] };
	/** Districts the divisions come from when none is picked (a district-locked account's own). */
	divisionDistricts?: readonly string[];
	disabled?: boolean;
}

/**
 * The Region → District → Division filters as three multi-pick dropdowns,
 * each searchable, for any filter bar. Renders a fragment of three fields so
 * it drops into the host's grid.
 *
 * Picking regions narrows the district list to those regions and drops any
 * picked district outside them; picking districts lists their divisions
 * (a name two districts share appears once, saying which). The division
 * list waits for a district, as the hierarchy needs one.
 */
export function LocationFilterFields({
	value,
	onChange,
	idPrefix,
	hide = {},
	fieldClassName = "space-y-1 min-w-0",
	labelClassName = "text-[11px]",
	triggerClassName = "h-8 w-full text-xs",
	area,
	divisionDistricts,
	disabled,
}: LocationFilterFieldsProps) {
	// A district-locked account picks divisions inside its own district.
	const effectiveDistricts =
		value.districts.length === 0 && divisionDistricts?.length
			? [...divisionDistricts]
			: value.districts;
	const {
		regionOptions,
		regionsLoading,
		districtOptions,
		districtsLoading,
		districtsForRegions,
		divisionOptions,
		divisionsLoading,
		allowedDivisions,
		error,
	} = useLocationFilterOptions({
		regions: value.regions,
		districts: effectiveDistricts,
		divisions: value.divisions,
		area,
	});

	// Once a changed district pick's divisions have loaded, drop the picked
	// divisions none of the picked districts hold. Until then nothing is
	// pruned, so a slow network never silently clears a filter.
	useEffect(() => {
		if (effectiveDistricts.length === 0 || value.divisions.length === 0) return;
		const kept = prunePicks(value.divisions, allowedDivisions);
		if (!sameList(kept, value.divisions)) onChange({ divisions: kept });
	}, [allowedDivisions, effectiveDistricts.length, value.divisions, onChange]);

	const setRegions = (regions: string[]) => {
		const allowed = regions.length ? districtsForRegions(regions) : undefined;
		const districts = prunePicks(value.districts, allowed);
		onChange({
			regions,
			districts,
			// Divisions follow the districts; with none left, none can apply.
			divisions: districts.length ? value.divisions : [],
		});
	};

	const setDistricts = (districts: string[]) =>
		onChange({ districts, divisions: districts.length ? value.divisions : [] });

	const noDistrict = effectiveDistricts.length === 0;

	return (
		<>
			{!hide.region && (
				<div className={fieldClassName}>
					<Label htmlFor={`${idPrefix}-region-filter`} className={labelClassName}>
						Region
					</Label>
					<MultiSelect
						id={`${idPrefix}-region-filter`}
						options={regionOptions.map((r) => ({ value: r, label: r }))}
						selected={value.regions}
						onChange={setRegions}
						disabled={disabled}
						allLabel={regionsLoading && !area ? "Loading…" : area ? "All your regions" : "All regions"}
						countLabel={(n) => `${n} regions`}
						searchPlaceholder="Search regions…"
						emptyText={error ?? "No region matches."}
						align="start"
						className={triggerClassName}
					/>
				</div>
			)}
			{!hide.district && (
				<div className={fieldClassName}>
					<Label htmlFor={`${idPrefix}-district-filter`} className={labelClassName}>
						District
					</Label>
					<MultiSelect
						id={`${idPrefix}-district-filter`}
						options={districtOptions.map((d) => ({ value: d, label: d }))}
						selected={value.districts}
						onChange={setDistricts}
						disabled={disabled}
						allLabel={
							districtsLoading
								? "Loading…"
								: value.regions.length
									? `All in ${describePicks(value.regions, "region")}`
									: area
										? "All in your area"
										: "All districts"
						}
						countLabel={(n) => `${n} districts`}
						searchPlaceholder="Search districts…"
						emptyText={error ?? "No district matches."}
						align="start"
						className={triggerClassName}
					/>
				</div>
			)}
			{!hide.division && (
				<div className={fieldClassName}>
					<Label htmlFor={`${idPrefix}-division-filter`} className={labelClassName}>
						Division
					</Label>
					<MultiSelect
						id={`${idPrefix}-division-filter`}
						options={divisionOptions.map((d) => ({
							value: d.value,
							label: d.label,
							// Only worth saying when the picks span districts.
							description:
								effectiveDistricts.length > 1 && d.districts.length
									? d.districts.join(", ")
									: undefined,
						}))}
						selected={value.divisions}
						onChange={(divisions) => onChange({ divisions })}
						disabled={disabled || (noDistrict && value.divisions.length === 0)}
						allLabel={
							noDistrict
								? "Pick a district first"
								: divisionsLoading
									? "Loading…"
									: "All divisions"
						}
						countLabel={(n) => `${n} divisions`}
						searchPlaceholder="Search divisions…"
						emptyText={error ?? "No division matches."}
						align="start"
						className={cn(triggerClassName)}
						contentClassName="w-[300px]"
					/>
				</div>
			)}
		</>
	);
}
