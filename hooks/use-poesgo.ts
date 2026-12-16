"use client";

import useSWR from "swr";

import {
	fetchPoeRecord,
	fetchPoesgoAlerts,
	type PoesgoAlertsQuery,
} from "@/lib/poesgo";

/**
 * The POE record behind one signal. Fetched only for a signal poesGo sent
 * (pass a null id otherwise). `record` is null once loaded when the server
 * holds none.
 */
export function usePoeRecord(alertId: number | null | undefined) {
	const { data, error, isLoading, mutate } = useSWR(
		alertId ? ["poe-record", alertId] : null,
		() => fetchPoeRecord(alertId as number),
		{ revalidateOnFocus: false }
	);
	return {
		record: data ?? null,
		loaded: data !== undefined,
		loading: isLoading,
		error: error instanceof Error ? error.message : null,
		retry: () => void mutate(),
	};
}

/**
 * One page of a poesGo list, with every list's count. Polls each minute while
 * the page is open: alerts arrive on their own, and the overdue list grows by
 * the clock alone.
 */
export function usePoesgoAlerts(query: PoesgoAlertsQuery) {
	const { data, error, isLoading, isValidating, mutate } = useSWR(
		["poesgo-alerts", query],
		() => fetchPoesgoAlerts(query),
		{ keepPreviousData: true, refreshInterval: 60_000, revalidateOnFocus: true }
	);
	return {
		page: data,
		loading: isLoading,
		validating: isValidating,
		error: error instanceof Error ? error.message : null,
		refetch: mutate,
	};
}
