"use client";

import React, { useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { useRefresh } from "@/hooks/use-refresh";
import { useSignalRegisterView } from "@/hooks/signals/use-signal-register-view";
import { useSignalRegisterActions } from "@/hooks/signals/use-signal-register-actions";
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
import { toListParam } from "@/lib/location-filter";
import { diseaseScopeLabel } from "@/lib/disease-scope";
import { ErrorAlert } from "@/components/dashboard";
import { DeleteAlertDialog } from "@/components/alerts/delete-alert-dialog";
import { TriageDialog } from "@/components/triage";
import { RiskAssessmentDialog } from "@/components/risk";
import { FeedbackDialog } from "@/components/feedback";
import { LabRequestDialog } from "@/components/lab-requests";
import { useCallLogsData, type AlertLog } from "@/hooks/use-call-logs-data";
import { useConfidentialMark } from "@/hooks/use-confidential-mark";
import { useCurrentUser } from "@/hooks/use-current-user";
import { canFlagConfidential, seesConfidential } from "@/lib/access";
import {
	ConfidentialChips,
	parseConfidentialFilter,
	type ConfidentialFilter,
} from "@/components/call-logs/confidential-chips";
import { altCode } from "@/lib/alt-code";
import { PipelineStrip } from "@/components/pipeline";
import {
	STAGE_FEEDBACK,
	isQueueStage,
	stageLabel,
} from "@/lib/pipeline";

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

/** The signal register and its current work queue. */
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

	const {
		showingDiscarded, showingRiskAssessed, showingVerification, viewStage,
		deepLinkAlertId, deepLinkFilters,
	} = useSignalRegisterView({ setFilters, setColumnFilters });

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

	const { isRefreshing, handleRefresh } = useRefresh(refetch);
	const tableSectionRef = useRef<HTMLDivElement>(null);
	const {
		isDetailsDialogOpen, isVerificationDialogOpen, verificationLevel, isEditDialogOpen,
		handleViewDetails, handleVerifyAlert, handleEditAlert, closeDialogs,
		triageAlert, setTriageAlert, handleTriageAlert,
		riskAlert, setRiskAlert, handleAssessRisk,
		feedbackAlert, setFeedbackAlert, handleRecordFeedback,
		labAlert, setLabAlert, handleRequestLab,
		deleteTarget, setDeleteTarget, isDeleting, deleteError, handleDeleteAlert, confirmDeleteAlert,
		handleVerificationComplete
	} = useSignalRegisterActions({ filteredAlerts, setSelectedAlert, deleteAlert });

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
					onRetry={handleRefresh}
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
				quickFilters={
					<>
						<SignalOriginChips
							value={parseSignalOriginFilter(filters.origin)}
							onChange={handleOriginChange}
							counts={originCounts}
						/>
						{showingDiscarded && (
							<DiscardLevelChips
								value={parseDiscardLevelFilter(filters.discardLevel)}
								onChange={handleDiscardLevelChange}
								counts={discardLevelCounts}
							/>
						)}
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
						{filters.disease && filters.disease !== "all" && (
							<div className="flex min-w-0 flex-wrap items-center gap-2 rounded-md bg-muted px-2 py-1 text-xs">
								<span className="text-muted-foreground">
									Disease: <span className="font-medium text-foreground">{diseaseScopeLabel(filters.disease)}</span>
								</span>
								<button
									type="button"
									className="rounded-sm font-medium text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
									onClick={() => setFilters({ disease: "all" })}
								>
									Show all diseases
								</button>
							</div>
						)}
					</>
				}
			/>

			<div ref={tableSectionRef} role="region" aria-label="Signal register" tabIndex={-1}>
				<CallLogsTable
					key={deepLinkAlertId}
					initialColumnFilters={deepLinkFilters}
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

			<DeleteAlertDialog
				open={deleteTarget !== null}
				onOpenChange={(open) => {
					if (!open && !isDeleting) setDeleteTarget(null);
				}}
				onCloseAutoFocus={(event) => {
					event.preventDefault();
					// The deleted row may be gone. Return to the register's search
					// field, which remains available while the list refreshes.
					const register = tableSectionRef.current;
					const searchInput = register?.querySelector<HTMLInputElement>("input:not([disabled])");
					(searchInput ?? register)?.focus({ preventScroll: true });
				}}
				alertCode={deleteTarget ? altCode(deleteTarget.id) : ""}
				caseName={deleteTarget?.alertCaseName}
				isDeleting={isDeleting}
				error={deleteError}
				onConfirm={confirmDeleteAlert}
			/>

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
