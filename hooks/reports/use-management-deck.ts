"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import hotToast from "react-hot-toast";
import { resolveDateRangePreset } from "@/lib/date-range-presets";
import { fetchManagementReport, type ManagementReport } from "@/lib/fetch-reports";
import { fetchGeoDistricts, fetchGeoRegions, type GeoFeatureCollection } from "@/lib/fetch-geo";
import { buildDeck, previousPeriod } from "@/lib/management-report-deck";
import { filterDistrictsToRegions, renderDistrictChoropleth } from "@/lib/management-report-map";
import {
	defaultDeckConfig, loadDeckConfig, loadSavedTemplates, saveDeckConfig,
	saveSavedTemplates, themeFromDesign, type DeckConfig, type DeckTemplate,
} from "@/lib/management-report-config";

/**
 * The map slide shows the distribution of ISSUED alerts, so its district
 * counts are scoped by the same stage key the Alerts page lists
 * (services.StagePredicate "alert") — the N in the map title and the
 * shading then count the same signals.
 */
const ALERT_STAGE = "alert";

/** "West Nile" is the legacy name for today's Arua + Yumbe regions. */
const LEGACY_REGIONS: Record<string, string[]> = { "west nile": ["arua", "yumbe"] };

interface DeckData {
	report: ManagementReport;
	previous: ManagementReport | null;
	geo: GeoFeatureCollection | null;
	key: string;
}

/** This month, the 1st to today — the period every summary tab opens on. */
function defaultDeckRange(): { fromDate: string; toDate: string } {
	return resolveDateRangePreset("month");
}

