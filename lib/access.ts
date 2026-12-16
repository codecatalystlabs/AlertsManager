/**
 * What the signed-in account may do, as the web app sees it.
 *
 * The API is the security boundary: every route checks a permission and the
 * caller's area server-side (alertsMIS internal/routes). This module only
 * decides what to SHOW, so a person is never offered a button that would be
 * refused. It is the one place the app names permission codes; screens ask
 * `can(user, PERM.x)`, and the role editor renders the catalogue's labels from
 * GET /permissions rather than codes.
 *
 * Pure (no React, no imports) so it runs under plain `node` — see
 * access.test.ts.
 */

/** The permission catalogue. Mirrors internal/access/catalog.go. */
export const PERM = {
	signalsView: "signals.view",
	signalsEdit: "signals.edit",
	signalsTriage: "signals.triage",
	signalsVerify: "signals.verify",
	signalsRiskAssess: "signals.risk_assess",
	signalsFeedback: "signals.feedback",
	signalsDelete: "signals.delete",
	signalsConfidentialView: "signals.confidential_view",
	signalsConfidentialFlag: "signals.confidential_flag",

	eidsrView: "eidsr.view",
	eidsrSync: "eidsr.sync",
	eidsrEdit: "eidsr.edit",
	eidsrVerify: "eidsr.verify",
	eidsrMove: "eidsr.move",
	eidsrDelete: "eidsr.delete",

	echisView: "echis.view",
	echisSync: "echis.sync",
	echisEdit: "echis.edit",
	echisVerify: "echis.verify",
	echisForward: "echis.forward",

	poeView: "poe.view",
	poeSync: "poe.sync",
	poeVerify: "poe.verify",
	poeForward: "poe.forward",

	dashboardView: "dashboard.view",
	mapView: "map.view",
	reportsView: "reports.view",

	labsView: "labs.view",
	labsRequest: "labs.request",

	referenceManage: "reference.manage",
	facilitiesManage: "facilities.manage",

	integrationsView: "integrations.view",
	integrationsManage: "integrations.manage",

	usersView: "users.view",
	usersManage: "users.manage",
	usersGrantAdmin: "users.grant_admin",
	rolesManage: "roles.manage",
	auditView: "audit.view",
	districtsConfidentialManage: "districts.confidential_manage",
} as const;

export type Permission = (typeof PERM)[keyof typeof PERM];

/** How much of the country a role sees. */
export type Scope = "national" | "region" | "district";

/** The part of the signed-in user this module reads. */
export interface AccessSubject {
	permissions?: readonly string[] | null;
	isSuperAdmin?: boolean | null;
	scope?: string | null;
	region?: string | null;
	/** Every region a region-scoped (REOC) account covers; region is the first. */
	regions?: readonly string[] | null;
	district?: string | null;
	/** Districts a region-scoped (REOC) account covers on top of its regions. */
	districts?: readonly string[] | null;
}

/**
 * True when the session carries a permission list at all. A session stored by
 * an older release has none until it is refreshed from /users/profile; screens
 * wait for it rather than flashing "no access".
 */
export function accessKnown(user: AccessSubject | null | undefined): boolean {
	return !!user && (user.isSuperAdmin === true || Array.isArray(user.permissions));
}

/** Whether the account holds perm. */
export function can(user: AccessSubject | null | undefined, perm: Permission): boolean {
	if (!user) return false;
	if (user.isSuperAdmin) return true;
	return Array.isArray(user.permissions) && user.permissions.includes(perm);
}

/** Whether the account holds at least one of perms. */
export function canAny(user: AccessSubject | null | undefined, ...perms: Permission[]): boolean {
	return perms.some((p) => can(user, p));
}

/** Whether the account's role limits it to one district. */
export function isDistrictScoped(user: AccessSubject | null | undefined): boolean {
	return user?.scope === "district";
}

/**
 * Whether the account's role limits it to one or more regions and/or a set of
 * districts (the REOC scope).
 */
export function isRegionScoped(user: AccessSubject | null | undefined): boolean {
	return user?.scope === "region";
}

/**
 * Every region an account holds, in order, each once (case ignored): regions
 * when the server sent them, else the single region. Works on any shape that
 * carries region/regions — a session, a managed account, a form.
 */
export function accountRegions(user: { region?: string | null; regions?: readonly string[] | null } | null | undefined): string[] {
	const out: string[] = [];
	for (const r of [user?.region ?? "", ...(user?.regions ?? [])]) {
		const name = r.trim();
		if (name && !out.some((x) => x.toLowerCase() === name.toLowerCase())) out.push(name);
	}
	return out;
}

/**
 * The regions a region-scoped account covers. Sessions saved before
 * multi-region accounts carry region alone; that still reads as one region.
 */
export function assignedRegions(user: AccessSubject | null | undefined): string[] {
	return isRegionScoped(user) ? accountRegions(user) : [];
}

