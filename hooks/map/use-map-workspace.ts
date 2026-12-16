"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
	resolveDashboardRange,
	DEFAULT_RANGE_PRESET,
	type DashboardRangeValue,
} from "@/components/dashboard/dashboard-range-picker";
import { alertResponse } from "@/constants";
import { useGeoLayers } from "@/hooks/use-geo-layers";
import { toYmd } from "@/lib/geo-map-analytics";
import type { GeoQuery } from "@/lib/fetch-geo";

/** Live mode re-polls every minute (see LIVE_REFRESH_MS in the explorer). */
const LIVE_REFRESH_MS = 60_000;

/**
 * localStorage key remembering whether the side panel is shown. Kept from the
 * old "Top 10 districts" panel so the preference carries over to Insights,
 * which still opens with that ranking.
 */
const INSIGHTS_VISIBLE_KEY = "map-top-districts-visible";

function readFlag(key: string, fallback: boolean): boolean {
	try {
		const v = localStorage.getItem(key);
		return v === null ? fallback : v !== "0";
	} catch {
		return fallback;
	}
}

function writeFlag(key: string, value: boolean): void {
	try {
		localStorage.setItem(key, value ? "1" : "0");
	} catch {
		/* storage blocked — the choice just isn't remembered */
	}
}

const RESPONSE_NAMES = new Map(alertResponse.map((r) => [r.code, r.name]));

function summarise(values: string[], all: string, nameOf: (v: string) => string): string {
	if (values.length === 0) return all;
	const names = values.map(nameOf);
	return names.length <= 2 ? names.join(", ") : `${names.slice(0, 2).join(", ")} +${names.length - 2} more`;
}

/** Coordinates map filters, live polling and the saved insights-panel preference. */
export function useMapWorkspace() {
	const [range, setRange] = useState<DashboardRangeValue>(() =>
		resolveDashboardRange(DEFAULT_RANGE_PRESET)
	);
	const [responses, setResponses] = useState<string[]>([]);
	const [outcomes, setOutcomes] = useState<string[]>([]);
	const [live, setLive] = useState(false);
	const [timelineOpen, setTimelineOpen] = useState(false);
	// Shown by default; the preference persists across visits. Read after mount
	// so the server and first client render agree (no hydration mismatch).
	const [insightsOpen, setInsightsOpen] = useState(true);
	useEffect(() => {
		setInsightsOpen(readFlag(INSIGHTS_VISIBLE_KEY, true));
	}, []);
	const changeInsightsOpen = useCallback((open: boolean) => {
		setInsightsOpen(open);
		writeFlag(INSIGHTS_VISIBLE_KEY, open);
	}, []);

	// Live updates only make sense when the window reaches today.
	const today = toYmd(new Date());
	const liveAvailable = !range.to || range.to >= today;
	useEffect(() => {
		if (!liveAvailable) setLive(false);
	}, [liveAvailable]);

	const query: GeoQuery = useMemo(
		() => ({
			fromDate: range.from || undefined,
			toDate: range.to || undefined,
			responses: responses.length ? responses : undefined,
			outcomes: outcomes.length ? outcomes : undefined,
		}),
		[range.from, range.to, responses, outcomes]
	);

	const responseOptions = useMemo(
		() => alertResponse.map((r) => ({ value: r.code, label: r.name })),
		[]
	);

	const { regions, districts, loading, validating, error, refetch } =
		useGeoLayers(query, { refreshInterval: live ? LIVE_REFRESH_MS : 0 });

	const toggleResponse = useCallback((value: string) => {
		setResponses((prev) =>
			prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
		);
	}, []);
	const toggleOutcome = useCallback((value: string) => {
		setOutcomes((prev) =>
			prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value]
		);
	}, []);

	const rangeLabel =
		range.from && range.to
			? `${range.from} to ${range.to}`
			: range.from
				? `From ${range.from}`
				: range.to
					? `Through ${range.to}`
					: "All time";
	const filterLabel = [
		summarise(responses, "All response types", (v) => RESPONSE_NAMES.get(v) ?? v),
		summarise(outcomes, "All outcomes", (v) => v),
	].join(" · ");

	return {
		setRange, responses, setResponses, outcomes, setOutcomes,
		live, setLive, liveAvailable, timelineOpen, setTimelineOpen,
		insightsOpen, changeInsightsOpen, query, responseOptions,
		regions, districts, loading, validating, error, refetch,
		toggleResponse, toggleOutcome, rangeLabel, filterLabel,
	};
}
