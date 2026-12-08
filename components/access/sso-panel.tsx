"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import {
	CheckCircle2,
	Download,
	Link2,
	Loader2,
	MailWarning,
	RefreshCw,
	Search,
	TriangleAlert,
	UserCheck,
	UserRoundX,
	Users,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { FormFooter } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard, accentInk } from "@/components/ui/stat-card";
import { useToast } from "@/hooks/use-toast";
import { accountRegions, can, PERM } from "@/lib/access";
import { fetchUsers, type ManagedUser } from "@/lib/access-api";
import type { User } from "@/lib/auth";
import { formatDateTime, formatTimeAgo } from "@/lib/format-date";
import {
	EMAIL_PROBLEM,
	PENDING_REASON,
	dismissPending,
	downloadSsoExport,
	fetchEmailIssues,
	fetchPendingLinks,
	fetchSsoStatus,
	linkPending,
	syncSsoNow,
	type EmailIssue,
	type PendingLink,
	type SsoStatus,
	type SyncRun,
} from "@/lib/sso";
import { cn } from "@/lib/utils";
import type { UsersFilter } from "@/components/access/users-panel";

const COUNT = new Intl.NumberFormat("en-UG");

function errorText(err: unknown, fallback: string): string {
	return err instanceof Error && err.message ? err.message : fallback;
}

function fullName(first?: string, last?: string): string {
	return [first, last].filter(Boolean).join(" ").trim();
}

/** "10 roles checked · 371 accounts synced · 1 assignment taken back". */
function runSummary(run: SyncRun): string {
	const parts: string[] = [];
	const roleChanges = run.rolesCreated + run.rolesUpdated + run.rolesDeleted;
	if (roleChanges) parts.push(`${roleChanges} role ${roleChanges === 1 ? "change" : "changes"}`);
	parts.push(`${COUNT.format(run.usersSynced)} ${run.usersSynced === 1 ? "account" : "accounts"} synced`);
	if (run.usersFailed) parts.push(`${COUNT.format(run.usersFailed)} failed`);
	if (run.driftRemoved)
		parts.push(`${run.driftRemoved} ${run.driftRemoved === 1 ? "assignment" : "assignments"} made outside this system taken back`);
	return parts.join(" · ");
}

interface SsoPanelProps {
	actor: User | null;
	/** Opens the Users tab with these filters. */
	onShowUsers: (patch: Partial<UsersFilter>) => void;
}

/**
 * Users & Access → MoH sign-in. How people sign in, whether this system's
 * roles are mirrored to the MoH Keycloak, the MoH accounts waiting to be
 * linked to an account here, and the emails that will stop accounts linking on
 * their own. Everything here is also enforced by the server.
 */
