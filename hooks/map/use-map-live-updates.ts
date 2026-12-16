"use client";

import { useEffect, useRef, useState } from "react";
import hotToast from "react-hot-toast";
import { geoFilterKey } from "@/hooks/use-geo-layers";
import type { GeoFeatureCollection, GeoQuery } from "@/lib/fetch-geo";

const FLASH_MS = 9_000;
const EMPTY_SET: ReadonlySet<string> = new Set();

/** Compare only settled counts from the same query before announcing live additions. */
export function useMapLiveUpdates({ query, regions, districts, loading, subLoading, live, countByUid }: {
	query: GeoQuery;
	regions: GeoFeatureCollection | undefined;
	districts: GeoFeatureCollection | undefined;
	loading: boolean;
	subLoading: boolean;
	live: boolean;
	countByUid: Map<string, number>;
}) {
	const [flashUids, setFlashUids] = useState<ReadonlySet<string>>(EMPTY_SET);
	const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
	const queryKey = `${query.fromDate ?? ""}|${query.toDate ?? ""}|${geoFilterKey(query)}`;
	const liveBaseline = useRef<{ key: string; counts: Map<string, number> } | null>(null);
	useEffect(() => {
		// Only settled data for the current query may become the baseline: while
		// a filter change loads, SWR still hands back the previous filter's
		// counts, and diffing across filters would flash phantom "new" signals.
		if (!regions || !districts || loading || subLoading) return;
		const last = liveBaseline.current;
		liveBaseline.current = { key: queryKey, counts: countByUid };
		if (!live || !last || last.key !== queryKey) return;
		const risen: string[] = [];
		for (const [uid, c] of countByUid) {
			const before = last.counts.get(uid);
			if (before !== undefined && c > before) risen.push(uid);
		}
		if (risen.length === 0) return;
		setFlashUids((prev) => new Set([...prev, ...risen]));
		const byDistrict = districts.features
			.map((f) => ({ name: f.properties.name, d: f.properties.count - (last.counts.get(f.properties.uid) ?? f.properties.count) }))
			.filter((x) => x.d > 0)
			.sort((a, b) => b.d - a.d);
		const added = byDistrict.reduce((s, x) => s + x.d, 0);
		if (added > 0) {
			const where = byDistrict
				.slice(0, 3)
				.map((x) => `${x.name} +${x.d}`)
				.join(", ");
			hotToast(`${added} new signal${added === 1 ? "" : "s"} — ${where}${byDistrict.length > 3 ? "…" : ""}`, {
				icon: "📍",
				duration: 7000,
			});
		}
	}, [countByUid, regions, districts, loading, subLoading, live, queryKey]);

	useEffect(() => {
		if (flashUids.size === 0) return;
		const id = setTimeout(() => setFlashUids(EMPTY_SET), FLASH_MS);
		return () => clearTimeout(id);
	}, [flashUids]);

	useEffect(() => {
		if (regions) setLastUpdated(new Date());
	}, [regions]);

	return { flashUids, lastUpdated };
}
