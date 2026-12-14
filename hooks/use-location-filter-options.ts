"use client";

import { useCallback, useMemo } from "react";
import useSWR from "swr";
import {
	fetchDistrictUnits,
	fetchRegions,
	fetchSubcountiesByDistrict,
	type AdminUnitOption,
} from "@/lib/fetch-admin-units";

/** A division option; `districts` names every picked district it sits in. */
export interface DivisionFilterOption {
	value: string;
	label: string;
	districts: string[];
}

const byName = (a: string, b: string) => a.localeCompare(b);

/**
 * Options for the multi-pick Region → District → Division filters, from the
 * admin-units hierarchy.
 *
 * Regions and districts load once (two small lists, shared by every filter
 * bar through SWR) and the district list is narrowed in the browser by the
 * picked regions' ids, so picking several regions costs no extra request.
 * Divisions are fetched per picked district and merged: a name two picked
 * districts share appears once, listing both, because the server matches a
 * division by name inside the picked districts.
 *
 * Picks that are not in the hierarchy (an old link, a legacy spelling) stay
 * visible in their list, so they can still be seen and removed.
 *
 * `area` is a regional (REOC) account's own regions and extra districts: the
 * lists then offer only those, never the whole country. The server enforces
 * the same area whatever is sent; this only keeps the lists honest.
 */
export function useLocationFilterOptions({
	regions,
	districts,
	divisions = [],
	area,
}: {
	regions: readonly string[];
	districts: readonly string[];
	divisions?: readonly string[];
	area?: { regions: readonly string[]; districts: readonly string[] };
}) {
	const regionQuery = useSWR("location-filter:regions", fetchRegions);
	const districtQuery = useSWR("location-filter:districts", fetchDistrictUnits);

	const regionUnits = regionQuery.data;
	const districtUnits = districtQuery.data;

	const regionOptions = useMemo(
		() =>
			withExtras(
				area ? [...area.regions].sort(byName) : (regionUnits ?? []).map((r) => r.name),
				regions
			),
		[regionUnits, regions, area]
	);

	/**
	 * The district names the given regions allow, or every district when no
	 * region is picked. undefined while the lists are still loading.
	 */
	const districtsForRegions = useCallback(
		(picked: readonly string[]): string[] | undefined => {
			if (!districtUnits) return undefined;
			// No region picked: every district, or a REOC's whole area.
			const scope = picked.length ? picked : area?.regions;
			if (!scope) return uniqueNames(districtUnits);
			if (!regionUnits) return undefined;
			const wanted = new Set(scope.map((r) => r.toLowerCase()));
			const ids = new Set(
				regionUnits.filter((r) => wanted.has(r.name.toLowerCase())).map((r) => r.id)
			);
			const inRegions = uniqueNames(
				districtUnits.filter((d) => d.regionId != null && ids.has(d.regionId))
			);
			// A REOC's extra districts belong to the area, not to a region pick.
			return picked.length || !area?.districts.length
				? inRegions
				: withExtras(inRegions, area.districts);
		},
		[districtUnits, regionUnits, area]
	);

	const allowedDistricts = useMemo(
		() => districtsForRegions(regions),
		[districtsForRegions, regions]
	);
	const districtOptions = useMemo(
		() => withExtras(allowedDistricts ?? [], districts),
		[allowedDistricts, districts]
	);

	// Subcounties of every picked district, one request per district id,
	// fetched together. The key is the sorted id list, so re-ordering picks
	// does not refetch.
	const districtIds = useMemo(() => {
		if (!districtUnits || districts.length === 0) return [];
		const wanted = new Set(districts.map((d) => d.toLowerCase()));
		return districtUnits
			.filter((d) => wanted.has(d.name.toLowerCase()))
			.map((d) => d.id)
			.sort((a, b) => a - b);
	}, [districtUnits, districts]);

	const divisionQuery = useSWR(
		districtIds.length ? ["location-filter:divisions", districtIds.join(",")] : null,
		async () => {
			const lists = await Promise.all(
				districtIds.map(async (id) => ({
					district: districtUnits?.find((d) => d.id === id)?.name ?? "",
					subcounties: await fetchSubcountiesByDistrict(id),
				}))
			);
			return mergeDivisions(lists);
		}
	);

	const divisionsReady =
		districts.length > 0 && Boolean(districtUnits) && (districtIds.length === 0 || Boolean(divisionQuery.data));

	const divisionOptions = useMemo<DivisionFilterOption[]>(() => {
		const loaded = divisionQuery.data ?? [];
		const known = new Set(loaded.map((d) => d.value.toLowerCase()));
		const extras = divisions
			.filter((d) => !known.has(d.toLowerCase()))
			.map((d) => ({ value: d, label: d, districts: [] }));
		return [...loaded, ...extras].sort((a, b) => byName(a.label, b.label));
	}, [divisionQuery.data, divisions]);

	const allowedDivisions = useMemo(
		() => (divisionsReady ? (divisionQuery.data ?? []).map((d) => d.value) : undefined),
		[divisionsReady, divisionQuery.data]
	);

	const error =
		regionQuery.error || districtQuery.error || divisionQuery.error
			? "Couldn't load the place lists. Check the connection and reload."
			: null;

	return {
		regionOptions,
		regionsLoading: regionQuery.isLoading,
		districtOptions,
		districtsLoading: districtQuery.isLoading || (regions.length > 0 && regionQuery.isLoading),
		/** District names the current region picks allow; undefined while loading. */
		allowedDistricts,
		districtsForRegions,
		divisionOptions,
		divisionsLoading: divisionQuery.isLoading,
		/** Division names the current district picks allow; undefined while loading. */
		allowedDivisions,
		error,
	};
}

function uniqueNames(units: AdminUnitOption[]): string[] {
	const byKey = new Map<string, string>();
	for (const u of units) {
		const name = u.name.trim();
		if (name && !byKey.has(name.toLowerCase())) byKey.set(name.toLowerCase(), name);
	}
	return Array.from(byKey.values()).sort(byName);
}

function withExtras(names: string[], picked: readonly string[]): string[] {
	const known = new Set(names.map((n) => n.toLowerCase()));
	const extras = picked.filter((p) => !known.has(p.toLowerCase()));
	return extras.length ? [...names, ...extras].sort(byName) : names;
}

/** Merge per-district subcounty lists into one option per name. */
export function mergeDivisions(
	lists: { district: string; subcounties: AdminUnitOption[] }[]
): DivisionFilterOption[] {
	const byKey = new Map<string, DivisionFilterOption>();
	for (const { district, subcounties } of lists) {
		for (const s of subcounties) {
			const name = s.name.trim();
			if (!name) continue;
			const key = name.toLowerCase();
			const entry = byKey.get(key) ?? { value: name, label: name, districts: [] };
			if (district && !entry.districts.includes(district)) entry.districts.push(district);
			byKey.set(key, entry);
		}
	}
	return Array.from(byKey.values()).sort((a, b) => byName(a.label, b.label));
}
