import { AuthService, type Alert } from "@/lib/auth";
import { normalizeAlertsList } from "@/lib/alert-normalize";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { formatAlertsFetchError } from "@/lib/api-errors";

class AlertsFetchError extends Error {
	constructor(
		message: string,
		readonly status?: number
	) {
		super(message);
		this.name = "AlertsFetchError";
	}
}

export interface AlertsListParams {
	page?: number;
	limit?: number;
	region?: string;
	district?: string;
	/** Triage priority: High | Medium | Low | untriaged (comma-separated). */
	priority?: string;
	/**
	 * Triage decision: "Forwarded to Verification" | Logged | Discarded |
	 * untriaged (comma-separated). Filtering on Discarded is how the register
	 * shows what triage rejected — the guideline's "discard AND record".
	 */
	triage_decision?: string;
	/**
	 * Has the signal been through the triage gate at all: "yes" | "no". Not a
	 * synonym for triage_decision — a row triaged before the decision column
	 * existed carries only a priority and still answers yes. Backs the
	 * register's "Is signal triaged" column filter.
	 */
	triaged?: string;
	/**
	 * EBS steps stage queue: triage | verification | risk | feedback |
	 * offpipeline. Applied server-side with the SAME predicate the pipeline
	 * strip counts with, so a stage's tile and its list always agree.
	 */
	stage?: string;
	/** Division/subcounty name; matched against alert_case_sub_county or sub_county. */
	division?: string;
	is_verified?: boolean;
	from_date?: string;
	to_date?: string;
	status?: string;
	/** Exclude rows with this status (NULL/blank count as excluded too). Powers the call-logs "Other" = not-Alive filter server-side. */
	status_not?: string;
	/** Sent as `source_of_alert` — comma-separated list for an IN match. */
	source?: string;
	/**
	 * Which door the signal came in through: "6767" | "echis" | "poe" |
	 * "direct". See lib/signal-origin.ts.
	 */
	origin?: string;
	/**
	 * Only signals discarded at this level: "triage" | "desk" | "field". See
	 * lib/discard-level.ts.
	 */
	discard_level?: string;
	/**
	 * Confidential signals only ("yes") or none of them ("no") — the
	 * register's Confidential chip, offered to district accounts that can see
	 * them (lib/access.ts seesConfidential).
	 */
	confidential?: string;
	/** Free-text search across reporter, case name, contact, CIF, district, id. */
	search?: string;
	/** Partial match on the alert id (per-column "Alert ID" filter). */
	alert_id?: string;
	/** Partial match on the case name (per-column filter). */
	alert_case_name?: string;
	/** Partial match on the person reporting (per-column filter). */
	person_reporting?: string;
	/** Partial match on the case district (per-column filter). */
	alert_case_district?: string;
	/** Partial match on the contact number (per-column filter). */
	contact_number?: string;
	/** Partial match on the case age (per-column filter). */
	age?: string;
	/** Partial match on the response/disease (per-column filter). */
	response?: string;
	/** Partial match on the alert time (per-column filter). */
	time?: string;
	/** Case sex (e.g. "Male", "Female"). */
	sex?: string;
	/** Inclusive minimum case age. */
	age_min?: number;
	/** Inclusive maximum case age. */
	age_max?: number;
	/** Partial match on the call taker. */
	call_taker?: string;
	/** Partial match on the assigned user. */
	assigned_to?: string;
	/** Partial match on the verifying user. */
	verified_by?: string;
	/**
	 * SLA colour — how long the alert has been in the system versus the deadline
	 * its triage priority sets (High 12h / Medium 24h / Low 48h): "green" inside
	 * the deadline, "orange" up to twice it, "red" beyond. Clock stops at
	 * verification. Comma-separated for several. Filtered server-side so it
	 * scopes the whole dataset, matching the row tint from lib/alert-sla.ts.
	 */
	sla?: string;
	/**
	 * Only signals with a recorded verification outcome (true), or only pending
	 * ones (false). This is what locks View Alerts to verified signals — it is a
	 * recorded desk/field decision, NOT the is_verified flag (which is set on
	 * 99.5% of rows). Signal Logs omits it and keeps showing everything.
	 */
	outcome_recorded?: boolean;
	/**
	 * Disease SELECTION: alertResponse code(s), comma-separated, matched the
	 * way the dashboard and the reports match them (every stored spelling of
	 * the disease). Distinct from `response`, the Disease column's free-text
	 * "contains" search.
	 */
	disease?: string;
	/**
	 * "yes" = verified as the dashboard counts it (an outcome recorded, not
	 * escalated to the field), "no" = everything else. Not the is_verified flag.
	 */
	verified?: "yes" | "no";
	/** Sort column: date | created_at | id | name | district | status | reporter. */
	sort_by?: string;
	/** Sort direction. */
	order?: "asc" | "desc";
	/** Risk-matrix cell: a single canonical likelihood band (e.g. "Likely"). */
	risk_likelihood?: string;
	/** Risk-matrix cell: a single canonical impact band (e.g. "Severe"). */
	risk_impact?: string;
}

