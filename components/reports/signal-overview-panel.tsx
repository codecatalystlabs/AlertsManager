"use client";

import React from "react";
import dynamic from "next/dynamic";

import { ErrorAlert, RiskMatrixCard, DashboardScopeBar } from "@/components/dashboard";
import { DataCompletenessPanel } from "@/components/reports/admin-overview-charts";
import { useDashboardScope } from "@/hooks/use-dashboard-scope";
import { useDashboardSummary } from "@/hooks/use-dashboard-summary";
import { useRefresh } from "@/hooks/use-refresh";
import { useOverviewExport } from "@/hooks/reports/use-overview-export";
import { LAYOUT } from "@/constants/layout";
import { ChartSkeleton } from "@/components/ui/skeletons";

/** Loading placeholder mirroring the AdminOverviewCharts grid. */
function OverviewChartsSkeleton(): React.JSX.Element {
	return (
		<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
			<div className="lg:col-span-2">
				<ChartSkeleton height={220} bars={12} withLegend />
			</div>
			{[0, 1, 2, 3].map((i) => (
				<ChartSkeleton key={i} height={200} />
			))}
		</div>
	);
}

// Recharts is client-only and heavy; load the grid on demand like the
// dashboard does.
const AdminOverviewCharts = dynamic(
	() =>
		import("@/components/reports/admin-overview-charts").then((m) => ({
			default: m.AdminOverviewCharts,
		})),
	{ ssr: false, loading: () => <OverviewChartsSkeleton /> }
);

/**
 * The Overview tab of Summaries / Reports: how complete the record is, then
 * the breakdowns — when, what, where, who reported, how each gate closed, the
 * case profile — and the §6 risk-matrix heatmap, all scoped by the dashboard
 * scope bar and exportable to PDF.
 *
 * The pipeline figures (headline tiles, weekly volume, where every signal is
 * now) live on the dashboard only; this tab used to repeat them.
 */
export function SignalOverviewPanel(): React.JSX.Element {
	const scope = useDashboardScope();
	const { range, districtParam, regionParam, divisionParam, response, isUnbounded } = scope;
	const { summary, loading, error, refetch } = useDashboardSummary(
		range,
		districtParam,
		regionParam,
		response,
		divisionParam
	);
	const { isRefreshing, handleRefresh } = useRefresh(refetch);
	const { cardsRef, chartsRef, isDownloadingPdf, handleDownloadReport } = useOverviewExport(isUnbounded);

	const isInitialLoading = loading && !summary;

	return (
		<div className={LAYOUT.pageGap}>
			<DashboardScopeBar
				headingAs="h2"
				title="Overview"
				scope={scope}
				loading={loading}
				onRefresh={handleRefresh}
				isRefreshing={isRefreshing}
				onDownload={handleDownloadReport}
				isDownloading={isDownloadingPdf}
				downloadDisabled={!summary}
			/>

			{error && (
				<ErrorAlert error={error} onRetry={handleRefresh} retrying={isRefreshing} />
			)}

			<div ref={cardsRef}>
				<DataCompletenessPanel summary={summary} isLoading={isInitialLoading} />
			</div>

			<div ref={chartsRef} className={LAYOUT.pageGap}>
				<AdminOverviewCharts summary={summary} isLoading={isInitialLoading} />

				{/* EBS §6 risk matrix — the one heatmap: confirmed events plotted by
				    their recorded likelihood × impact, coloured by algorithm level. */}
				<RiskMatrixCard
					matrix={summary?.riskMatrix}
					isLoading={isInitialLoading}
					scope={{
						fromDate: range.from || undefined,
						toDate: range.to || undefined,
						district: districtParam,
						region: regionParam,
						division: divisionParam,
					}}
				/>
			</div>
		</div>
	);
}
