"use client";

import React, { memo } from "react";
import { FileDown, MapPin, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ExportMenu } from "@/components/ui/export-menu";
import { ExcelIcon } from "@/components/ui/file-type-icons";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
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
import { LocationFilterFields } from "@/components/filters/location-filter-fields";
import { areaLabel } from "@/lib/access";

/** A REOC's area in a few words: "Acholi", "Acholi + 2 districts", "Lira District". */
function reocChip(regions: readonly string[], districts: readonly string[]): string {
	const more = (n: number) => `${n} ${n === 1 ? "district" : "districts"}`;
	// Two regions fit by name; more collapse to a count (named on hover).
	const named = regions.length > 2 ? `${regions.length} regions` : regions.join(", ");
	if (named) return districts.length ? `${named} + ${more(districts.length)}` : named;
	if (districts.length === 1) return districts[0];
	return districts.length ? more(districts.length) : "No region or districts assigned";
}

/** A labelled slot in the filter row, matching the pickers' own label style. */
function ScopeField({
	label,
	htmlFor,
	children,
}: {
	label: string;
	htmlFor?: string;
	children: React.ReactNode;
}) {
	return (
		<div className="min-w-0 flex-1 basis-full space-y-1.5 sm:basis-40">
			{/* A <label> only when there is a control to label; over a locked
			    read-only chip it is plain text. */}
			{htmlFor ? (
				<Label htmlFor={htmlFor} className="text-xs">
					{label}
				</Label>
			) : (
				<span className="block text-xs font-semibold leading-none text-foreground">{label}</span>
			)}
			{children}
		</div>
	);
}

interface DashboardScopeBarProps {
	title: string;
	/** "h2" where the page above already carries the h1 (Reports → Overview). */
	headingAs?: "h1" | "h2";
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
		headingAs = "h1",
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
			regions,
			districts,
			divisions,
			response,
			setRange,
			setLocation,
			setResponse,
			scopedToDistrict,
			assignedDistrict,
			scopedToRegion,
			assignedRegions,
			assignedDistricts,
			scopeLabel,
		} = scope;

		const fieldClass = "min-w-0 flex-1 basis-full space-y-1.5 sm:basis-40";
		const triggerClass = "h-8 w-full text-xs";

		const lockedChip =
			"flex h-8 items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 text-xs font-medium text-foreground";

		return (
			// Two rows: what you are looking at + what you can do with it, then
			// every filter on one baseline. One mixed row used to put unlabelled
			// buttons beside labelled pickers, so nothing lined up.
			<div className="space-y-2">
				<PageHeader
					as={headingAs}
					title={title}
					description={scopeLabel}
					actions={
						<>
							<Button
								variant="outline"
								size="sm"
								onClick={onRefresh}
								disabled={isRefreshing || loading}
								className="h-8 gap-1.5"
							>
								<RefreshCw className={isRefreshing || loading ? "animate-spin" : ""} aria-hidden />
								{isRefreshing ? "Refreshing…" : "Refresh"}
							</Button>
							{(onDownload || onDownloadExcel) && (
								<ExportMenu
									label="Download"
									busyKey={isDownloading ? "pdf" : isDownloadingExcel ? "excel" : null}
									disabled={loading}
									items={[
										...(onDownload && !downloadDisabled
											? [{
												key: "pdf",
												label: "PDF report",
												icon: <FileDown className="h-4 w-4" aria-hidden />,
												onSelect: onDownload,
											}]
											: []),
										...(onDownloadExcel
											? [{
												key: "excel",
												label: "Signals (Excel)",
												icon: <ExcelIcon className="h-4 w-4" />,
												onSelect: onDownloadExcel,
											}]
											: []),
									]}
								/>
							)}
						</>
					}
				/>
				<div
					role="group"
					aria-label={`${title} filters`}
					className="flex flex-wrap items-start gap-3 rounded-lg border border-border bg-card p-3"
				>
					{scopedToDistrict ? (
						<ScopeField label="District">
							<div
								className={lockedChip}
								title="You can only see data for your assigned district"
							>
								<MapPin className="h-3.5 w-3.5 text-primary" aria-hidden />
								<span className="truncate">{assignedDistrict || "No district assigned"}</span>
							</div>
						</ScopeField>
					) : scopedToRegion ? (
						<>
							<ScopeField label="Area">
								<div
									className={lockedChip}
									title={`You can only see data for your assigned area: ${areaLabel(scope.user)}`}
								>
									<MapPin className="h-3.5 w-3.5 text-primary" aria-hidden />
									<span className="truncate">{reocChip(assignedRegions, assignedDistricts)}</span>
								</div>
							</ScopeField>
							{/* Narrow inside the area: several regions and districts at
							    once. The server keeps every pick inside the account's
							    area. */}
							<LocationFilterFields
								idPrefix="dashboard"
								value={{ regions, districts, divisions }}
								onChange={setLocation}
								area={{ regions: assignedRegions, districts: assignedDistricts }}
								hide={{ region: assignedRegions.length <= 1 }}
								disabled={loading}
								fieldClassName={fieldClass}
								labelClassName="text-xs"
								triggerClassName={triggerClass}
							/>
						</>
					) : (
						<LocationFilterFields
							idPrefix="dashboard"
							value={{ regions, districts, divisions }}
							onChange={setLocation}
							disabled={loading}
							fieldClassName={fieldClass}
							labelClassName="text-xs"
							triggerClassName={triggerClass}
						/>
					)}
					{scopedToDistrict && (
						<LocationFilterFields
							idPrefix="dashboard"
							value={{ regions: [], districts: [], divisions }}
							onChange={setLocation}
							hide={{ region: true, district: true }}
							divisionDistricts={assignedDistrict ? [assignedDistrict] : []}
							disabled={loading}
							fieldClassName={fieldClass}
							labelClassName="text-xs"
							triggerClassName={triggerClass}
						/>
					)}
					<ScopeField label="Response type" htmlFor="dashboard-response">
						<Select value={response} onValueChange={setResponse} disabled={loading}>
							<SelectTrigger id="dashboard-response" className="h-8 w-full text-xs">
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
					</ScopeField>
					<DashboardRangePicker onChange={setRange} disabled={loading} />
				</div>
			</div>
		);
	}
);
DashboardScopeBar.displayName = "DashboardScopeBar";
