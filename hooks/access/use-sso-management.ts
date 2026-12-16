"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useToast } from "@/hooks/use-toast";
import { can, PERM } from "@/lib/access";
import { fetchUsers, type ManagedUser } from "@/lib/access-api";
import type { User } from "@/lib/auth";
import { dismissPending, downloadSsoExport, fetchEmailIssues, fetchPendingLinks, fetchSsoStatus, linkPending, syncSsoNow, type EmailIssue, type PendingLink, type SsoStatus } from "@/lib/sso";

function errorText(err: unknown, fallback: string): string {
	return err instanceof Error && err.message ? err.message : fallback;
}

/** SSO status loading, sync polling and pending-link operations. */
export function useSsoManagement(actor: User | null) {
	const { toast } = useToast();
	const canManage = can(actor, PERM.usersManage);
	const showGlobalSync = actor?.isSuperAdmin === true || actor?.scope === "national";
	const [status, setStatus] = useState<SsoStatus | null>(null);
	const [pending, setPending] = useState<PendingLink[] | null>(null);
	const [issues, setIssues] = useState<EmailIssue[] | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [version, setVersion] = useState(0);
	const [exporting, setExporting] = useState(false);
	const [requested, setRequested] = useState(false);
	const [linking, setLinking] = useState<PendingLink | null>(null);
	const [dismissing, setDismissing] = useState<number | null>(null);
	const [showAllIssues, setShowAllIssues] = useState(false);

	const reload = useCallback(() => setVersion((v) => v + 1), []);

	useEffect(() => {
		let live = true;
		Promise.all([fetchSsoStatus(), fetchPendingLinks(), fetchEmailIssues()])
			.then(([s, p, i]) => {
				if (!live) return;
				setStatus(s);
				setPending(p);
				setIssues(i);
				setError(null);
			})
			.catch((err) => live && setError(errorText(err, "Could not load the MoH sign-in status.")));
		return () => {
			live = false;
		};
	}, [version]);

	// While a sync pass runs (or was just asked for), check back until it ends.
	const busy = Boolean(status?.syncRunning) || requested;
	useEffect(() => {
		if (!busy) return;
		const t = setInterval(() => {
			fetchSsoStatus()
				.then((s) => {
					setStatus(s);
					if (!s.syncRunning && s.lastFullSync?.finishedAt) setRequested(false);
				})
				.catch(() => setRequested(false));
		}, 2500);
		return () => clearInterval(t);
	}, [busy]);

	const syncNow = async () => {
		setRequested(true);
		try {
			await syncSsoNow();
			toast({ title: "Sync started", description: "Roles and assignments are being pushed to Keycloak." });
		} catch (err) {
			setRequested(false);
			toast({ title: "Could not start the sync", description: errorText(err, ""), variant: "destructive" });
		}
	};

	const exportCsv = async () => {
		setExporting(true);
		try {
			await downloadSsoExport();
		} catch (err) {
			toast({ title: "Export failed", description: errorText(err, ""), variant: "destructive" });
		} finally {
			setExporting(false);
		}
	};

	const dismiss = async (p: PendingLink) => {
		setDismissing(p.id);
		try {
			await dismissPending(p.id);
			setPending((list) => list?.filter((x) => x.id !== p.id) ?? null);
			toast({ title: "Dismissed", description: "If they sign in again, they come back to this list." });
		} catch (err) {
			toast({ title: "Could not dismiss", description: errorText(err, ""), variant: "destructive" });
		} finally {
			setDismissing(null);
		}
	};

	const handleLinked = (u: ManagedUser) => {
		if (!linking) return;
		setPending((list) => list?.filter((x) => x.id !== linking.id) ?? null);
		toast({ title: `Linked to ${u.username}`, description: "Their MoH sign-in now opens this account." });
		setLinking(null);
		reload();
	};

	return {
		canManage, showGlobalSync, status, pending, issues, error, exporting, linking, setLinking, dismissing,
		showAllIssues, setShowAllIssues, reload, busy, syncNow, exportCsv, dismiss, handleLinked,
	};
}

/** Search for and link one account to a pending MoH sign-in. */
export function useSsoLink(pending: PendingLink, onLinked: (user: ManagedUser) => void) {
	const initialSearch = pending.email || pending.username;
	const [search, setSearch] = useState(initialSearch);
	const [results, setResults] = useState<ManagedUser[] | null>(null);
	const [selected, setSelected] = useState<number | null>(pending.suggestedUserIds[0] ?? null);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let live = true;
		const t = setTimeout(() => {
			fetchUsers({ search: search.trim(), status: "active", sso: "unlinked", limit: 8 })
				.then((page) => live && setResults(page.users))
				.catch((err) => live && setError(errorText(err, "Could not search accounts.")));
		}, search === initialSearch ? 0 : 300);
		return () => {
			live = false;
			clearTimeout(t);
		};
	}, [search, initialSearch]);

	const chosen = useMemo(() => results?.find((u) => u.id === selected) ?? null, [results, selected]);

	const submit = async (e: FormEvent) => {
		e.preventDefault();
		if (!selected) {
			setError("Choose the account to link.");
			return;
		}
		setSaving(true);
		setError(null);
		try {
			onLinked(await linkPending(pending.id, selected));
		} catch (err) {
			setError(errorText(err, "Could not link the accounts."));
		} finally {
			setSaving(false);
		}
	};

	return { search, setSearch, results, selected, setSelected, saving, error, chosen, submit };
}
