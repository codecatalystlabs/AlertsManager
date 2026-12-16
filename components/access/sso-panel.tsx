"use client";

import { useId } from "react";
import { useSsoManagement, useSsoLink } from "@/hooks/access/use-sso-management";
import {
	CheckCircle2,
	FileOutput,
	Link2,
	Loader2,
	RefreshCw,
	Search,
	TriangleAlert,
	UserRoundX,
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
import { StatCard } from "@/components/ui/stat-card";
import { accountRegions } from "@/lib/access";
import type { ManagedUser } from "@/lib/access-api";
import type { User } from "@/lib/auth";
import { formatDateTime, formatTimeAgo } from "@/lib/format-date";
import {
	EMAIL_PROBLEM,
	PENDING_REASON,
	type PendingLink,
	type SsoStatus,
	type SyncRun,
} from "@/lib/sso";
import { cn } from "@/lib/utils";
import type { UsersFilter } from "@/components/access/users-panel";

const COUNT = new Intl.NumberFormat("en-UG");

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
	const {
		canManage, showGlobalSync, status, pending, issues, error, exporting, linking, setLinking, dismissing,
		showAllIssues, setShowAllIssues, reload, busy, syncNow, exportCsv, dismiss, handleLinked,
	} = useSsoManagement(actor);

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
					isLoading={!counts}
					onClick={() => onShowUsers({ sso: "linked" })}
					hint="Accounts opened by a MoH sign-in. Click to list them."
				/>
				<StatCard
					title="Not linked"
					value={counts ? COUNT.format(counts.notLinked) : "—"}
					subText="Active, with a role"
					isLoading={!counts}
					onClick={() => onShowUsers({ sso: "unlinked", status: "active" })}
					hint="Active accounts with a role that no MoH account opens yet."
				/>
				<StatCard
					title="Waiting to link"
					value={pending ? COUNT.format(pending.length) : "—"}
					isLoading={!pending}
					onClick={() => scrollTo("sso-pending")}
					hint="MoH accounts that signed in but match no account here."
				/>
				<StatCard
					title="Sync failed"
					value={counts ? COUNT.format(counts.syncFailed) : "—"}
					isLoading={!counts}
					onClick={() => onShowUsers({ sso: "failed" })}
					hint="Linked accounts whose roles could not be pushed to Keycloak."
				/>
				<StatCard
					title="Email problems"
					value={issues ? COUNT.format(issues.length) : "—"}
					isLoading={!issues}
					onClick={() => scrollTo("sso-emails")}
					hint="Active accounts whose email is missing, invalid, shared or cut off."
				/>
			</div>

			<Section
				id="sso-pending"
				title="Waiting to be linked"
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
					onLinked={handleLinked}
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
										? "Administrator password fallback: on."
										: "Password fallback: off."
									: status.configured
										? "MoH sign-in configured, but off."
										: "MoH sign-in not configured."}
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
								<dd className="font-medium">Off</dd>
							) : busy ? (
								<dd className="flex items-center gap-1.5 font-medium">
									<Loader2 aria-hidden className="h-3.5 w-3.5 animate-spin text-primary motion-reduce:animate-none" />
									Syncing…
								</dd>
							) : !last ? (
								<>
									<dd className="font-medium">On</dd>
									<dd className="text-xs text-muted-foreground">Awaiting first sync.</dd>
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
							variant="export"
							size="sm"
							onClick={onExport}
							disabled={exporting}
							aria-busy={exporting || undefined}
							title="CSV of active accounts with a role and no MoH link, for the MoH platform team to create MoH accounts from."
						>
							{exporting ? <Loader2 aria-hidden className="animate-spin" /> : <FileOutput aria-hidden />}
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
	children,
}: {
	id: string;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<Card id={id} className="scroll-mt-20">
			<CardContent className="space-y-2 p-3">
				<h2 className="text-sm font-semibold text-foreground">{title}</h2>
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
	const { search, setSearch, results, selected, setSelected, saving, error, chosen, submit } = useSsoLink(pending, onLinked);
	const mohName = fullName(pending.firstName, pending.lastName) || pending.username || pending.email;

	return (
		<Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
			<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-xl">
				<DialogHeader>
					<DialogTitle>Link a MoH account</DialogTitle>
					<DialogDescription className="text-pretty">
						Linking grants this account’s role and area.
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
