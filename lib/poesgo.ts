/**
 * poesGo — the point-of-entry screening system. It sends each alert a port
 * health officer raises once every POE step is complete, and the signal lands
 * in the register with triage and field verification already recorded
 * (alertsMIS docs/POESGO_INTEGRATION.md).
 *
 * This file is the API client for what the server kept beside such a signal,
 * and the plain-language labels for poesGo's own codes. Go twin for the
 * shapes: backend/internal/handlers/poesgo.go and services/poesgo_event.go.
 */

import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { formatApiFetchError } from "@/lib/api-errors";
import {
	EMPTY_POESGO_FILTERS,
	poesgoFiltersToParams,
	type PoesgoFilters,
} from "@/lib/poesgo-filters";

/** `alertFrom` on a signal that poesGo sent (Go: services.AlertFromPoesgo). */
export const ALERT_FROM_POESGO = "poesGo";

/** Sent by poesGo, as opposed to a traveller declaration from the NDW feed. */
export function isPoesgoSignal(alertFrom: string | null | undefined): boolean {
	return (alertFrom ?? "").trim().toLowerCase() === ALERT_FROM_POESGO.toLowerCase();
}

/* ------------------------------------------------------------ the event */

interface CodeLabel {
	code?: string;
	label?: string;
}

/** The parts of a `poesgo.alert.v1` event the screens read. All optional: the
 *  event is stored exactly as sent, and a later schema may add or drop fields. */
export interface PoesgoEvent {
	alert?: {
		id?: number;
		title?: string;
		details?: string;
		risk_level?: string;
		status?: string;
		raised_at?: string;
		url?: string;
		close_category?: string;
		close_note?: string;
	};
	poe?: {
		code?: string;
		name?: string;
		type?: string;
		district?: string;
		border_country?: string;
	};
	reporter?: { name?: string; role?: string; phone?: string };
	case?: {
		patient_status?: string;
		destination_district?: string;
		nationality_country_code?: string;
	};
	clinical?: {
		opened_at?: string;
		final_disposition?: string;
		vitals?: {
			temperature_c?: number | null;
			pulse_rate?: number | null;
			respiratory_rate?: number | null;
			oxygen_saturation?: number | null;
		};
		general_appearance?: string;
		emergency_signs_present?: boolean | null;
		symptoms?: (CodeLabel & { onset_date?: string })[];
		exposures?: (CodeLabel & { response?: string })[];
		suspected_diseases?: { code?: string; name?: string; rank?: number }[];
		actions_done?: CodeLabel[];
	};
	travel?: {
		journey_start_country_code?: string;
		embarkation_port_city?: string;
		conveyance_type?: string;
		conveyance_identifier?: string;
		arrival_at?: string;
	};
	assessment?: {
		flagged_by?: string;
		auto_flag_reasons?: string[];
		ebs_setting?: string;
		ebs_code?: string;
		verification?: {
			true_signal?: boolean | null;
			patient_status?: string;
			note?: string;
		};
		response_involved?: string[];
	};
	referral?: {
		hospital?: { name?: string; district?: string };
		transport_modes?: string[];
		handover_note?: string;
		dispatch_status?: string;
		dispatched_at?: string;
	} | null;
	samples?: {
		type?: string;
		identifier?: string;
		lab_destination?: string;
		collected_at?: string;
	}[];
}

/** The POE officer's view of the risk. A suggestion for the district's form,
 *  never a recorded assessment. Values are already in the form's vocabulary. */
export interface PoeRiskView {
	likelihood?: string;
	impact?: string;
	hazardNote?: string;
	exposureNote?: string;
	contextNote?: string;
	officer?: string;
	poe?: string;
}

/** GET /alerts/{id}/poe-record. */
export interface PoeRecord {
	alertId: number;
	alertCode: string;
	alertUuid: string;
	poesgoAlertId: number;
	poeCode: string;
	poeName: string;
	district: string;
	/** "assessed": triage, verification and risk assessment recorded on
	 *  arrival. "verified": not the risk assessment. "raw": none. */
	landedStage: string;
	raisedAt: string;
	poesgoStatus: string;
	poesgoRiskLevel: string;
	lastEventType: string;
	lastEventAt: string;
	riskView: PoeRiskView | null;
	event: PoesgoEvent | null;
	/** Feedback sent back to the point of entry, newest first. */
	feedback?: PoeFeedbackMessage[];
}

/** One message back to poesGo, as the server logged its delivery. */
export interface PoeFeedbackMessage {
	id: number;
	eventId: string;
	/** "sent", "failed", "pending" or "skipped_no_config". */
	status: string;
	attempts: number;
	lastError: string;
	sentAt: string | null;
	createdAt: string;
}

