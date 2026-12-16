"use client";

import {
	ArrowDown,
	ArrowUp,
	ArrowUpDown,
	FileDown,
	FileSpreadsheet,
	Loader2,
	MapPin,
	MapPinned,
	Presentation,
	X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MultiSelect } from "@/components/ui/multi-select";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DateRangePresetBar } from "@/components/filters/date-range-filter";
import { ErrorAlert } from "@/components/dashboard";
import { areaLabel } from "@/lib/access";
import { describeDateRange, toLocalISODate } from "@/lib/date-range-presets";
import {
	todayIsoDate,
	type PerformanceLevel,
	type RegionalPerformanceReport,
} from "@/lib/fetch-reports";
import { formatReportRange } from "@/lib/management-report-pptx";
import {
	REGIONAL_REPORT_COLORS as C,
	formatPerformanceScope,
	performanceColumns,
	performanceReportTitle,
	regionalTableRows,
	type PerformanceSort,
} from "@/lib/regional-performance";
import { SIGNAL_ORIGINS, type SignalOriginFilter } from "@/lib/signal-origin";
import { cn } from "@/lib/utils";
import { useSignalPerformance, type PerformanceExportFormat } from "@/hooks/reports/use-signal-performance";

/** The regional signal-performance table (Reports → Regional performance). */
export function RegionalPerformancePanel() {
	return <SignalPerformancePanel level="region" />;
}

/** The district signal-performance table (Reports → District performance). */
export function DistrictPerformancePanel() {
	return <SignalPerformancePanel level="district" />;
}

/**
 * A signal-performance table: per region or per district, how far the
 * period's reports were carried down the EBS funnel (raw → triaged → signal →
 * verified → verified <24h → risk assessed → alert). The table reloads as the
 * dates or filters change, and downloads as PowerPoint, PDF or Excel — all
 * rendered from the same rows, in the order on screen.
 */