/** Owns persisted deck settings, report loading and the resolved presentation. */
export function useManagementDeck() {
	const [range, setRange] = useState(defaultDeckRange);
	const [config, setConfig] = useState<DeckConfig>(defaultDeckConfig);
	const [hydrated, setHydrated] = useState(false);
	const [savedTemplates, setSavedTemplates] = useState<DeckTemplate[]>([]);
	const [data, setData] = useState<DeckData | null>(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [reloadTick, setReloadTick] = useState(0);
	const [selected, setSelected] = useState(0);
	const [geoRegions, setGeoRegions] = useState<{ name: string; uid: string }[]>([]);
	const reqId = useRef(0);
	const geoCache = useRef<{ key: string; value: Promise<GeoFeatureCollection | null> } | null>(null);
	const warnedStorage = useRef(false);

	// Restore persisted settings after mount (localStorage is client-only, so
	// the first render uses defaults to keep server/client markup in agreement).
	useEffect(() => {
		setConfig(loadDeckConfig());
		setSavedTemplates(loadSavedTemplates());
		setHydrated(true);
	}, []);

	// Persist (debounced — a logo makes the JSON a few hundred KB).
	useEffect(() => {
		if (!hydrated) return;
		const t = setTimeout(() => {
			if (!saveDeckConfig(config) && !warnedStorage.current) {
				warnedStorage.current = true;
				hotToast.error("These settings are too large to remember in this browser — try a smaller image.");
			}
		}, 400);
		return () => clearTimeout(t);
	}, [config, hydrated]);

	// Region names + uids for the scope picker and the map crop.
	useEffect(() => {
		fetchGeoRegions({}, { countsOnly: true })
			.then((fc) =>
				setGeoRegions(
					fc.features
						.map((f) => ({ name: f.properties.name, uid: f.properties.uid }))
						.sort((a, b) => a.name.localeCompare(b.name))
				)
			)
			.catch(() => setGeoRegions([]));
	}, []);

	const updateConfig = useCallback((patch: Partial<DeckConfig>) => {
		setConfig((prev) => ({ ...prev, ...patch }));
	}, []);

	const replaceConfig = useCallback((next: DeckConfig) => setConfig(next), []);

	const updateTemplates = useCallback((list: DeckTemplate[]) => {
		setSavedTemplates(list);
		if (!saveSavedTemplates(list)) hotToast.error("Could not save templates in this browser (storage full).");
	}, []);

	const valid = Boolean(range.fromDate && range.toDate) && range.fromDate <= range.toDate;
	const content = config.content;

	/* -------------------------- data -------------------------- */

	const fetchKey = JSON.stringify({
		f: range.fromDate,
		t: range.toDate,
		d: [...config.focusDiseases].sort(),
		r: [...content.regions].sort(),
		c: content.compareWithPrevious,
		n: content.narrativesLimit,
		k: content.topDistricts,
		x: reloadTick,
	});

	useEffect(() => {
		if (!hydrated || !valid) return;
		const id = ++reqId.current;
		setLoading(true);
		setError(null);
		const geoKey = `${range.fromDate}|${range.toDate}`;
		// Debounced so typing a date doesn't fire a request per keystroke.
		const timer = setTimeout(async () => {
			try {
				if (!geoCache.current || geoCache.current.key !== geoKey) {
					geoCache.current = {
						key: geoKey,
						value: fetchGeoDistricts("", { fromDate: range.fromDate, toDate: range.toDate, stage: ALERT_STAGE }).catch(() => null),
					};
				}
				const prev = previousPeriod(range.fromDate, range.toDate);
				const [report, previous, geo] = await Promise.all([
					fetchManagementReport(range, {
						focusDiseases: config.focusDiseases,
						regions: content.regions,
						topDistricts: content.topDistricts,
						detailsLimit: content.narrativesLimit,
					}),
					content.compareWithPrevious
						? fetchManagementReport(prev, { regions: content.regions, topDistricts: 3, detailsLimit: 1 }).catch(() => null)
						: Promise.resolve(null),
					geoCache.current.value,
				]);
				if (id !== reqId.current) return;
				setData({ report, previous, geo, key: fetchKey });
			} catch (err) {
				if (id !== reqId.current) return;
				setError(err instanceof Error ? err.message : "Failed to load the report.");
			} finally {
				if (id === reqId.current) setLoading(false);
			}
		}, data ? 450 : 0);
		return () => clearTimeout(timer);
		// fetchKey captures every input that changes the server payload.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [fetchKey, hydrated, valid]);

	/* -------------------------- deck -------------------------- */

	const deferredConfig = useDeferredValue(config);
	const theme = useMemo(() => themeFromDesign(deferredConfig.design), [deferredConfig.design]);
	const mapEnabled = deferredConfig.slides.some((s) => s.kind === "map" && s.enabled);
	const regionUids = useMemo(() => {
		const wanted = new Set(
			deferredConfig.content.regions.flatMap((r) => LEGACY_REGIONS[r.toLowerCase()] ?? [r.toLowerCase()])
		);
		return geoRegions.filter((g) => wanted.has(g.name.toLowerCase())).map((g) => g.uid);
	}, [deferredConfig.content.regions, geoRegions]);

	const mapImage = useMemo(() => {
		if (!mapEnabled || !data?.geo) return null;
		const geo = filterDistrictsToRegions(data.geo, regionUids);
		return renderDistrictChoropleth(geo, {
			ramp: theme.mapRamp,
			labels: deferredConfig.content.mapLabels,
		});
	}, [mapEnabled, data?.geo, regionUids, theme.mapRamp, deferredConfig.content.mapLabels]);

	const deck = useMemo(() => {
		if (!data) return null;
		return buildDeck({
			report: data.report,
			previous: deferredConfig.content.compareWithPrevious ? data.previous : null,
			map: mapImage,
			config: deferredConfig,
		});
	}, [data, mapImage, deferredConfig]);

	const { pageCounts, firstIndex } = useMemo(() => {
		const pageCounts: Record<string, number> = {};
		const firstIndex: Record<string, number> = {};
		deck?.slides.forEach((s, i) => {
			pageCounts[s.itemId] = (pageCounts[s.itemId] ?? 0) + 1;
			if (firstIndex[s.itemId] === undefined) firstIndex[s.itemId] = i;
		});
		return { pageCounts, firstIndex };
	}, [deck]);

	const total = deck?.slides.length ?? 0;
	const safeSelected = Math.min(selected, Math.max(0, total - 1));
	const activeItemId = deck?.slides[safeSelected]?.itemId ?? null;
	const regionOptions = useMemo(() => geoRegions.map((g) => ({ value: g.name, label: g.name })), [geoRegions]);
	const stale = data !== null && data.key !== fetchKey;

	// A slide added a moment ago isn't in the (deferred) deck yet — remember it
	// and jump to it as soon as the rebuilt deck contains it.
	const [pendingItem, setPendingItem] = useState<string | null>(null);
	const onSelectItem = useCallback(
		(itemId: string) => {
			const idx = firstIndex[itemId];
			if (idx !== undefined) setSelected(idx);
			else setPendingItem(itemId);
		},
		[firstIndex]
	);
	useEffect(() => {
		if (!pendingItem) return;
		const idx = firstIndex[pendingItem];
		if (idx !== undefined) {
			setSelected(idx);
			setPendingItem(null);
		}
	}, [firstIndex, pendingItem]);

	const reload = useCallback(() => setReloadTick((n) => n + 1), []);

	return {
		range, setRange, config, updateConfig, replaceConfig, savedTemplates, updateTemplates,
		data, loading, error, reload, valid, content, deferredConfig, deck,
		pageCounts, activeItemId, regionOptions, stale, total, safeSelected, setSelected, onSelectItem,
	};
}
