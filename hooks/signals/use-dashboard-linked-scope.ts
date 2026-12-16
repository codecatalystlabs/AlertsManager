"use client";

import { useEffect, useRef } from "react";
import { scopeFromSearchParams, scopeKey, type ListScope } from "@/lib/dashboard-scope-link";

/** Apply a linked dashboard scope once, preserving subsequent filter edits. */
export function useDashboardLinkedScope(
	searchParams: { get(name: string): string | null } | null,
	setFilters: (scope: ListScope) => void,
) {
	const appliedScopeRef = useRef("");
	useEffect(() => {
		const scope = scopeFromSearchParams(searchParams);
		const key = scopeKey(scope);
		if (!scope) {
			appliedScopeRef.current = "";
			return;
		}
		if (appliedScopeRef.current === key) return;
		appliedScopeRef.current = key;
		setFilters(scope);
	}, [searchParams, setFilters]);
}