export const POESGO_LANDED_VERIFIED = "verified";
export const POESGO_LANDED_ASSESSED = "assessed";

/** What a message back to the POE is doing, in the reader's words. */
export function poeFeedbackStatus(message: PoeFeedbackMessage): string {
	switch (message.status) {
		case "sent":
			return "Sent to poesGo";
		case "pending":
			return "Sending to poesGo";
		case "skipped_no_config":
			return "Not sent: this server has no poesGo address set";
		default:
			return `Not sent: ${message.lastError || "the send failed"}`;
	}
}

/** Sends a signal's unsent feedback to poesGo again. */
export async function resendPoeFeedback(alertId: number): Promise<void> {
	const response = await AuthService.makeAuthenticatedRequest(
		`${getClientApiBaseUrl()}/alerts/${alertId}/poe-record/resend-feedback`,
		{ method: "POST" }
	);
	if (!response.ok) {
		const body = await response.text().catch(() => "");
		throw new Error(formatApiFetchError(response.status, response.statusText, body, "the feedback"));
	}
}

async function getJSON<T>(path: string, label: string): Promise<T | null> {
	let response: Response;
	try {
		response = await AuthService.makeAuthenticatedRequest(`${getClientApiBaseUrl()}${path}`);
	} catch (error) {
		if (error instanceof TypeError) {
			throw new Error("Cannot reach the server. Check the connection, then try again.");
		}
		throw error;
	}
	if (response.status === 404) return null;
	if (!response.ok) {
		const body = await response.text().catch(() => "");
		throw new Error(formatApiFetchError(response.status, response.statusText, body, label));
	}
	return (await response.json()) as T;
}

/** The POE record behind one signal; null when the server holds none. */
export function fetchPoeRecord(alertId: number): Promise<PoeRecord | null> {
	return getJSON<PoeRecord>(`/alerts/${alertId}/poe-record`, "the POE record");
}

/* ------------------------------------------------------------- the list */

export const POESGO_VIEWS = [
	{
		key: "all",
		label: "All",
		hint: "Every alert poesGo has sent for your area, newest first.",
	},
	{
		key: "awaiting",
		label: "Waiting for risk assessment",
		hint: "Point-of-entry alerts now arrive already risk assessed and wait for feedback. Only signals that arrived without an assessment are listed here; each is due within 24 hours of being raised.",
	},
	{
		key: "overdue",
		label: "Overdue",
		hint: "Raised more than 24 hours ago and still not risk assessed.",
	},
	{
		key: "no_district",
		label: "No district",
		hint: "The point of entry named a district this system does not have, so no district team sees these. Open the signal and set its district.",
	},
] as const;

export type PoesgoView = (typeof POESGO_VIEWS)[number]["key"];

export function parsePoesgoView(value: string | null | undefined): PoesgoView {
	return POESGO_VIEWS.find((v) => v.key === value)?.key ?? "all";
}

export interface PoesgoAlertRow {
	id: number;
	alertUuid: string;
	poesgoAlertId: number;
	poeCode: string;
	poeName: string;
	district: string;
	raisedAt: string;
	receivedAt: string;
	landedStage: string;
	poesgoRiskLevel: string;
	poesgoStatus: string;
	lastEventType: string;
	registerAlertId: number;
	alertCode: string;
	/** Pipeline stage key (lib/pipeline.ts), or "" when none applies. */
	stage: string;
	riskAssessmentDueAt: string | null;
	riskLevel: string;
}

/** A point of entry that has sent alerts: an option of the point-of-entry filter. */
export interface PoesgoPoeOption {
	code: string;
	name: string;
}

export interface PoesgoAlertsPage {
	alerts: PoesgoAlertRow[];
	/** The rows of the list asked for, inside the filters. */
	total: number;
	/** The count of every list, inside the same filters. */
	counts: Record<PoesgoView, number>;
	/** Every point of entry in the caller's area, whatever the filters. */
	poes: PoesgoPoeOption[];
	/** False when the server accepts nothing from poesGo (no key configured). */
	enabled: boolean;
	landing: string;
	lastReceivedAt: string | null;
}

export interface PoesgoAlertsQuery {
	view: PoesgoView;
	search?: string;
	filters?: PoesgoFilters;
	limit?: number;
	offset?: number;
}

export async function fetchPoesgoAlerts(query: PoesgoAlertsQuery): Promise<PoesgoAlertsPage> {
	const params = poesgoFiltersToParams(query.filters ?? EMPTY_POESGO_FILTERS);
	params.set("view", query.view);
	if (query.search) params.set("search", query.search);
	if (query.limit) params.set("limit", String(query.limit));
	if (query.offset) params.set("offset", String(query.offset));
	const page = await getJSON<PoesgoAlertsPage>(
		`/integrations/poesgo/alerts?${params}`,
		"poesGo alerts"
	);
	if (!page) throw new Error("This server does not have the poesGo list yet.");
	return { ...page, poes: page.poes ?? [] };
}

