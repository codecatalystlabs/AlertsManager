/**
 * What the poesGo alerts list and the poesGo summary can be narrowed by, and
 * how that narrowing travels: one set of query-parameter names for the page's
 * own URL and for the API, so a bar on the dashboard can link to the exact
 * list it counted (PRODUCT.md: clicking a count opens the list behind it).
 *
 * Pure on purpose: no React, no fetch, so it runs under plain node for tests.
 * Go twin: backend/internal/handlers/poesgo_filters.go (parsePoesgoFilter).
 */

import { cleanList, fromListParam, toListParam } from "./location-filter";

export interface PoesgoFilters {
	/** YYYY-MM-DD, East Africa Time, on the day poesGo raised the alert; "" is open. */
	fromDate: string;
	toDate: string;
	regions: string[];
	districts: string[];
	/** Point-of-entry codes. */
	poes: string[];
	/** poesGo's own screening risk: CRITICAL | HIGH | MEDIUM | LOW. */
	risks: string[];
	/** poesGo's alert status: OPEN | ACKNOWLEDGED | CLOSED. */
	statuses: string[];
	/** How the alert arrived: assessed | verified | raw. */
	landings: string[];
	/** Where the signal stands now (a pipeline stage key). */
	stages: string[];
}

export const EMPTY_POESGO_FILTERS: PoesgoFilters = {
	fromDate: "",
	toDate: "",
	regions: [],
	districts: [],
	poes: [],
	risks: [],
	statuses: [],
	landings: [],
	stages: [],
};

/** The list-valued filters, by the name each goes by in a URL and on the wire. */
const LIST_PARAMS = {
	regions: "region",
	districts: "district",
	poes: "poe",
	risks: "risk",
	statuses: "status",
	landings: "landing",
	stages: "stage",
} as const;

export type PoesgoListFilter = keyof typeof LIST_PARAMS;

/* -------------------------------------------------------------- options */

export interface PoesgoOption {
	value: string;
	label: string;
}

/** poesGo's screening risk, most serious first, with the colour a chart gives it.
 *  The hues follow the register's own scale (red, orange, gold, green), each dark
 *  enough to read against a white card at 3:1. */
export const POESGO_RISKS = [
	{ value: "CRITICAL", label: "Critical", color: "#dc2626" },
	{ value: "HIGH", label: "High", color: "#ea580c" },
	{ value: "MEDIUM", label: "Medium", color: "#a16207" },
	{ value: "LOW", label: "Low", color: "#047857" },
] as const;

export const POESGO_STATUSES: PoesgoOption[] = [
	{ value: "OPEN", label: "Open" },
	{ value: "ACKNOWLEDGED", label: "Acknowledged" },
	{ value: "CLOSED", label: "Closed" },
];

/** Stage keys in pipeline order, said as the Signal Register says them. */
export const POESGO_STAGES: PoesgoOption[] = [
	{ value: "triage", label: "Awaiting triage" },
	{ value: "verification", label: "Awaiting verification" },
	{ value: "risk", label: "Awaiting risk assessment" },
	{ value: "feedback", label: "Feedback due" },
	{ value: "alert", label: "Risk assessed" },
	{ value: "discarded", label: "Discarded" },
	{ value: "offpipeline", label: "Off the pipeline" },
];

export const POESGO_LANDINGS: PoesgoOption[] = [
	{ value: "assessed", label: "Risk assessed on arrival" },
	{ value: "verified", label: "Verified on arrival" },
	{ value: "raw", label: "Raw, for triage" },
];

const STAGE_KEYS = new Set(POESGO_STAGES.map((s) => s.value));

/**
 * A stage key in words; "" is a signal that is not in the pipeline. A key this
 * screen has no wording for is shown as the server named it, when it did,
 * rather than as something it is not.
 */
export function poesgoStageName(key: string, serverLabel?: string): string {
	const known = POESGO_STAGES.find((s) => s.value === key)?.label;
	if (known) return known;
	return key && serverLabel ? serverLabel : "Not in the pipeline";
}

export function poesgoRiskName(key: string): string {
	return POESGO_RISKS.find((r) => r.value === key.toUpperCase())?.label ?? "Not stated";
}

export function poesgoRiskColor(key: string): string {
	return POESGO_RISKS.find((r) => r.value === key.toUpperCase())?.color ?? "#64748b";
}

