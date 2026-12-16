"use client";

import { useEffect, useState } from "react";
import { fetchAccessAudit, type AuditPage } from "@/lib/access-api";

export type AccessLogTable = "all" | "users" | "roles";
const PAGE_SIZE = 25;

/** Paged access history; cancels stale responses after a filter change. */
export function useAccessLog(allowed: boolean) {
	const [table, setTable] = useState<AccessLogTable>("all");
	const [page, setPage] = useState(1);
	const [data, setData] = useState<AuditPage | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		if (!allowed) return;
		let cancelled = false;
		setLoading(true);
		fetchAccessAudit({ page, limit: PAGE_SIZE, table })
			.then((d) => {
				if (cancelled) return;
				setData(d);
				setError(null);
			})
			.catch((err) => {
				if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load the access log");
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [allowed, page, table]);

	return { table, setTable, page, setPage, data, loading, error, pages: data?.pagination.pages ?? 1 };
}
