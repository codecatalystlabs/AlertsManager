/**
 * The API client for laboratory test requests (/lab-requests and
 * /alerts/:id/lab-requests). The shared rules live in lib/lab-requests.ts.
 */

import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { formatApiFetchError } from "@/lib/api-errors";
import type { LabRequestInput, LabView } from "@/lib/lab-requests";

export interface LabRequest {
	id: number;
	alertId: number;
	alertCode: string;
	requestId: string;
	sampleType: string;
	sampleCollectedAt: string | null;
	testsRequested: string[];
	destinationLab: string;
	/** CPHL sub-disease id; its name is testsRequested[0]. */
	subDiseaseId: number | null;
	/** CPHL's id for the requesting facility; facilityUid is the DHIS2 code sent. */
	facilityId: number | null;
	facilityUid: string;
	facilityName: string;
	/** The label or barcode on the tube. */
	labSpecimenId: string;
	clinicalNotes: string;
	requestedBy: string;
	deliveryStatus: string;
	attempts: number;
	httpStatus: number;
	lastError: string;
	sentAt: string | null;
	labReference: string;
	result: string;
	resultDetails: string;
	resultedAt: string | null;
	resultReceivedAt: string | null;
	createdAt: string;
}

/** A row of the Lab Requests table: the request plus whose sample it is. */
export interface LabRequestRow extends LabRequest {
	caseName: string;
	district: string;
	suspectedDisease: string;
	/**
	 * A request on a confidential signal the viewer cannot see: the API kept
	 * its tab and delivery state and withheld the case, sample and result.
	 */
	confidential?: boolean;
}

export type LabRequestCounts = Record<LabView, number>;

export interface LabRequestPage {
	requests: LabRequestRow[];
	total: number;
	limit: number;
	offset: number;
	counts: LabRequestCounts;
	/** False when the server has no lab endpoint, so nothing can be delivered. */
	labConfigured: boolean;
}

export interface LabRequestQuery {
	view: LabView;
	search?: string;
	/** Results tab only. */
	result?: string;
	limit?: number;
	offset?: number;
}

export interface LabRequestWriteResult {
	request: LabRequest;
	/** The lab accepted it on the attempt made while we waited. */
	delivered: boolean;
	labConfigured: boolean;
}

export class LabRequestApiError extends Error {
	readonly status?: number;

	constructor(message: string, status?: number) {
		super(message);
		this.name = "LabRequestApiError";
		this.status = status;
	}
}

async function readApiError(response: Response): Promise<LabRequestApiError> {
	const bodyText = await response.text().catch(() => "");
	try {
		const parsed = JSON.parse(bodyText) as Record<string, unknown>;
		if (typeof parsed.error === "string" && parsed.error) {
			return new LabRequestApiError(parsed.error, response.status);
		}
	} catch {
		// Not JSON — fall through to the generic formatter.
	}
	return new LabRequestApiError(
		formatApiFetchError(response.status, response.statusText, bodyText, "lab requests"),
		response.status
	);
}

function str(v: unknown): string {
	return typeof v === "string" ? v : "";
}

function strOrNull(v: unknown): string | null {
	return typeof v === "string" && v ? v : null;
}

function num(v: unknown): number {
	return typeof v === "number" && Number.isFinite(v) ? v : 0;
}