export interface PaginatedAlertsResult<T> {
	data: T[];
	page: number;
	limit: number;
	total: number;
	totalPages: number;
}

/**
 * Set every dataset filter (region/district/division, dates, status,
 * verification, source, search, demographics, staff) on `searchParams`.
 * Pagination (page/limit) and sort are intentionally excluded so this can be
 * shared by both the list and the /alerts/stats endpoints.
 */
function appendAlertFilterParams(
	searchParams: URLSearchParams,
	params: AlertsListParams
): void {
	if (params.region) {
		searchParams.set("region", params.region);
	}
	if (params.district) {
		searchParams.set("district", params.district);
	}
	if (params.division) {
		searchParams.set("division", params.division);
	}
	if (params.is_verified !== undefined) {
		searchParams.set("is_verified", String(params.is_verified));
	}
	if (params.from_date) {
		searchParams.set("from_date", params.from_date);
	}
	if (params.to_date) {
		searchParams.set("to_date", params.to_date);
	}
	if (params.status) {
		searchParams.set("status", params.status);
	}
	if (params.source) {
		searchParams.set("source_of_alert", params.source);
	}
	if (params.origin) {
		searchParams.set("origin", params.origin);
	}
	if (params.discard_level) {
		searchParams.set("discard_level", params.discard_level);
	}
	if (params.confidential) {
		searchParams.set("confidential", params.confidential);
	}
	if (params.search) {
		searchParams.set("search", params.search);
	}
	if (params.alert_id) {
		searchParams.set("alert_id", params.alert_id);
	}
	if (params.alert_case_name) {
		searchParams.set("alert_case_name", params.alert_case_name);
	}
	if (params.person_reporting) {
		searchParams.set("person_reporting", params.person_reporting);
	}
	if (params.alert_case_district) {
		searchParams.set("alert_case_district", params.alert_case_district);
	}
	if (params.contact_number) {
		searchParams.set("contact_number", params.contact_number);
	}
	if (params.age) {
		searchParams.set("age", params.age);
	}
	if (params.response) {
		searchParams.set("response", params.response);
	}
	if (params.disease) {
		searchParams.set("disease", params.disease);
	}
	if (params.verified) {
		searchParams.set("verified", params.verified);
	}
	if (params.time) {
		searchParams.set("time", params.time);
	}
	if (params.sex) {
		searchParams.set("sex", params.sex);
	}
	if (params.age_min !== undefined) {
		searchParams.set("age_min", String(params.age_min));
	}
	if (params.age_max !== undefined) {
		searchParams.set("age_max", String(params.age_max));
	}
	if (params.call_taker) {
		searchParams.set("call_taker", params.call_taker);
	}
	if (params.assigned_to) {
		searchParams.set("assigned_to", params.assigned_to);
	}
	if (params.verified_by) {
		searchParams.set("verified_by", params.verified_by);
	}
	// Triage priority. Like every param here this must be listed explicitly —
	// the serializer is a whitelist, so a field present on AlertsListParams but
	// missing below is silently never sent.
	if (params.priority) {
		searchParams.set("priority", params.priority);
	}
	if (params.triage_decision) {
		searchParams.set("triage_decision", params.triage_decision);
	}
	if (params.triaged) {
		searchParams.set("triaged", params.triaged);
	}
	if (params.stage) {
		searchParams.set("stage", params.stage);
	}
	if (params.sla) {
		searchParams.set("sla", params.sla);
	}
	if (params.outcome_recorded !== undefined) {
		searchParams.set("outcome_recorded", String(params.outcome_recorded));
	}
	if (params.risk_likelihood) {
		searchParams.set("risk_likelihood", params.risk_likelihood);
	}
	if (params.risk_impact) {
		searchParams.set("risk_impact", params.risk_impact);
	}
}

