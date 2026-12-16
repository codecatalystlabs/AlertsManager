"use client";

import { useCallback, useRef, useState } from "react";
import { downloadDashboardPdf, type DashboardPdfSection } from "@/lib/charts-pdf";
import { toLocalISODate } from "@/lib/date-range-presets";

/** Captures the overview's completeness cards and charts in one PDF. */
export function useOverviewExport(isUnbounded: boolean) {
	const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
	// The KPI row and the charts grid are captured as separate PDF sections so
	// the export carries both the tiles and every chart.
	const cardsRef = useRef<HTMLDivElement>(null);
	const chartsRef = useRef<HTMLDivElement>(null);


	const handleDownloadReport = useCallback(async () => {
		if (!cardsRef.current && !chartsRef.current) return;
		setIsDownloadingPdf(true);
		try {
			const sections: DashboardPdfSection[] = [];
			if (cardsRef.current) {
				sections.push({
					container: cardsRef.current,
					splitCards: true,
					heading: "Data completeness",
				});
			}
			if (chartsRef.current) {
				sections.push({
					container: chartsRef.current,
					splitCards: true,
					heading: "Charts",
				});
			}
			await downloadDashboardPdf(sections, {
				title: "Health Alert Overview",
				subtitle: isUnbounded ? "All-time data" : "Data for the selected date range",
				// Not dashboard-<date>.pdf: the two exports would overwrite each other.
				filename: `overview-${toLocalISODate(new Date())}.pdf`,
			});
		} catch (err) {
			console.error("Failed to export overview to PDF:", err);
			window.alert("Could not generate the PDF. Please try again.");
		} finally {
			setIsDownloadingPdf(false);
		}
	}, [isUnbounded]);


	return { cardsRef, chartsRef, isDownloadingPdf, handleDownloadReport };
}