function parseLabRequest(raw: unknown): LabRequestRow | null {
	if (!raw || typeof raw !== "object") return null;
	const r = raw as Record<string, unknown>;
	const id = num(r.id);
	if (!id) return null;
	return {
		id,
		alertId: num(r.alertId),
		alertCode: str(r.alertCode),
		requestId: str(r.requestId),
		sampleType: str(r.sampleType),
		sampleCollectedAt: strOrNull(r.sampleCollectedAt),
		testsRequested: Array.isArray(r.testsRequested) ? r.testsRequested.map(String) : [],
		destinationLab: str(r.destinationLab),
		subDiseaseId: num(r.subDiseaseId) || null,
		facilityId: num(r.facilityId) || null,
		facilityUid: str(r.facilityUid),
		facilityName: str(r.facilityName),
		labSpecimenId: str(r.labSpecimenId),
		clinicalNotes: str(r.clinicalNotes),
		requestedBy: str(r.requestedBy),
		deliveryStatus: str(r.deliveryStatus),
		attempts: num(r.attempts),
		httpStatus: num(r.httpStatus),
		lastError: str(r.lastError),
		sentAt: strOrNull(r.sentAt),
		labReference: str(r.labReference),
		result: str(r.result),
		resultDetails: str(r.resultDetails),
		resultedAt: strOrNull(r.resultedAt),
		resultReceivedAt: strOrNull(r.resultReceivedAt),
		createdAt: str(r.createdAt),
		caseName: str(r.caseName),
		district: str(r.district),
		suspectedDisease: str(r.suspectedDisease),
		confidential: r.confidential === true,
	};
}

function parseRows(v: unknown): LabRequestRow[] {
	return Array.isArray(v)
		? v.map(parseLabRequest).filter((r): r is LabRequestRow => r !== null)
		: [];
}

async function request(url: string, init: RequestInit = {}): Promise<unknown> {
	let response: Response;
	try {
		response = await AuthService.makeAuthenticatedRequest(url, init);
	} catch (error) {
		if (error instanceof TypeError) {
			throw new LabRequestApiError(
				"Cannot reach the API server. Confirm the backend is online and reachable, then retry."
			);
		}
		throw error;
	}
	if (!response.ok) throw await readApiError(response);
	return response.json();
}

/** GET /lab-requests — one page of a tab, plus every tab's count. */
export async function fetchLabRequests(query: LabRequestQuery): Promise<LabRequestPage> {
	const params = new URLSearchParams({ view: query.view });
	const search = query.search?.trim();
	if (search) params.set("search", search);
	if (query.result && query.result !== "all") params.set("result", query.result);
	if (query.limit) params.set("limit", String(query.limit));
	if (query.offset) params.set("offset", String(query.offset));

	const json = (await request(`${getClientApiBaseUrl()}/lab-requests?${params}`)) as Record<string, unknown>;
	const counts = (json.counts ?? {}) as Record<string, unknown>;
	return {
		requests: parseRows(json.requests),
		total: num(json.total),
		limit: num(json.limit) || 50,
		offset: num(json.offset),
		counts: {
			successful: num(counts.successful),
			failed: num(counts.failed),
			pending: num(counts.pending),
			results: num(counts.results),
		},
		labConfigured: json.labConfigured !== false,
	};
}

/** GET /alerts/:id/lab-requests — every request raised on one signal. */
export async function fetchAlertLabRequests(alertId: number): Promise<LabRequest[]> {
	return parseRows(await request(`${getClientApiBaseUrl()}/alerts/${alertId}/lab-requests`));
}

function parseWriteResult(json: unknown): LabRequestWriteResult {
	const body = (json ?? {}) as Record<string, unknown>;
	const rec = parseLabRequest(body.request);
	if (!rec) throw new LabRequestApiError("The API returned an unreadable lab request.");
	return {
		request: rec,
		delivered: body.delivered === true,
		labConfigured: body.labConfigured !== false,
	};
}

/** POST /alerts/:id/lab-requests — record the request and send it to the lab. */
export async function createLabRequest(
	alertId: number,
	input: LabRequestInput
): Promise<LabRequestWriteResult> {
	return parseWriteResult(
		await request(`${getClientApiBaseUrl()}/alerts/${alertId}/lab-requests`, {
			method: "POST",
			body: JSON.stringify(input),
		})
	);
}

/** One entry of CPHL's disease catalogue; `id` is what a request sends. */
export interface LabSubDisease {
	id: number;
	code: string;
	name: string;
	syndromeId: number;
	syndromeName: string;
}

