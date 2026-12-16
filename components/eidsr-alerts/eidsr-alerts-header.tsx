import React, { memo } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, CloudDownload } from "lucide-react";
import { ExcelIcon, CsvIcon } from "@/components/ui/file-type-icons";
import { ExportMenu } from "@/components/ui/export-menu";
import { PageHeader } from "@/components/ui/page-header";
import { EIDSR_ALERTS_CONFIG } from "@/constants/eidsr-alerts";
import { formatDateTime, formatTimeAgo } from "@/lib/format-date";
import { can, PERM } from "@/lib/access";
import { useCurrentUser } from "@/hooks/use-current-user";

interface EidsrAlertsHeaderProps {
	onRefresh: () => void;
	onSyncFromRemote: () => void;
	onExportCsv: () => void;
	onExportExcel: () => void;
	isRefreshing?: boolean;
	isSyncing?: boolean;
	isExporting?: boolean;
	/** When the last successful sync finished (ISO), if known. */
	lastSyncedAt?: string | null;
}

export const EidsrAlertsHeader = memo<EidsrAlertsHeaderProps>(
	({
		onRefresh,
		onSyncFromRemote,
		onExportCsv,
		onExportExcel,
		isRefreshing = false,
		isSyncing = false,
		isExporting = false,
		lastSyncedAt = null,
	}) => {
		const canSync = can(useCurrentUser(), PERM.eidsrSync);
		return (
			<PageHeader
				title={EIDSR_ALERTS_CONFIG.PAGE_TITLE}
				actions={
					<>
						{lastSyncedAt && (
							<span className="text-xs text-muted-foreground" title={`Last successful sync: ${formatDateTime(lastSyncedAt)}`}>
								Last synced {formatTimeAgo(lastSyncedAt)}
							</span>
						)}
						<Button
							onClick={onRefresh}
							variant="outline"
							size="sm"
							className="h-8 gap-1.5"
							disabled={isRefreshing || isSyncing}
						>
							<RefreshCw className={isRefreshing ? "animate-spin" : ""} />
							{isRefreshing ? "Refreshing…" : "Refresh"}
						</Button>
						<ExportMenu
							busyKey={isExporting ? "any" : null}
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
						{canSync && (
							<Button
								onClick={onSyncFromRemote}
								size="sm"
								className="h-8 gap-1.5"
								disabled={isSyncing || isRefreshing}
							>
								<CloudDownload className={isSyncing ? "animate-pulse" : ""} />
								{isSyncing ? "Syncing" : "Sync 6767"}
							</Button>
						)}
					</>
				}
			/>
		);
	}
);

EidsrAlertsHeader.displayName = "EidsrAlertsHeader";
