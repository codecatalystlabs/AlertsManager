/**
 * MoH Keycloak single sign-on, as the web app sees it.
 *
 * - `useAuthConfig()` says which sign-in to show. It is read from the server at
 *   run time (GET /auth/config), so switching AUTH_PROVIDER needs a backend
 *   restart, not a frontend rebuild.
 * - The rest wraps the administration endpoints behind the Users & Access
 *   "MoH sign-in" tab (alertsMIS internal/handlers/auth_sso.go).
 */
import { useEffect, useState } from "react";

import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import { AccessApiError, type ManagedUser } from "@/lib/access-api";

const API = getClientApiBaseUrl();

export interface AuthConfig {
	/** "local": the username/password form. "keycloak": MoH sign-in. */
	provider: "local" | "keycloak";
	/** Administrators may still use the password form at /login?local=1. */
	localFallback: boolean;
	/** Starts a MoH sign-in (keycloak only). */
	signInUrl?: string;
	/** The MoH account page: password, profile, sessions. */
	accountUrl?: string;
	/** Roles are mirrored to Keycloak. */
	syncEnabled: boolean;
}

/** What the app assumes until the server answers: today's behaviour. */
export const LOCAL_AUTH: AuthConfig = { provider: "local", localFallback: false, syncEnabled: false };

let cached: AuthConfig | null = null;
let inflight: Promise<AuthConfig> | null = null;

/** Fetches the sign-in configuration once per page load. */
export function fetchAuthConfig(): Promise<AuthConfig> {
	if (cached) return Promise.resolve(cached);
	if (!inflight) {
		inflight = fetch(`${API}/auth/config`, { credentials: "omit", cache: "no-store" })
			.then(async (r) => {
				if (!r.ok) throw new Error(`auth config: HTTP ${r.status}`);
				const body = (await r.json()) as Partial<AuthConfig>;
				cached = {
					provider: body.provider === "keycloak" ? "keycloak" : "local",
					localFallback: Boolean(body.localFallback),
					signInUrl: body.signInUrl,
					accountUrl: body.accountUrl,
					syncEnabled: Boolean(body.syncEnabled),
				};
				return cached;
			})
			.finally(() => {
				inflight = null;
			});
	}
	return inflight;
}

/**
 * The sign-in configuration. `config` is null while loading; on failure it
 * falls back to password sign-in (an older backend has no /auth/config) and
 * `failed` is set so a screen can say it could not check.
 */
export function useAuthConfig(): { config: AuthConfig | null; failed: boolean } {
	const [config, setConfig] = useState<AuthConfig | null>(cached);
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		if (cached) return;
		let live = true;
		fetchAuthConfig()
			.then((c) => live && setConfig(c))
			.catch(() => {
				if (!live) return;
				setFailed(true);
				setConfig(LOCAL_AUTH);
			});
		return () => {
			live = false;
		};
	}, []);
	return { config, failed };
}

/** Whether single sign-on shows up in administration at all. */
export function ssoInUse(config: AuthConfig | null): boolean {
	return Boolean(config && (config.provider === "keycloak" || config.syncEnabled));
}

/** Starts a MoH sign-in, landing on `returnTo` (a /dashboard path) after. */
export function startSsoSignIn(config: AuthConfig, returnTo?: string | null): void {
	const base = config.signInUrl ?? `${API}/auth/sso/start`;
	const safe = returnTo && returnTo.startsWith("/dashboard") && !returnTo.startsWith("//") ? returnTo : "";
	window.location.href = safe ? `${base}?returnTo=${encodeURIComponent(safe)}` : base;
}

// ── Administration ──────────────────────────────────────────────────────────

export interface SyncRun {
	kind: "full" | "roles" | "users";
	startedAt: string;
	finishedAt: string | null;
	ok: boolean;
	error?: string;
	rolesCreated: number;
	rolesUpdated: number;
	rolesDeleted: number;
	usersSynced: number;
	usersFailed: number;
	driftRemoved: number;
}

