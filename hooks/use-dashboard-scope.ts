import { useCallback, useMemo, useState } from "react";

import { areaLabel, assignedDistricts, assignedRegions, isDistrictScoped, isRegionScoped } from "@/lib/access";
import { useCurrentUser } from "@/hooks/use-current-user";
import { describePicks, toListParam, type LocationPicks } from "@/lib/location-filter";
import type { User } from "@/lib/auth";
import {
	resolveDashboardRange,
	DEFAULT_RANGE_PRESET,
	type DashboardRangeValue,
} from "@/components/dashboard/dashboard-range-picker";

/** "Gulu" → "Gulu district"; an official name ("Kampala District", "Masaka City") as is. */
function withDistrictWord(name: string): string {
	return /\s(district|city)$/i.test(name.trim()) ? name.trim() : `${name.trim()} district`;
}

/**
 * The page-level scope every dashboard figure is computed under: date range,
 * region, district and response type — plus who is looking, because a
 * district-scoped user (District Biostat) only ever sees their district and a
 * region-scoped user (REOC) only ever sees their region plus any districts
 * assigned to them. The backend enforces both; this hook only decides which
 * pickers to show.
 *
 * Shared by the indicator dashboard and the Summaries / Reports overview tab
 * so the two pages scope identically and their numbers reconcile.
 */
export interface DashboardScope {
	range: DashboardRangeValue;
	/** Picked regions / districts / divisions; empty for every one. */
	regions: string[];
	districts: string[];
	divisions: string[];
	/** The picks as the API takes them: comma-separated, or "all". */
	regionParam: string;
	districtParam: string;
	divisionParam: string;
	response: string;
	setRange: (range: DashboardRangeValue) => void;
	/**
	 * Change the region / district / division picks. The picker cascades
	 * (regions prune districts, districts prune divisions) before calling it.
	 */
	setLocation: (change: Partial<LocationPicks>) => void;
	setResponse: (response: string) => void;
	/** No date bound and no geography filter — "all-time, everywhere". */
	isUnbounded: boolean;

	user: User | null;
	scopedToDistrict: boolean;
	assignedDistrict: string | undefined;
	scopedToRegion: boolean;
	/** Every region a REOC covers (empty for other scopes). */
	assignedRegions: string[];
	/** Districts a REOC covers on top of its regions. */
	assignedDistricts: string[];
	/** One line describing what the figures cover, for the page subtitle. */
	scopeLabel: string;
}

export function useDashboardScope(): DashboardScope {
	const [range, setRange] = useState<DashboardRangeValue>(() =>
		resolveDashboardRange(DEFAULT_RANGE_PRESET)
	);
	const [location, setLocationState] = useState<LocationPicks>({
		regions: [],
		districts: [],
		divisions: [],
	});
	const { regions, districts, divisions } = location;
	const [response, setResponse] = useState<string>("all");

	// Current user (resolved after mount — localStorage is client-only).
	const user = useCurrentUser();
	const scopedToDistrict = isDistrictScoped(user);
	const assignedDistrict = user?.district?.trim();
	const scopedToRegion = isRegionScoped(user);
	const areaRegions = useMemo(() => assignedRegions(user), [user]);
	const extraDistricts = useMemo(() => assignedDistricts(user), [user]);

	const setLocation = useCallback((change: Partial<LocationPicks>) => {
		setLocationState((prev) => ({ ...prev, ...change }));
	}, []);

	const isUnbounded =
		!range.from &&
		!range.to &&
		districts.length === 0 &&
		regions.length === 0 &&
		divisions.length === 0;

	const districtText =
		districts.length === 1
			? withDistrictWord(districts[0])
			: describePicks(districts, "district");
	const regionText =
		regions.length === 1 ? `${regions[0]} region` : describePicks(regions, "region");

	const scopeLabel =
		scopedToDistrict && assignedDistrict
			? `Showing data for ${withDistrictWord(assignedDistrict)} only`
			: scopedToRegion && (areaRegions.length > 0 || extraDistricts.length > 0)
				? districtText
					? `Showing data for ${districtText} (${areaLabel(user)})`
					: regionText
						? `Showing data for ${regionText} (${areaLabel(user)})`
						: `Showing data for ${areaLabel(user)} only`
				: isUnbounded
					? "Showing all-time data"
					: "Showing data for the selected range";

	return {
		range,
		regions,
		districts,
		divisions,
		regionParam: toListParam(regions) ?? "all",
		districtParam: toListParam(districts) ?? "all",
		divisionParam: toListParam(divisions) ?? "all",
		response,
		setRange,
		setLocation,
		setResponse,
		isUnbounded,
		user,
		scopedToDistrict,
		assignedDistrict,
		scopedToRegion,
		assignedRegions: areaRegions,
		assignedDistricts: extraDistricts,
		scopeLabel,
	};
}
