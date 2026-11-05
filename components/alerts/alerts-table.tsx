import React, { memo, useMemo } from "react";
import type { ColumnFiltersState } from "@tanstack/react-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useServerSort } from "@/hooks/use-server-sort";
import { DataTable } from "@/components/ui/data-table";
import { Alert as AlertType } from "@/lib/auth";
import {
	ALERTS_CONFIG,
	createAlertsTableColumns,
	type AlertsTableCallbacks,
	ALERTS_HIDDEN_COLUMNS,
} from "@/constants/alerts";
import { LAYOUT } from "@/constants/layout";
import type { AlertsSort } from "@/hooks/use-alerts-data";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useConfidentialMark } from "@/hooks/use-confidential-mark";
import { canFlagConfidential } from "@/lib/access";
import { isRestricted, type ConfidentialFlags } from "@/lib/confidential";
import { LOCKED_ROW_CLASS } from "@/components/confidential";

// Only columns the backend can sort on (alertOrderClause whitelist) are wired;
// a sort toggle on any other header is ignored.
const COLUMN_TO_SORT_KEY: Record<string, string> = {
	id: "id",
	date: "date",
	status: "status",
	alertCaseName: "name",
	alertCaseDistrict: "district",
};
const SORT_KEY_TO_COLUMN: Record<string, string> = {
	id: "id",
	date: "date",
	status: "status",
	name: "alertCaseName",
	district: "alertCaseDistrict",
};

interface AlertsTableProps {
	alerts: AlertType[];
	totalCount: number;
	page: number;
	pageSize: number;
	totalPages: number;
	isLoading?: boolean;
	onPageChange: (page: number) => void;
	onPageSizeChange: (pageSize: number) => void;
	onViewAlert?: (alert: AlertType) => void;
	onGenerateSpotRep?: (alert: AlertType) => void;
	/** Receives per-column header filter changes so they query the whole dataset. */
	onColumnFiltersChange?: (filters: ColumnFiltersState) => void;
	/** Current server-side sort, and a setter, so a header sort orders the whole dataset. */
	sort: AlertsSort;
	onSortChange: (sort: AlertsSort) => void;
}

export const AlertsTable = memo<AlertsTableProps>(
	({
		alerts,
		totalCount,
		page,
		pageSize,
		totalPages,
		isLoading,
		onPageChange,
		onPageSizeChange,
		onViewAlert,
		onGenerateSpotRep,
		onColumnFiltersChange,
		sort,
		onSortChange,
	}) => {
		const user = useCurrentUser();
		const {
			toggle: toggleConfidential,
			chooseViewers,
			dialog: confidentialDialog,
		} = useConfidentialMark();
		const callbacks: AlertsTableCallbacks = useMemo(
			() => ({
				onView: onViewAlert,
				onGenerateSpotRep,
				onToggleConfidential: (alert) =>
					alert.id != null &&
					toggleConfidential({
						id: alert.id,
						alertCaseDistrict: alert.alertCaseDistrict,
						isConfidential: (alert as AlertType & ConfidentialFlags).isConfidential,
					}),
				canMarkConfidential: (alert) =>
					!isRestricted(alert as ConfidentialFlags) &&
					canFlagConfidential(user, alert.alertCaseDistrict),
				onChooseViewers: (alert) =>
					alert.id != null &&
					chooseViewers({ id: alert.id, alertCaseDistrict: alert.alertCaseDistrict }),
			}),
			[onViewAlert, onGenerateSpotRep, toggleConfidential, chooseViewers, user]
		);

		const columns = useMemo(
			() => createAlertsTableColumns(callbacks),
			[callbacks]
		);

		const { sortingState, handleSortingChange } = useServerSort(
			COLUMN_TO_SORT_KEY,
			SORT_KEY_TO_COLUMN,
			sort,
			onSortChange
		);

		return (
			<Card className={LAYOUT.card}>
				<CardHeader className={LAYOUT.cardHeader}>
					<CardTitle className={LAYOUT.cardTitle}>
						Issued Alerts ({totalCount.toLocaleString()})
					</CardTitle>
				</CardHeader>
				<CardContent className={LAYOUT.cardContent}>
					<DataTable
						id="alerts"
						columns={columns}
						initialState={{ columnVisibility: ALERTS_HIDDEN_COLUMNS }}
						data={alerts}
						enableHeaderFilters
						searchKey="alertCaseName"
						searchPlaceholder="Search by case name…"
						pageSize={pageSize}
						manualPagination
						manualFiltering
						pageCount={totalPages}
						totalRowCount={totalCount}
						pageIndex={page - 1}
						onPageChange={(pageIndex) => onPageChange(pageIndex + 1)}
						onPageSizeChange={onPageSizeChange}
						onColumnFiltersChange={onColumnFiltersChange}
						manualSorting
						sorting={sortingState}
						onSortingChange={handleSortingChange}
						isLoading={isLoading}
						// Rows are not tinted by time in system any more (users asked
						// for plain rows); the band is still filterable and shows in
						// the details dialog. Only a confidential placeholder reads
						// quieter.
						getRowClassName={(row) =>
							isRestricted(row.original as ConfidentialFlags) ? LOCKED_ROW_CLASS : undefined
						}
					/>
					{confidentialDialog}
				</CardContent>
			</Card>
		);
	}
);

AlertsTable.displayName = "AlertsTable";
