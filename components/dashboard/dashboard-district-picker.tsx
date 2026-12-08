"use client";

import React, { memo, useMemo } from "react";
import { Label } from "@/components/ui/label";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import useSWR from "swr";
import { useDistrictOptions } from "@/hooks/use-district-options";
import { useRegionOptions } from "@/hooks/use-region-options";
import { fetchDistrictNamesByRegion } from "@/lib/fetch-admin-units";

interface DashboardDistrictPickerProps {
	/** Selected district name, or "all" for no district filter. */
	value: string;
	onChange: (value: string) => void;
	disabled?: boolean;
	/**
	 * Selected region name ("all"/undefined = none). When set, the district list
	 * is scoped to that region's districts (Region → District cascade).
	 */
	region?: string;
	/**
	 * A REOC's regions, used while no region is selected: the list is then the
	 * districts of all of them.
	 */
	areaRegions?: readonly string[];
	/**
	 * A REOC's own districts. When given, the list is the region's districts
	 * (if any) plus these — never the whole country.
	 */
	extraDistricts?: readonly string[];
}

export const DashboardDistrictPicker = memo<DashboardDistrictPickerProps>(
	({ value, onChange, disabled = false, region, areaRegions, extraDistricts }) => {
		// Resolve the region names in play → ids so the District list can be
		// scoped to them, mirroring the call-logs Region → District cascade. A
		// selected region wins; otherwise a REOC's own regions apply.
		const { regionOptions } = useRegionOptions(
			region === "all" ? "" : region
		);
		const regionIds = useMemo(() => {
			const names = region && region !== "all" ? [region] : (areaRegions ?? []);
			return names
				.map((name) => regionOptions.find((r) => r.name === name)?.id)
				.filter((id): id is number => id !== undefined);
		}, [region, areaRegions, regionOptions]);
		const singleRegionId = regionIds.length === 1 ? regionIds[0] : undefined;

		const { districts: regionDistricts, loading } = useDistrictOptions(
			value === "all" ? "" : value,
			singleRegionId
		);
		const { data: severalRegions } = useSWR(
			regionIds.length > 1 ? ["district-options-regions", ...regionIds] : null,
			async () => (await Promise.all(regionIds.map(fetchDistrictNamesByRegion))).flat()
		);
		const districts = useMemo(() => {
			const inRegions =
				regionIds.length > 1 ? (severalRegions ?? []) : singleRegionId ? regionDistricts : null;
			if (!extraDistricts) return inRegions ?? regionDistricts;
			return [...new Set([...(inRegions ?? []), ...extraDistricts])].sort((a, b) => a.localeCompare(b));
		}, [regionDistricts, severalRegions, extraDistricts, regionIds, singleRegionId]);

		return (
			<div className="space-y-1">
				<Label htmlFor="dashboard-district" className="text-[11px]">
					District
				</Label>
				<Select
					value={value}
					onValueChange={onChange}
					disabled={disabled || loading}
				>
					<SelectTrigger
						id="dashboard-district"
						className="h-8 w-[160px] text-xs"
					>
						<SelectValue
							placeholder={loading ? "Loading…" : "All Districts"}
						/>
					</SelectTrigger>
					<SelectContent>
						<SelectItem value="all">All Districts</SelectItem>
						{districts.map((district) => (
							<SelectItem key={district} value={district}>
								{district}
							</SelectItem>
						))}
					</SelectContent>
				</Select>
			</div>
		);
	}
);

DashboardDistrictPicker.displayName = "DashboardDistrictPicker";
