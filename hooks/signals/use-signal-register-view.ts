"use client";

import { useEffect, useMemo, useRef } from "react";
import type { ColumnFiltersState } from "@tanstack/react-table";
import { useSearchParams } from "next/navigation";
import type { useCallLogsData } from "@/hooks/use-call-logs-data";
import { useDashboardLinkedScope } from "@/hooks/signals/use-dashboard-linked-scope";
import { parseSignalOriginFilter } from "@/lib/signal-origin";
import { STAGE_DISCARDED, STAGE_FEEDBACK, isQueueStage } from "@/lib/pipeline";
import {
	VIEW_TRIAGED, VIEW_UNTRIAGED, registerViewFilters,
	registerViewFromParams, registerViewStage,
} from "@/lib/register-view";

type RegisterFilters = Pick<ReturnType<typeof useCallLogsData>, "setFilters" | "setColumnFilters">;

/** Keeps URL navigation and register filters in step without undoing manual edits. */
export function useSignalRegisterView({ setFilters, setColumnFilters }: RegisterFilters) {
	// The view this page is standing in, owned by the URL so a tab is a
	// shareable destination rather than a filter someone has to rebuild. An
	// unrecognised ?stage= is ignored, which shows the register rather than an
	// empty list with no explanation.
	const searchParams = useSearchParams();
	const rawStage = searchParams?.get("stage") ?? null;
	const stageParam = isQueueStage(rawStage) ? rawStage : null;
	// Null for the queues that are not one of the four tabs: the feedback queue
	// (sidebar "Risk Assessed") and the discard archive (sidebar "Discarded
	// Events"). Those keep their own list, without a tab strip offering to
	// navigate out of the queue that was asked for.
	const view = registerViewFromParams(searchParams?.get("view"), stageParam);
	// The discard archive is a destination of its own, reached from the sidebar
	// rather than from inside the Triaged queue: nothing is due on any row, so
	// the only thing each row has left to say is WHICH gate closed it, and that
	// column is the reason this flag exists.
	const showingDiscarded = stageParam === STAGE_DISCARDED;
	// The Risk and Response columns earn their width only on the Risk Assessed
	// list, which is the feedback queue: every row there has been scored, so the
	// columns read as data. On the queues ahead of it a signal is not assessed
	// YET, so the same columns answer "Not assessed" / "Pending" on every row —
	// work flagged as owed that the pipeline has not reached.
	const showingRiskAssessed = stageParam === STAGE_FEEDBACK;
	// The Verified column, by the same rule. On Untriaged nothing has reached
	// verification yet, and the Triaged tab is the queue WAITING on it — both
	// answer "Pending" on every row. The discard archive already carries
	// "Discarded at", which names the gate that closed the signal and so says
	// the same thing with the reason attached. It stays on All and on the
	// later queues, where rows genuinely differ.
	const showingVerification = view !== VIEW_UNTRIAGED && view !== VIEW_TRIAGED;
	// The gate this view stands at — drives the page heading and the pipeline
	// strip's highlight, so landing on Untriaged reads as "Awaiting triage"
	// rather than as an unexplained partial register.
	const viewStage = registerViewStage(view) ?? stageParam;

	// Apply a view's filters ONCE per URL change, keyed by what the URL asked
	// for. Re-applying whenever the filters drift would undo any refinement the
	// user then makes in the filter bar (picking Verified inside the Untriaged
	// tab would snap straight back).
	const appliedViewRef = useRef<string | null>(null);
	useEffect(() => {
		const wanted = view ? `view:${view}` : `stage:${stageParam ?? ""}`;
		if (appliedViewRef.current === wanted) return;
		appliedViewRef.current = wanted;
		setFilters({
			...(view
				? registerViewFilters(view)
				: { stage: stageParam ?? "", verification: "all" }),
			// A level chip belongs to the Discarded Events list; leaving and
			// coming back opens it on every level again.
			discardLevel: "all",
		});
		// setFilters is stable; re-running on every render would reset paging.
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [view, stageParam]);

	// ?origin=6767 — e.g. the 6767 page's "Triage them in Raw Information"
	// after a sync. Applied once per value, as a filter rather than a view: it
	// narrows whichever tab is open and survives switching tabs, like the chips
	// that set it by hand.
	const appliedOriginRef = useRef<string | null>(null);
	useEffect(() => {
		const origin = searchParams?.get("origin")?.trim() ?? "";
		if (!origin) {
			// Forget the last one, so following the same link again re-applies it.
			appliedOriginRef.current = null;
			return;
		}
		if (appliedOriginRef.current === origin) return;
		appliedOriginRef.current = origin;
		setFilters({ origin: parseSignalOriginFilter(origin) });
	}, [searchParams, setFilters]);

	useDashboardLinkedScope(searchParams, setFilters);

	// Deep-link from 6767 / eCHIS / POE forwarded badges and poesGo's link back
	// to its signal: ?alert_id=123. The table starts with the same filter (it
	// reports its filters up when it mounts, which would otherwise clear this).
	const deepLinkAlertId = searchParams?.get("alert_id")?.trim() ?? "";
	const deepLinkFilters = useMemo<ColumnFiltersState | undefined>(
		() => (deepLinkAlertId ? [{ id: "id", value: deepLinkAlertId }] : undefined),
		[deepLinkAlertId]
	);
	const appliedAlertIdRef = useRef<string | null>(null);
	useEffect(() => {
		if (!deepLinkAlertId || appliedAlertIdRef.current === deepLinkAlertId) return;
		appliedAlertIdRef.current = deepLinkAlertId;
		setColumnFilters([{ id: "id", value: deepLinkAlertId }]);
	}, [deepLinkAlertId, setColumnFilters]);

	return { showingDiscarded, showingRiskAssessed, showingVerification, viewStage, deepLinkAlertId, deepLinkFilters };
}
