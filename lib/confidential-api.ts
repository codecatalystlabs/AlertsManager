import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { normalizeAlertFromApi, type ApiAlert } from "@/lib/alert-normalize";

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