export function SsoPanel({ actor, onShowUsers }: SsoPanelProps) {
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

	const scrollTo = (id: string) =>
		document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

	if (error) {
		return (
			<div className="flex items-center justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
				<span>{error}</span>
				<Button variant="outline" size="sm" className="h-7" onClick={reload}>
					Try again
				</Button>
			</div>
		);
	}

	const counts = status?.counts;
	const shownIssues = showAllIssues ? issues : issues?.slice(0, 25);

	return (
		<div className="space-y-2.5">
			<StatusCard
				status={status}
				canManage={canManage}
				showGlobalSync={showGlobalSync}
				busy={busy}
				exporting={exporting}
				onSync={syncNow}
				onExport={exportCsv}
			/>

			<div className="grid grid-cols-2 gap-2 md:grid-cols-5">
				<StatCard
					title="Linked"
					value={counts ? COUNT.format(counts.linked) : "—"}
					icon={UserCheck}
					ink={accentInk("success")}
					isLoading={!counts}
					onClick={() => onShowUsers({ sso: "linked" })}
					hint="Accounts opened by a MoH sign-in. Click to list them."
				/>
				<StatCard
					title="Not linked"
					value={counts ? COUNT.format(counts.notLinked) : "—"}
					subText="Active, with a role"
					icon={Users}
					ink={accentInk("muted")}
					isLoading={!counts}
					onClick={() => onShowUsers({ sso: "unlinked", status: "active" })}
					hint="Active accounts with a role that no MoH account opens yet."
				/>
				<StatCard
					title="Waiting to link"
					value={pending ? COUNT.format(pending.length) : "—"}
					subText="Signed in, no match"
					icon={Link2}
					ink={accentInk(pending?.length ? "warning" : "muted")}
					isLoading={!pending}
					onClick={() => scrollTo("sso-pending")}
					hint="MoH accounts that signed in but match no account here."
				/>
				<StatCard
					title="Sync failed"
					value={counts ? COUNT.format(counts.syncFailed) : "—"}
					icon={TriangleAlert}
					ink={accentInk(counts?.syncFailed ? "destructive" : "muted")}
					isLoading={!counts}
					onClick={() => onShowUsers({ sso: "failed" })}
					hint="Linked accounts whose roles could not be pushed to Keycloak."
				/>
				<StatCard
					title="Email problems"
					value={issues ? COUNT.format(issues.length) : "—"}
					subText="Won't link on their own"
					icon={MailWarning}
					ink={accentInk(issues?.length ? "warning" : "muted")}
					isLoading={!issues}
					onClick={() => scrollTo("sso-emails")}
					hint="Active accounts whose email is missing, invalid, shared or cut off."
				/>
			</div>

			<Section
				id="sso-pending"
				title="Waiting to be linked"
				description="These MoH accounts signed in, but no single active account here has their verified email. Link each to the right person's account, or dismiss it. Entries nobody acts on go after 30 days."
			>
				{!pending ? (
					<ListSkeleton />
				) : pending.length === 0 ? (
					<Empty icon={CheckCircle2}>Nobody is waiting. MoH accounts that sign in without a matching account appear here.</Empty>
				) : (
					<ul className="divide-y divide-border">
						{pending.map((p) => (
							<li key={p.id} className="grid gap-x-4 gap-y-1.5 py-2.5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto] sm:items-center">
								<div className="min-w-0">
									<p id={`sso-pending-${p.id}`} className="truncate text-sm font-medium">
										<bdi>{fullName(p.firstName, p.lastName) || p.username || "MoH account"}</bdi>
									</p>
									<p className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
										{p.username && <span className="truncate">{p.username}</span>}
										{p.email && (
											<>
												<span aria-hidden>·</span>
												<span className="break-all">{p.email}</span>
												{!p.emailVerified && (
													<Badge variant="outline" className="h-4 rounded-sm px-1 text-[10px] font-normal text-warning">
														not verified
													</Badge>
												)}
											</>
										)}
									</p>
								</div>
								<div className="min-w-0 text-xs">
									<p className="text-foreground">{PENDING_REASON[p.reason] ?? p.reason}</p>
									<p className="text-muted-foreground" title={formatDateTime(p.lastSeenAt)}>
										Last tried {formatTimeAgo(p.lastSeenAt)}
										{p.attempts > 1 && ` · ${p.attempts} attempts`}
									</p>
								</div>
								{canManage && (
									<div className="flex gap-1.5 sm:justify-end">
										<Button
											size="xs"
											variant="outline"
											className="gap-1"
											onClick={() => setLinking(p)}
											aria-describedby={`sso-pending-${p.id}`}
										>
											<Link2 aria-hidden />
											Link to an account
										</Button>
										<Button
											size="xs"
											variant="ghost"
											onClick={() => void dismiss(p)}
											disabled={dismissing === p.id}
											aria-label={`Dismiss ${p.username || p.email}`}
										>
											{dismissing === p.id ? <Loader2 aria-hidden className="animate-spin" /> : "Dismiss"}
										</Button>
									</div>
								)}
							</li>
						))}
					</ul>
				)}
			</Section>

			<Section
				id="sso-emails"
				title="Email problems"
				description="A MoH sign-in links on its own only when exactly one active account has its verified email. Fix these before switching sign-in to MoH accounts, or link these people by hand."
			>
				{!issues ? (
					<ListSkeleton />
				) : issues.length === 0 ? (
					<Empty icon={CheckCircle2}>Every active account has its own valid email.</Empty>
				) : (
					<>
						<ul className="divide-y divide-border">
							{shownIssues?.map((i) => (
								<li key={i.userId} className="grid gap-x-4 gap-y-1 py-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_auto] sm:items-center">
									<div className="min-w-0">
										<p id={`sso-issue-${i.userId}`} className="truncate text-sm font-medium">
											<bdi>{i.name || i.username}</bdi>
										</p>
										<p className="truncate text-xs text-muted-foreground">
											@{i.username}
											{i.linked && " · linked"}
										</p>
									</div>
									<div className="min-w-0 space-y-1">
										<p className="break-all text-xs text-foreground">{i.email || "—"}</p>
										<div className="flex flex-wrap gap-1">
											{i.problems.map((pr) => (
												<Badge
													key={pr}
													variant="outline"
													className="rounded-sm border-warning/40 bg-warning/10 px-1.5 text-[10px] font-normal text-warning"
												>
													{EMAIL_PROBLEM[pr] ?? pr}
												</Badge>
											))}
										</div>
										{i.sharedWith && i.sharedWith.length > 0 && (
											<p className="text-[11px] text-muted-foreground">Same email as {i.sharedWith.map((u) => `@${u}`).join(", ")}</p>
										)}
									</div>
									<Button
										size="xs"
										variant="ghost"
										className="justify-self-start sm:justify-self-end"
										onClick={() => onShowUsers({ search: i.username })}
										aria-describedby={`sso-issue-${i.userId}`}
									>
										Open in Users
									</Button>
								</li>
							))}
						</ul>
						{issues.length > 25 && (
							<Button variant="ghost" size="sm" className="mt-1 h-7" onClick={() => setShowAllIssues((v) => !v)}>
								{showAllIssues ? "Show fewer" : `Show all ${COUNT.format(issues.length)}`}
							</Button>
						)}
					</>
				)}
			</Section>

			{linking && (
				<LinkDialog
					pending={linking}
					onClose={() => setLinking(null)}
					onLinked={(u) => {
						setPending((list) => list?.filter((x) => x.id !== linking.id) ?? null);
						toast({
							title: `Linked to ${u.username}`,
							description: "Their MoH sign-in now opens this account.",
						});
						setLinking(null);
						reload();
					}}
				/>
			)}
		</div>
	);
}