/** GET /lab-sub-diseases — CPHL's catalogue, ordered by syndrome then name. */
export async function fetchLabSubDiseases(): Promise<LabSubDisease[]> {
	const json = await request(`${getClientApiBaseUrl()}/lab-sub-diseases`);
	if (!Array.isArray(json)) return [];
	return json
		.map((raw) => {
			const r = (raw ?? {}) as Record<string, unknown>;
			return {
				id: num(r.id),
				code: str(r.code),
				name: str(r.name),
				syndromeId: num(r.syndromeId),
				syndromeName: str(r.syndromeName),
			};
		})
		.filter((d) => d.id > 0 && d.name);
}

/**
 * One facility on CPHL's register. `id` is what a request names; a facility
 * with no `dhis2Uid` cannot be named, because CPHL identifies the requesting
 * facility by its DHIS2 code.
 */
export interface LabFacility {
	id: number;
	name: string;
	code: string;
	facilityType: string;
	dhis2Uid: string;
	district: string;
	region: string;
	hub: string;
}

export interface LabFacilityQuery {
	search?: string;
	/** A district from `districts`, or "" for all. */
	district?: string;
	limit?: number;
}

export interface LabFacilityPage {
	facilities: LabFacility[];
	/** Facilities matching the query, of which `facilities` is the first page. */
	total: number;
	/** CPHL's districts, for the district filter. */
	districts: string[];
	/** When the register was last pulled from CPHL; null before the first pull. */
	syncedAt: string | null;
	syncing: boolean;
	/** Why the latest pull failed, if it did. */
	lastError: string;
}

/** GET /lab-facilities — search CPHL's facility register. */
export async function fetchLabFacilities(query: LabFacilityQuery): Promise<LabFacilityPage> {
	const params = new URLSearchParams();
	const search = query.search?.trim();
	if (search) params.set("search", search);
	if (query.district) params.set("district", query.district);
	if (query.limit) params.set("limit", String(query.limit));

	const json = (await request(`${getClientApiBaseUrl()}/lab-facilities?${params}`)) as Record<string, unknown>;
	const facilities = Array.isArray(json.facilities)
		? json.facilities
				.map((raw) => {
					const r = (raw ?? {}) as Record<string, unknown>;
					return {
						id: num(r.id),
						name: str(r.name),
						code: str(r.code),
						facilityType: str(r.facilityType),
						dhis2Uid: str(r.dhis2Uid),
						district: str(r.district),
						region: str(r.region),
						hub: str(r.hub),
					};
				})
				.filter((f) => f.id > 0 && f.name)
		: [];
	return {
		facilities,
		total: num(json.total),
		districts: Array.isArray(json.districts) ? json.districts.map(String) : [],
		syncedAt: strOrNull(json.syncedAt),
		syncing: json.syncing === true,
		lastError: str(json.lastError),
	};
}

/** What was sent to the laboratory for one request, and what it answered. */
export interface LabRequestPayload {
	requestId: string;
	alertCode: string;
	destinationLab: string;
	deliveryStatus: string;
	attempts: number;
	sentAt: string | null;
	/** The exact JSON body POSTed (the same on every attempt and resend). */
	payload: unknown;
	/** The lab's HTTP status for the latest attempt; 0 when it never answered. */
	httpStatus: number;
	/** The lab's raw answer to the latest attempt. */
	lastResponse: string;
}

/** GET /lab-requests/:id/payload */
export async function fetchLabRequestPayload(id: number): Promise<LabRequestPayload> {
	const r = (await request(`${getClientApiBaseUrl()}/lab-requests/${id}/payload`)) as Record<string, unknown>;
	return {
		requestId: str(r.requestId),
		alertCode: str(r.alertCode),
		destinationLab: str(r.destinationLab),
		deliveryStatus: str(r.deliveryStatus),
		attempts: num(r.attempts),
		sentAt: strOrNull(r.sentAt),
		payload: r.payload ?? null,
		httpStatus: num(r.httpStatus),
		lastResponse: str(r.lastResponse),
	};
}

/** POST /lab-requests/:id/resend — deliver a failed request again. */
export async function resendLabRequest(id: number): Promise<LabRequestWriteResult> {
	return parseWriteResult(
		await request(`${getClientApiBaseUrl()}/lab-requests/${id}/resend`, { method: "POST" })
	);
}
