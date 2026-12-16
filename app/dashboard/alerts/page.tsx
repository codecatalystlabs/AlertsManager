"use client";

import React from "react";
import { useRefresh } from "@/hooks/use-refresh";
import { useDashboardLinkedScope } from "@/hooks/signals/use-dashboard-linked-scope";
import { useAlertListActions } from "@/hooks/signals/use-alert-list-actions";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { X } from "lucide-react";
import {
	AlertsHeader,
	AlertsStats,
	AlertsFilters,
	AlertsTable,
} from "@/components/alerts";
import { ErrorAlert } from "@/components/dashboard";
import { StatsGridSkeleton } from "@/components/ui/skeletons";
import { useAlertsData } from "@/hooks/use-alerts-data";
import { diseaseScopeLabel } from "@/lib/disease-scope";

// The composer pulls in `docx` and jsPDF on demand; keeping the whole dialog out
// of the initial bundle keeps this page's first paint where it was.
const SpotRepDialog = dynamic(
	() =>
		import("@/components/spotrep").then((m) => ({
			default: m.SpotRepDialog,
		})),
	{ ssr: false }
);

const AlertDetailsDialog = dynamic(
	() =>
		import("@/components/alert-details-dialog").then((m) => ({
			default: m.AlertDetailsDialog,
		})),
	{ ssr: false }
);

import { LAYOUT } from "@/constants/layout";

/** Confirmed alerts and their reports. */
export default function AlertsPage(): React.JSX.Element {
	const {
		filteredAlerts,
		stats,
		filters,
		pagination,
		loading,
		isValidating,
		error,
		setColumnFilters,
		setFilters,
		sort,
		setSort,
		setPage,
		setPageSize,
		refetch,
		exportToCSV,
		exportToExcel,
	} = useAlertsData();

	useDashboardLinkedScope(useSearchParams(), setFilters);

	const { isRefreshing, handleRefresh } = useRefresh(refetch);
	const {
		selectedAlert, isDetailsDialogOpen, handleViewAlert, closeDialogs,
		spotRepOpen, setSpotRepOpen, spotRepAlert, setSpotRepAlert, spotRepLoading, handleGenerateSpotRep
	} = useAlertListActions();

	return (
		<div className={LAYOUT.pageGap}>
			<AlertsHeader
				onRefresh={handleRefresh}
				onExportExcel={exportToExcel}
				onExportCsv={exportToCSV}
				isRefreshing={isRefreshing}
			/>

			{error && (
				<ErrorAlert
					error={error}
					onRetry={handleRefresh}
					retrying={isRefreshing}
				/>
			)}

			{loading ? (
				<StatsGridSkeleton count={4} />
			) : (
				<AlertsStats stats={stats} />
			)}

			{/* Always mounted, never swapped for a skeleton. Changing a filter
			    puts the list back into `loading` (a new SWR key has no cached
			    data), and unmounting the card there threw away its open/closed
			    state — the panel snapped shut on every field you touched. The
			    controls do not depend on the fetched list anyway. */}
			<AlertsFilters filters={filters} onFiltersChange={setFilters}>
				{filters.disease && filters.disease !== "all" && (
					<button
						type="button"
						className="inline-flex max-w-full items-center gap-2 rounded-md border border-primary/20 bg-primary/5 px-2.5 py-1.5 text-xs text-primary hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2"
						aria-label={`Clear disease filter: ${diseaseScopeLabel(filters.disease)}`}
						onClick={() => setFilters({ disease: "" })}
					>
						<span className="truncate">Disease: {diseaseScopeLabel(filters.disease)}</span>
						<X className="h-3.5 w-3.5 shrink-0" aria-hidden />
					</button>
				)}
			</AlertsFilters>

			<AlertsTable
				alerts={filteredAlerts}
				totalCount={pagination.total}
				page={pagination.page}
				pageSize={pagination.limit}
				totalPages={pagination.totalPages}
				isLoading={loading || isValidating}
				onPageChange={setPage}
				onPageSizeChange={setPageSize}
				onColumnFiltersChange={setColumnFilters}
				sort={sort}
				onSortChange={setSort}
				onViewAlert={handleViewAlert}
				onGenerateSpotRep={handleGenerateSpotRep}
			/>

			<SpotRepDialog
				open={spotRepOpen}
				onOpenChange={(open) => {
					setSpotRepOpen(open);
					if (!open) setSpotRepAlert(null);
				}}
				alert={spotRepAlert}
				loading={spotRepLoading}
			/>

			{selectedAlert && (
				<AlertDetailsDialog
					isOpen={isDetailsDialogOpen}
					onClose={closeDialogs}
					alert={selectedAlert}
				/>
			)}
		</div>
	);
}