// ── Status ──────────────────────────────────────────────────────────────────

function StatusCard({
	status,
	canManage,
	showGlobalSync,
	busy,
	exporting,
	onSync,
	onExport,
}: {
	status: SsoStatus | null;
	canManage: boolean;
	showGlobalSync: boolean;
	busy: boolean;
	exporting: boolean;
	onSync: () => void;
	onExport: () => void;
}) {
	const last = status?.lastFullSync ?? status?.lastSync ?? null;
	return (
		<Card>
			<CardContent className="flex flex-col gap-3 p-3 lg:flex-row lg:items-start lg:justify-between">
				{!status ? (
					<div className="grid flex-1 gap-2 sm:grid-cols-3">
						<Skeleton className="h-10" />
						<Skeleton className="h-10" />
						<Skeleton className="h-10" />
					</div>
				) : (
					<dl className="grid flex-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-3">
						<div className="min-w-0">
							<dt className="text-xs text-muted-foreground">Sign-in</dt>
							<dd className="font-medium">
								{status.provider === "keycloak" ? "MoH account (Keycloak)" : "Username and password"}
							</dd>
							<dd className="text-xs text-muted-foreground">
								{status.provider === "keycloak"
									? status.localFallback
										? "Emergency password sign-in is on for administrators."
										: "Emergency password sign-in is off."
									: status.configured
										? "MoH sign-in is set up but not switched on (AUTH_PROVIDER)."
										: "MoH sign-in is not set up on the server."}
							</dd>
						</div>
						<div className="min-w-0">
							<dt className="text-xs text-muted-foreground">Keycloak</dt>
							{status.configured ? (
								<>
									<dd className="truncate font-medium" title={status.issuer}>
										Realm {status.realm} · client {status.clientId}
									</dd>
									<dd className="truncate text-xs text-muted-foreground" title={status.issuer}>
										{status.issuer}
									</dd>
								</>
							) : (
								<dd className="text-muted-foreground">Not configured</dd>
							)}
						</div>
						{showGlobalSync && <div className="min-w-0" aria-live="polite">
							<dt className="text-xs text-muted-foreground">Role sync</dt>
							{!status.syncEnabled ? (
								<>
									<dd className="font-medium">Off</dd>
									<dd className="text-xs text-muted-foreground">Roles stay in this system only (KEYCLOAK_SYNC_ENABLED).</dd>
								</>
							) : busy ? (
								<dd className="flex items-center gap-1.5 font-medium">
									<Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin text-primary motion-reduce:animate-none" />
									Syncing…
								</dd>
							) : !last ? (
								<>
									<dd className="font-medium">On</dd>
									<dd className="text-xs text-muted-foreground">First pass runs shortly after the server starts.</dd>
								</>
							) : last.ok ? (
								<>
									<dd className="flex items-center gap-1.5 font-medium">
										<CheckCircle2 aria-hidden className="h-3.5 w-3.5 text-success" />
										Up to date
										{last.finishedAt && (
											<span className="font-normal text-muted-foreground" title={formatDateTime(last.finishedAt)}>
												· {formatTimeAgo(last.finishedAt)}
											</span>
										)}
									</dd>
									<dd className="text-xs text-muted-foreground">{runSummary(last)}</dd>
								</>
							) : (
								<>
									<dd className="flex items-center gap-1.5 font-medium text-destructive">
										<TriangleAlert aria-hidden className="h-3.5 w-3.5" />
										Last sync failed
									</dd>
									<dd className="break-words text-xs text-muted-foreground">{last.error}</dd>
								</>
							)}
						</div>}
					</dl>
				)}
				{canManage && (
					<div className="flex shrink-0 flex-wrap gap-2">
						{showGlobalSync && status?.syncEnabled && (
							<Button variant="outline" size="sm" className="h-8 gap-1.5" onClick={onSync} disabled={busy}>
								<RefreshCw aria-hidden className={cn("h-3.5 w-3.5", busy && "animate-spin motion-reduce:animate-none")} />
								{busy ? "Syncing…" : "Sync now"}
							</Button>
						)}
						<Button
							variant="outline"
							size="sm"
							className="h-8 gap-1.5"
							onClick={onExport}
							disabled={exporting}
							title="CSV of active accounts with a role and no MoH link, for the MoH platform team to create MoH accounts from."
						>
							{exporting ? <Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin" /> : <Download aria-hidden className="h-3.5 w-3.5" />}
							Export for MoH SSO
						</Button>
					</div>
				)}
			</CardContent>
		</Card>
	);
}

// ── Layout bits ─────────────────────────────────────────────────────────────

function Section({
	id,
	title,
	description,
	children,
}: {
	id: string;
	title: string;
	description: string;
	children: React.ReactNode;
}) {
	return (
		<Card id={id} className="scroll-mt-20">
			<CardContent className="space-y-2 p-3">
				<div className="space-y-0.5">
					<h2 className="text-sm font-semibold text-foreground">{title}</h2>
					<p className="max-w-[75ch] text-pretty text-xs leading-relaxed text-muted-foreground">{description}</p>
				</div>
				{children}
			</CardContent>
		</Card>
	);
}

function Empty({ icon: Icon, children }: { icon: typeof CheckCircle2; children: React.ReactNode }) {
	return (
		<p className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-3 text-sm text-muted-foreground">
			<Icon aria-hidden className="h-4 w-4 shrink-0 text-success" />
			{children}
		</p>
	);
}

function ListSkeleton() {
	return (
		<div className="space-y-2 py-1" role="status" aria-busy="true">
			<span className="sr-only">Loading…</span>
			<Skeleton className="h-9" />
			<Skeleton className="h-9" />
			<Skeleton className="h-9" />
		</div>
	);
}

// ── Link a MoH account to an account here ───────────────────────────────────

function LinkDialog({
	pending,
	onClose,
	onLinked,
}: {
	pending: PendingLink;
	onClose: () => void;
	onLinked: (user: ManagedUser) => void;
}) {
	const uid = useId();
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
	const mohName = fullName(pending.firstName, pending.lastName) || pending.username || pending.email;

	const submit = async (e: React.FormEvent) => {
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

	return (
		<Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
			<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>Link a MoH account</DialogTitle>
					<DialogDescription className="text-pretty">
						Choose whose account this MoH sign-in should open. They get that account&apos;s role and area.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={submit} className="contents" noValidate>
					<DialogBody className="space-y-4 py-2">
						<div className="rounded-md border bg-muted/40 px-3 py-2">
							<p className="text-xs text-muted-foreground">MoH account</p>
							<p className="text-sm font-medium">
								<bdi>{mohName}</bdi>
							</p>
							<p className="break-all text-xs text-muted-foreground">
								{[pending.username, pending.email].filter(Boolean).join(" · ")}
								{pending.email && !pending.emailVerified && " (email not verified)"}
							</p>
						</div>

						<div className="space-y-2">
							<label htmlFor={`${uid}-search`} className="text-sm font-medium">
								Account here
							</label>
							<div className="relative">
								<Search aria-hidden className="absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
								<Input
									id={`${uid}-search`}
									value={search}
									onChange={(e) => setSearch(e.target.value)}
									name="account-search"
									placeholder="Search name, username or email…"
									className="h-9 pl-7"
									autoComplete="off"
									spellCheck={false}
									aria-describedby={`${uid}-search-hint`}
								/>
							</div>
							<p id={`${uid}-search-hint`} className="text-xs text-muted-foreground">
								Active accounts not linked to a MoH account yet.
							</p>
							{!results ? (
								<ListSkeleton />
							) : results.length === 0 ? (
								<p className="flex items-center gap-2 rounded-md bg-muted/50 px-3 py-3 text-sm text-muted-foreground">
									<UserRoundX aria-hidden className="h-4 w-4 shrink-0" />
									No unlinked active account matches. Try another name.
								</p>
							) : (
								<div role="radiogroup" aria-label="Account here" className="max-h-64 space-y-1 overflow-y-auto">
									{results.map((u) => {
										const name = fullName(u.firstName, u.lastName) || u.username;
										const on = selected === u.id;
										const suggested = pending.suggestedUserIds.includes(u.id);
										return (
											<label
												key={u.id}
												className={cn(
													"flex cursor-pointer items-start gap-2.5 rounded-md border px-2.5 py-2 transition-colors hover:bg-muted/60",
													on ? "border-primary bg-primary/5" : "border-transparent"
												)}
											>
												<input
													type="radio"
													name={`${uid}-account`}
													className="mt-1 accent-[hsl(var(--primary))]"
													checked={on}
													onChange={() => setSelected(u.id)}
												/>
												<span className="min-w-0 flex-1">
													<span className="flex flex-wrap items-center gap-1.5 text-sm font-medium">
														<bdi className="truncate">{name}</bdi>
														{suggested && (
															<Badge variant="outline" className="h-4 rounded-sm px-1 text-[10px] font-normal">
																Suggested
															</Badge>
														)}
													</span>
													<span className="block break-all text-xs text-muted-foreground">
														@{u.username} · {u.email || "no email"} · {u.role?.name ?? "No role"}
														{u.district ? ` · ${u.district}` : accountRegions(u).length ? ` · ${accountRegions(u).join(", ")}` : ""}
													</span>
												</span>
											</label>
										);
									})}
								</div>
							)}
						</div>
					</DialogBody>
					<FormFooter
						status={
							error ? (
								<span role="alert" className="font-medium text-destructive">
									{error}
								</span>
							) : chosen ? (
								`From now on, ${mohName}'s MoH sign-in opens @${chosen.username}.`
							) : (
								"Choose an account first."
							)
						}
					>
						<Button type="button" variant="outline" onClick={onClose} disabled={saving}>
							Cancel
						</Button>
						<Button type="submit" disabled={saving}>
							{saving && <Loader2 aria-hidden className="animate-spin" />}
							Link accounts
						</Button>
					</FormFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