function SignalPerformancePanel({ level }: { level: PerformanceLevel }) {
	const title = performanceReportTitle(level);
	const {
		range, setRange, filters, setFilters, sort, setSort, loading, error, busy, lastFile,
		user, scopedToDistrict, scopedToRegion, assignedDistrict, regionOptions, districtOptions,
		divisionDistrict, divisionOptions, divisionsLoading, setRegions, setDistricts, activeFilters,
		load, shown, handleDownload, current, clearFilters,
	} = useSignalPerformance(level);

	return (
		<div className="space-y-3">
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2 text-base">
						<MapPinned className="h-4 w-4 text-uganda-red" />
						{title}
					</CardTitle>
				</CardHeader>
				<CardContent className="space-y-3">
					<div
						role="group"
						aria-label={`${title} filters`}
						className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card p-3"
					>
						<FilterField label="Period">
							<DateRangePresetBar
								fromDate={range.fromDate}
								toDate={range.toDate}
								maxDate={todayIsoDate()}
								onChange={setRange}
							/>
						</FilterField>

						{scopedToDistrict || scopedToRegion ? (
							<FilterField label={scopedToDistrict ? "District" : "Area"}>
								<div
									className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2.5 text-xs font-medium"
									title={`You can only see data for your assigned ${scopedToDistrict ? "district" : `area: ${areaLabel(user)}`}`}
								>
									<MapPin className="h-3.5 w-3.5 shrink-0 text-uganda-red" />
									<span className="truncate">
										{scopedToDistrict ? assignedDistrict || "No district assigned" : areaLabel(user)}
									</span>
								</div>
							</FilterField>
						) : (
							<FilterField label="Regions">
								<MultiSelect
									options={regionOptions.map((r) => ({ value: r, label: r }))}
									selected={filters.regions}
									onChange={setRegions}
									allLabel="All regions"
									searchPlaceholder="Search regions…"
									ariaLabel="Regions"
									className="h-8 w-full text-xs"
								/>
							</FilterField>
						)}

						{!scopedToDistrict && (
							<FilterField label="Districts">
								<MultiSelect
									options={districtOptions.map((d) => ({ value: d.name, label: d.name }))}
									selected={filters.districts}
									onChange={setDistricts}
									allLabel="All districts"
									searchPlaceholder="Search districts…"
									ariaLabel="Districts"
									className="h-8 w-full text-xs"
								/>
							</FilterField>
						)}

						<FilterField label="Division">
							<Select
								value={filters.division}
								onValueChange={(division) => setFilters((f) => ({ ...f, division }))}
								disabled={!divisionDistrict || divisionsLoading}
							>
								<SelectTrigger
									className="h-8 w-full text-xs"
									aria-label="Division"
									title={divisionDistrict ? undefined : "Choose one district first"}
								>
									<SelectValue placeholder={divisionsLoading ? "Loading…" : "All divisions"} />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All divisions</SelectItem>
									{(divisionOptions ?? []).map((d) => (
										<SelectItem key={d} value={d}>
											{d}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</FilterField>

						<FilterField label="Came in via">
							<Select
								value={filters.origin}
								onValueChange={(origin) =>
									setFilters((f) => ({ ...f, origin: origin as SignalOriginFilter }))
								}
							>
								<SelectTrigger className="h-8 w-full text-xs" aria-label="Came in via">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">Any origin</SelectItem>
									{SIGNAL_ORIGINS.map((o) => (
										<SelectItem key={o.value} value={o.value} title={o.hint}>
											{o.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</FilterField>

						{activeFilters && (
							<Button
								variant="ghost"
								size="sm"
								className="h-8 text-xs"
								onClick={clearFilters}
							>
								<X className="mr-1 h-3.5 w-3.5" />
								Clear filters
							</Button>
						)}
					</div>

					{error && (
						<ErrorAlert error={error} onRetry={load} retrying={loading} />
					)}

					<div className="flex flex-wrap items-center gap-2">
						<DownloadButton
							format="pptx"
							label="Download PPT"
							icon={Presentation}
							busy={busy}
							disabled={!current}
							onClick={handleDownload}
						/>
						<DownloadButton
							format="pdf"
							label="Download PDF"
							icon={FileDown}
							busy={busy}
							disabled={!current}
							onClick={handleDownload}
						/>
						<DownloadButton
							format="xlsx"
							label="Download Excel"
							icon={FileSpreadsheet}
							busy={busy}
							disabled={!current}
							onClick={handleDownload}
						/>
						{lastFile && !busy && (
							<span className="text-xs text-emerald-700 dark:text-emerald-400">
								Downloaded <span className="font-medium">{lastFile}</span>
							</span>
						)}
					</div>
				</CardContent>
			</Card>

			{shown ? (
				<PerformanceTable
					report={shown}
					level={level}
					sort={sort}
					onSort={setSort}
					refreshing={loading}
					filtered={activeFilters}
					onJumpToRange={setRange}
				/>
			) : loading ? (
				<Skeleton className="h-80 w-full" />
			) : null}
		</div>
	);
}

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
	return (
		<div className="flex min-w-0 flex-1 basis-full flex-col gap-1.5 sm:basis-40">
			<Label className="text-xs">{label}</Label>
			{children}
		</div>
	);
}

function DownloadButton({
	format,
	label,
	icon: Icon,
	busy,
	disabled,
	onClick,
}: {
	format: PerformanceExportFormat;
	label: string;
	icon: typeof FileDown;
	busy: PerformanceExportFormat | null;
	disabled: boolean;
	onClick: (format: PerformanceExportFormat) => void;
}) {
	return (
		<Button
			variant="export"
			size="sm"
			onClick={() => onClick(format)}
			disabled={disabled || Boolean(busy)}
		>
			{busy === format ? (
				<Loader2 className="h-4 w-4 animate-spin" aria-hidden />
			) : (
				<Icon className="h-4 w-4" aria-hidden />
			)}
			{busy === format ? "Generating…" : label}
		</Button>
	);
}

/** The calendar month a YYYY-MM-DD falls in, up to today at most. */
function monthOf(iso: string): { fromDate: string; toDate: string } | null {
	const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(iso);
	if (!m) return null;
	const year = Number(m[1]);
	const month = Number(m[2]) - 1;
	const end = new Date(year, month + 1, 0);
	const today = new Date();
	return {
		fromDate: toLocalISODate(new Date(year, month, 1)),
		toDate: toLocalISODate(end > today ? today : end),
	};
}

/**
 * Why the table is all zeros. Recent periods are where this happens — a
 * database copy that ends on 30 Sep reads as a broken date picker when "This
 * month" is 1–5 Oct — so it says where the data stops.
 */
function EmptyPeriodNote({
	report,
	filtered,
	onJump,
}: {
	report: RegionalPerformanceReport;
	filtered: boolean;
	onJump?: (range: { fromDate: string; toDate: string }) => void;
}) {
	const latest = report.latestSignalDate;
	const latestLabel = latest
		? new Date(`${latest}T00:00:00`).toLocaleDateString("en-GB", {
				day: "numeric",
				month: "long",
				year: "numeric",
			})
		: null;
	// One click to the month the latest report falls in, rather than a hint
	// to go and find it: the whole month, up to today.
	const jump = latest ? monthOf(latest) : null;
	return (
		<div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
			<p className="font-medium">
				No reports were logged for {formatReportRange(report.fromDate, report.toDate)}
				{filtered ? " under these filters" : ""}.
			</p>
			{latestLabel ? (
				<p className="flex flex-wrap items-center gap-x-2 gap-y-1">
					<span>
						The most recent report{filtered ? " matching them" : ""} is dated {latestLabel}.
					</span>
					{jump && onJump && (
						<Button
							type="button"
							size="sm"
							variant="outline"
							className="h-6 border-amber-300 bg-white px-2 text-[11px] text-amber-900 hover:bg-amber-100 dark:bg-transparent dark:text-amber-200"
							onClick={() => onJump(jump)}
						>
							Show {describeDateRange(jump.fromDate, jump.toDate, { kind: "month" })}
						</Button>
					)}
				</p>
			) : (
				filtered && <p>Try clearing a filter or widening the dates.</p>
			)}
		</div>
	);
}

/** Next sort for a header click: numbers rank highest first, names A→Z;
 * a third click returns to the lookup order. */
function nextSort(current: PerformanceSort, key: string, label: boolean): PerformanceSort {
	const first = label ? "asc" : "desc";
	if (current?.key !== key) return { key, dir: first };
	if (current.dir === first) return { key, dir: first === "asc" ? "desc" : "asc" };
	return null;
}

/**
 * The table as it appears on the slide — navy header, centred counts, the
 * grand total on pale green — so what is on screen is what gets downloaded.
 */
function PerformanceTable({
	report,
	level,
	sort,
	onSort,
	refreshing,
	filtered,
	onJumpToRange,
}: {
	report: RegionalPerformanceReport;
	level: PerformanceLevel;
	sort: PerformanceSort;
	onSort: (sort: PerformanceSort) => void;
	refreshing: boolean;
	filtered: boolean;
	/** Set the date range — the empty-period note's "Show <month>" button. */
	onJumpToRange?: (range: { fromDate: string; toDate: string }) => void;
}) {
	const columns = performanceColumns(level);
	const lines = regionalTableRows(report);
	const scope = formatPerformanceScope(report.filters);
	const places = level === "district" ? "district" : "region";
	const silent = report.rows.filter((r) => r.rawData === 0).length;

	return (
		<Card className={cn("transition-opacity", refreshing && "opacity-60")}>
			<CardContent className="space-y-3 pt-4">
				<div className="border-b-2 pb-2" style={{ borderColor: `#${C.green}` }}>
					{/* Navy like the slide in light mode; the theme's ink in dark,
					    where navy on a dark card would vanish. */}
					<h2 className="text-xl font-bold" style={{ color: `#${C.navy}` }}>
						<span className="dark:text-foreground">{performanceReportTitle(level)}</span>
					</h2>
					<p className="text-xs font-semibold">
						{formatReportRange(report.fromDate, report.toDate)}
						{scope && <span className="font-normal text-muted-foreground"> · {scope}</span>}
					</p>
					{report.rows.length > 0 && (
						<p className="text-[11px] text-muted-foreground">
							{report.rows.length.toLocaleString()} {places}
							{report.rows.length === 1 ? "" : "s"}
							{silent > 0 && ` · ${silent} reported nothing in the period`}
						</p>
					)}
				</div>

				{report.total.rawData === 0 && (
					<EmptyPeriodNote report={report} filtered={filtered} onJump={onJumpToRange} />
				)}

				{report.rows.length === 0 ? null : (
					<div
						className={cn(
							"overflow-x-auto",
							level === "district" && "max-h-[70vh] overflow-y-auto"
						)}
					>
						<table className="w-full min-w-[720px] border-collapse text-sm">
							<thead className="sticky top-0 z-10">
								<tr>
									{columns.map((c) => {
										const label = c.key === "region" || c.key === "district";
										const active = sort?.key === c.key;
										const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
										return (
											<th
												key={c.key}
												scope="col"
												title={c.description}
												aria-sort={
													active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"
												}
												className="border border-slate-400 p-0 text-center font-semibold leading-tight text-white"
												style={{ backgroundColor: `#${C.navy}` }}
											>
												<button
													type="button"
													onClick={() => onSort(nextSort(sort, c.key, label))}
													className="inline-flex w-full items-center justify-center gap-1 px-2 py-2 hover:bg-white/10"
												>
													{c.header}
													<Icon className={cn("h-3 w-3 shrink-0", !active && "text-muted-foreground")} />
												</button>
											</th>
										);
									})}
								</tr>
							</thead>
							<tbody>
								{lines.map(({ row, total }) => (
									<tr
										key={total ? "__total" : `${row.region}|${row.district ?? ""}`}
										className={cn(
											total && "font-bold text-slate-900",
											!total && row.rawData === 0 && "text-muted-foreground"
										)}
										style={total ? { backgroundColor: `#${C.totalFill}` } : undefined}
									>
										{columns.map((c, i) =>
											i === 0 ? (
												<th
													key={c.key}
													scope="row"
													className={cn(
														"border border-slate-300 px-2 py-1.5 text-center dark:border-slate-600",
														total ? "font-bold" : "font-normal"
													)}
												>
													{c.format(row)}
												</th>
											) : (
												<td
													key={c.key}
													className="border border-slate-300 px-2 py-1.5 text-center tabular-nums dark:border-slate-600"
												>
													{c.format(row)}
												</td>
											)
										)}
									</tr>
								))}
							</tbody>
						</table>
					</div>
				)}

				{(report.verifiedInPeriod ?? 0) > report.total.verified && (
					<p className="text-[11px] text-amber-800">
						{report.verifiedInPeriod!.toLocaleString()} verified in total · this table includes only signals coded at triage.
					</p>
				)}
				{(report.alertsOutsideFunnel ?? 0) > 0 && (
					<p className="text-[11px] text-amber-800">
						+ {report.alertsOutsideFunnel!.toLocaleString()} alerts without a triage code excluded · {(report.total.alerts + report.alertsOutsideFunnel!).toLocaleString()} alerts in total
					</p>
				)}
			</CardContent>
		</Card>
	);
}
