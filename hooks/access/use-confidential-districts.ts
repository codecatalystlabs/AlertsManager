"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchConfidentialDistricts, type ConfidentialDistrict } from "@/lib/access-api";

/** Permission-gated district lists are never persisted in browser storage. */
export function useConfidentialDistricts(allowed: boolean) {
	const [list, setList] = useState<ConfidentialDistrict[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [version, setVersion] = useState(0);
	const reload = useCallback(() => setVersion((v) => v + 1), []);

	useEffect(() => {
		if (!allowed) return;
		let cancelled = false;
		setLoading(true);
		fetchConfidentialDistricts()
			.then((d) => {
				if (cancelled) return;
				setList(d);
				setError(null);
			})
			.catch((err) => {
				if (!cancelled) setError(err instanceof Error && err.message ? err.message : "Could not load the confidential districts.");
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [allowed, version]);

	return { list, loading, error, reload };
}
