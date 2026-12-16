"use client";

import { useCallback } from "react";
import { useRefresh } from "@/hooks/use-refresh";
import { useEidsrSignalActions } from "@/hooks/signals/use-eidsr-signal-actions";
import { ErrorAlert } from "@/components/dashboard";
import { RawInformationSyncFooter, SyncProgressPanel } from "@/components/sync";
import {
	EidsrAlertsFilters,
	EidsrAlertsHeader,
	EidsrForwardTabs,
	EidsrAlertsTable,
} from "@/components/eidsr-alerts";
import { ForwardToDistrictDialog } from "@/components/forward-to-district-dialog";
import {
	EidsrMessageDetailsDialog,
	EidsrMessageEditDialog,
} from "@/components/eidsr-messages";
import { EidsrMessagesStats } from "@/components/eidsr-messages/eidsr-messages-stats";
import { useEidsrEventsData } from "@/hooks/use-eidsr-events-data";
import { moveEidsr6767ToRegister } from "@/lib/fetch-eidsr-6767";
import { LAYOUT } from "@/constants/layout";
import { ORIGIN_6767 } from "@/lib/signal-origin";

export default function EidsrAlertsPage() {
	const {
		messages,
		stats,
		filters,
		pagination,
		loading,
		isSyncing,
		error,
		syncMessage,
		syncProgress,
		lastSyncStartedAt,
		lastSyncedAt,
		forwardFilter,
		setForwardFilter,
		setFilters,
		setColumnFilters,
		filtersResetKey,
		clearFilters,
		applyFilters,
		setPage,
		setPageSize,
		refetch,
		syncFromRemote,
		exportToCsv,
		exportToExcel,
		isExporting,
		updateLocalMessage,
		markMessageForwarded,
	} = useEidsrEventsData();

	const { isRefreshing, handleRefresh } = useRefresh(refetch);
	const {
		selected, setSelected, detailsOpen, setDetailsOpen, editOpen, setEditOpen,
		moveOpen, setMoveOpen, handleView, handleEdit, handleMove, handleMoved, handleSaved,
	} = useEidsrSignalActions({ refetch, markMessageForwarded, updateLocalMessage });

	const handleSync = useCallback(async () => {
		await syncFromRemote();
	}, [syncFromRemote]);

	const handleClearFilters = useCallback(async () => {
		clearFilters();
		await applyFilters();
	}, [clearFilters, applyFilters]);

	// Where a finished sync's signals went. The sync logs them into Raw
	// Information, so the next move is there — opened on the 6767 ones only.
	const syncFooter = (
		<RawInformationSyncFooter autoLog={syncProgress?.autoLog} origin={ORIGIN_6767}>
			Confirm the district at triage.
		</RawInformationSyncFooter>
	);

	return (
		<div className={LAYOUT.pageGap}>
			<EidsrAlertsHeader
				onRefresh={handleRefresh}
				onSyncFromRemote={handleSync}
				onExportCsv={exportToCsv}
				onExportExcel={exportToExcel}
				isRefreshing={isRefreshing}
				isSyncing={isSyncing}
				isExporting={isExporting}
				lastSyncedAt={lastSyncedAt}
			/>

			<EidsrMessagesStats
				stats={stats}
				activeFilter={forwardFilter}
				onFilterChange={setForwardFilter}
			/>

			<SyncProgressPanel
				source="EIDSR"
				isSyncing={isSyncing}
				progress={syncProgress}
				summaryMessage={syncMessage}
				footer={syncFooter}
			/>

			{/* Load errors only — sync failures are surfaced by the panel above
			    (its progress carries phase === "error"). */}
			{error && syncProgress?.phase !== "error" && (
				<ErrorAlert
					error={error}
					onRetry={handleRefresh}
					retrying={isRefreshing}
				/>
			)}

			<EidsrAlertsFilters
				filters={filters}
				onFiltersChange={setFilters}
				onApply={applyFilters}
				onClear={handleClearFilters}
				isLoading={loading || isSyncing}
				// One split, because there is now one way in. The old linked/unlinked
				// strip asked the same question a second time, from back when
				// "verify into alerts" was a separate route into the register.
				leading={
					<EidsrForwardTabs
						value={forwardFilter}
						onChange={setForwardFilter}
						count={pagination.total}
					/>
				}
			/>

			<EidsrAlertsTable
				messages={messages}
				totalCount={pagination.total}
				page={pagination.page}
				pageSize={pagination.limit}
				totalPages={pagination.totalPages}
				isLoading={loading}
				onPageChange={setPage}
				onPageSizeChange={setPageSize}
				onColumnFiltersChange={setColumnFilters}
				filtersResetKey={filtersResetKey}
				onView={handleView}
				onEdit={handleEdit}
				onMove={handleMove}
				highlightSince={lastSyncStartedAt}
			/>

			<EidsrMessageDetailsDialog
				isOpen={detailsOpen}
				onClose={() => {
					setDetailsOpen(false);
					setSelected(null);
				}}
				message={selected}
			/>

			<EidsrMessageEditDialog
				isOpen={editOpen}
				onClose={() => setEditOpen(false)}
				message={selected}
				onSaved={handleSaved}
			/>

			<ForwardToDistrictDialog
				isOpen={moveOpen}
				onClose={() => setMoveOpen(false)}
				sourceLabel="6767 signal"
				title="Log into Raw Information"
				description="Creates a Raw Information entry awaiting triage in the selected district."
				submitLabel="Log it"
				successTitle="Signal logged into Raw Information"
				alreadyForwarded={selected?.forwardedToDistrict ?? null}
				reportedLocation={
					[selected?.village, selected?.alertCaseDistrict]
						.map((part) => part?.trim())
						.filter(Boolean)
						.join(", ") || null
				}
				onForward={(district, note) =>
					moveEidsr6767ToRegister(selected!.id, { district, note })
				}
				onForwarded={handleMoved}
			/>

		</div>
	);
}
