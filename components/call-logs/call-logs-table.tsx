import React, { memo, useMemo } from "react";
import { type ColumnFiltersState } from "@tanstack/react-table";
import { Card, CardContent } from "@/components/ui/card";
import { useServerSort } from "@/hooks/use-server-sort";
import { DataTable } from "@/components/ui/data-table";
import { AlertLog, type CallLogsSort } from "@/hooks/use-call-logs-data";
import { LAYOUT } from "@/constants/layout";
import {
	CALL_LOGS_CONFIG,
	createCallLogsTableColumns,
	type CallLogsTableCallbacks,
	REGISTER_HIDDEN_COLUMNS,
} from "@/constants/call-logs";
import { canFlagConfidential, signalActions } from "@/lib/access";
import { LOCKED_ROW_CLASS } from "@/components/confidential";
import { isRestricted } from "@/lib/confidential";
import { useCurrentUser } from "@/hooks/use-current-user";
import { type VerificationLevel } from "@/lib/verification-options";

// Table column id <-> API sort_by key. Only the columns the server can sort on
// are listed; clicking any other header's sort toggle is ignored.
const COLUMN_TO_SORT_KEY: Record<string, string> = {
	id: "id",
	date: "date",
	personReporting: "reporter",
};
const SORT_KEY_TO_COLUMN: Record<string, string> = {
	id: "id",
	date: "date",
	reporter: "personReporting",
};

interface CallLogsTableProps {
	alerts: AlertLog[];
	totalCount: number;
	page: number;
	pageSize: number;
	totalPages: number;
	sort: CallLogsSort;
	onSortChange: (sort: CallLogsSort) => void;
	isLoading?: boolean;
	onPageChange: (page: number) => void;
	onPageSizeChange: (pageSize: number) => void;
	onViewDetails: (alert: AlertLog) => void;
	onEditAlert: (alert: AlertLog) => void;
	onVerifyAlert: (alert: AlertLog, level?: VerificationLevel) => void;
	onTriageAlert: (alert: AlertLog) => void;
	onAssessRisk: (alert: AlertLog) => void;
	onRecordFeedback: (alert: AlertLog) => void;
	onDeleteAlert: (alertId: number) => Promise<void>;
	onRequestLab: (alert: AlertLog) => void;
	/** Mark a signal confidential or remove the mark (offered to its own district only). */
	onToggleConfidential?: (alert: AlertLog) => void;
	/** Choose who, inside the district, may open a confidential signal. */
	onChooseViewers?: (alert: AlertLog) => void;
	/** Receives per-column header filter changes so they query the whole dataset. */
	onColumnFiltersChange?: (filters: ColumnFiltersState) => void;
	/** Bumped when the parent clears filters, so the table resets its header-filter UI. */
	filtersResetKey?: number;
	/**
	 * Header filters the table starts with, such as the signal a deep link
	 * names (?alert_id=). The table reports its filters up when it mounts, so
	 * a filter the parent sets on its own would be replaced by an empty list.
	 */
	initialColumnFilters?: ColumnFiltersState;
	/** Show the "Discarded at" column — only meaningful on the discard archive. */
	showDiscardLevel?: boolean;
	/** Show the "Risk" column — only meaningful once risk has been assessed. */
	showRisk?: boolean;
	/** Show the "Response" column — likewise only settled at risk assessment. */
	showResponse?: boolean;
	/** Show the "Verified" column — only where rows can actually differ. */
	showVerification?: boolean;
	/** What an empty list says when no table filter is set (per queue). */
	emptyMessage?: string;
}

export const CallLogsTable = memo<CallLogsTableProps>(
	({
		alerts,
		totalCount,
		page,
		pageSize,
		totalPages,
		sort,
		onSortChange,
		isLoading,
		onPageChange,
		onPageSizeChange,
		onViewDetails,
		onEditAlert,
		onVerifyAlert,
		onTriageAlert,
		onAssessRisk,
		onRecordFeedback,
		onDeleteAlert,
		onRequestLab,
		onToggleConfidential,
		onChooseViewers,
		onColumnFiltersChange,
		filtersResetKey,
		initialColumnFilters,
		showDiscardLevel,
		showRisk,
		showResponse,
		showVerification,
		emptyMessage,
	}) => {
		const user = useCurrentUser();
		const can = useMemo(() => signalActions(user), [user]);
		const callbacks: CallLogsTableCallbacks = useMemo(
			() => ({
				onViewDetails,
				onEditAlert,
				onVerifyAlert,
				onTriageAlert,
				onAssessRisk,
				onRecordFeedback,
				onDeleteAlert,
				onRequestLab,
				can,
				onToggleConfidential,
				onChooseViewers,
				canMarkConfidential: (alert: AlertLog) =>
					canFlagConfidential(user, alert.alertCaseDistrict),
			}),
			[onViewDetails, onEditAlert, onVerifyAlert, onTriageAlert, onAssessRisk, onRecordFeedback, onDeleteAlert, onRequestLab, can, onToggleConfidential, onChooseViewers, user]
		);

		const columns = useMemo(
			() =>
				createCallLogsTableColumns(callbacks, {
					showDiscardLevel,
					showRisk,
					showResponse,
					showVerification,
				}),
			[callbacks, showDiscardLevel, showRisk, showResponse, showVerification]
		);

		const { sortingState, handleSortingChange } = useServerSort(
			COLUMN_TO_SORT_KEY,
			SORT_KEY_TO_COLUMN,
			sort,
			onSortChange
		);

		return (
			<Card className={LAYOUT.card}>
				<CardContent>
					<DataTable
						id="signal-register"
						columns={columns}
						initialState={{ columnVisibility: REGISTER_HIDDEN_COLUMNS, columnFilters: initialColumnFilters }}
						data={alerts}
						enableHeaderFilters
						searchKey="personReporting"
						searchPlaceholder="Search reporters…"
						emptyMessage={emptyMessage}
						pageSize={pageSize}
						manualPagination
						manualFiltering
						pageCount={totalPages}
						totalRowCount={totalCount}
						pageIndex={page - 1}
						onPageChange={(pageIndex) => onPageChange(pageIndex + 1)}
						onPageSizeChange={onPageSizeChange}
						onColumnFiltersChange={onColumnFiltersChange}
						filtersResetKey={filtersResetKey}
						manualSorting
						sorting={sortingState}
						onSortingChange={handleSortingChange}
						isLoading={isLoading}
						// Rows are not tinted by time in system any more (users asked
						// for plain rows); the band is still filterable and shows in
						// the details dialog. Only a confidential placeholder reads
						// quieter.
						getRowClassName={(row) =>
							isRestricted(row.original) ? LOCKED_ROW_CLASS : undefined
						}
					/>
				</CardContent>
			</Card>
		);
	}
);

CallLogsTable.displayName = "CallLogsTable";
