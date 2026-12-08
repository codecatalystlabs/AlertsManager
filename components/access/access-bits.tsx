"use client";

import { Link2, Loader2, Lock, MapPin, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { accountRegions, regionsPhrase, SCOPE_LABEL, type Scope } from "@/lib/access";
import { missingArea } from "@/lib/access-admin";
import type { ManagedUser, RoleRef } from "@/lib/access-api";
import type { SsoLink } from "@/lib/auth";
import { formatDateTime } from "@/lib/format-date";
import { cn } from "@/lib/utils";

/**
 * The small pieces the Users & Access screens share: how a role, an area and
 * an account's status are shown, and a field's error line.
 */

/** A role's name; "No role" (cannot sign in) when there is none. */
export function RoleBadge({ role, legacyLevel }: { role: RoleRef | null; legacyLevel?: string }) {
	if (!role) {
		const legacy = legacyLevel?.trim();
		return (
			<Badge
				variant="outline"
				className="gap-1 border-warning/40 bg-warning/10 text-warning"
				title={
					legacy
						? `No role, so this account cannot sign in. Its old access level was "${legacy}".`
						: "No role, so this account cannot sign in."
				}
			>
				<TriangleAlert className="h-3 w-3" />
				No role
			</Badge>
		);
	}
	return (
		<Badge
			variant="outline"
			className={cn(
				"gap-1 whitespace-nowrap",
				role.isSystem && "border-uganda-red/30 bg-uganda-red/10 text-uganda-red"
			)}
			title={`${role.name} — ${SCOPE_LABEL[role.scope] ?? role.scope}`}
		>
			{role.isSystem && <Lock className="h-3 w-3" />}
			{role.name}
		</Badge>
	);
}

/**
 * Where an account works: its district, its regions and/or districts (REOC),
 * or the whole country. A REOC's further regions and extra districts collapse
 * to "+N regions" / "+N districts", named in full on hover.
 */
export function AreaCell({ user }: { user: Pick<ManagedUser, "role" | "region" | "regions" | "district" | "districts"> }) {
	const scope: Scope | undefined = user.role?.scope;
	if (!user.role) return <span className="text-xs text-muted-foreground">—</span>;
	if (missingArea(scope, user.region, user.district, user.districts)) {
		return (
			<Badge
				variant="outline"
				className="gap-1 whitespace-nowrap border-warning/40 bg-warning/10 text-warning"
				title="The role is limited to an area but none is assigned, so this account sees nothing."
			>
				<TriangleAlert className="h-3 w-3" />
				{scope === "district" ? "No district" : "No region or districts"}
			</Badge>
		);
	}
	if (scope === "district" || scope === "region") {
		const districts = scope === "region" ? (user.districts ?? []).filter((d) => d.trim()) : [];
		const regions = scope === "region" ? accountRegions(user) : [];
		const place =
			scope === "district" ? user.district : regions.length ? `${regions[0]} region` : districts[0];
		const moreRegions = Math.max(regions.length - 1, 0);
		const moreDistricts = regions.length ? districts.length : districts.length - 1;
		const whole = [regionsPhrase(regions), districts.join(", ")].filter(Boolean).join(" + ");
		return (
			<span
				className="inline-flex items-center gap-1 whitespace-nowrap text-xs"
				title={moreRegions + moreDistricts > 0 ? whole : undefined}
			>
				<MapPin aria-hidden className="h-3 w-3 text-uganda-red" />
				{place}
				{/* The badges abbreviate; the title is hover-only, so screen
				    readers get the whole area here. */}
				{moreRegions + moreDistricts > 0 && <span className="sr-only">: {whole}</span>}
				{moreRegions > 0 && (
					<Badge aria-hidden variant="secondary" className="rounded-sm px-1 text-[10px] font-normal">
						+{moreRegions} {moreRegions === 1 ? "region" : "regions"}
					</Badge>
				)}
				{moreDistricts > 0 && (
					<Badge aria-hidden variant="secondary" className="rounded-sm px-1 text-[10px] font-normal">
						+{moreDistricts} {moreDistricts === 1 ? "district" : "districts"}
					</Badge>
				)}
			</span>
		);
	}
	return <span className="whitespace-nowrap text-xs text-muted-foreground">All of Uganda</span>;
}

export function StatusBadge({ active }: { active: boolean }) {
	return active ? (
		<Badge variant="outline" className="border-success/30 bg-success/10 text-success">
			Active
		</Badge>
	) : (
		<Badge variant="outline" className="border-border bg-muted text-muted-foreground">
			Inactive
		</Badge>
	);
}

/**
 * An account's MoH sign-in link: "Linked" (and whether its Keycloak roles are
 * current), or "Not linked".
 */
export function SsoBadge({ sso }: { sso?: SsoLink }) {
	if (!sso?.linked) {
		return <span className="whitespace-nowrap text-xs text-muted-foreground">Not linked</span>;
	}
	const since = sso.linkedAt ? `Linked ${formatDateTime(sso.linkedAt)}` : "Linked";
	if (sso.syncStatus === "failed") {
		return (
			<Badge
				variant="outline"
				className="gap-1 whitespace-nowrap border-warning/40 bg-warning/10 text-warning"
				title={`${since}. Its roles could not be pushed to Keycloak: ${sso.syncError || "unknown error"}`}
			>
				<TriangleAlert aria-hidden className="h-3 w-3" />
				Linked · sync failed
			</Badge>
		);
	}
	if (sso.syncStatus === "pending") {
		return (
			<Badge variant="outline" className="gap-1 whitespace-nowrap" title={`${since}. Pushing its roles to Keycloak…`}>
				<Loader2 aria-hidden className="h-3 w-3 animate-spin motion-reduce:animate-none" />
				Linked · syncing
			</Badge>
		);
	}
	return (
		<Badge
			variant="outline"
			className="gap-1 whitespace-nowrap border-success/30 bg-success/10 text-success"
			title={sso.syncedAt ? `${since}. Roles last pushed to Keycloak ${formatDateTime(sso.syncedAt)}.` : since}
		>
			<Link2 aria-hidden className="h-3 w-3" />
			Linked
		</Badge>
	);
}

/** The server's (or the form's) message for one field. */
export function FieldError({ message }: { message?: string }) {
	if (!message) return null;
	return <p className="text-xs text-destructive">{message}</p>;
}