function buildAlertsUrl(apiBase: string, params?: AlertsListParams): string {
	const searchParams = new URLSearchParams();

	if (params?.page !== undefined) {
		searchParams.set("page", String(params.page));
	}
	if (params?.limit !== undefined) {
		searchParams.set("limit", String(params.limit));
	}
	if (params) {
		appendAlertFilterParams(searchParams, params);
	}
	if (params?.sort_by) {
		searchParams.set("sort_by", params.sort_by);
	}
	if (params?.order) {
		searchParams.set("order", params.order);
	}

	const query = searchParams.toString();
	return query ? `${apiBase}/alerts?${query}` : `${apiBase}/alerts`;
}

function buildAlertsStatsUrl(apiBase: string, params?: AlertsListParams): string {
	const searchParams = new URLSearchParams();
	if (params) {
		appendAlertFilterParams(searchParams, params);
	}
	const query = searchParams.toString();
	return query ? `${apiBase}/alerts/stats?${query}` : `${apiBase}/alerts/stats`;
}

function extractAlertsArrayFromResponse(json: unknown): unknown[] {
	if (Array.isArray(json)) return json;

	const body = json as Record<string, unknown> | null;
	if (!body || typeof body !== "object") return [];

	const candidates = [
		body.data,
		body.alerts,
		body.items,
		body.rows,
		body.results,
	];

	for (const candidate of candidates) {
		if (Array.isArray(candidate)) return candidate;
		if (candidate && typeof candidate === "object" && !Array.isArray(candidate)) {
			const nested = candidate as Record<string, unknown>;
			const inner =
				nested.data ??
				nested.alerts ??
				nested.items ??
				nested.rows ??
				nested.results;
			if (Array.isArray(inner)) return inner;
		}
	}

	return [];
}

function parsePaginatedAlertsResponse(json: unknown): PaginatedAlertsResult<Alert> {
	let rawItems: unknown[] = [];
	let page = 1;
	let limit = 0;
	let total = 0;
	let totalPages = 1;

	if (Array.isArray(json)) {
		rawItems = json;
		limit = rawItems.length;
		total = rawItems.length;
	} else {
		const body = json as Record<string, unknown>;
		const nested = body.pagination as Record<string, unknown> | undefined;
		rawItems = extractAlertsArrayFromResponse(json);

		page = Number(body.page ?? nested?.page ?? 1) || 1;
		limit =
			Number(
				body.limit ??
				body.page_size ??
				nested?.limit ??
				nested?.page_size ??
				rawItems.length
			) || rawItems.length;
		total = Number(body.total ?? nested?.total ?? rawItems.length) || rawItems.length;
		totalPages =
			Number(body.total_pages ?? nested?.total_pages) ||
			(limit > 0 ? Math.max(1, Math.ceil(total / limit)) : 1);
	}

	const normalized = normalizeAlertsList(rawItems);

	return {
		data: normalized,
		page,
		limit: limit || normalized.length,
		total: total || normalized.length,
		totalPages,
	};
}

async function requestAlerts<T>(url: string): Promise<T> {
	let response: Response;

	try {
		response = await AuthService.makeAuthenticatedRequest(url);
	} catch (error) {
		if (error instanceof TypeError) {
			throw new AlertsFetchError(
				"Cannot reach the API server. Confirm the backend is online and reachable, then retry."
			);
		}
		throw error;
	}

	if (!response.ok) {
		const bodyText = await response.text().catch(() => "");
		throw new AlertsFetchError(
			formatAlertsFetchError(response.status, response.statusText, bodyText),
			response.status
		);
	}

	return response.json() as Promise<T>;
}

/** Paginated alerts list: GET /api/v1/alerts?page=1&limit=10&district=... */
export async function fetchAlertsPage(
	params: AlertsListParams = {}
): Promise<PaginatedAlertsResult<Alert>> {
	const apiBase = getClientApiBaseUrl();
	const json = await requestAlerts<unknown>(buildAlertsUrl(apiBase, params));
	return parsePaginatedAlertsResponse(json);
}

