"use client";

import React, { useState, useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import {
} from "@/constants/call-logs";
import {
	CallLogsHeader,
	CallLogsFilters,
	CallLogsTable,
	SignalOriginChips,
	DiscardLevelChips,
} from "@/components/call-logs";
import {
	parseSignalOriginFilter,
	type SignalOriginFilter,
} from "@/lib/signal-origin";
import {
	parseDiscardLevelFilter,
	type DiscardLevelFilter,
} from "@/lib/discard-level";
import { scopeFromSearchParams, scopeKey } from "@/lib/dashboard-scope-link";
import { toListParam } from "@/lib/location-filter";
import { diseaseScopeLabel } from "@/lib/disease-scope";
import { ErrorAlert } from "@/components/dashboard";
import { TriageDialog } from "@/components/triage";
import { RiskAssessmentDialog } from "@/components/risk";
import { FeedbackDialog } from "@/components/feedback";
import { LabRequestDialog } from "@/components/lab-requests";
import { useCallLogsData, type AlertLog } from "@/hooks/use-call-logs-data";
import { useInvalidateAlerts } from "@/hooks/use-invalidate-alerts";
import { useConfidentialMark } from "@/hooks/use-confidential-mark";
import { useCurrentUser } from "@/hooks/use-current-user";
import { canFlagConfidential, seesConfidential } from "@/lib/access";
import { isRestricted } from "@/lib/confidential";
import {
	ConfidentialChips,
	parseConfidentialFilter,
	type ConfidentialFilter,
} from "@/components/call-logs/confidential-chips";
import {
	VERIFICATION_LEVEL_DESK,
	type VerificationLevel,
} from "@/lib/verification-options";
import { AuthService, type Alert } from "@/lib/auth";
import { PipelineStrip } from "@/components/pipeline";
import {
	STAGE_DISCARDED,
	STAGE_FEEDBACK,
	isQueueStage,
	stageLabel,
} from "@/lib/pipeline";
import {
	VIEW_TRIAGED,
	VIEW_UNTRIAGED,
	registerViewFilters,
	registerViewFromParams,
	registerViewStage,
} from "@/lib/register-view";

/**
 * What an empty list says. A work queue that empties is finished work, so it
 * names the queue; "in this view" keeps it true when a date range or the
 * filter bar is what emptied it.
 */
function emptyListMessage(stage: string | null | undefined): string {
	if (stage === STAGE_FEEDBACK) return "No reporter feedback due in this view.";
	const label = stageLabel(stage);
	if (label && isQueueStage(stage) && label.toLowerCase().startsWith("awaiting")) {
		return `No signals ${label.toLowerCase()} in this view.`;
	}
	return "No signals in this view.";
}


const AlertDetailsDialog = dynamic(
	() =>
		import("@/components/alert-details-dialog").then((m) => ({
			default: m.AlertDetailsDialog,
		})),
	{ ssr: false }
);

const AlertVerificationDialog = dynamic(
	() =>
		import("@/components/alert-verification-dialog").then((m) => ({
			default: m.AlertVerificationDialog,
		})),
	{ ssr: false }
);

const AlertEditDialog = dynamic(
	() =>
		import("@/components/alert-edit-dialog").then((m) => ({
			default: m.AlertEditDialog,
		})),
	{ ssr: false }
);
import { LAYOUT } from "@/constants/layout";

/**
 * Signal Logs Page Component
 *
 * Comprehensive signal logs management page with advanced filtering, statistics,
 * and alert management capabilities. Built with modular components and
 * custom hooks for optimal performance and maintainability.
 *
 * Features:
 * - Real-time signal logs data with custom hook
 * - Advanced filtering by status, source, and search term
 * - Statistics dashboard with visual cards
 * - Alert verification and editing workflows
 * - CRUD operations with user confirmation
 * - Dialog management for detailed operations
 * - Performance optimized with memoization
 *
 * @returns {JSX.Element} The signal logs page component
 */
export default function CallLogsPage(): React.JSX.Element {
	const {
		filteredAlerts,
		originCounts,
		discardLevelCounts,
		filters,
		sort,
		pagination,
		loading,
		isValidating,
		error,
		selectedAlert,
		setColumnFilters,
		setFilters,
		setSort,
		setSelectedAlert,
		setPage,
		setPageSize,
		refetch,
		deleteAlert,
		exportToExcel,
		exportToCSV,
		exportProcessedToExcel,
		exporting,
		clearFilters,
		filtersResetKey,
	} = useCallLogsData();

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

	// A scope carried in from the dashboard (?from_date= &to_date= &region=
	// &district= &division= &disease=): the list opens on the signals the figure
	// clicked was counted over, rather than on the whole register. Applied once
	// per scope, like ?origin=, so refinements made afterwards stick.
	const appliedScopeRef = useRef<string>("");
	useEffect(() => {
		const scope = scopeFromSearchParams(searchParams);
		const key = scopeKey(scope);
		if (!scope) {
			appliedScopeRef.current = "";
			return;
		}
		if (appliedScopeRef.current === key) return;
		appliedScopeRef.current = key;
		setFilters(scope);
	}, [searchParams, setFilters]);

	const handleOriginChange = useCallback(
		(origin: SignalOriginFilter) => setFilters({ origin }),
		[setFilters]
	);

	const handleDiscardLevelChange = useCallback(
		(discardLevel: DiscardLevelFilter) => setFilters({ discardLevel }),
		[setFilters]
	);

	// Confidential signals: the chip and the mark are the district's own.
	const user = useCurrentUser();
	const showConfidential = seesConfidential(user);
	const handleConfidentialChange = useCallback(
		(confidential: ConfidentialFilter) => setFilters({ confidential }),
		[setFilters]
	);
	const {
		toggle: toggleConfidential,
		chooseViewers,
		dialog: confidentialDialog,
	} = useConfidentialMark(
		(updated) => {
			// Keep an open details dialog in step with the new mark.
			if (selectedAlert && selectedAlert.id === updated.id) {
				setSelectedAlert({ ...selectedAlert, ...updated } as AlertLog);
			}
		}
	);

	// Deep-link from 6767 / eCHIS / POE forwarded badges: ?alert_id=123
	const appliedAlertIdRef = useRef<string | null>(null);
	useEffect(() => {
		const alertId = searchParams?.get("alert_id")?.trim() ?? "";
		if (!alertId || appliedAlertIdRef.current === alertId) return;
		appliedAlertIdRef.current = alertId;
		setColumnFilters([{ id: "id", value: alertId }]);
	}, [searchParams, setColumnFilters]);

	// Revalidates every alerts-derived SWR key (this list + its stats, the Alerts
	// Management table, dashboard cards/charts) — not just this page's list.
	const invalidateAlerts = useInvalidateAlerts();

	// Dialog states
	const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
	const [isVerificationDialogOpen, setIsVerificationDialogOpen] =
		useState(false);
	// Which LEVEL the open verification dialog is asking at. The row decides
	// it: "Desk verify" and "Field verify" are two doors into the same
	// question, and an escalated signal only has the second one left.
	const [verificationLevel, setVerificationLevel] = useState<VerificationLevel>(
		VERIFICATION_LEVEL_DESK
	);
	const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
	const [isRefreshing, setIsRefreshing] = useState(false);
	const tableSectionRef = useRef<HTMLDivElement>(null);

	const handleRefresh = useCallback(async () => {
		setIsRefreshing(true);
		try {
			await refetch();
		} finally {
			setIsRefreshing(false);
		}
	}, [refetch]);

	const handleViewDetails = useCallback(
		async (alert: AlertLog) => {
			// A confidential signal outside the viewer's district cannot be
			// opened; its row has no way in, and this is the belt to that brace.
			if (isRestricted(alert)) return;
			try {
				const fullAlert = await AuthService.fetchAlert(alert.id);
				setSelectedAlert(fullAlert as AlertLog);
			} catch (error) {
				console.error("Failed to load full alert details:", error);
				setSelectedAlert(alert);
			}
			setIsDetailsDialogOpen(true);
		},
		[setSelectedAlert]
	);

	const handleVerifyAlert = useCallback(
		async (alert: AlertLog, level: VerificationLevel = VERIFICATION_LEVEL_DESK) => {
			setVerificationLevel(level);
			try {
				const fullAlert = await AuthService.fetchAlert(alert.id);
				setSelectedAlert(fullAlert as AlertLog);
			} catch (error) {
				console.error("Failed to load full alert for verification:", error);
				setSelectedAlert(alert);
			}
			setIsVerificationDialogOpen(true);
		},
		[setSelectedAlert]
	);

	// Triage (EBS step 2). No full-alert fetch needed: the decision only writes
	// priority, and the row already carries the current one for a re-triage.
	const [triageAlert, setTriageAlert] = useState<AlertLog | null>(null);
	const handleTriageAlert = useCallback((alert: AlertLog) => {
		setTriageAlert(alert);
	}, []);

	// Risk assessment (EBS step 4). Like triage it only writes its own columns,
	// so the row already carries everything the dialog needs.
	const [riskAlert, setRiskAlert] = useState<AlertLog | null>(null);
	const handleAssessRisk = useCallback((alert: AlertLog) => {
		setRiskAlert(alert);
	}, []);

	// Reporter feedback (EBS step 7).
	const [feedbackAlert, setFeedbackAlert] = useState<AlertLog | null>(null);
	const handleRecordFeedback = useCallback((alert: AlertLog) => {
		setFeedbackAlert(alert);
	}, []);

	// Laboratory test request. Writes only lab_requests, so the register rows
	// need no refresh afterwards.
	const [labAlert, setLabAlert] = useState<AlertLog | null>(null);
	const handleRequestLab = useCallback((alert: AlertLog) => {
		setLabAlert(alert);
	}, []);

	const handleEditAlert = useCallback(
		async (alert: AlertLog) => {
			try {
				const fullAlert = await AuthService.fetchAlert(alert.id);
				setSelectedAlert(fullAlert as AlertLog);
			} catch (error) {
				console.error("Failed to load full alert for editing:", error);
				setSelectedAlert(alert);
			}
			setIsEditDialogOpen(true);
		},
		[setSelectedAlert]
	);

	const handleDeleteAlert = useCallback(
		async (alertId: number) => {
			try {
				await deleteAlert(alertId);
			} catch (error) {
				console.error("Failed to delete alert:", error);
			}
		},
		[deleteAlert]
	);

	const handleVerificationComplete = useCallback(() => {
		// Verifying/editing an alert changes data on other alerts-derived views
		// too (the Alerts Management table, dashboard cards/charts). Invalidate
		// every alerts-rooted SWR key — not just this page's list — so those views
		// don't keep painting the pre-verify snapshot from the persisted cache.
		void invalidateAlerts();
	}, [invalidateAlerts]);

	const handleRetry = useCallback(async () => {
		await handleRefresh();
	}, [handleRefresh]);

	const closeDialogs = useCallback(() => {
		setIsDetailsDialogOpen(false);
		setIsVerificationDialogOpen(false);
		setIsEditDialogOpen(false);
		setSelectedAlert(null);
	}, [setSelectedAlert]);

	return (
		<div className={LAYOUT.pageGap}>
			<CallLogsHeader
				onRefresh={handleRefresh}
				onExportExcel={exportToExcel}
				onExportCsv={exportToCSV}
				// "Export All Signals" lives on the Risk Assessed list only: the list
				// is the feedback queue (scored signals still owing feedback), the
				// file is everything that has reached the same state, fed back or not.
				onExportProcessed={
					showingRiskAssessed ? exportProcessedToExcel : undefined
				}
				isRefreshing={isRefreshing || isValidating}
				exporting={exporting}
				queueLabel={stageLabel(viewStage)}
			/>

			{/* The pipeline itself, above the list it filters. Scoped to the same
			    regions/districts/divisions the list is showing, so the strip never
			    reports a national total beside a district queue. */}
			<PipelineStrip
				activeStage={viewStage}
				params={{
					region: toListParam(filters.regions),
					district: toListParam(filters.districts),
					division: toListParam(filters.divisions),
					from_date: filters.fromDate,
					to_date: filters.toDate,
				}}
			/>

			{error && (
				<ErrorAlert
					error={error}
					onRetry={handleRetry}
					retrying={isRefreshing}
				/>
			)}

			{/* Always mounted, never swapped for a skeleton: unmounting it while
			    a filter change reloads the list threw away the card's
			    open/closed state, so the panel snapped shut mid-edit. */}
			<CallLogsFilters
				filters={filters}
				onFiltersChange={setFilters}
				onClearFilters={clearFilters}
			/>

			{showingDiscarded && (
				<DiscardLevelChips
					value={parseDiscardLevelFilter(filters.discardLevel)}
					onChange={handleDiscardLevelChange}
					counts={discardLevelCounts}
				/>
			)}

			{filters.disease && filters.disease !== "all" && (
				<div className="flex flex-wrap items-center gap-2 rounded border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600">
					<span>
						Disease: <span className="font-medium text-gray-900">{diseaseScopeLabel(filters.disease)}</span>
						{" "}— carried over from the dashboard, so this list holds the signals its figure counted.
					</span>
					<button
						type="button"
						className="font-medium text-uganda-red hover:underline"
						onClick={() => setFilters({ disease: "all" })}
					>
						Show all diseases
					</button>
				</div>
			)}

			<SignalOriginChips
				value={parseSignalOriginFilter(filters.origin)}
				onChange={handleOriginChange}
				counts={originCounts}
			/>

			{showConfidential && (
				<ConfidentialChips
					value={parseConfidentialFilter(filters.confidential)}
					onChange={handleConfidentialChange}
					// With the chip on, the view's total IS the confidential count;
					// "All" then has no figure of its own to show.
					total={filters.confidential === "yes" ? null : (originCounts?.total ?? null)}
					confidential={originCounts?.confidential ?? null}
				/>
			)}

			<div ref={tableSectionRef}>
				<CallLogsTable
					emptyMessage={emptyListMessage(viewStage)}
					alerts={filteredAlerts}
					totalCount={pagination.total}
					page={pagination.page}
					pageSize={pagination.limit}
					totalPages={pagination.totalPages}
					sort={sort}
					onSortChange={setSort}
					isLoading={loading || isValidating}
					onPageChange={setPage}
					onPageSizeChange={setPageSize}
					onColumnFiltersChange={setColumnFilters}
					filtersResetKey={filtersResetKey}
					showDiscardLevel={showingDiscarded}
					showRisk={showingRiskAssessed}
					showResponse={showingRiskAssessed}
					showVerification={showingVerification}
					onViewDetails={handleViewDetails}
					onEditAlert={handleEditAlert}
					onVerifyAlert={handleVerifyAlert}
					onTriageAlert={handleTriageAlert}
					onAssessRisk={handleAssessRisk}
					onRecordFeedback={handleRecordFeedback}
					onDeleteAlert={handleDeleteAlert}
					onRequestLab={handleRequestLab}
					onToggleConfidential={toggleConfidential}
					onChooseViewers={chooseViewers}
				/>
			</div>
			{confidentialDialog}

			<TriageDialog
				open={triageAlert !== null}
				onOpenChange={(open) => !open && setTriageAlert(null)}
				alertId={triageAlert?.id ?? null}
				alert={triageAlert}
				currentPriority={triageAlert?.priority}
				currentDecision={triageAlert?.triageDecision}
				currentSignalCode={triageAlert?.signalCode}
				onTriaged={handleVerificationComplete}
			/>

			<RiskAssessmentDialog
				open={riskAlert !== null}
				onOpenChange={(open) => !open && setRiskAlert(null)}
				alertId={riskAlert?.id ?? null}
				current={riskAlert ?? undefined}
				onAssessed={handleVerificationComplete}
			/>

			<FeedbackDialog
				open={feedbackAlert !== null}
				onOpenChange={(open) => !open && setFeedbackAlert(null)}
				alertId={feedbackAlert?.id ?? null}
				reporterName={feedbackAlert?.personReporting}
				reporterPhone={feedbackAlert?.contactNumber}
				onRecorded={handleVerificationComplete}
			/>

			<LabRequestDialog
				open={labAlert !== null}
				onOpenChange={(open) => !open && setLabAlert(null)}
				signal={labAlert}
			/>

			{/* Dialogs */}
			{selectedAlert && (
				<>
					<AlertDetailsDialog
						isOpen={isDetailsDialogOpen}
						onClose={closeDialogs}
						alert={selectedAlert}
						onToggleConfidential={
							canFlagConfidential(user, selectedAlert.alertCaseDistrict)
								? () => toggleConfidential(selectedAlert)
								: undefined
						}
					/>

					<AlertVerificationDialog
						isOpen={isVerificationDialogOpen}
						onClose={closeDialogs}
						alert={selectedAlert}
						level={verificationLevel}
						onVerificationComplete={
							handleVerificationComplete
						}
					/>

					<AlertEditDialog
						isOpen={isEditDialogOpen}
						onClose={closeDialogs}
						alert={selectedAlert}
						onEditComplete={handleVerificationComplete}
					/>
				</>
			)}
		</div>
	);
}
