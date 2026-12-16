"use client";

import { useCallback, useState } from "react";
import { FileDown, FileType2, Loader2, MonitorPlay, Presentation, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DateRangePresetBar } from "@/components/filters/date-range-filter";
import { ErrorAlert } from "@/components/dashboard";
import { DeckConfigSection } from "@/components/reports/deck-config-section";
import { DeckExportRack, DeckPresenter, DeckPreview } from "@/components/reports/deck-preview";
import { todayIsoDate } from "@/lib/fetch-reports";
import { deckScopeLabel, formatReportRange } from "@/lib/management-report-deck";
import { useManagementDeck } from "@/hooks/reports/use-management-deck";
import { useDeckExport, type DeckExportKind } from "@/hooks/reports/use-deck-export";

/**
 * "Presentation Studio": pick a date range, shape the deck (slides, content,
 * design, branding, templates) and watch it rebuild live; then present it
 * fullscreen or download it as PowerPoint, a slide PDF, a document PDF or
 * Word. Every output renders from the one resolved deck, so they all agree.
 */
export function ManagementReportPanel() {
	const {
		range, setRange, config, updateConfig, replaceConfig, savedTemplates, updateTemplates,
		data, loading, error, reload, valid, content, deferredConfig, deck,
		pageCounts, activeItemId, regionOptions, stale, total, safeSelected, setSelected, onSelectItem,
	} = useManagementDeck();
	const { busy, progress, lastFile, rack, rackRef, runExport, slidePng } = useDeckExport({
		deck, report: data?.report ?? null, config, deferredConfig, safeSelected,
	});
	const [presenting, setPresenting] = useState(false);

	const closePresenter = useCallback(() => setPresenting(false), []);

	const exportButton = (kind: DeckExportKind, label: string, Icon: typeof FileDown, title?: string) => (
		<Button variant="export" size="sm" onClick={() => runExport(kind)} disabled={!deck || Boolean(busy)} title={title}>
			{busy === kind ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Icon className="h-4 w-4" aria-hidden />}
			{label}
		</Button>
	);

	return (
		<div className="space-y-4">
			<Card>
				<CardHeader className="pb-3">
					<CardTitle className="flex items-center gap-2 text-base">
						<Presentation className="h-4 w-4 text-uganda-red" />
						Presentation Studio
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					<div
						role="group"
						aria-label="Presentation filters"
						className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-3"
					>
						<div className="min-w-0 space-y-1.5">
							<span className="block text-xs font-semibold text-foreground">Period</span>
							<DateRangePresetBar
								fromDate={range.fromDate}
								toDate={range.toDate}
								maxDate={todayIsoDate()}
								onChange={setRange}
							/>
						</div>
						<div className="flex min-h-8 min-w-0 flex-1 items-center gap-2 text-xs text-muted-foreground">
							{loading ? (
								<>
									<Loader2 className="h-3.5 w-3.5 animate-spin text-uganda-red" />
									{data ? "Updating data…" : "Building your deck…"}
								</>
							) : data ? (
								<>
									<span>
										<span className="font-medium text-foreground">{formatReportRange(data.report.fromDate, data.report.toDate)}</span>
										{" · "}
										{deckScopeLabel(content.regions)}
										{" · "}
										{data.report.allPhes.totals.signals.toLocaleString()} signals
										{data.previous && content.compareWithPrevious ? " · compared with previous period" : ""}
									</span>
									<button
										type="button"
										className="rounded p-1 hover:bg-muted hover:text-foreground"
										onClick={reload}
										title="Reload the data"
										aria-label="Reload the data"
									>
										<RefreshCw className="h-3.5 w-3.5" />
									</button>
								</>
							) : !valid ? (
								<span className="text-amber-700">Pick a valid date range.</span>
							) : null}
						</div>
					</div>

					{error && <ErrorAlert error={error} onRetry={reload} />}

					<div className="flex flex-wrap items-center gap-2 border-t pt-3">
						<Button size="sm" onClick={() => setPresenting(true)} disabled={!deck || total === 0}>
							<MonitorPlay className="mr-1.5 h-4 w-4" />
							Present
						</Button>
						{exportButton("pptx", "PowerPoint", Presentation, "Editable .pptx with native charts and speaker notes")}
						{exportButton("slides", "PDF (slides)", FileDown, "One page per slide, exactly as previewed")}
						{exportButton("pdf", "PDF (document)", FileDown, "Searchable tables — charts become their numbers")}
						{exportButton("docx", "Word", FileType2, "Editable document with the same content")}
						<span className="text-xs text-muted-foreground">
							{progress ??
								(lastFile && !busy ? (
									<span className="text-emerald-700">
										Downloaded <span className="font-medium">{lastFile}</span>
									</span>
								) : deck ? (
									`${total} slide${total === 1 ? "" : "s"}`
								) : null)}
						</span>
					</div>
				</CardContent>
			</Card>

			<div className="grid gap-4 xl:grid-cols-[minmax(360px,440px)_minmax(0,1fr)]">
				<div className="order-2 min-w-0 xl:order-1">
					<DeckConfigSection
						config={config}
						onChange={updateConfig}
						onReplace={replaceConfig}
						regionOptions={regionOptions}
						pageCounts={pageCounts}
						activeItemId={activeItemId}
						onSelectItem={onSelectItem}
						hasFocusData={Boolean(data?.report.focus && data.report.focus.diseases.length > 0)}
						savedTemplates={savedTemplates}
						onSavedTemplatesChange={updateTemplates}
						disabled={Boolean(busy)}
					/>
				</div>
				<div className="order-1 min-w-0 self-start rounded-lg border p-3 xl:sticky xl:top-4 xl:order-2">
					{deck ? (
						<DeckPreview
							deck={deck}
							config={deferredConfig}
							selected={safeSelected}
							onSelect={setSelected}
							onPresent={() => setPresenting(true)}
							onSlidePng={slidePng}
							busy={loading || stale}
						/>
					) : (
						<div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-muted/20 text-sm text-muted-foreground">
							{loading ? (
								<>
									<Loader2 className="h-6 w-6 animate-spin text-uganda-red" />
									Building your deck…
								</>
							) : (
								"Pick a date range to build the deck."
							)}
						</div>
					)}
				</div>
			</div>

			{presenting && deck && (
				<DeckPresenter deck={deck} config={deferredConfig} start={safeSelected} onClose={closePresenter} onIndexChange={setSelected} />
			)}
			{rack && deck && <DeckExportRack deck={deck} config={deferredConfig} containerRef={rackRef} />}
		</div>
	);
}
