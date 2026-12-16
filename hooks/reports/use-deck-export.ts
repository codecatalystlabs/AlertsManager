"use client";

import { useRef, useState } from "react";
import hotToast from "react-hot-toast";
import type { DeckConfig } from "@/lib/management-report-config";
import { deckFileStem, type BuiltDeck } from "@/lib/management-report-deck";
import type { ManagementReport } from "@/lib/fetch-reports";
import { downloadManagementReportPptx, measureImages } from "@/lib/management-report-pptx";
import { buildManagementReportDoc } from "@/lib/management-report-doc";
import { downloadManagementReportPdf } from "@/lib/management-report-pdf";
import { downloadManagementReportDocx } from "@/lib/management-report-docx";
import { downloadSlidePng, downloadSlidesPdf, nextFrames } from "@/lib/management-report-slides-pdf";

export type DeckExportKind = "pptx" | "slides" | "pdf" | "docx";

/** Exports the resolved deck and manages the temporary off-screen slide rack. */
export function useDeckExport({ deck, report, config, deferredConfig, safeSelected }: {
	deck: BuiltDeck | null;
	report: ManagementReport | null;
	config: DeckConfig;
	deferredConfig: DeckConfig;
	safeSelected: number;
}) {
	const [busy, setBusy] = useState<DeckExportKind | null>(null);
	const [progress, setProgress] = useState<string | null>(null);
	const [lastFile, setLastFile] = useState<string | null>(null);
	const [rack, setRack] = useState(false);
	const rackRef = useRef<HTMLDivElement>(null);

	async function runExport(kind: DeckExportKind) {
		if (!deck || !report || busy) return;
		setBusy(kind);
		setLastFile(null);
		setProgress(null);
		const stem = deckFileStem(config, report);
		try {
			let saved: string;
			if (kind === "pptx") {
				saved = await downloadManagementReportPptx({ deck, config: deferredConfig, fileStem: stem });
			} else if (kind === "slides") {
				setRack(true);
				await nextFrames(3);
				const nodes = Array.from(rackRef.current?.querySelectorAll<HTMLElement>("[data-slide-key]") ?? []);
				if (nodes.length === 0) throw new Error("The slides did not render for export.");
				saved = await downloadSlidesPdf({
					nodes,
					size: { w: deck.style.geometry.w, h: deck.style.geometry.h },
					fileName: `${stem}_slides.pdf`,
					background: deck.style.theme.bg,
					onProgress: (done, n) => setProgress(`Capturing slide ${done} of ${n}…`),
				});
			} else {
				const aspects = await measureImages(deck.slides.map((s) => (s.type === "image" ? s.image : null)));
				const blocks = buildManagementReportDoc({ deck, aspects });
				const fileName = `${stem}.${kind}`;
				saved =
					kind === "pdf"
						? await downloadManagementReportPdf({ blocks, fileName, accent: deferredConfig.design.accent })
						: await downloadManagementReportDocx({ blocks, fileName, accent: deferredConfig.design.accent });
			}
			setLastFile(saved);
			hotToast.success(`Downloaded ${saved}`);
		} catch (err) {
			hotToast.error(err instanceof Error ? err.message : "Export failed.");
		} finally {
			setRack(false);
			setBusy(null);
			setProgress(null);
		}
	}

	async function slidePng(node: HTMLElement) {
		if (!deck || !report) return;
		try {
			const name = `${deckFileStem(config, report)}_slide-${safeSelected + 1}.png`;
			await downloadSlidePng(node, name, deck.style.theme.bg);
			hotToast.success(`Saved ${name}`);
		} catch (err) {
			hotToast.error(err instanceof Error ? err.message : "Could not save the slide.");
		}
	}

	return { busy, progress, lastFile, rack, rackRef, runExport, slidePng };
}
