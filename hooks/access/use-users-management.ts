"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { can, PERM } from "@/lib/access";
import { canGiveRole } from "@/lib/access-admin";
import { fetchUsers, fetchUserStats, setUserActive, type ManagedUser, type Role, type UserQuery, type UserStats, type UsersPage } from "@/lib/access-api";
import type { User } from "@/lib/auth";
import { ssoInUse, useAuthConfig } from "@/lib/sso";

/** The Users tab's filters; owned by the page so the Roles tab can set them. */
export interface UsersFilter {
	search: string;
	createdBy?: number | "unknown";
	roleId: number | "none" | "all";
	status: "all" | "active" | "inactive";
	area: "all" | "missing";
	/** MoH sign-in link (shown once single sign-on is in use). */
	sso: "all" | "linked" | "unlinked" | "failed";
}

export const NO_USERS_FILTER: UsersFilter = { search: "", roleId: "all", status: "all", area: "all", sso: "all" };

const EMPTY_PAGE: UsersPage = { users: [], pagination: { page: 1, limit: 10, total: 0, pages: 1 } };

interface UseUsersManagementOptions {
	actor: User | null;
	roles: Role[];
	filter: UsersFilter;
	onFilterChange: (filter: UsersFilter) => void;
	onAccountsChanged: () => void;
}

/** Account-list loading, filter paging and active-state changes. */
export function useUsersManagement({ actor, roles, filter, onFilterChange, onAccountsChanged }: UseUsersManagementOptions) {
	const { toast } = useToast();
	const canView = can(actor, PERM.usersView);
	const canManage = can(actor, PERM.usersManage);
	const isNational = actor?.isSuperAdmin || actor?.scope === "national";
	const { config: authConfig } = useAuthConfig();
	const showSso = ssoInUse(authConfig);

	// The page number belongs to the filter it was chosen under: a new filter
	// starts again at page 1 without a second fetch.
	const filterKey = JSON.stringify(filter);
	const [paging, setPaging] = useState({ key: filterKey, page: 1 });
	const page = paging.key === filterKey ? paging.page : 1;
	const setPage = useCallback((p: number) => setPaging({ key: filterKey, page: p }), [filterKey]);
	const [pageSize, setPageSize] = useState(10);
	const [data, setData] = useState<UsersPage>(EMPTY_PAGE);
	const [stats, setStats] = useState<UserStats | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [version, setVersion] = useState(0);
	const [searchText, setSearchText] = useState(filter.search);

	const [editing, setEditing] = useState<ManagedUser | null>(null);
	const [formOpen, setFormOpen] = useState(false);
	const [deactivating, setDeactivating] = useState<ManagedUser | null>(null);
	const [busyId, setBusyId] = useState<number | null>(null);

	// Search is debounced; the other filters apply at once.
	useEffect(() => {
		if (searchText === filter.search) return;
		const t = setTimeout(() => onFilterChange({ ...filter, search: searchText }), 350);
		return () => clearTimeout(t);
	}, [searchText, filter, onFilterChange]);
	useEffect(() => setSearchText(filter.search), [filter.search]);

	useEffect(() => {
		if (!canView) return;
		let cancelled = false;
		setLoading(true);
		const query: UserQuery = {
			page,
			limit: pageSize,
			search: filter.search,
			createdBy: filter.createdBy,
			roleId: filter.roleId,
			status: filter.status,
			area: filter.area,
			sso: filter.sso,
		};
		Promise.all([fetchUsers(query), fetchUserStats()])
			.then(([users, s]) => {
				if (cancelled) return;
				setData(users);
				setStats(s);
				setError(null);
			})
			.catch((err) => {
				if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load users");
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [canView, page, pageSize, filter, version]);

	const retry = useCallback(() => setVersion((v) => v + 1), []);

	const refresh = useCallback(() => {
		setVersion((v) => v + 1);
		onAccountsChanged();
	}, [onAccountsChanged]);

	const rolesById = useMemo(() => new Map(roles.map((r) => [r.id, r])), [roles]);

	/** Whether the actor may manage this account at all (the server's rule). */
	const mayManage = useCallback(
		(u: ManagedUser) => {
			if (!canManage) return false;
			if (u.mayManage !== undefined) return u.mayManage;
			const role = u.role ? rolesById.get(u.role.id) : undefined;
			return !role || canGiveRole(actor, role);
		},
		[canManage, rolesById, actor]
	);

	const setActive = useCallback(
		async (u: ManagedUser, active: boolean) => {
			setBusyId(u.id);
			try {
				await setUserActive(u.id, active);
				toast({ title: active ? `${u.username} reactivated` : `${u.username} deactivated` });
				refresh();
			} catch (err) {
				toast({
					title: active ? "Could not reactivate" : "Could not deactivate",
					description: err instanceof Error ? err.message : undefined,
					variant: "destructive",
				});
			} finally {
				setBusyId(null);
				setDeactivating(null);
			}
		},
		[refresh, toast]
	);

	return {
		canView, canManage, isNational, showSso, page, setPage, pageSize, setPageSize, data, stats, loading, error,
		searchText, setSearchText, editing, setEditing, formOpen, setFormOpen, deactivating, setDeactivating,
		busyId, refresh, retry, mayManage, setActive,
	};
}
