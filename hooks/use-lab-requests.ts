"use client";

import { useCallback } from "react";
import useSWR, { useSWRConfig } from "swr";

import {
	fetchAlertLabRequests,
	fetchLabFacilities,
	fetchLabRequestPayload,
	fetchLabRequests,
	fetchLabSubDiseases,
	type LabFacilityQuery,
	type LabRequestQuery,
} from "@/lib/lab-requests-api";

/** SWR key roots, so a create or resend can refresh every tab at once. */
export const LAB_REQUESTS_KEY = "lab-requests";
export const ALERT_LAB_REQUESTS_KEY = "alert-lab-requests";

/**
 * One page of a Lab Requests tab, with every tab's count.
 *
 * Polls every 30 seconds while the page is open: results arrive from the lab on
 * their own schedule, and a request moving from Pending results to Results is
 * the event people sit on this page waiting for.
 */
export function useLabRequests(query: LabRequestQuery) {
	const { data, error, isLoading, isValidating, mutate } = useSWR(
		[LAB_REQUESTS_KEY, query],
		() => fetchLabRequests(query),
		{ keepPreviousData: true, refreshInterval: 30_000, revalidateOnFocus: true }
	);
	return {
		page: data,
		loading: isLoading,
		validating: isValidating,
		error: error instanceof Error ? error.message : null,
		refetch: mutate,
	};
}

/** Every lab request raised on one signal; null id fetches nothing. */
export function useAlertLabRequests(alertId: number | null) {
	const { data, error, isLoading } = useSWR(
		alertId ? [ALERT_LAB_REQUESTS_KEY, alertId] : null,
		() => fetchAlertLabRequests(alertId as number),
		{ revalidateOnFocus: false }
	);
	return {
		requests: data ?? [],
		loading: isLoading,
		error: error instanceof Error ? error.message : null,
	};
}

/** Refresh every cached lab-request list after a write. */
export function useInvalidateLabRequests() {
	const { mutate } = useSWRConfig();
	return useCallback(() => {
		void mutate(
			(key) =>
				Array.isArray(key) &&
				(key[0] === LAB_REQUESTS_KEY || key[0] === ALERT_LAB_REQUESTS_KEY)
		);
	}, [mutate]);
}

/**
 * CPHL's disease catalogue for the request form. It changes only when the
 * server's snapshot does, so it is fetched once per session; null fetches
 * nothing (the form is closed).
 */
export function useLabSubDiseases(enabled: boolean) {
	const { data, error, isLoading } = useSWR(enabled ? "lab-sub-diseases" : null, fetchLabSubDiseases, {
		revalidateOnFocus: false,
		revalidateIfStale: false,
		dedupingInterval: 60 * 60_000,
	});
	return {
		subDiseases: data ?? [],
		loading: isLoading,
		error: error instanceof Error ? error.message : null,
	};
}

/**
 * One page of CPHL's facility register for the request form's picker; null
 * fetches nothing (the form is closed). While the server is still pulling the
 * register for the first time it polls, so the list appears when it lands.
 */
export function useLabFacilities(query: LabFacilityQuery | null) {
	const { data, error, isLoading } = useSWR(
		query ? ["lab-facilities", query] : null,
		() => fetchLabFacilities(query as LabFacilityQuery),
		{
			keepPreviousData: true,
			revalidateOnFocus: false,
			refreshInterval: (latest) => (latest?.syncing && !latest.syncedAt ? 10_000 : 0),
		}
	);
	return {
		page: data,
		loading: isLoading,
		error: error instanceof Error ? error.message : null,
	};
}

/** What was sent to the lab for one request; null fetches nothing. */
export function useLabRequestPayload(id: number | null) {
	const { data, error, isLoading } = useSWR(
		id ? ["lab-request-payload", id] : null,
		() => fetchLabRequestPayload(id as number),
		{ revalidateOnFocus: false }
	);
	return {
		sent: data,
		loading: isLoading,
		error: error instanceof Error ? error.message : null,
	};
}
