import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { formatAlertsFetchError } from "@/lib/api-errors";
import { canonicalDistrictName } from "@/lib/district-name";
import { resolveDateRangePreset, toLocalISODate } from "@/lib/date-range-presets";
import type { SignalOriginFilter } from "@/lib/signal-origin";

class ReportsFetchError extends Error {
	constructor(
		message: string,
		readonly status?: number
	) {
		super(message);
		this.name = "ReportsFetchError";
	}
}

export type ReportScope = "daily" | "cumulative";

export interface ReportMatrixRow {
	label: string;
	values: number[];
}

export interface ReportMatrix {
	title: string;
	scope: ReportScope;
	asOf?: string;
	columns: string[];
	rows: ReportMatrixRow[];
	/** Column totals over every district (the API's own sums), aligned to `columns`. */
	totals: number[];
	/**
	 * Signals in the same date/place scope with NO disease recorded, which the
	 * disease-filtered table does not count. -1 when not applicable (no disease
	 * filter, or they were included on request).
	 */
	unrecordedDisease: number;
}

export interface ReportTimeseriesPoint {
	date: string;
	signals: number;
	alerts: number;
	discarded: number;
}

export interface ReportTimeseries {
	title: string;
	scope?: ReportScope;
	points: ReportTimeseriesPoint[];
	/** As on ReportMatrix, over the chart's date range. */
	unrecordedDisease: number;
}

export interface ReportOptions {
	metrics: string[];
	regions: string[];
	districts: string[];
	divisions: string[];
	scopes: { value: ReportScope; label: string }[];
}

export interface ReportsDateRange {
	fromDate: string;
	toDate: string;
}

export interface ReportsQueryParams {
	/** As-of / end date YYYY-MM-DD */
	date?: string;
	from_date?: string;
	to_date?: string;
	scope?: ReportScope;
	/** Comma-separated region names (scopes the options district list). */
	regions?: string;
	/** Comma-separated districts (scopes the options division list). */
	districts?: string;
	/** Disease filter: "all" for every disease, else comma-separated values. */
	response?: string;
	/**
	 * Count signals with no disease recorded as matching the disease filter.
	 * Off by default — a table titled "EVD" counts signals recorded as EVD/VHF.
	 */
	include_unrecorded?: boolean;
	/** Alerts-management deck: bars in the top-districts chart. */
	top?: number;
	/** Alerts-management deck: rows per alert-details table. */
	details_limit?: number;
	/** Performance tables: division (subcounty) name. */
	division?: string;
	/** Performance tables: came in via (6767 | echis | poe | direct). */
	origin?: string;
}

export function todayIsoDate(): string {
	// Local date, NOT UTC: toISOString() would return yesterday for the first few
	// hours of the day in Uganda (UTC+3), defaulting reports to the wrong day and
	// blocking selection of "today" via the date input's max.
	return toLocalISODate(new Date());
}

/**
 * Default window: this month, the 1st to today — the period every summary tab
 * opens on (programme decision 2026-10-06), so the EVD trend and the dashboard
 * beside it show the same period until someone changes one.
 */
export function defaultReportDateRange(): ReportsDateRange {
	return resolveDateRangePreset("month");
}

export function buildReportsQuery(
	range: ReportsDateRange,
	scope: ReportScope
): ReportsQueryParams {
	return {
		date: range.toDate,
		from_date: range.fromDate,
		to_date: range.toDate,
		scope,
	};
}

/** Daily snapshot for a single day (the "Daily" tab). */
export function buildDailyQuery(date: string): ReportsQueryParams {
	return { date, from_date: date, to_date: date, scope: "daily" };
}

/**
 * Cumulative totals through an as-of date (the "Cumulative" tab). No lower
 * bound is sent so totals accumulate from the beginning up to `asOf`.
 */
export function buildCumulativeQuery(asOf: string): ReportsQueryParams {
	return { date: asOf, to_date: asOf, scope: "cumulative" };
}

