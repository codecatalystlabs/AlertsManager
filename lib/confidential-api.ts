import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { normalizeAlertFromApi, type ApiAlert } from "@/lib/alert-normalize";
import type { ConfidentialAccess, ConfidentialViewer } from "@/lib/confidential";

/**
 * POST /alerts/:id/confidential — mark a signal confidential, or remove the
 * mark (which makes it visible nationally again, history included). Only an
 * account of the signal's own district holding signals.confidential_flag may;
 * the API refuses anyone else (403), and answers 404 to anyone outside the
 * district once the signal is confidential.
 */
export async function setSignalConfidential(alertId: number, confidential: boolean): Promise<ApiAlert> {
	const response = await AuthService.makeAuthenticatedRequest(
		`${getClientApiBaseUrl()}/alerts/${alertId}/confidential`,
		{ method: "POST", body: JSON.stringify({ confidential }) }
	);
	const data = await response.json().catch(() => ({}));
	if (!response.ok) {
		throw new Error(
			(data as { error?: string }).error ||
				(confidential ? "Could not mark the signal confidential" : "Could not remove the confidential mark")
		);
	}
	return normalizeAlertFromApi(data);
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
	return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}

/** GET /alerts/:id/confidential — who may open a confidential signal. */
export async function fetchConfidentialAccess(alertId: number): Promise<ConfidentialAccess> {
	const response = await AuthService.makeAuthenticatedRequest(
		`${getClientApiBaseUrl()}/alerts/${alertId}/confidential`
	);
	const data = await readJson(response);
	if (!response.ok) throw new Error((data.error as string) || "Could not load who can see this signal");
	return data as unknown as ConfidentialAccess;
}

/**
 * PUT /alerts/:id/confidential/access — limit a confidential signal to
 * `userIds` (the caller is always kept on), or open it again to everyone of
 * its district with confidential access.
 */
export async function saveConfidentialAccess(
	alertId: number,
	peopleOnly: boolean,
	userIds: number[]
): Promise<ConfidentialAccess> {
	const response = await AuthService.makeAuthenticatedRequest(
		`${getClientApiBaseUrl()}/alerts/${alertId}/confidential/access`,
		{ method: "PUT", body: JSON.stringify({ peopleOnly, userIds: peopleOnly ? userIds : [] }) }
	);
	const data = await readJson(response);
	if (!response.ok) throw new Error((data.error as string) || "Could not change who can see this signal");
	return data as unknown as ConfidentialAccess;
}

/**
 * GET /alerts/confidential-colleagues — the accounts of the caller's own
 * district who can see confidential signals: the choices for "Only these
 * people".
 */
export async function fetchConfidentialColleagues(): Promise<ConfidentialViewer[]> {
	const response = await AuthService.makeAuthenticatedRequest(
		`${getClientApiBaseUrl()}/alerts/confidential-colleagues`
	);
	const data = await readJson(response);
	if (!response.ok) throw new Error((data.error as string) || "Could not load the district's accounts");
	return (Array.isArray(data.colleagues) ? data.colleagues : []) as ConfidentialViewer[];
}
