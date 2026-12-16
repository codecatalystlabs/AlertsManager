"use client";

import { useCallback, useRef, useState } from "react";
import type { useDashboardScope } from "@/hooks/use-dashboard-scope";
import { downloadDashboardPdf, type DashboardPdfSection } from "@/lib/charts-pdf";
import { exportAlertsToExcel } from "@/lib/alert-export";
import { fetchAlertsPage, type AlertsListParams } from "@/lib/fetch-alerts";
import { describePicks } from "@/lib/location-filter";

type ExportScope = Pick<ReturnType<typeof useDashboardScope>,
	"range" | "regions" | "districts" | "divisions" | "regionParam" | "districtParam" | "divisionParam" | "response" | "isUnbounded"
>;

/** Captures dashboard sections and exports the scope shown by the charts. */
export function useDashboardExport({
	range, regions, districts, divisions,
	regionParam, districtParam, divisionParam, response, isUnbounded,
}: ExportScope) {
	const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
	const [isDownloadingExcel, setIsDownloadingExcel] = useState(false);
	const statsRef = useRef<HTMLDivElement>(null);
	const signalActivityRef = useRef<HTMLDivElement>(null);
	const timelinessRef = useRef<HTMLDivElement>(null);
	const eventOutcomesRef = useRef<HTMLDivElement>(null);
	const responseActionsRef = useRef<HTMLDivElement>(null);
	const reportingCoverageRef = useRef<HTMLDivElement>(null);

	const handleDownloadReport = useCallback(async () => {
		const sections: DashboardPdfSection[] = [];
		for (const { ref, heading, splitCards } of [
			{ ref: statsRef, heading: "Key figures", splitCards: true },
			{ ref: signalActivityRef, heading: "Signal activity", splitCards: false },
			{ ref: timelinessRef, heading: "Timeliness", splitCards: true },
			{ ref: eventOutcomesRef, heading: "Event outcomes", splitCards: true },
			{ ref: responseActionsRef, heading: "Response actions", splitCards: true },
			{ ref: reportingCoverageRef, heading: "Reporting coverage", splitCards: false },
		]) {
			if (ref.current) sections.push({ container: ref.current, heading, splitCards });
		}
		if (sections.length === 0) return;
		setIsDownloadingPdf(true);
		try {
			await downloadDashboardPdf(sections, {
				title: "Health Alert Dashboard",
				subtitle: isUnbounded ? "All-time data" : "Data for the selected date range",
			});
		} catch (err) {
			console.error("Failed to export dashboard to PDF:", err);
			window.alert("Could not generate the PDF. Please try again.");
		} finally {
			setIsDownloadingPdf(false);
		}
	}, [isUnbounded]);

	/**
	 * The signals behind the figures, as a sheet: one row per signal with the
	 * stage it reached (triaged / verified / risk assessed) and every column of
	 * the case record. Scoped exactly like the charts above it — same dates,
	 * region, district and response type — so the sheet and the page agree.
	 *
	 * Paged rather than fetched in one request: the API caps page size, and a
	 * single large `limit` silently truncates the export.
	 */
	const handleDownloadExcel = useCallback(async () => {
		setIsDownloadingExcel(true);
		try {
			const EXPORT_PAGE_LIMIT = 500;
			const MAX_EXPORT_PAGES = 200; // safety cap → up to 100k rows
			const scopeParams: AlertsListParams = {
				...(range.from ? { from_date: range.from } : {}),
				...(range.to ? { to_date: range.to } : {}),
				...(regionParam !== "all" ? { region: regionParam } : {}),
				...(districtParam !== "all" ? { district: districtParam } : {}),
				...(divisionParam !== "all" ? { division: divisionParam } : {}),
				// The dashboard's own disease match (every spelling of the
				// selected disease), not the list's free-text "contains" search —
				// so the sheet holds exactly the signals the figures counted.
				...(response !== "all" ? { disease: response } : {}),
			};

			const first = await fetchAlertsPage({
				...scopeParams,
				page: 1,
				limit: EXPORT_PAGE_LIMIT,
			});
			const rows = [...first.data];
			const lastPage = Math.min(
				Math.max(first.totalPages ?? 1, 1),
				MAX_EXPORT_PAGES
			);
			if (lastPage > 1) {
				const rest = await Promise.all(
					Array.from({ length: lastPage - 1 }, (_, index) =>
						fetchAlertsPage({
							...scopeParams,
							page: index + 2,
							limit: EXPORT_PAGE_LIMIT,
						})
					)
				);
				for (const page of rest) rows.push(...page.data);
			}

			const exported = await exportAlertsToExcel(rows, "signals", "Signals", {
				range: { from: range.from, to: range.to },
				tokens: [
					describePicks(regions, "region", { separator: "+" }),
					describePicks(districts, "district", { separator: "+" }),
					describePicks(divisions, "division", { separator: "+" }),
					response !== "all" ? response : "",
				].filter(Boolean),
			});
			if (!exported) {
				window.alert("No signals in the current scope to export.");
			}
		} catch (err) {
			console.error("Failed to export signals to Excel:", err);
			window.alert("Could not generate the Excel sheet. Please try again.");
		} finally {
			setIsDownloadingExcel(false);
		}
	}, [range.from, range.to, regions, districts, divisions, regionParam, districtParam, divisionParam, response]);

	return {
		isDownloadingPdf, isDownloadingExcel, handleDownloadReport, handleDownloadExcel,
		statsRef, signalActivityRef, timelinessRef, eventOutcomesRef, responseActionsRef, reportingCoverageRef
	};
}
