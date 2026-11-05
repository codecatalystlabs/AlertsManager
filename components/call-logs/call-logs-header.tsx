import React, { memo } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw } from "lucide-react";
import { ExcelIcon, CsvIcon } from "@/components/ui/file-type-icons";
import { CALL_LOGS_CONFIG } from "@/constants/call-logs";
import type { ExportKind } from "@/hooks/use-call-logs-data";
import { ExportMenu } from "@/components/ui/export-menu";
import { PageHeader } from "@/components/ui/page-header";

interface CallLogsHeaderProps {
	onRefresh: () => void;
	onExportExcel: () => void;
	onExportCsv: () => void;
	/**
	 * "Export All Signals": every signal that has been triaged, verified AND
	 * risk-assessed, as the full case record. Offered on the Risk Assessed list
	 * only — the list named for the state the file is defined by — so the
	 * button is absent (undefined) on every other view.
	 */
	onExportProcessed?: () => void;
	isRefreshing?: boolean;
	/** Which export is in progress, if any — drives the button spinners. */
	exporting?: ExportKind | null;
	/**
	 * The pipeline queue being shown ("Awaiting triage"), when the page is
	 * standing at one gate rather than showing the whole register. The heading
	 * has to say so: a filtered list that looks like the full register is how
	 * someone concludes there are only 6,022 signals in the country.
	 */
	queueLabel?: string | null;
}

export const CallLogsHeader = memo<CallLogsHeaderProps>(
	({
		onRefresh,
		onExportExcel,
		onExportCsv,
		onExportProcessed,
		isRefreshing = false,
		exporting = null,
		queueLabel = null,
	}) => {
		return (
			// Heading only. The gloss under it explained the queue to a
			// first-time reader and then went on repeating itself to the people
			// who work here daily; the pipeline strip below still names each
			// gate, and hovering a tile still says what it decides.
			<PageHeader
				title={queueLabel ?? CALL_LOGS_CONFIG.PAGE_TITLE}
				actions={
					<>
						<Button
							onClick={onRefresh}
							variant="outline"
							size="sm"
							className="h-8 gap-1.5"
							disabled={isRefreshing}
						>
							<RefreshCw className={isRefreshing ? "animate-spin" : ""} />
							{isRefreshing ? "Refreshing…" : "Refresh"}
						</Button>
						<ExportMenu
							busyKey={exporting}
							disabled={isRefreshing}
							items={[
								{
									key: "csv",
									label: "CSV",
									icon: <CsvIcon className="h-4 w-4" />,
									onSelect: onExportCsv,
								},
								{
									key: "excel",
									label: "Excel",
									icon: <ExcelIcon className="h-4 w-4" />,
									onSelect: onExportExcel,
								},
								...(onExportProcessed
									? [
										{
											key: "processed",
											label: "All processed signals (Excel)",
											description:
												"Every signal triaged, verified and risk-assessed — the full case record with each stage's columns, whether or not feedback has been given.",
											icon: <ExcelIcon className="h-4 w-4" />,
											onSelect: onExportProcessed,
										},
									]
									: []),
							]}
						/>
					</>
				}
			/>
		);
	}
);

CallLogsHeader.displayName = "CallLogsHeader";