/** The districts a region-scoped account covers on top of its regions. */
export function assignedDistricts(user: AccessSubject | null | undefined): string[] {
	if (!isRegionScoped(user)) return [];
	return (user?.districts ?? []).map((d) => d.trim()).filter(Boolean);
}

/** "Acholi region", "Acholi and Lango regions", "Acholi, Lango and Teso regions". */
export function regionsPhrase(regions: readonly string[]): string {
	if (regions.length === 0) return "";
	if (regions.length === 1) return `${regions[0]} region`;
	return `${regions.slice(0, -1).join(", ")} and ${regions[regions.length - 1]} regions`;
}

/**
 * The account's area in words: "Kampala District", "Acholi region", "Acholi
 * and Lango regions + Lira District", "All of Uganda", or "No district
 * assigned" for a scoped role missing its area.
 */
export function areaLabel(user: AccessSubject | null | undefined): string {
	if (isDistrictScoped(user)) return user?.district?.trim() || "No district assigned";
	if (isRegionScoped(user)) {
		const regions = regionsPhrase(assignedRegions(user));
		const districts = assignedDistricts(user).join(", ");
		if (regions && districts) return `${regions} + ${districts}`;
		return regions || districts || "No region or districts assigned";
	}
	return "All of Uganda";
}

/** The label a scope carries in the UI. */
export const SCOPE_LABEL: Record<Scope, string> = {
	national: "National",
	region: "Regions + districts",
	district: "One district",
};

// ── Pages ──────────────────────────────────────────────────────────────────

interface PageRule {
	/** Path, matched exactly or as a prefix of a nested path. */
	path: string;
	/** Opens for any ONE of these; null = any signed-in account. */
	anyOf: readonly Permission[] | null;
	/**
	 * Opens for the built-in administrator only, whatever the role holds
	 * (System configuration). The API refuses everyone else the same way.
	 */
	superAdminOnly?: true;
}

/**
 * Which permission opens each dashboard page. One table drives both the
 * sidebar (visible nav items) and the page guard, so the two cannot disagree.
 * Listed in landing order: after sign-in a person lands on the first page
 * they may open. Every app/dashboard/* page must appear (access.test.ts).
 */
export const PAGE_ACCESS: readonly PageRule[] = [
	{ path: "/dashboard", anyOf: [PERM.dashboardView] },
	{ path: "/dashboard/signal-logs", anyOf: [PERM.signalsView] },
	{ path: "/dashboard/alerts", anyOf: [PERM.signalsView] },
	{ path: "/dashboard/eidsr-alerts", anyOf: [PERM.eidsrView] },
	{ path: "/dashboard/echis-alerts", anyOf: [PERM.echisView] },
	{ path: "/dashboard/poe-alerts", anyOf: [PERM.poeView] },
	{ path: "/dashboard/lab-requests", anyOf: [PERM.labsView] },
	{ path: "/dashboard/map", anyOf: [PERM.mapView] },
	{ path: "/dashboard/reports", anyOf: [PERM.reportsView] },
	{
		path: "/dashboard/users",
		anyOf: [PERM.usersView, PERM.rolesManage, PERM.auditView, PERM.districtsConfidentialManage],
	},
	{ path: "/dashboard/dropdown-options", anyOf: [PERM.referenceManage] },
	// System configuration: no permission opens it, so the role editor can't
	// hand it out. Never a landing page.
	{ path: "/dashboard/system", anyOf: [], superAdminOnly: true },
	// Looking a facility up needs nothing; editing needs facilities.manage.
	{ path: "/dashboard/facilities", anyOf: null },
	{ path: "/dashboard/profile", anyOf: null },
	// The staff intake form posts to the public intake endpoint.
	{ path: "/dashboard/add-alert", anyOf: null },
	// Redirects: they land on a page with its own rule.
	{ path: "/dashboard/call-logs", anyOf: [PERM.signalsView] },
	{ path: "/dashboard/eidsr-messages", anyOf: [PERM.eidsrView] },
	// A simulated upload with no API behind it.
	{ path: "/dashboard/upload", anyOf: null },
	// The data-table proving ground: synthetic rows only, no API behind it.
	{ path: "/dashboard/table-lab", anyOf: null },
];

/** The rule for a path: the longest listed path it equals or sits under. */
function ruleFor(pathname: string): PageRule | undefined {
	const path = pathname.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
	let best: PageRule | undefined;
	for (const rule of PAGE_ACCESS) {
		const matches = path === rule.path || path.startsWith(`${rule.path}/`);
		if (matches && (!best || rule.path.length > best.path.length)) best = rule;
	}
	return best;
}

/**
 * Whether the account may open a page. A path outside the dashboard (the
 * public add-alert form, say) is always open.
 */
export function canOpen(user: AccessSubject | null | undefined, pathname: string): boolean {
	const rule = ruleFor(pathname);
	if (!rule) return true;
	if (rule.superAdminOnly) return user?.isSuperAdmin === true;
	if (rule.anyOf === null) return !!user;
	return canAny(user, ...rule.anyOf);
}

/**
 * Whether a page is for the built-in administrator only. The sidebar hides
 * these even before a session's permissions are known.
 */
