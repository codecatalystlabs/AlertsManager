"use client";

import React, { useMemo } from "react";
import { useRefresh } from "@/hooks/use-refresh";
import { useDashboardExport } from "@/hooks/dashboard/use-dashboard-export";

import {
	ErrorAlert,
	DashboardScopeBar,
	HeadlineStats,
	WeeklySignalsCard,
	IndicatorTrendCards,
	SignalFlowCard,
	ReportingUnitsCard,
} from "@/components/dashboard";
import { PoesgoDashboardSection } from "@/components/dashboard/poesgo-dashboard-section";
import { useDashboardScope } from "@/hooks/use-dashboard-scope";
import { can, PERM } from "@/lib/access";
import { useDashboardSummary } from "@/hooks/use-dashboard-summary";
import { LAYOUT } from "@/constants/layout";
import { EBS_DATA_SOURCE } from "@/lib/ebs-indicators";
import type { DashboardLinkScope } from "@/lib/dashboard-scope-link";
import { cn } from "@/lib/utils";

/**
 * The dashboard: the published signal-to-alert indicators for the selected
 * scope — headline figures and current workload, followed by signal activity,
 * timeliness, event outcomes, response actions and reporting coverage.
 * Indicators show a rate against the §11 target where the denominator really
 * contains the numerator, a count otherwise. Each card's definition, numerator and
 * denominator are its hover hint (lib/ebs-indicators.ts).
 *
 * The overview this page used to show — workflow KPI cards, the §11
 * scorecard, per-gate KPI rows, every chart, the risk matrix and feed
 * coverage — lives on the Overview tab of Summaries / Reports.
 */
export default function DashboardPage(): React.JSX.Element {
	const scope = useDashboardScope();
	const {
		range,
		regions,
		districts,
		divisions,
		regionParam,
		districtParam,
		divisionParam,
		response,
	} = scope;
	const { summary, loading, error, refetch } = useDashboardSummary(
		range,
		districtParam,
		regionParam,
		response,
		divisionParam
	);
	// The scope every figure was counted over, carried by the links from them.
	const linkScope = useMemo<DashboardLinkScope>(
		() => ({
			from: range.from,
			to: range.to,
			regions,
			districts,
			divisions,
			disease: response,
		}),
		[range.from, range.to, regions, districts, divisions, response]
	);
	const { isRefreshing, handleRefresh } = useRefresh(refetch);
	const {
		isDownloadingPdf, isDownloadingExcel, handleDownloadReport, handleDownloadExcel,
		statsRef, signalActivityRef, timelinessRef, eventOutcomesRef, responseActionsRef, reportingCoverageRef
	} = useDashboardExport(scope);

	const isLoading = loading && !summary;
	// A new scope is loading while the previous scope's figures are still on
	// screen (SWR keepPreviousData): dim them so they are never read as the
	// figures for the filters now selected.
	const isStale = loading && !!summary;

	return (
		<div className={LAYOUT.pageGap}>
			<DashboardScopeBar
				title="Dashboard"
				scope={scope}
				loading={loading}
				onRefresh={handleRefresh}
				isRefreshing={isRefreshing}
				onDownload={handleDownloadReport}
				isDownloading={isDownloadingPdf}
				downloadDisabled={!summary}
				// The workbook is built from the signal list, which needs signals.view.
				onDownloadExcel={can(scope.user, PERM.signalsView) ? handleDownloadExcel : undefined}
				isDownloadingExcel={isDownloadingExcel}
			/>

			{error && (
				<ErrorAlert error={error} onRetry={handleRefresh} retrying={isRefreshing} />
			)}

			<div
				ref={statsRef}
				className={cn(LAYOUT.pageGap, isStale && "opacity-50 transition-opacity")}
				aria-busy={isStale}
			>
				<HeadlineStats summary={summary} isLoading={isLoading} scope={linkScope} />
				<SignalFlowCard summary={summary} isLoading={isLoading} scope={linkScope} />
			</div>

			{/* Each section keeps related charts together and supplies its own PDF
			    capture region, so individual charts remain intact in the report. */}
			<div
				className={cn("space-y-6", isStale && "opacity-50 transition-opacity")}
				aria-busy={isStale}
			>
				<section aria-labelledby="signal-activity-heading" className="min-w-0 space-y-3">
					<h2 id="signal-activity-heading" className="sr-only">Signal activity</h2>
					<div ref={signalActivityRef}>
						<WeeklySignalsCard summary={summary} isLoading={isLoading} />
					</div>
				</section>

				<section aria-labelledby="timeliness-heading" className="min-w-0 space-y-3">
					<h2 id="timeliness-heading" className="text-sm font-semibold text-foreground">Timeliness</h2>
					<div ref={timelinessRef} className="grid grid-cols-1 gap-3 lg:grid-cols-2">
						<IndicatorTrendCards summary={summary} isLoading={isLoading} select="lead" />
					</div>
				</section>

				<section aria-labelledby="event-outcomes-heading" className="min-w-0 space-y-3">
					<h2 id="event-outcomes-heading" className="text-sm font-semibold text-foreground">Event outcomes</h2>
					<div ref={eventOutcomesRef} className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
						<IndicatorTrendCards summary={summary} isLoading={isLoading} select="outcomes" />
					</div>
				</section>

				<section aria-labelledby="response-actions-heading" className="min-w-0 space-y-3">
					<h2 id="response-actions-heading" className="text-sm font-semibold text-foreground">Response actions</h2>
					<div ref={responseActionsRef} className="grid grid-cols-1 gap-3 lg:grid-cols-2 xl:grid-cols-3">
						<IndicatorTrendCards summary={summary} isLoading={isLoading} select="response" />
					</div>
				</section>

				<section aria-labelledby="reporting-coverage-heading" className="min-w-0 space-y-3">
					<h2 id="reporting-coverage-heading" className="sr-only">Reporting coverage</h2>
					<div ref={reportingCoverageRef}>
						<ReportingUnitsCard summary={summary} isLoading={isLoading} />
					</div>
				</section>

				{/* poesGo alerts, for the accounts that may see point-of-entry alerts.
				    Its own request and its own scope note: the indicators above are
				    taken from the register, these from poesGo's mirror of it. Left
				    out of the PDF capture on purpose (useDashboardExport). */}
				{can(scope.user, PERM.poeView) && <PoesgoDashboardSection scope={scope} />}
			</div>

			<p className="px-0.5 text-[11px] text-muted-foreground">
				Source: {EBS_DATA_SOURCE} · Epi weeks: Monday–Sunday
			</p>
		</div>
	);
}
