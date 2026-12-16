import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { formatAlertsFetchError } from "@/lib/api-errors";

/**
 * Signal traceability: the lifecycle timeline of one alert. Each event is an
 * append-only record of a transition (created / forwarded / verified / …) carrying
 * the actor and the exact time it happened. Backed by GET /alerts/{id}/history.
 */

export interface AlertHistoryEvent {
	id: number;
	/** Stable action slug: created | forwarded | desk_verified | verified | updated | discarded | deleted. */
	action: string;
	/** JSON string of salient details (origin, district, outcome, by, note…). Parsed by the UI. */
	detail?: string;
	/** Resolved username of the authenticated actor; empty for public (create/verify) actions. */
	actor?: string;
	/** RFC3339 timestamp of the transition. */
	timestamp: string;
}

/** GET /alerts/{id}/history — chronological (oldest-first) lifecycle events. */
export async function fetchAlertHistory(
	alertId: number
): Promise<AlertHistoryEvent[]> {
	const url = `${getClientApiBaseUrl()}/alerts/${alertId}/history`;

	let response: Response;
	try {
		response = await AuthService.makeAuthenticatedRequest(url);
	} catch (error) {
		if (error instanceof TypeError) {
			throw new Error(
				"Cannot reach the API server. Confirm the backend is online and reachable, then retry."
			);
		}
		throw error;
	}

	if (!response.ok) {
		const bodyText = await response.text().catch(() => "");
		throw new Error(
			formatAlertsFetchError(response.status, response.statusText, bodyText)
		);
	}

	const json = (await response.json()) as { events?: AlertHistoryEvent[] } | null;
	return json?.events ?? [];
}

/** Parsed detail bag (all optional — depends on the action). */
export interface AlertHistoryDetail {
	/** confidential_set: "creation" when the signal was marked as it was logged. */
	at?: string;
	/** confidential_access_changed: limited to chosen people (else the whole
	 *  district), who was added and removed, and whether open verification
	 *  links were cancelled. reason "moved" + from/to: the list was cleared
	 *  because the signal changed district. */
	peopleOnly?: boolean;
	added?: string[];
	removed?: string[];
	voidedLinks?: boolean;
	from?: string;
	to?: string;
	/** data_cleanup: the rule a data migration applied, and each field it
	 *  changed with its old and new value. */
	rule?: string;
	changes?: Record<string, { from?: unknown; to?: unknown }>;
	origin?: string;
	/** forwarded: logged by a feed's sync (6767, eCHIS, PoE) rather than moved by a person. */
	auto?: boolean;
	/** forwarded: the register row the same feed record already had, when a
	 *  person forwarded it again — the row this one duplicates. */
	repeatOf?: number;
	/** forwarded: how the district was decided — "chosen" | "org unit" |
	 *  "eCHIS record" | "traveller address" | "". */
	districtSource?: string;
	/** created: where the signal came from. risk_assessed: which instrument
	 *  produced the level ("matrix" | "algorithm"). */
	source?: string;
	district?: string;
	outcome?: string;
	field?: string;
	status?: string;
	channel?: string;
	reporter?: string;
	caseName?: string;
	note?: string;
	by?: string;
	/** triaged: which exit the signal took at the gate, and why. */
	decision?: string;
	reason?: string;
	/** triaged: the Annex I / II signal the report was classified as. */
	signalCode?: string;
	signalLabel?: string;
	signalCodeCleared?: string;
	/** triaged: the assigned priority, its verification deadline in minutes, and
	 *  the priority it replaced on a re-triage. Optional — the gate no longer
	 *  asks for a priority. */
	priority?: string;
	deadline?: number;
	previousPriority?: string;
	/** risk_assessed: the whole assessment, so a superseded one stays readable.
	 *  The columns on the alert only ever hold the LATEST — everything a
	 *  re-assessment overwrote survives here and nowhere else. */
	level?: string;
	previousLevel?: string;
	likelihood?: string;
	impact?: string;
	hazardNote?: string;
	exposureNote?: string;
	contextNote?: string;
	teamLead?: string;
	teamMembers?: string;
	/** "complete" | "incomplete" — whether the three tiers were all documented. */
	worksheet?: string;
	/** desk_verified: response actions, now recorded separately from the outcome. */
	actions?: string;
	/** desk_verified / field_verified: which level answered — "Desk" | "Field". */
	verificationLevel?: string;
	/** escalated_to_field: what the desk asked the field team to check. */
	request?: string;
	/** ems_notified: the dispatched event type. */
	event?: string;
	/** lab_requested / lab_request_sent / lab_result_received: the request,
	 *  where it went, and — once the lab answers — what it found. */
	requestId?: string;
	sample?: string;
	tests?: string[];
	lab?: string;
	delivery?: string;
	labReference?: string;
	result?: string;
	previousResult?: string;
	details?: string;
	/** poesgo_received / poesgo_updated, and the triage and verification a
	 *  poesGo alert arrives with: the point of entry, how the alert landed
	 *  ("verified" | "raw"), the district name it could not place, and
	 *  poesGo's own status after a later event. recordedOnArrival marks a
	 *  decision made at the POE and written here when the alert came in. */
	poe?: string;
	poeCode?: string;
	landed?: string;
	districtUnresolved?: string;
	recordedOnArrival?: boolean;
	poeStatus?: string;
	closeCategory?: string;
	closeNote?: string;
}

/** Safely parse the JSON detail blob; returns {} on absent/invalid detail. */
export function parseHistoryDetail(detail?: string): AlertHistoryDetail {
	if (!detail) return {};
	try {
		return JSON.parse(detail) as AlertHistoryDetail;
	} catch {
		return {};
	}
}