/* ----------------------------------------------------------- the figures */

/** One bar of a breakdown. `key` is what a link filters by ("" is "none"). */
export interface PoesgoBucket {
	key: string;
	label: string;
	count: number;
}

/** One day, or one week (its Monday), of alerts raised, by poesGo's own risk. */
export interface PoesgoSeriesPoint {
	date: string;
	total: number;
	critical: number;
	high: number;
	medium: number;
	low: number;
	other: number;
}

/**
 * The alerts inside a filter, counted, for the dashboard's charts. Taken from
 * the same query as the list, so every breakdown sums to `total`, which is
 * what the table shows under the same filters.
 */
export interface PoesgoSummary {
	total: number;
	counts: Record<PoesgoView, number>;
	/** What one series point counts. */
	granularity: "day" | "week";
	from: string;
	to: string;
	series: PoesgoSeriesPoint[];
	byRisk: PoesgoBucket[];
	byStage: PoesgoBucket[];
	byStatus: PoesgoBucket[];
	byPoe: PoesgoBucket[];
	byDistrict: PoesgoBucket[];
	enabled: boolean;
	lastReceivedAt: string | null;
}

export async function fetchPoesgoSummary(filters: PoesgoFilters, search?: string): Promise<PoesgoSummary> {
	const params = poesgoFiltersToParams(filters);
	if (search) params.set("search", search);
	const summary = await getJSON<PoesgoSummary>(`/integrations/poesgo/summary?${params}`, "the poesGo figures");
	if (!summary) throw new Error("This server does not have the poesGo figures yet.");
	return summary;
}

/* --------------------------------------------------------------- labels */

/** "REFERRED_HEALTH_FACILITY" → "Referred health facility". The fallback for
 *  any code without a label of its own below. */
export function poesgoCodeLabel(code: string | null | undefined): string {
	const text = (code ?? "").trim().replace(/_/g, " ").toLowerCase();
	return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

const DISPOSITION_LABEL: Record<string, string> = {
	REFERRED_HEALTH_FACILITY: "Referred to a health facility",
	DECEASED_AT_POE: "Died at the point of entry",
	RELEASED_UNDER_FOLLOWUP: "Released under follow-up",
	RELEASED_NO_CONDITION: "Released, no condition found",
	RETURN_TO_ORIGIN: "Returned to origin",
};

export function poesgoDispositionLabel(code: string | null | undefined): string {
	const key = (code ?? "").trim().toUpperCase();
	return DISPOSITION_LABEL[key] ?? poesgoCodeLabel(code);
}

const POESGO_STATUS_LABEL: Record<string, string> = {
	OPEN: "Open",
	ACKNOWLEDGED: "Acknowledged",
	CLOSED: "Closed",
};

/** poesGo's own alert status, said as where it stands in poesGo. */
export function poesgoStatusLabel(code: string | null | undefined): string {
	const key = (code ?? "").trim().toUpperCase();
	return POESGO_STATUS_LABEL[key] ?? poesgoCodeLabel(code);
}

/** "BLOOD" + "MRH-2026-0412" + "UVRI" → "Blood MRH-2026-0412, sent to UVRI". */
export function poesgoSampleLabel(sample: NonNullable<PoesgoEvent["samples"]>[number]): string {
	const what = [poesgoCodeLabel(sample.type), (sample.identifier ?? "").trim()]
		.filter(Boolean)
		.join(" ");
	const lab = (sample.lab_destination ?? "").trim();
	return [what || "Sample", lab ? `sent to ${lab}` : ""].filter(Boolean).join(", ");
}

/** "39.2 °C · pulse 118 · resp. 24 · SpO₂ 93%" from whichever were taken. */
export function poesgoVitalsLabel(vitals: NonNullable<PoesgoEvent["clinical"]>["vitals"]): string {
	if (!vitals) return "";
	const parts: string[] = [];
	if (vitals.temperature_c != null) parts.push(`${vitals.temperature_c} °C`);
	if (vitals.pulse_rate != null) parts.push(`pulse ${vitals.pulse_rate}`);
	if (vitals.respiratory_rate != null) parts.push(`resp. ${vitals.respiratory_rate}`);
	if (vitals.oxygen_saturation != null) parts.push(`SpO₂ ${vitals.oxygen_saturation}%`);
	return parts.join(" · ");
}
