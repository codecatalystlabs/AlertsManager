"use client";

import React, { memo } from "react";
import { Download, MapPin, RefreshCw, Sheet } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { DISEASE_SCOPE_OPTIONS } from "@/lib/disease-scope";
import type { DashboardScope } from "@/hooks/use-dashboard-scope";
import { DashboardRangePicker } from "./dashboard-range-picker";
import { DashboardDistrictPicker } from "./dashboard-district-picker";
import { DashboardDivisionPicker } from "./dashboard-division-picker";
import { DashboardRegionPicker } from "./dashboard-region-picker";
import { areaLabel } from "@/lib/access";

/** A REOC's area in a few words: "Acholi", "Acholi + 2 districts", "Lira District". */
function reocChip(region: string | undefined, districts: readonly string[]): string {
	const more = (n: number) => `${n} ${n === 1 ? "district" : "districts"}`;
	if (region) return districts.length ? `${region} + ${more(districts.length)}` : region;
	if (districts.length === 1) return districts[0];
	return districts.length ? more(districts.length) : "No region or districts assigned";
}

interface DashboardScopeBarProps {
	title: string;
	scope: DashboardScope;
	loading: boolean;
	onRefresh: () => void;
	isRefreshing: boolean;
	/** Omit to hide the PDF button. */
	onDownload?: () => void;
	isDownloading?: boolean;
	downloadDisabled?: boolean;
	/** Omit to hide the Excel button. */
	onDownloadExcel?: () => void;
	isDownloadingExcel?: boolean;
}

/**
 * The filter/action strip at the top of a dashboard view: title + scope line
 * on the left; refresh, PDF export and the range / region / district /
 * response pickers on the right.
 *
 * District- and region-scoped users see a locked chip in place of the picker
 * they cannot change (enforced server-side anyway); a region-scoped user can
 * still narrow to a district WITHIN their region.
 */
export const DashboardScopeBar = memo<DashboardScopeBarProps>(
	({
		title,
		scope,
		loading,
		onRefresh,
		isRefreshing,
		onDownload,
		isDownloading,
		downloadDisabled,
		onDownloadExcel,
		isDownloadingExcel,
	}) => {
		const {
			region,
			district,
			division,
			response,
			setRange,
			setRegion,
			setDistrict,
			setDivision,
			setResponse,
			scopedToDistrict,
			assignedDistrict,
			scopedToRegion,
			assignedRegion,
			assignedDistricts,
			scopeLabel,
		} = scope;

		return (
			<div className="flex flex-wrap items-end justify-between gap-3">
				<div className="min-w-0">
					<h2 className="text-base font-semibold text-gray-900">{title}</h2>
					<p className="text-xs text-muted-foreground">{scopeLabel}</p>
				</div>
				<div className="flex flex-wrap items-end gap-2">
					<Button
						variant="outline"
						size="sm"
						onClick={onRefresh}
						disabled={isRefreshing || loading}
						className="h-8 gap-2"
						aria-label="Refresh"
					>
						<RefreshCw
							className={`h-4 w-4 ${isRefreshing || loading ? "animate-spin" : ""}`}
						/>
						<span className="hidden sm:inline">Refresh</span>
					</Button>
					{onDownload && (
						<Button
							variant="outline"
							size="sm"
							onClick={onDownload}
							disabled={downloadDisabled || isDownloading}
							className="h-8 gap-2"
							aria-label="Download as PDF"
						>
							<Download className="h-4 w-4" />
							<span className="hidden sm:inline">
								{isDownloading ? "Preparing…" : "Download (PDF)"}
							</span>
						</Button>
					)}
					{onDownloadExcel && (
						<Button
							variant="outline"
							size="sm"
							onClick={onDownloadExcel}
							disabled={isDownloadingExcel || loading}
							className="h-8 gap-2"
							aria-label="Download signals as Excel"
						>
							<Sheet className="h-4 w-4" />
							<span className="hidden sm:inline">
								{isDownloadingExcel ? "Preparing…" : "Download (Excel)"}
							</span>
						</Button>
					)}
					{scopedToDistrict ? (
						<div
							className="flex h-8 items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2.5 text-xs font-medium text-gray-700"
							title="You can only see data for your assigned district"
						>
							<MapPin className="h-3.5 w-3.5 text-uganda-red" />
							<span>{assignedDistrict || "No district assigned"}</span>
						</div>
					) : scopedToRegion ? (
						<>
							<div
								className="flex h-8 items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-2.5 text-xs font-medium text-gray-700"
								title={`You can only see data for your assigned area: ${areaLabel(scope.user)}`}
							>
								<MapPin className="h-3.5 w-3.5 text-uganda-red" />
								<span>{reocChip(assignedRegion, assignedDistricts)}</span>
							</div>
							<DashboardDistrictPicker
								value={district}
								onChange={setDistrict}
								disabled={loading}
								region={assignedRegion || "all"}
								extraDistricts={assignedDistricts}
							/>
						</>
					) : (
						<>
							<DashboardRegionPicker
								value={region}
								onChange={setRegion}
								disabled={loading}
							/>
							<DashboardDistrictPicker
								value={district}
								onChange={setDistrict}
								disabled={loading}
								region={region}
							/>
						</>
					)}
					<DashboardDivisionPicker
						value={division}
						onChange={setDivision}
						disabled={loading}
						district={scopedToDistrict ? assignedDistrict : district}
					/>
					<DashboardRangePicker onChange={setRange} disabled={loading} />
					<Select value={response} onValueChange={setResponse} disabled={loading}>
						<SelectTrigger
							className="h-8 w-[160px] text-xs"
							aria-label="Filter by response type"
						>
							<SelectValue placeholder="All response types" />
						</SelectTrigger>
						<SelectContent>
							<SelectItem value="all">All response types</SelectItem>
							{/* Canonical response taxonomy (same list as the Add/Edit/Verify
							    forms) — value is the disease code, which the backend matches
							    by folding stored responses onto the same canonical bucket. */}
							{DISEASE_SCOPE_OPTIONS.map((r) => (
								<SelectItem key={r.code} value={r.code}>
									{r.name}
								</SelectItem>
							))}
						</SelectContent>
					</Select>
				</div>
			</div>
		);
	}
);
DashboardScopeBar.displayName = "DashboardScopeBar";