/** Dataset-wide summary counts for the alerts / call-logs cards. */
export interface AlertsStats {
	total: number;
	alive: number;
	/** status = 'Dead' (Alerts Management card). */
	dead: number;
	/** status IN ('Unknown','Pending') (Alerts Management card). */
	unknown: number;
	other: number;
	verified: number;
	pending: number;
}

/**
 * GET /api/v1/alerts/stats — alive / dead / unknown / other / verified / pending
 * counts across every alert matching the given filters (the same filters the
 * list honours), so the summary cards reflect the whole dataset rather than the
 * current page. Pagination/sort fields on `params` are ignored.
 */
export async function fetchAlertsStats(
	params: AlertsListParams = {}
): Promise<AlertsStats> {
	const apiBase = getClientApiBaseUrl();
	const json = await requestAlerts<Record<string, unknown>>(
		buildAlertsStatsUrl(apiBase, params)
	);
	const num = (v: unknown): number => {
		const n = Number(v);
		return Number.isFinite(n) ? n : 0;
	};
	return {
		total: num(json.total),
		alive: num(json.alive),
		dead: num(json.dead),
		unknown: num(json.unknown),
		other: num(json.other),
		verified: num(json.verified),
		pending: num(json.pending),
	};
}

/** Signals per origin ("6767", "echis", "poe", "direct"), plus the total. */
export interface AlertOriginCounts {
	total: number;
	origins: Record<string, number>;
	/**
	 * Confidential signals in the view, ignoring the Confidential chip itself.
	 * Only sent to an account that can see them; null otherwise.
	 */
	confidential: number | null;
}

/**
 * GET /api/v1/alerts/origins — how many signals matching the same filters as
 * the list came in through each door. The server ignores `origin` itself, so
 * every chip keeps its count while one is selected.
 */
export async function fetchAlertOrigins(
	params: AlertsListParams = {}
): Promise<AlertOriginCounts> {
	const apiBase = getClientApiBaseUrl();
	const searchParams = new URLSearchParams();
	appendAlertFilterParams(searchParams, params);
	const query = searchParams.toString();
	const json = await requestAlerts<Record<string, unknown>>(
		query ? `${apiBase}/alerts/origins?${query}` : `${apiBase}/alerts/origins`
	);
	const origins: Record<string, number> = {};
	const raw = (json.origins ?? {}) as Record<string, unknown>;
	for (const [key, value] of Object.entries(raw)) {
		const n = Number(value);
		origins[key] = Number.isFinite(n) ? n : 0;
	}
	const total = Number(json.total);
	const confidential = json.confidential == null ? null : Number(json.confidential);
	return {
		total: Number.isFinite(total) ? total : 0,
		origins,
		confidential: confidential != null && Number.isFinite(confidential) ? confidential : null,
	};
}

/** Discarded signals per level ("triage", "desk", "field"), plus the total. */
export interface AlertDiscardLevelCounts {
	total: number;
	levels: Record<string, number>;
}

/**
 * GET /api/v1/alerts/discard-levels — how many signals matching the same
 * filters as the list were discarded at each level. The server ignores
 * `discard_level` itself, so every chip keeps its count while one is selected.
 */
export async function fetchAlertDiscardLevels(
	params: AlertsListParams = {}
): Promise<AlertDiscardLevelCounts> {
	const apiBase = getClientApiBaseUrl();
	const searchParams = new URLSearchParams();
	appendAlertFilterParams(searchParams, params);
	const query = searchParams.toString();
	const json = await requestAlerts<Record<string, unknown>>(
		query
			? `${apiBase}/alerts/discard-levels?${query}`
			: `${apiBase}/alerts/discard-levels`
	);
	const levels: Record<string, number> = {};
	const raw = (json.levels ?? {}) as Record<string, unknown>;
	for (const [key, value] of Object.entries(raw)) {
		const n = Number(value);
		levels[key] = Number.isFinite(n) ? n : 0;
	}
	const total = Number(json.total);
	return { total: Number.isFinite(total) ? total : 0, levels };
}
