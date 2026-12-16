import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";

/**
 * System configuration (super admins only): the API keys partner systems send
 * in X-API-Key. The API refuses everyone else with 403, whatever their role
 * holds.
 *
 * Plain fetches, never the SWR cache: SWR's cache is persisted to browser
 * storage (lib/swr-cache-provider.ts), and nothing about these keys belongs
 * there. A new key's secret lives only in the dialog that shows it.
 */

/** One key issued from System configuration. The key itself is never sent back. */
export interface IntegrationKey {
	id: number;
	label: string;
	/** The key's first characters, to match it with the one in the partner's settings. */
	prefix: string;
	createdBy: string;
	createdAt: string;
	lastUsedAt: string | null;
	revokedAt: string | null;
	revokedBy: string;
}

/** One integration's keys and the settings that decide whether its calls get through. */
export interface IntegrationKeys {
	integration: string;
	/** The server setting that can also hold keys, e.g. POE_CONSUMER_API_KEYS. */
	settingName: string;
	/** How many keys that setting holds (never the keys). */
	settingKeys: number;
	/** Partner environments accepted; a call from any other is refused even with a good key. */
	acceptEnvironments: string[];
	keys: IntegrationKey[];
}

/** A 422's field messages, keyed by the request field. */
export class FieldErrors extends Error {
	constructor(
		message: string,
		readonly fields: Record<string, string>
	) {
		super(message);
	}
}

async function readJson(response: Response): Promise<Record<string, unknown>> {
	return (await response.json().catch(() => ({}))) as Record<string, unknown>;
}

const base = () => `${getClientApiBaseUrl()}/system/api-keys`;

/** GET /system/api-keys — every integration that can be issued keys. */
export async function fetchApiKeys(): Promise<IntegrationKeys[]> {
	const response = await AuthService.makeAuthenticatedRequest(base(), { cache: "no-store" });
	const data = await readJson(response);
	if (!response.ok) throw new Error((data.error as string) || "Could not load the API keys");
	return (Array.isArray(data.integrations) ? data.integrations : []) as IntegrationKeys[];
}

/**
 * POST /system/api-keys — issue a key. The reply is the only time the key
 * (`secret`) is sent; alertsMIS keeps only its hash.
 */
export async function createApiKey(
	integration: string,
	label: string
): Promise<{ key: IntegrationKey; secret: string }> {
	const response = await AuthService.makeAuthenticatedRequest(base(), {
		method: "POST",
		cache: "no-store",
		body: JSON.stringify({ integration, label }),
	});
	const data = await readJson(response);
	if (response.status === 422 && data.fields && typeof data.fields === "object") {
		throw new FieldErrors((data.error as string) || "Check the highlighted field", data.fields as Record<string, string>);
	}
	if (!response.ok || typeof data.secret !== "string") {
		throw new Error((data.error as string) || "Could not create the key");
	}
	return { key: data.key as IntegrationKey, secret: data.secret };
}

/** POST /system/api-keys/:id/revoke — the key stops working at once, on every server. */
export async function revokeApiKey(id: number): Promise<IntegrationKey> {
	const response = await AuthService.makeAuthenticatedRequest(`${base()}/${id}/revoke`, { method: "POST" });
	const data = await readJson(response);
	if (!response.ok) throw new Error((data.error as string) || "Could not revoke the key");
	return data.key as IntegrationKey;
}