const METRIC_LABELS: Record<string, string> = {
	signal: "Signals",
	signals: "Signals",
	// Verified and not discarded — the outbreak-sitrep sense of "alert". NOT
	// an issued EBS alert (confirmed, risk-assessed, fed back), which is what
	// "Alerts" means everywhere else in the app; one word, two counts, is how
	// the dashboard came to read 481 against the regional report's 85.
	alert: "Verified, not discarded",
	alerts: "Verified, not discarded",
	discarded: "Discarded",
	discarded_alerts: "Discarded",
	discarded_signals: "Discarded",
	evacuated: "Evacuated",
	sdb: "SDB",
	// Every signal without a verdict yet — untriaged, closed at triage, waiting
	// on verification or escalated to the field — so Signals = Verified, not
	// discarded + Discarded + Not verified, and it equals the dashboard's
	// "not verified". "Pending verification" read as the verification queue
	// alone, which is a much smaller number.
	pending_verification: "Not verified",
	samples_taken: "Samples taken",
};

function asRecord(value: unknown): Record<string, unknown> | null {
	return value && typeof value === "object" && !Array.isArray(value)
		? (value as Record<string, unknown>)
		: null;
}

function normalizeScope(value: unknown): ReportScope {
	const raw = String(value ?? "cumulative").toLowerCase();
	return raw === "daily" ? "daily" : "cumulative";
}

function formatMetricLabel(key: string): string {
	const normalized = key.toLowerCase();
	if (METRIC_LABELS[normalized]) return METRIC_LABELS[normalized];

	const compact = normalizeMetricKey(key);
	const labelMatch = Object.entries(METRIC_LABELS).find(
		([metricKey]) => normalizeMetricKey(metricKey) === compact
	);
	if (labelMatch) return labelMatch[1];

	return key.replace(/_/g, " ");
}