export interface SsoStatus {
	provider: "local" | "keycloak";
	localFallback: boolean;
	configured: boolean;
	realm?: string;
	issuer?: string;
	clientId?: string;
	accessRole?: string;
	syncEnabled: boolean;
	syncRunning: boolean;
	lastSync: SyncRun | null;
	lastFullSync: SyncRun | null;
	counts: {
		linked: number;
		notLinked: number;
		pendingLinks: number;
		syncPending: number;
		syncFailed: number;
		emailIssues: number;
	};
}

export type PendingReason = "unverified_email" | "no_match" | "ambiguous" | "linked_elsewhere";

export interface PendingLink {
	id: number;
	subject: string;
	email: string;
	emailVerified: boolean;
	username: string;
	firstName: string;
	lastName: string;
	reason: PendingReason | string;
	attempts: number;
	firstSeenAt: string;
	lastSeenAt: string;
	expiresAt: string;
	/** Accounts that look like the same person — a hint, never applied. */
	suggestedUserIds: number[];
}

export type EmailProblem = "duplicate" | "cut_off" | "malformed" | "missing";

export interface EmailIssue {
	userId: number;
	username: string;
	name: string;
	email: string;
	linked: boolean;
	problems: EmailProblem[];
	sharedWith?: string[];
}

/** Why a MoH sign-in did not link on its own, in the admin's words. */
export const PENDING_REASON: Record<string, string> = {
	unverified_email: "MoH email not verified",
	no_match: "No account has this email",
	ambiguous: "Several accounts share this email",
	linked_elsewhere: "The matching account is linked to another MoH account",
};

export const EMAIL_PROBLEM: Record<EmailProblem, string> = {
	duplicate: "Shared with another account",
	cut_off: "Probably cut off (25 characters)",
	malformed: "Not a valid address",
	missing: "No email",
};

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
	const response = await AuthService.makeAuthenticatedRequest(`${API}${path}`, init);
	let body: unknown = null;
	try {
		body = await response.json();
	} catch {
		/* empty or non-JSON body */
	}
	if (!response.ok) {
		const b = (body ?? {}) as { error?: string; fields?: Record<string, string> };
		throw new AccessApiError(b.error || `Request failed (${response.status})`, response.status, b.fields ?? {});
	}
	return body as T;
}

export const fetchSsoStatus = () => call<SsoStatus>("/sso/status");

export const syncSsoNow = () => call<{ message: string }>("/sso/sync", { method: "POST" });

export const fetchPendingLinks = () => call<PendingLink[]>("/sso/pending-links");

export const linkPending = (id: number, userId: number) =>
	call<ManagedUser>(`/sso/pending-links/${id}/link`, { method: "POST", body: JSON.stringify({ userId }) });

export const dismissPending = (id: number) => call<null>(`/sso/pending-links/${id}`, { method: "DELETE" });

export const unlinkUser = (userId: number) => call<ManagedUser>(`/users/${userId}/sso-link`, { method: "DELETE" });

export const fetchEmailIssues = () => call<EmailIssue[]>("/sso/email-issues");

/** Downloads the accounts MoH should create Keycloak accounts for (CSV). */
export async function downloadSsoExport(): Promise<void> {
	const response = await AuthService.makeAuthenticatedRequest(`${API}/sso/export`, { method: "GET" });
	if (!response.ok) {
		const body = await response.json().catch(() => ({}));
		throw new AccessApiError(body?.error || `Export failed (${response.status})`, response.status);
	}
	const blob = await response.blob();
	const disposition = response.headers.get("Content-Disposition") ?? "";
	const name = /filename="([^"]+)"/.exec(disposition)?.[1] ?? "moh-sso-accounts.csv";
	const url = URL.createObjectURL(blob);
	const a = document.createElement("a");
	a.href = url;
	a.download = name;
	document.body.appendChild(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}
