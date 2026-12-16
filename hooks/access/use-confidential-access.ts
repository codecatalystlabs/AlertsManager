"use client";

import { useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import hotToast from "react-hot-toast";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useInvalidateAlerts } from "@/hooks/use-invalidate-alerts";
import { altCode } from "@/lib/alt-code";
import { fetchConfidentialAccess, fetchConfidentialColleagues, saveConfidentialAccess } from "@/lib/confidential-api";
import { type ConfidentialAccess, type ConfidentialViewer, everyoneInDistrictLabel, viewerSentence } from "@/lib/confidential";

/** Who may open signal `alertId`; null key while `enabled` is false. */
export function useConfidentialAccess(alertId: number | null | undefined, enabled: boolean) {
	return useSWR<ConfidentialAccess>(
		enabled && alertId ? ["confidential-access", alertId] : null,
		([, id]: [string, number]) => fetchConfidentialAccess(id),
		{ revalidateOnFocus: false }
	);
}

/** The accounts a signal can be limited to: the caller's own district's. */
export function useConfidentialColleagues(enabled: boolean) {
	return useSWR<ConfidentialViewer[]>(
		enabled ? "confidential-colleagues" : null,
		fetchConfidentialColleagues,
		{ revalidateOnFocus: false }
	);
}

interface ConfidentialEditorOptions {
	alertId: number;
	district?: string | null;
	access: ConfidentialAccess;
	onDone?: (updated: ConfidentialAccess) => void;
}

/** Viewer selection, self-access preservation and save invalidation. */
export function useConfidentialAccessEditor({ alertId, district, access, onDone }: ConfidentialEditorOptions) {
	const user = useCurrentUser();
	const selfId = user?.id ?? null;
	const { mutate } = useSWRConfig();
	const invalidateAlerts = useInvalidateAlerts();
	const [peopleOnly, setPeopleOnly] = useState(access.peopleOnly);
	const [selected, setSelected] = useState<Set<number>>(() => new Set(access.viewers.map((v) => v.id)));
	const [saving, setSaving] = useState(false);

	const before = useMemo(() => new Set(access.viewers.map((v) => v.id)), [access.viewers]);
	const after = useMemo(() => {
		if (!peopleOnly) return new Set<number>();
		const s = new Set(selected);
		if (selfId != null) s.add(selfId);
		return s;
	}, [peopleOnly, selected, selfId]);
	const changed =
		peopleOnly !== access.peopleOnly ||
		(peopleOnly && (after.size !== before.size || [...after].some((id) => !before.has(id))));
	// Narrowing — limiting it for the first time, or taking someone off —
	// cancels open verification links (the API does it; say so first).
	const narrowing =
		peopleOnly && (!access.peopleOnly || [...before].some((id) => !after.has(id)));
	const inactiveMembers = access.viewers.filter((v) => !v.eligible);

	const save = async () => {
		setSaving(true);
		try {
			const updated = await saveConfidentialAccess(alertId, peopleOnly, [...after]);
			void mutate(["confidential-access", alertId], updated, { revalidate: false });
			void invalidateAlerts();
			hotToast.success(
				updated.peopleOnly
					? `${altCode(alertId)}: only ${viewerSentence(updated.viewers.map((v) => v.name))} can open it now.`
					: `${altCode(alertId)}: ${everyoneInDistrictLabel(district).replace(/^All /, "all ")} can open it.`
			);
			onDone?.(updated);
		} catch (e) {
			hotToast.error(e instanceof Error ? e.message : "Could not change who can see this signal");
		} finally {
			setSaving(false);
		}
	};

	return { peopleOnly, setPeopleOnly, selected, setSelected, saving, changed, narrowing, inactiveMembers, save };
}
