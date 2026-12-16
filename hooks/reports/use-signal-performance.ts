"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { useCurrentUser } from "@/hooks/use-current-user";
import { assignedDistricts, assignedRegions, isDistrictScoped, isRegionScoped } from "@/lib/access";
import { resolveDateRangePreset } from "@/lib/date-range-presets";
import { fetchDistrictUnits, fetchRegions, fetchSubcountiesByDistrict } from "@/lib/fetch-admin-units";
import { fetchSignalPerformance, type PerformanceFilterValues, type PerformanceLevel, type RegionalPerformanceReport } from "@/lib/fetch-reports";
import {
	performanceDistrictName, performanceDistrictOptions, areaDistrictOptions,
	sortPerformanceRows, type PerformanceSort,
} from "@/lib/regional-performance";
import { downloadRegionalPerformancePdf, downloadRegionalPerformancePptx, downloadRegionalPerformanceXlsx } from "@/lib/regional-performance-export";

export type PerformanceExportFormat = "pptx" | "pdf" | "xlsx";

const DOWNLOADERS: Record<
	PerformanceExportFormat,
	(report: RegionalPerformanceReport) => Promise<string>
> = {
	pptx: downloadRegionalPerformancePptx,
	pdf: downloadRegionalPerformancePdf,
	xlsx: downloadRegionalPerformanceXlsx,
};

const NO_FILTERS: PerformanceFilterValues = {
	regions: [],
	districts: [],
	division: "all",
	origin: "all",
};

