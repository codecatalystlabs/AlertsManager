import React, { memo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { RefreshCw, Plus } from "lucide-react";
import { ExcelIcon, CsvIcon } from "@/components/ui/file-type-icons";
import { ExportMenu } from "@/components/ui/export-menu";
import { PageHeader } from "@/components/ui/page-header";
import { ALERTS_CONFIG } from "@/constants/alerts";

interface AlertsHeaderProps {
	onRefresh: () => void;
	onExportExcel: () => void;
	onExportCsv: () => void;
	isRefreshing?: boolean;
}

export const AlertsHeader = memo<AlertsHeaderProps>(
	({ onRefresh, onExportExcel, onExportCsv, isRefreshing = false }) => {
		const router = useRouter();

		return (
			<PageHeader
				title={ALERTS_CONFIG.PAGE_TITLE}
				// Rendered because this list is deliberately SHORT — it holds
				// only finished work, so without a line saying so a count of
				// six reads as a broken query rather than as the truth.
				description={ALERTS_CONFIG.PAGE_DESCRIPTION}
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
							]}
						/>
						<Button
							onClick={() => router.push("/add-alert")}
							size="sm"
							className="h-8 gap-1.5"
						>
							<Plus />
							Create Alert
						</Button>
					</>
				}
			/>
		);
	}
);

AlertsHeader.displayName = "AlertsHeader";