function normalizeMetricKey(key: string): string {
	return key.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function readMetricValue(
	metrics: Record<string, number> | undefined,
	aliases: string[]
): number | null {
	if (!metrics) return null;

	const byKey = new Map<string, number>();
	for (const [key, value] of Object.entries(metrics)) {
		const numeric = Number(value);
		if (Number.isFinite(numeric)) {
			byKey.set(normalizeMetricKey(key), numeric);
		}
	}

	for (const alias of aliases) {
		const value = byKey.get(normalizeMetricKey(alias));
		if (value !== undefined) return value;
	}

	return null;
}

/**
 * Merge rows whose district resolves to the same canonical name (e.g. "Amuru"
 * and "Amuru District") by summing their metric values column-by-column. The
 * backend returns these as separate rows, which both duplicates the district
 * and splits its counts across the two rows.
 */
function mergeMatrixRowsByDistrict(rows: ReportMatrixRow[]): ReportMatrixRow[] {
	const byKey = new Map<string, ReportMatrixRow>();

	for (const row of rows) {
		const label = canonicalDistrictName(row.label);
		const key = label.toLowerCase();
		const existing = byKey.get(key);

		if (!existing) {
			byKey.set(key, { label, values: [...row.values] });
		} else {
			existing.values = existing.values.map(
				(value, index) => value + (row.values[index] ?? 0)
			);
			// Absorb any extra columns the first row didn't have.
			for (let i = existing.values.length; i < row.values.length; i++) {
				existing.values.push(row.values[i]);
			}
		}
	}

	return Array.from(byKey.values()).sort((a, b) =>
		a.label.localeCompare(b.label)
	);
}

function formatChartDate(isoDate: string): string {
	const iso = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
	if (iso) {
		return `${iso[3]}/${iso[2]}/${iso[1]}`;
	}
	return isoDate;
}

async function requestReport<T>(path: string, params?: ReportsQueryParams): Promise<T> {
	const apiBase = getClientApiBaseUrl();
	const searchParams = new URLSearchParams();
	if (params?.date) searchParams.set("date", params.date);
	if (params?.from_date) searchParams.set("from_date", params.from_date);
	if (params?.to_date) searchParams.set("to_date", params.to_date);
	if (params?.scope) searchParams.set("scope", params.scope);
	if (params?.regions) searchParams.set("regions", params.regions);
	if (params?.districts) searchParams.set("districts", params.districts);
	if (params?.response) searchParams.set("response", params.response);
	if (params?.include_unrecorded) searchParams.set("include_unrecorded", "true");
	if (params?.top) searchParams.set("top", String(params.top));
	if (params?.details_limit) searchParams.set("details_limit", String(params.details_limit));
	if (params?.division) searchParams.set("division", params.division);
	if (params?.origin) searchParams.set("origin", params.origin);
	const query = searchParams.toString();
	const url = query
		? `${apiBase}/reports/${path}?${query}`
		: `${apiBase}/reports/${path}`;

	let response: Response;
	try {
		response = await AuthService.makeAuthenticatedRequest(url);
	} catch (error) {
		if (error instanceof TypeError) {
			throw new ReportsFetchError(
				"Cannot reach the API server. Confirm the backend is online and reachable, then retry."
			);
		}
		throw error;
	}

	if (!response.ok) {
		const bodyText = await response.text().catch(() => "");
		throw new ReportsFetchError(
			formatAlertsFetchError(response.status, response.statusText, bodyText),
			response.status
		);
	}

	return response.json() as Promise<T>;
}

/** Backend: districts as rows, metrics in a map per district. */
export function parseMatrixResponse(json: unknown): ReportMatrix | null {
	const body = asRecord(json);
	if (!body) return null;

	const districtRows = body.rows as
		| { district: string; metrics: Record<string, number> }[]
		| undefined;
	const metricKeys = (body.metricKeys ?? body.metrics) as string[] | undefined;

	if (!Array.isArray(districtRows) || !Array.isArray(metricKeys)) {
		return null;
	}

	const columns = metricKeys.map((key) => formatMetricLabel(key));
	const rawRows: ReportMatrixRow[] = districtRows.map((d) => ({
		label: String(d.district ?? ""),
		values: metricKeys.map((key) => Number(d.metrics?.[key] ?? 0)),
	}));
	const rows = mergeMatrixRowsByDistrict(rawRows);
	const apiTotals = asRecord(body.totals);
	const totals = metricKeys.map((key, i) =>
		apiTotals && apiTotals[key] !== undefined
			? Number(apiTotals[key])
			: rows.reduce((sum, r) => sum + (r.values[i] ?? 0), 0)
	);

	return {
		title: String(body.title ?? ""),
		scope: normalizeScope(body.scope),
		asOf: body.asOfDate
			? String(body.asOfDate)
			: body.as_of
				? String(body.as_of)
				: undefined,
		columns,
		rows,
		totals,
		unrecordedDisease: readUnrecorded(body),
	};
}

function readUnrecorded(body: Record<string, unknown>): number {
	const n = Number(body.unrecordedDisease);
	return Number.isFinite(n) ? n : -1;
}

/** Backend: series[].metrics with keys signals, alerts, etc. */
export function parseTimeseriesResponse(json: unknown): ReportTimeseries {
	const body = asRecord(json);
	if (!body) return { title: "Signals & Alerts", points: [], unrecordedDisease: -1 };

	const series = body.series as
		| { date: string; metrics: Record<string, number> }[]
		| undefined;

	const points: ReportTimeseriesPoint[] = Array.isArray(series)
		? series.map((point) => {
				const rawDate = String(point.date ?? "");
				const alerts =
					readMetricValue(point.metrics, ["alerts", "alert"]) ?? 0;
				const discarded =
					readMetricValue(point.metrics, [
						"discarded",
						"discarded_alerts",
						"discardedAlerts",
						"discarded_signals",
						"discardedSignals",
					]) ?? 0;
				const explicitSignals =
					readMetricValue(point.metrics, [
						"signals",
						"signal",
						"total_signals",
						"totalSignals",
						"evd_signals",
						"evdSignals",
					]) ?? 0;
				const derivedSignals = alerts + discarded;

				return {
					date: formatChartDate(rawDate),
					signals: Math.max(explicitSignals, derivedSignals),
					alerts,
					discarded,
				};
			})
		: [];

	return {
		title: String(body.title ?? "Signals & Alerts"),
		scope: body.scope ? normalizeScope(body.scope) : undefined,
		points,
		unrecordedDisease: readUnrecorded(body),
	};
}

export function parseOptionsResponse(json: unknown): ReportOptions {
	const body = asRecord(json);
	const defaults: ReportOptions = {
		metrics: [],
		regions: [],
		districts: [],
		divisions: [],
		scopes: [
			{ value: "daily", label: "Daily" },
			{ value: "cumulative", label: "Cumulative" },
		],
	};

	if (!body) return defaults;

	const metrics = body.metrics as string[] | undefined;
	const regions = body.regions as string[] | undefined;
	const districts = body.districts as string[] | undefined;
	const divisions = body.divisions as string[] | undefined;
	const scopesRaw = body.scopes as string[] | undefined;

	let scopes = defaults.scopes;
	if (Array.isArray(scopesRaw) && scopesRaw.length > 0) {
		scopes = scopesRaw.map((s) => ({
			value: normalizeScope(s),
			label: s.charAt(0).toUpperCase() + s.slice(1),
		}));
	}

	return {
		metrics: Array.isArray(metrics) ? metrics.map(String) : [],
		regions: Array.isArray(regions) ? regions.map(String) : [],
		districts: Array.isArray(districts) ? districts.map(String) : [],
		divisions: Array.isArray(divisions) ? divisions.map(String) : [],
		scopes,
	};
}

export async function fetchReportOptions(): Promise<ReportOptions> {
	const json = await requestReport<unknown>("options");
	return parseOptionsResponse(json);
}

/**
 * District values exactly as stored on alerts (`alert_case_district`), verbatim
 * — keeping the " District"/" City" suffixes and every spelling variant the
 * database actually contains. This is the single source for district *filter /
 * edit* dropdowns, so a selected option always matches rows on an exact compare
 * (the list/stats backend filters with `alert_case_district = ?`).
 *
 * `response=all` spans every disease (not just the EVD/VHF report default);
 * pass a region name to scope the list to that region (Region → District
 * cascade). The data-entry geography picker (CaseLocationSelect) deliberately
 * keeps using the clean admin-units list instead.
 */
export async function fetchAlertDistrictNames(
	regionName?: string
): Promise<string[]> {
	const params: ReportsQueryParams = { response: "all" };
	if (regionName && regionName !== "all") params.regions = regionName;
	const json = await requestReport<unknown>("options", params);
	return parseOptionsResponse(json).districts;
}

/**
 * Region values exactly as stored on alerts (`region`), verbatim — the single
 * source for the Region filter dropdown so options match what the data can be
 * filtered on. `response=all` spans every disease.
 */
export async function fetchAlertRegionNames(): Promise<string[]> {
	const json = await requestReport<unknown>("options", { response: "all" });
	return parseOptionsResponse(json).regions;
}

/**
 * Division/subcounty values stored on alerts (verbatim, drawn from both the
 * alert_case_sub_county and sub_county columns) for the chosen district —
 * the source for the Division filter dropdown. Returns [] without a district.
 */
export async function fetchAlertDivisionNames(
	districtName?: string
): Promise<string[]> {
	if (!districtName || districtName === "all") return [];
	const json = await requestReport<unknown>("options", {
		response: "all",
		districts: districtName,
	});
	return parseOptionsResponse(json).divisions;
}

/* ------------------------------------------------------------------ */
/* Alerts Management report (the "Generate Report" presentation deck)  */
/* ------------------------------------------------------------------ */

/** One district row of the deck's status-sectioned table. Mirrors Go's ManagementDistrictRow. */
export interface ManagementDistrictRow {
	district: string;
	signals: number;
	alerts: number;
	discarded: number;
	fieldCaseVerification: number;
	sampleCollected: number;
	ems: number;
	sdb: number;
	others: number;
	/** No verification outcome recorded yet (a column of the outcome partition). */
	pending: number;
	/**
	 * Forwarded by triage (or escalated to the field) and not yet answered —
	 * the dashboard's "Awaiting verification". Absent from older APIs.
	 */
	awaitingVerification?: number;
}

export interface ManagementStatusSection {
	status: string;
	totals: ManagementDistrictRow;
	districts: ManagementDistrictRow[];
}

export interface ManagementCascade {
	signals: number;
	signalsVerified: number;
	alerts: number;
	sampleCollected: number;
	fieldCaseVerification: number;
	sdb: number;
	rrtDeployment: number;
	ems: number;
}

/**
 * The Dead signals split by the trauma question. notRecorded is its own count,
 * never folded into nonTrauma; the four add up to the Dead section's signals.
 */
export interface ManagementDeaths {
	total: number;
	trauma: number;
	nonTrauma: number;
	notRecorded: number;
}

export interface ManagementScope {
	/** Keyed "Alive" / "Dead" / "Unknown". */
	cascade: Record<string, ManagementCascade>;
	sections: ManagementStatusSection[];
	totals: ManagementDistrictRow;
	/** Absent from a backend older than the trauma split. */
	deaths?: ManagementDeaths;
}

export interface ManagementCount {
	label: string;
	count: number;
}

export interface ManagementTopDistrict {
	district: string;
	vhf: number;
	other: number;
}

export interface ManagementTrendPoint {
	date: string;
	signals: number;
	alerts: number;
}

export interface ManagementDetail {
	source: string;
	district: string;
	narrative: string;
	/**
	 * A confidential signal the viewer cannot read: it is counted, but the API
	 * sent its narrative as a fixed "details are visible only in its own
	 * district" line and no source. Renderers show it quietly.
	 */
	confidential?: boolean;
}

/**
 * Optional disease-focus block: the same aggregates as the main report but
 * scoped to the requested diseases. Present only when the request carried a
 * disease filter; it sits ALONGSIDE the full deck, never replacing it.
 */
export interface ManagementFocus {
	/** Canonical disease labels the focus was built from. */
	diseases: string[];
	scope: ManagementScope;
	sources: ManagementCount[];
	topDistricts: ManagementTopDistrict[];
	details: ManagementDetail[];
	detailsTotal: number;
}

/** Full payload of GET /reports/alerts-management — everything the deck needs. */
export interface ManagementReport {
	fromDate: string;
	toDate: string;
	allPhes: ManagementScope;
	vhf: ManagementScope;
	sources: ManagementCount[];
	otherPhes: ManagementCount[];
	topDistricts: ManagementTopDistrict[];
	trendFrom: string;
	trend: ManagementTrendPoint[];
	details: ManagementDetail[];
	detailsTotal: number;
	/** Populated only when a disease focus was requested. */
	focus?: ManagementFocus | null;
}

export interface ManagementReportOptions {
	/** alertResponse codes: adds a disease-focus block; [] = none. */
	focusDiseases?: string[];
	/** Region names scoping the whole report; [] = national. */
	regions?: string[];
	/** Bars in the top-districts chart (server default 10). */
	topDistricts?: number;
	/** Rows per alert-details table (server default 60). */
	detailsLimit?: number;
}

/**
 * Fetch the Alerts Management deck aggregate for an inclusive date range. All
 * counts are derived server-side with the same outcome/taxonomy primitives as
 * the dashboard, so the generated deck always reconciles with the app.
 *
 * `focusDiseases` (alertResponse codes) adds a disease-focus block to the
 * payload; an empty list leaves the standard deck unfiltered. `regions` scopes
 * every count to those regions' districts. An older backend ignores
 * `top` / `details_limit` and keeps its defaults.
 */
export async function fetchManagementReport(
	range: ReportsDateRange,
	opts: ManagementReportOptions | string[] = {}
): Promise<ManagementReport> {
	const o: ManagementReportOptions = Array.isArray(opts) ? { focusDiseases: opts } : opts;
	const params: ReportsQueryParams = {
		from_date: range.fromDate,
		to_date: range.toDate,
	};
	if (o.focusDiseases && o.focusDiseases.length > 0) {
		params.response = o.focusDiseases.join(",");
	}
	if (o.regions && o.regions.length > 0) params.regions = o.regions.join(",");
	if (o.topDistricts) params.top = o.topDistricts;
	if (o.detailsLimit) params.details_limit = o.detailsLimit;
	return requestReport<ManagementReport>("alerts-management", params);
}

/** One row of a signal-performance table (GET /reports/regional-performance
 * or /reports/district-performance). Each count is a subset of the one before
 * it, except `verifiedWithin24h`, a subset of `verified` that the later
 * columns do not build on. */
export interface RegionalPerformanceRow {
	region: string;
	/** District table only — canonical ("Gulu" = Gulu District; "Gulu City" is its own row). */
	district?: string;
	rawData: number;
	triaged: number;
	signals: number;
	verified: number;
	verifiedWithin24h: number;
	riskAssessed: number;
	alerts: number;
}

/** What one row of a performance table is. */
export type PerformanceLevel = "region" | "district";

/** The filters a performance table can be cut by. Empty = no filter. */
export interface PerformanceFilterValues {
	regions: string[];
	districts: string[];
	/** Division (subcounty) — only meaningful inside one district. */
	division: string;
	/** Came in via (lib/signal-origin), "all" = every origin. */
	origin: SignalOriginFilter;
}

/** The filters as the server applied them, after the caller's access scope. */
export interface PerformanceFiltersEcho {
	regions: string[];
	districts: string[];
	division?: string;
	origin?: string;
}

export interface RegionalPerformanceReport {
	/** Absent from an API older than the district table. */
	groupBy?: PerformanceLevel;
	fromDate: string;
	toDate: string;
	/** Absent from an API older than the filters (it ignores them). */
	filters?: PerformanceFiltersEcho;
	rows: RegionalPerformanceRow[];
	total: RegionalPerformanceRow;
	/**
	 * Alerts issued in the period whose signal was never coded at triage, so no
	 * column holds them. total.alerts + this = the Alerts page for the period.
	 * Optional: an older API does not send it.
	 */
	alertsOutsideFunnel?: number;
	/**
	 * Every signal verified in the period under these filters, coded or not —
	 * the dashboard's "Verified". The table's Verified column counts only the
	 * coded, triaged ones (it nests in the funnel). Absent from older APIs.
	 */
	verifiedInPeriod?: number;
	/**
	 * Set only when the period holds no reports: the most recent report date
	 * (YYYY-MM-DD) under the same filters, on or before toDate. Optional: an
	 * older API does not send it.
	 */
	latestSignalDate?: string;
}

const PERFORMANCE_PATHS: Record<PerformanceLevel, string> = {
	region: "regional-performance",
	district: "district-performance",
};

/**
 * A signal-performance table for an inclusive date range — one row per region
 * or per district. Every column is counted server-side with the pipeline's own
 * stage predicates, so it reconciles with the register tabs and the Alerts
 * page. Named regions/districts get a row even at zero (on the district table,
 * a region filter lists all of its districts).
 */
export async function fetchSignalPerformance(
	level: PerformanceLevel,
	range: ReportsDateRange,
	filters: Partial<PerformanceFilterValues> = {}
): Promise<RegionalPerformanceReport> {
	const params: ReportsQueryParams = {
		from_date: range.fromDate,
		to_date: range.toDate,
	};
	if (filters.regions?.length) params.regions = filters.regions.join(",");
	if (filters.districts?.length) params.districts = filters.districts.join(",");
	if (filters.division && filters.division !== "all") params.division = filters.division;
	if (filters.origin && filters.origin !== "all") params.origin = filters.origin;
	return requestReport<RegionalPerformanceReport>(PERFORMANCE_PATHS[level], params);
}

export async function fetchReportMatrix(
	params: ReportsQueryParams
): Promise<ReportMatrix | null> {
	const json = await requestReport<unknown>("matrix", params);
	return parseMatrixResponse(json);
}

export async function fetchReportTimeseries(
	params: ReportsQueryParams
): Promise<ReportTimeseries> {
	const json = await requestReport<unknown>("timeseries", params);
	return parseTimeseriesResponse(json);
}