export function isSuperAdminOnlyPage(pathname: string): boolean {
	return ruleFor(pathname)?.superAdminOnly === true;
}

/**
 * The first page the account may open, for landing after sign-in. A session
 * whose permissions are not known yet lands on the dashboard, whose guard
 * decides once they arrive.
 */
export function firstOpenPath(user: AccessSubject | null | undefined): string {
	if (!accessKnown(user)) return "/dashboard";
	const page = PAGE_ACCESS.find(
		(rule) => rule.anyOf !== null && !rule.superAdminOnly && canAny(user, ...rule.anyOf)
	);
	return page?.path ?? "/dashboard/profile";
}

// ── Actions on a signal ─────────────────────────────────────────────────────

/** Which Signal Register actions the account may take. */
export interface SignalActions {
	edit: boolean;
	triage: boolean;
	verify: boolean;
	riskAssess: boolean;
	feedback: boolean;
	delete: boolean;
	/** Raise a laboratory test request on the signal. */
	requestLab: boolean;
}

export function signalActions(user: AccessSubject | null | undefined): SignalActions {
	return {
		edit: can(user, PERM.signalsEdit),
		triage: can(user, PERM.signalsTriage),
		verify: can(user, PERM.signalsVerify),
		riskAssess: can(user, PERM.signalsRiskAssess),
		feedback: can(user, PERM.signalsFeedback),
		delete: can(user, PERM.signalsDelete),
		requestLab: can(user, PERM.labsRequest),
	};
}

/**
 * The action each pipeline step needs, keyed like lib/next-action.ts. A step
 * the account's role cannot take is shown as waiting, not offered as a button
 * the API would refuse.
 */
export const STEP_ACTION = {
	triage: "triage",
	retriage: "triage",
	verify: "verify",
	"field-verify": "verify",
	"assess-risk": "riskAssess",
	feedback: "feedback",
} as const satisfies Record<string, keyof SignalActions>;

/** Whether the account may take the pipeline step `key`. */
export function canTakeStep(actions: SignalActions, key: string): boolean {
	const action = (STEP_ACTION as Record<string, keyof SignalActions>)[key];
	return action ? actions[action] : false;
}

// ── Confidential signals ────────────────────────────────────────────────────

/**
 * Canonical district name, as the API's services.CanonicalDistrict:
 * "Mbale District" / "mbale" → "mbale"; "Mbale City" → "mbale city" (a City is
 * a different district from its namesake District).
 */
function canonicalDistrict(name: string | null | undefined): string {
	return (name ?? "")
		.trim()
		.toLowerCase()
		.replace(/\s+district$/, "")
		.trim();
}

/**
 * Whether the account can read confidential signals at all. Mirrors the API's
 * services.SeesConfidential: a DISTRICT role holding the view permission. The
 * permission on a national or regional role grants nothing, and the built-in
 * administrator — which holds every permission — is national, so it never
 * sees one either.
 */
export function seesConfidential(user: AccessSubject | null | undefined): boolean {
	return (
		!!user &&
		!user.isSuperAdmin &&
		isDistrictScoped(user) &&
		!!user.district?.trim() &&
		can(user, PERM.signalsConfidentialView)
	);
}

/**
 * Whether the account may mark (or unmark) a signal located in `district`
 * confidential: only an account of that same district holding the mark
 * permission. "Mbale" and "Mbale District" are the same district; "Mbale City"
 * is a different one.
 */
export function canFlagConfidential(
	user: AccessSubject | null | undefined,
	district: string | null | undefined
): boolean {
	const own = canonicalDistrict(user?.district);
	return (
		seesConfidential(user) &&
		can(user, PERM.signalsConfidentialFlag) &&
		own !== "" &&
		own === canonicalDistrict(district)
	);
}

/**
 * Whether the account may mark districts confidential and choose who sees
 * them. Mirrors services.CanManageConfidentialDistricts: a NATIONAL account
 * holding the permission (the built-in administrator is national). On a
 * regional or district role the permission grants nothing.
 */
export function canManageConfidentialDistricts(user: AccessSubject | null | undefined): boolean {
	return (
		can(user, PERM.districtsConfidentialManage) &&
		(user?.isSuperAdmin === true || user?.scope === "national")
	);
}

// ── Actions on a source feed ────────────────────────────────────────────────

/** The source feeds with sync, verify and forward actions. */
export type Feed = "echis" | "poe";

const FEED_PERMS: Record<Feed, { sync: Permission; verify: Permission; forward: Permission }> = {
	echis: { sync: PERM.echisSync, verify: PERM.echisVerify, forward: PERM.echisForward },
	poe: { sync: PERM.poeSync, verify: PERM.poeVerify, forward: PERM.poeForward },
};

/** Which actions the account may take on a feed's records. */
export function feedActions(user: AccessSubject | null | undefined, feed: Feed) {
	const p = FEED_PERMS[feed];
	return { sync: can(user, p.sync), verify: can(user, p.verify), forward: can(user, p.forward) };
}
