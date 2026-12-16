"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { can, canManageConfidentialDistricts, PERM } from "@/lib/access";
import { usePermissionCatalogue, useRoles } from "@/hooks/access/use-access-data";
import { NO_USERS_FILTER, type UsersFilter } from "@/hooks/access/use-users-management";

export type AccessTab = "users" | "roles" | "sso" | "districts" | "log";

/** Accessible tabs and the filters passed between role and account screens. */
export function useAccessPage() {
	const actor = useCurrentUser();
	const seesUsers = can(actor, PERM.usersView);
	const seesRoles = seesUsers || can(actor, PERM.rolesManage);
	const seesLog = can(actor, PERM.auditView);
	const seesDistricts = canManageConfidentialDistricts(actor);

	const tabs = useMemo(() => {
		const out: { value: AccessTab; label: string }[] = [];
		if (seesUsers) out.push({ value: "users", label: "Users" });
		if (seesRoles) out.push({ value: "roles", label: "Roles & permissions" });
		// MoH single sign-on: account links, the Keycloak role sync, and the
		// email clean-up that has to happen before switching sign-in over.
		if (seesUsers) out.push({ value: "sso", label: "MoH sign-in" });
		if (seesDistricts) out.push({ value: "districts", label: "Confidential districts" });
		if (seesLog) out.push({ value: "log", label: "Access log" });
		return out;
	}, [seesUsers, seesRoles, seesDistricts, seesLog]);

	const [tab, setTab] = useState<AccessTab | null>(null);
	useEffect(() => {
		if (tabs.length && !tabs.some((t) => t.value === tab)) setTab(tabs[0].value);
	}, [tabs, tab]);

	const roles = useRoles(seesRoles);
	const catalogue = usePermissionCatalogue(seesRoles);
	const [usersFilter, setUsersFilter] = useState<UsersFilter>(NO_USERS_FILTER);

	const showMissingArea = useCallback((roleId: number) => {
		setUsersFilter({ ...NO_USERS_FILTER, roleId, area: "missing" });
		setTab("users");
	}, []);

	const showUsers = useCallback((patch: Partial<UsersFilter>) => {
		setUsersFilter({ ...NO_USERS_FILTER, ...patch });
		setTab("users");
	}, []);

	return { actor, tabs, tab, setTab, roles, catalogue, usersFilter, setUsersFilter, showMissingArea, showUsers };
}
