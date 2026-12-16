/**
 * Export on-screen dashboard regions (the overview KPI cards + the charts) to a
 * multi-page PDF. Charts are a mix of recharts SVG and HTML, so we rasterise the
 * DOM with html-to-image and place each region into the PDF as an image. The
 * charts grid is captured per-card so no chart is ever split across a page
 * boundary; the KPI row is captured whole. Both libraries are lazy-imported to
 * keep them out of the initial bundle.
 */

const UGANDA_RED: [number, number, number] = [217, 0, 0];
const INK: [number, number, number] = [17, 24, 39];
const MUTED: [number, number, number] = [107, 114, 128];

export interface ChartsPdfOptions {
	title?: string;
	subtitle?: string;
	filename?: string;
}

/** One captured region of the dashboard, rendered in order into the PDF. */
export interface DashboardPdfSection {
	/** The element to rasterise. */
	container: HTMLElement;
	/**
	 * When true, each direct child card is captured on its own image so no chart
	 * is split across a page boundary (the charts grid). When false/omitted the
	 * whole node is captured as a single image (the overview KPI row).
	 */
	splitCards?: boolean;
	/** Optional bold heading printed above the section. */
	heading?: string;
}

function dateStamp(): string {
	return new Date().toISOString().split("T")[0];
}

/**
 * Find the individual chart cards inside the captured container so each can be
 * rasterised on its own. Falls back to the whole container when the expected
 * grid structure isn't found.
 */
function collectChartNodes(container: HTMLElement): HTMLElement[] {
	// The container wraps a charts grid; the grid's children are the
	// chart cards. Walk one or two levels to find a multi-child grid.
	const candidates = [container, container.firstElementChild];
	for (const node of candidates) {
		if (!node) continue;
		const children = Array.from(node.children).filter(
			(c): c is HTMLElement => c instanceof HTMLElement
		);
		if (children.length > 1) return children;
	}
	return [container];
}

export async function downloadDashboardPdf(
	sections: DashboardPdfSection[],
	options: ChartsPdfOptions = {}
): Promise<void> {
	if (typeof window === "undefined") {
		throw new Error("PDF export is only available in the browser");
	}

	const [{ toPng }, { jsPDF }] = await Promise.all([
		import("html-to-image"),
		import("jspdf"),
	]);

	const doc = new jsPDF({ unit: "mm", format: "a4" });
	const pageWidth = doc.internal.pageSize.getWidth();
	const pageHeight = doc.internal.pageSize.getHeight();
	const margin = 12;
	const usableWidth = pageWidth - margin * 2;
	const usablePageHeight = pageHeight - margin * 2;
	const title = options.title ?? "Dashboard";

	// ---- Header (first page) --------------------------------------------
	doc.setTextColor(...UGANDA_RED);
	doc.setFont("helvetica", "bold");
	doc.setFontSize(15);
	doc.text(title, margin, margin + 4);

	doc.setFont("helvetica", "normal");
	doc.setFontSize(9.5);
	doc.setTextColor(...MUTED);
	if (options.subtitle) {
		doc.text(options.subtitle, margin, margin + 10);
	}
	doc.text(
		`Generated ${new Date().toLocaleString()}`,
		pageWidth - margin,
		margin + 4,
		{ align: "right" }
	);

	let cursorY = margin + (options.subtitle ? 15 : 11);

	const renderOpts = {
		pixelRatio: 2,
		backgroundColor: "#ffffff",
		cacheBust: true,
		// Avoid cross-origin font fetches that can reject the whole capture.
		skipFonts: true,
	} as const;

	for (const section of sections) {
		if (!section?.container) continue;

		// Optional bold heading above the section.
		if (section.heading) {
			if (cursorY + 8 > pageHeight - margin) {
				doc.addPage();
				cursorY = margin;
			}
			doc.setFont("helvetica", "bold");
			doc.setFontSize(11);
			doc.setTextColor(...INK);
			doc.text(section.heading, margin, cursorY + 4);
			cursorY += 9;
		}

		// Charts split into per-card images; the KPI row is captured whole.
		const nodes = section.splitCards
			? collectChartNodes(section.container)
			: [section.container];

		for (const node of nodes) {
			const width = node.offsetWidth || node.clientWidth || 1;
			const height = node.offsetHeight || node.clientHeight || 1;
			// Tall mobile cards must fit a page without clipping their lower rows.
			const scale = Math.min(usableWidth / width, usablePageHeight / height);
			const drawWidth = width * scale;
			const drawHeight = height * scale;

			// New page when this node won't fit in the remaining space.
			if (cursorY + drawHeight > pageHeight - margin) {
				doc.addPage();
				cursorY = margin;
			}

			let dataUrl: string;
			try {
				dataUrl = await toPng(node, renderOpts);
			} catch (err) {
				console.error("Capture failed for a section node:", err);
				continue; // skip the problem node rather than failing the whole export
			}

			// "FAST" Flate-compresses the PNG. Embedded raw, the dashboard's
			// seventeen 2x captures made a 38.7 MB file nobody could email;
			// the management deck's map had the same problem (6.0 → 0.48 MB).
			doc.addImage(dataUrl, "PNG", (pageWidth - drawWidth) / 2, cursorY, drawWidth, drawHeight, undefined, "FAST");
			cursorY += drawHeight + 6;
		}
	}

	// ---- Footer on every page -------------------------------------------
	const pageCount = doc.getNumberOfPages();
	for (let p = 1; p <= pageCount; p++) {
		doc.setPage(p);
		doc.setFont("helvetica", "normal");
		doc.setFontSize(7.5);
		doc.setTextColor(...INK);
		doc.text(
			"Uganda Health Alert System — Ministry of Health",
			margin,
			pageHeight - 6
		);
		doc.text(`Page ${p} of ${pageCount}`, pageWidth - margin, pageHeight - 6, {
			align: "right",
		});
	}

	doc.save(options.filename ?? `dashboard-${dateStamp()}.pdf`);
}