/* ------------------------------------------------------------ the URL */

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function day(value: string | null | undefined): string {
	const v = (value ?? "").trim();
	return DAY.test(v) ? v : "";
}

/** The filters a URL (or any `get`) carries. Anything unreadable is left out
 *  rather than sent on: the server refuses a stage it does not know. */
export function poesgoFiltersFromParams(params: { get(name: string): string | null }): PoesgoFilters {
	const list = (field: PoesgoListFilter) => fromListParam(params.get(LIST_PARAMS[field]));
	return {
		fromDate: day(params.get("from_date")),
		toDate: day(params.get("to_date")),
		regions: list("regions"),
		districts: list("districts"),
		poes: list("poes"),
		risks: list("risks").map((v) => v.toUpperCase()),
		statuses: list("statuses").map((v) => v.toUpperCase()),
		landings: list("landings").map((v) => v.toLowerCase()),
		stages: list("stages")
			.map((v) => v.toLowerCase())
			.filter((v) => STAGE_KEYS.has(v)),
	};
}

/** Writes the filters into `into` (a fresh set of params by default), setting
 *  what is picked and removing what is not, so a stale pick never lingers. */
export function poesgoFiltersToParams(
	filters: PoesgoFilters,
	into: URLSearchParams = new URLSearchParams()
): URLSearchParams {
	const set = (name: string, value: string | undefined) => {
		if (value) into.set(name, value);
		else into.delete(name);
	};
	set("from_date", day(filters.fromDate) || undefined);
	set("to_date", day(filters.toDate) || undefined);
	for (const field of Object.keys(LIST_PARAMS) as PoesgoListFilter[]) {
		set(LIST_PARAMS[field], toListParam(filters[field]));
	}
	return into;
}

/** How many filters are set. A date range is one, however many ends it has,
 *  and a list is one, however many it holds. */
export function countPoesgoFilters(filters: PoesgoFilters): number {
	let n = filters.fromDate || filters.toDate ? 1 : 0;
	for (const field of Object.keys(LIST_PARAMS) as PoesgoListFilter[]) {
		if (cleanList(filters[field]).length > 0) n += 1;
	}
	return n;
}

/** The table, opened on exactly these filters. `list` is the table's own tab. */
export function poesgoTableHref(
	filters: Partial<PoesgoFilters> = {},
	list?: "all" | "awaiting" | "overdue" | "no_district"
): string {
	const params = poesgoFiltersToParams({ ...EMPTY_POESGO_FILTERS, ...filters });
	if (list && list !== "all") params.set("list", list);
	const query = params.toString();
	return query ? `/dashboard/poe-alerts?${query}` : "/dashboard/poe-alerts";
}

/** `filters` with one list narrowed to a single pick: what a bar links to. */
export function withPick(filters: PoesgoFilters, field: PoesgoListFilter, value: string): PoesgoFilters {
	return { ...filters, [field]: [value] };
}

/** A removable summary of what is picked, for the chips under the filter bar. */
export interface PoesgoFilterChip {
	/** Which control clears it. */
	field: PoesgoListFilter | "dates";
	label: string;
	/** The value as shown: "Critical", "Busia". */
	text: string;
}

export function describePoesgoFilters(
	filters: PoesgoFilters,
	poeName: (code: string) => string = (c) => c
): PoesgoFilterChip[] {
	const chips: PoesgoFilterChip[] = [];
	if (filters.fromDate || filters.toDate) {
		const text =
			filters.fromDate && filters.toDate
				? filters.fromDate === filters.toDate
					? filters.fromDate
					: `${filters.fromDate} to ${filters.toDate}`
				: filters.fromDate
					? `from ${filters.fromDate}`
					: `up to ${filters.toDate}`;
		chips.push({ field: "dates", label: "Raised", text });
	}
	const add = (field: PoesgoListFilter, label: string, say: (value: string) => string) => {
		const values = cleanList(filters[field]);
		if (values.length) chips.push({ field, label, text: values.map(say).join(", ") });
	};
	add("regions", "Region", (v) => v);
	add("districts", "District", (v) => v);
	add("poes", "Point of entry", poeName);
	add("risks", "poesGo risk", poesgoRiskName);
	add("statuses", "poesGo status", (v) => POESGO_STATUSES.find((s) => s.value === v)?.label ?? v);
	add("stages", "Where it stands", poesgoStageName);
	add("landings", "Arrived", (v) => POESGO_LANDINGS.find((l) => l.value === v)?.label ?? v);
	return chips;
}