/** Coordinates report filters, scoped options, loading, sorting and downloads. */
export function useSignalPerformance(level: PerformanceLevel) {
	// Month to date — the period the weekly deck's page reports.
	const [range, setRange] = useState(() => resolveDateRangePreset("month"));
	const [filters, setFilters] = useState<PerformanceFilterValues>(NO_FILTERS);
	const [sort, setSort] = useState<PerformanceSort>(null);
	// The table on screen and the pickers it was loaded for.
	const [loaded, setLoaded] = useState<{
		report: RegionalPerformanceReport;
		key: string;
	} | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState<PerformanceExportFormat | null>(null);
	const [lastFile, setLastFile] = useState<string | null>(null);
	const requestId = useRef(0);

	// Access scope: the server enforces it whatever is sent; the pickers only
	// mirror it so a scoped user is not offered choices that do nothing.
	const user = useCurrentUser();
	const scopedToDistrict = isDistrictScoped(user);
	const scopedToRegion = !scopedToDistrict && isRegionScoped(user);
	const assignedDistrict = user?.district?.trim() || "";
	const areaRegions = useMemo(() => assignedRegions(user), [user]);
	const extraDistricts = useMemo(() => assignedDistricts(user), [user]);

	const { data: regionUnits } = useSWR("region-options", fetchRegions);
	const { data: districtUnits } = useSWR("district-units", fetchDistrictUnits);

	// Regions that hold districts — the retired "West Nile" holds none (its
	// districts moved to Arua and Yumbe) and would only offer an empty pick.
	const regionOptions = useMemo(() => {
		const withDistricts = new Set((districtUnits ?? []).map((d) => d.regionId));
		return (regionUnits ?? [])
			.filter((r) => !districtUnits || withDistricts.has(r.id))
			.map((r) => r.name);
	}, [regionUnits, districtUnits]);

	// A REOC picks among its regions' districts and its own; everyone else
	// among the districts of the chosen regions.
	const districtOptions = useMemo(
		() =>
			scopedToRegion
				? areaDistrictOptions(districtUnits ?? [], regionUnits ?? [], areaRegions, extraDistricts)
				: performanceDistrictOptions(districtUnits ?? [], regionUnits ?? [], filters.regions),
		[districtUnits, regionUnits, scopedToRegion, areaRegions, extraDistricts, filters.regions]
	);

	// Divisions only mean something inside one district.
	const divisionDistrict = scopedToDistrict
		? performanceDistrictName(assignedDistrict)
		: filters.districts.length === 1
			? filters.districts[0]
			: "";
	const { data: divisionOptions, isLoading: divisionsLoading } = useSWR(
		divisionDistrict && districtUnits ? ["performance-divisions", divisionDistrict] : null,
		() => divisionsFor(districtUnits ?? [], divisionDistrict)
	);

	const setRegions = (regions: string[]) => {
		// A district outside the new regions would silently empty the table.
		const keep = new Set(
			performanceDistrictOptions(districtUnits ?? [], regionUnits ?? [], regions).map(
				(d) => d.name
			)
		);
		setFilters((f) => {
			const districts = f.districts.filter((d) => keep.has(d));
			return {
				...f,
				regions,
				districts,
				division: sameList(districts, f.districts) ? f.division : "all",
			};
		});
	};
	const setDistricts = (districts: string[]) =>
		setFilters((f) => ({
			...f,
			districts,
			division: sameList(districts, f.districts) ? f.division : "all",
		}));

	const activeFilters =
		filters.regions.length > 0 ||
		filters.districts.length > 0 ||
		filters.division !== "all" ||
		filters.origin !== "all";

	const valid =
		Boolean(range.fromDate && range.toDate) && range.fromDate <= range.toDate;
	const wantKey = JSON.stringify([
		range.fromDate,
		range.toDate,
		[...filters.regions].sort(),
		[...filters.districts].sort(),
		filters.division,
		filters.origin,
	]);
	const report = loaded?.report ?? null;

	const load = useCallback(async () => {
		if (!valid) return;
		const id = ++requestId.current;
		setLoading(true);
		setError(null);
		try {
			const next = await fetchSignalPerformance(level, range, filters);
			if (id !== requestId.current) return; // a newer request owns the table
			// An API older than the filters ignores them and answers for
			// everything — a table that silently disagrees with its pickers.
			const narrowed =
				filters.districts.length > 0 || filters.division !== "all" || filters.origin !== "all";
			if (narrowed && !next.filters) {
				setError(
					"The API server is out of date and ignored these filters. Restart the backend to pick up the new report."
				);
				return;
			}
			setLoaded({ report: next, key: wantKey });
		} catch (err) {
			if (id === requestId.current) {
				setError(
					err instanceof Error ? err.message : "Failed to load the report."
				);
			}
		} finally {
			if (id === requestId.current) setLoading(false);
		}
	}, [level, range, filters, valid, wantKey]);

	useEffect(() => {
		void load();
	}, [load]);

	// The rows in the order on screen — the downloads print the same order.
	const shown = useMemo(
		() =>
			report ? { ...report, rows: sortPerformanceRows(report.rows, level, sort) } : null,
		[report, level, sort]
	);

	async function handleDownload(format: PerformanceExportFormat) {
		if (!shown || busy) return;
		setBusy(format);
		setError(null);
		setLastFile(null);
		try {
			setLastFile(await DOWNLOADERS[format](shown));
		} catch (err) {
			setError(
				err instanceof Error
					? err.message
					: `Failed to generate the ${format.toUpperCase()}.`
			);
		} finally {
			setBusy(null);
		}
	}

	// Downloads are built from the table on screen, so they are offered only
	// while that table matches the pickers.
	const current = loaded !== null && !loading && loaded.key === wantKey;

	const clearFilters = useCallback(() => setFilters(NO_FILTERS), []);
	return {
		range, setRange, filters, setFilters, sort, setSort, loading, error, busy, lastFile,
		user, scopedToDistrict, scopedToRegion, assignedDistrict, regionOptions, districtOptions,
		divisionDistrict, divisionOptions, divisionsLoading, setRegions, setDistricts, activeFilters,
		load, shown, handleDownload, current, clearFilters,
	};
}

/** Divisions of a district as the tables name it — "Gulu" spans the Gulu
 * City and Gulu District units, so both units' divisions are offered. */
async function divisionsFor(
	units: { id: number; name: string }[],
	district: string
): Promise<string[]> {
	const target = district.toLowerCase();
	const ids = units
		.filter((u) => performanceDistrictName(u.name).toLowerCase() === target)
		.map((u) => u.id);
	const lists = await Promise.all(ids.map((id) => fetchSubcountiesByDistrict(id)));
	const names = new Map<string, string>();
	for (const o of lists.flat()) {
		const name = o.name.trim();
		if (name) names.set(name.toLowerCase(), name);
	}
	return [...names.values()].sort((a, b) => a.localeCompare(b));
}

function sameList(a: string[], b: string[]): boolean {
	return a.length === b.length && a.every((x, i) => x === b[i]);
}

