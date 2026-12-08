"use client";

import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { History, Loader2, Lock, LockOpen, Search, TriangleAlert, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FormFooter } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/searchable-select";
import { useToast } from "@/hooks/use-toast";
import { useDistrictOptions } from "@/hooks/use-district-options";
import { canManageConfidentialDistricts } from "@/lib/access";
import {
	AccessApiError,
	type ConfidentialDistrict,
	type DistrictHistoryEntry,
	type DistrictViewer,
	fetchConfidentialDistricts,
	fetchDistrictCandidates,
	fetchDistrictHistory,
	markDistrictConfidential,
	setDistrictViewers,
	unmarkDistrictConfidential,
} from "@/lib/access-api";
import type { User } from "@/lib/auth";
import { viewerSentence } from "@/lib/confidential";
import { formatTableDateTime } from "@/lib/format-date";
import { cn } from "@/lib/utils";

/**
 * The Confidential districts tab (alertsMIS services/confidential_districts.go):
 * the districts whose signals only the people on their list may open, who is
 * on each list, and — for a national account allowed to — marking a district,
 * changing its list and removing the mark. Returns nothing for anyone else.
 *
 * Plain state rather than SWR, as the other Users & Access panels: who may
 * open what has no business outliving the page in browser storage.
 */

const COUNT = new Intl.NumberFormat("en-UG");
const REASON_MAX = 500;

/** The API's services.CanonicalDistrict: " district" only — a City is its own district. */
function canonical(name: string | null | undefined): string {
	return (name ?? "").trim().toLowerCase().replace(/\s+district$/, "").trim();
}

/** "Mbale accounts" for "Mbale District" / "Mbale"; "Mbale City accounts" for the city. */
function accountsOf(district: string): string {
	const base = district.trim().replace(/\s+district$/i, "");
	return `${base || district} accounts`;
}

function errorText(err: unknown, fallback: string): string {
	return err instanceof Error && err.message ? err.message : fallback;
}

// ── The tab ─────────────────────────────────────────────────────────────────

export function ConfidentialDistrictsPanel({ actor }: { actor: User | null }) {
	const allowed = canManageConfidentialDistricts(actor);
	const [list, setList] = useState<ConfidentialDistrict[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [version, setVersion] = useState(0);
	const reload = useCallback(() => setVersion((v) => v + 1), []);

	const [marking, setMarking] = useState(false);
	const [editing, setEditing] = useState<ConfidentialDistrict | null>(null);
	const [unmarking, setUnmarking] = useState<ConfidentialDistrict | null>(null);
	const [history, setHistory] = useState<ConfidentialDistrict | null>(null);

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
				if (!cancelled) setError(errorText(err, "Could not load the confidential districts."));
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [allowed, version]);

	if (!allowed) return null;

	return (
		<Card>
			<CardContent className="space-y-2.5 p-2.5">
				<div className="flex flex-wrap items-start justify-between gap-2">
					<p className="max-w-prose text-sm text-muted-foreground text-pretty">
						Only the people on a confidential district&apos;s list can open its signals. Everyone else
						sees them as locked rows that still count in every total.
					</p>
					<Button size="sm" onClick={() => setMarking(true)} className="shrink-0">
						<Lock aria-hidden />
						Mark a district confidential
					</Button>
				</div>

				{loading ? (
					<div className="space-y-2" aria-busy="true" aria-label="Loading confidential districts">
						<Skeleton className="h-20 w-full" />
						<Skeleton className="h-20 w-full" />
					</div>
				) : error ? (
					<div className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-sm">
						<span className="text-destructive">{error}</span>
						<Button size="sm" variant="outline" onClick={reload}>
							Try again
						</Button>
					</div>
				) : list.length === 0 ? (
					<div className="rounded-md border border-dashed px-4 py-8 text-center">
						<p className="text-sm font-medium">No district is confidential.</p>
						<p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground text-pretty">
							Every signal is open to the accounts whose area covers its district.
						</p>
					</div>
				) : (
					<ul className="divide-y rounded-md border" aria-label="Confidential districts">
						{list.map((cd) => (
							<DistrictRow
								key={cd.id}
								cd={cd}
								onEdit={() => setEditing(cd)}
								onHistory={() => setHistory(cd)}
								onUnmark={() => setUnmarking(cd)}
							/>
						))}
					</ul>
				)}
			</CardContent>

			{marking && (
				<DistrictAccessDialog
					mode="mark"
					actor={actor}
					marked={list}
					onClose={() => setMarking(false)}
					onSaved={reload}
				/>
			)}
			{editing && (
				<DistrictAccessDialog
					mode="edit"
					actor={actor}
					marked={list}
					current={editing}
					onClose={() => setEditing(null)}
					onSaved={reload}
				/>
			)}
			{unmarking && (
				<UnmarkDialog cd={unmarking} onClose={() => setUnmarking(null)} onSaved={reload} />
			)}
			{history && <HistoryDialog cd={history} onClose={() => setHistory(null)} />}
		</Card>
	);
}

// ── One marked district ─────────────────────────────────────────────────────

function DistrictRow({
	cd,
	onEdit,
	onHistory,
	onUnmark,
}: {
	cd: ConfidentialDistrict;
	onEdit: () => void;
	onHistory: () => void;
	onUnmark: () => void;
}) {
	const eligible = cd.viewers.filter((v) => v.eligible);
	const stale = cd.viewers.length - eligible.length;
	return (
		<li className="space-y-1.5 p-3">
			<div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
				<div className="min-w-0 flex-1 basis-60">
					<p className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
						<span className="break-words">{cd.district}</span>
						<span className="text-xs font-normal tabular-nums text-muted-foreground">
							{COUNT.format(cd.signals)} signal{cd.signals === 1 ? "" : "s"}
						</span>
					</p>
					<p className="text-xs text-muted-foreground">
						Confidential since {formatTableDateTime(cd.since, "—")}
						{cd.by ? `, marked by ${cd.by}` : ""}
					</p>
				</div>
				<div className="flex min-w-0 flex-wrap gap-1.5">
					<Button size="sm" variant="outline" className="h-8" onClick={onEdit}>
						<Users aria-hidden />
						Who can open
					</Button>
					<Button size="sm" variant="ghost" className="h-8" onClick={onHistory}>
						<History aria-hidden />
						History
					</Button>
					<Button size="sm" variant="ghost" className="h-8" onClick={onUnmark}>
						<LockOpen aria-hidden />
						Remove the mark
					</Button>
				</div>
			</div>

			{cd.reason && (
				<p className="max-w-prose text-sm text-pretty [overflow-wrap:anywhere]">
					<span className="text-muted-foreground">Reason: </span>
					{cd.reason}
				</p>
			)}

			<p className="text-sm [overflow-wrap:anywhere]">
				<span className="text-muted-foreground">Can open its signals: </span>
				{eligible.length > 0 ? viewerSentence(eligible.map((v) => v.name)) : "nobody"}
			</p>

			{cd.eligibleViewers === 0 && (
				<p className="flex items-start gap-1.5 text-sm font-medium text-destructive" role="status">
					<TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
					Nobody on the list can open these signals right now. Add someone who is active and covers{" "}
					{cd.district}.
				</p>
			)}
			{stale > 0 && cd.eligibleViewers > 0 && (
				<p className="text-xs text-muted-foreground">
					{stale === 1 ? "1 person" : `${stale} people`} on the list can&apos;t open them right now
					(deactivated, or moved to an area that does not cover {cd.district}).
				</p>
			)}
			{cd.leftOut.length > 0 && (
				<p className="flex items-start gap-1.5 text-xs text-warning">
					<TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
					<span className="min-w-0 [overflow-wrap:anywhere]">
						Their area includes this district, but they need to be added to the list to open its signals.{" "}
						{viewerSentence(cd.leftOut.map((v) => v.name), 4)}.
					</span>
				</p>
			)}
		</li>
	);
}

// ── Mark a district / change its list ──────────────────────────────────────

type Group = { key: DistrictViewer["scope"]; label: string; people: DistrictViewer[] };

function DistrictAccessDialog({
	mode,
	actor,
	marked,
	current,
	onClose,
	onSaved,
}: {
	mode: "mark" | "edit";
	actor: User | null;
	marked: ConfidentialDistrict[];
	current?: ConfidentialDistrict;
	onClose: () => void;
	onSaved: () => void;
}) {
	const uid = useId();
	const { toast } = useToast();
	const options = useDistrictOptions();
	const [district, setDistrict] = useState(current?.district ?? "");
	const [candidates, setCandidates] = useState<DistrictViewer[]>([]);
	const [signals, setSignals] = useState<number | null>(current?.signals ?? null);
	const [loadingPeople, setLoadingPeople] = useState(false);
	const [peopleError, setPeopleError] = useState<string | null>(null);
	const [peopleVersion, setPeopleVersion] = useState(0);
	const [selected, setSelected] = useState<Set<number>>(
		() => new Set((current?.viewers ?? []).map((v) => v.id))
	);
	const [query, setQuery] = useState("");
	const [reason, setReason] = useState("");
	const [saving, setSaving] = useState(false);
	const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
	const [formError, setFormError] = useState<string | null>(null);
	const [tried, setTried] = useState(false);

	const markedKeys = useMemo(() => new Set(marked.map((m) => canonical(m.district))), [marked]);
	const districtOptions = useMemo(
		() =>
			options.districts
				.filter((d) => !markedKeys.has(canonical(d)))
				.map((d) => ({ value: d, label: d })),
		[options.districts, markedKeys]
	);
	// The namesake City/District ("Mbale City" for "Mbale District"): a
	// different district the mark does NOT cover, so say so.
	const namesake = useMemo(() => {
		const base = (name: string) => name.trim().toLowerCase().replace(/\s+(district|city)$/, "");
		const b = district ? base(district) : "";
		return b ? options.districts.find((d) => d !== district && base(d) === b) : undefined;
	}, [district, options.districts]);

	useEffect(() => {
		if (!district) {
			setCandidates([]);
			return;
		}
		let cancelled = false;
		setLoadingPeople(true);
		fetchDistrictCandidates(district)
			.then((r) => {
				if (cancelled) return;
				setCandidates(r.candidates);
				setSignals(r.signals);
				setPeopleError(null);
			})
			.catch((err) => {
				if (!cancelled) setPeopleError(errorText(err, "Could not load who covers this district."));
			})
			.finally(() => {
				if (!cancelled) setLoadingPeople(false);
			});
		return () => {
			cancelled = true;
		};
	}, [district, peopleVersion]);

	// Everyone who can be chosen, plus anyone already on the list who no longer
	// covers the district (kept, shown, and re-applied if that changes).
	const people = useMemo(() => {
		const known = new Set(candidates.map((c) => c.id));
		const stale = (current?.viewers ?? []).filter((v) => !known.has(v.id)).map((v) => ({ ...v, eligible: false }));
		return [...candidates, ...stale];
	}, [candidates, current]);

	const q = query.trim().toLowerCase();
	const groups: Group[] = useMemo(() => {
		const shown = q
			? people.filter((p) => `${p.name} ${p.username} ${p.role} ${p.area}`.toLowerCase().includes(q))
			: people;
		const where = district || "the district";
		return [
			{ key: "district", label: accountsOf(where), people: shown.filter((p) => p.scope === "district") },
			{ key: "region", label: "Regional (REOC) accounts covering it", people: shown.filter((p) => p.scope === "region") },
			{ key: "national", label: "National accounts", people: shown.filter((p) => p.scope === "national") },
		] satisfies Group[];
	}, [people, q, district]);

	const chosen = people.filter((p) => selected.has(p.id));
	const chosenEligible = chosen.filter((p) => p.eligible).length;
	const leftOffWorkers = people.filter((p) => p.doesSignalWork && p.eligible && !selected.has(p.id));

	const toggle = (id: number, on: boolean) => {
		setSelected((prev) => {
			const next = new Set(prev);
			if (on) next.add(id);
			else next.delete(id);
			return next;
		});
		setFieldErrors((f) => ({ ...f, userIds: "" }));
	};

	const problems = {
		district: mode === "mark" && !district ? "Choose the district to mark." : "",
		userIds:
			chosenEligible === 0
				? "Choose at least one person who is active and covers the district."
				: "",
		reason: mode === "mark" && !reason.trim() ? "Say why. The reason is kept in the district's history." : "",
	};
	const shownError = (key: keyof typeof problems) => fieldErrors[key] || (tried ? problems[key] : "");

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setTried(true);
		setFormError(null);
		if (problems.district || problems.userIds || problems.reason) {
			// The people list is long: bring the first problem into view.
			requestAnimationFrame(() =>
				document
					.querySelector(`#${CSS.escape(`${uid}-form`)} :is([data-problem="true"], [aria-invalid="true"])`)
					?.scrollIntoView({ block: "center", behavior: "smooth" })
			);
			return;
		}
		setSaving(true);
		try {
			const ids = [...selected];
			if (mode === "mark") {
				const cd = await markDistrictConfidential({ district, reason: reason.trim(), userIds: ids });
				toast({
					title: `${cd.district} is confidential`,
					description: `Only the ${cd.eligibleViewers === 1 ? "person" : `${cd.eligibleViewers} people`} on its list can open its signals now.`,
				});
			} else if (current) {
				await setDistrictViewers(current.id, ids);
				toast({ title: "List saved", description: `Who can open ${current.district}'s signals has changed.` });
			}
			onSaved();
			onClose();
		} catch (err) {
			if (err instanceof AccessApiError && Object.keys(err.fields).length > 0) {
				setFieldErrors(err.fields);
			} else {
				setFormError(errorText(err, "Could not save. Check your connection and try again."));
			}
		} finally {
			setSaving(false);
		}
	};

	const where = district || "the district";
	const title = mode === "mark" ? "Mark a district confidential" : `Who can open ${current?.district}'s signals`;

	return (
		<Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
			<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-2xl">
				<DialogHeader>
					<DialogTitle className="text-lg">{title}</DialogTitle>
					<DialogDescription className="text-pretty">
						{mode === "mark"
							? "Only the people you choose will be able to open its signals: every one of them, past and future. Everyone else sees locked rows that still count in every total."
							: "Everyone you choose must cover the district. Taking someone off also stops every unused verification link for its signals."}
					</DialogDescription>
				</DialogHeader>

				<form id={`${uid}-form`} onSubmit={submit} className="contents" noValidate>
					<DialogBody className="space-y-4 py-4">
						{mode === "mark" && (
							<Field
								label="District"
								required
								error={shownError("district")}
								hint={
									namesake
										? `${namesake} is a separate district and is not covered. Mark it on its own if it needs the same protection.`
										: signals != null && district
											? `${COUNT.format(signals)} signal${signals === 1 ? "" : "s"} recorded in ${district} today.`
											: undefined
								}
							>
								{(control) => (
									<SearchableSelect
										{...control}
										modal
										options={districtOptions}
										value={district}
										onChange={(v) => {
											setDistrict(v);
											setSelected(new Set());
											setFieldErrors({});
										}}
										placeholder={options.loading ? "Loading districts…" : "Choose a district"}
										searchPlaceholder="Find a district"
										emptyText="No district matches."
										disabled={options.loading}
									/>
								)}
							</Field>
						)}

						{district && (
							<fieldset
								className="min-w-0 space-y-2"
								aria-describedby={
									shownError("userIds") ? `${uid}-people-error ${uid}-people-status` : `${uid}-people-status`
								}
							>
								<legend className="text-sm font-medium leading-tight">
									Who can open its signals<span aria-hidden className="ml-0.5 font-semibold text-primary">*</span>
								</legend>
								<p className="text-xs text-muted-foreground text-pretty">
									Anyone whose area already covers {where}: its own accounts, the REOC accounts that
									cover it, and national accounts. Being on the list is enough; nobody gains a district
									they did not already have.
								</p>

								<div className="space-y-1.5 rounded-md border p-2">
									{people.length > 6 && (
										<div className="relative">
											<Search
												className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
												aria-hidden
											/>
											<Input
												value={query}
												onChange={(e) => setQuery(e.target.value)}
												placeholder="Find a person, role or area"
												aria-label="Find a person, role or area"
												className="h-8 pl-7 text-sm"
											/>
										</div>
									)}

									{loadingPeople ? (
										<div className="space-y-1.5 p-1" aria-busy="true" aria-label="Loading who covers the district">
											<Skeleton className="h-8 w-full" />
											<Skeleton className="h-8 w-full" />
											<Skeleton className="h-8 w-2/3" />
										</div>
									) : peopleError ? (
										<div className="flex flex-wrap items-center justify-between gap-2 px-1 py-1.5 text-xs">
											<span className="text-destructive">{peopleError}</span>
											<Button type="button" size="sm" variant="outline" onClick={() => setPeopleVersion((v) => v + 1)}>
												Try again
											</Button>
										</div>
									) : (
										<div className="max-h-[min(22rem,45dvh)] space-y-2.5 overflow-y-auto overscroll-contain pr-0.5">
											{groups.map((g) =>
												g.people.length === 0 ? null : (
													<div key={g.key} className="space-y-0.5">
														<p className="px-1.5 pt-0.5 text-[11px] font-medium text-muted-foreground">
															{g.label} · {g.people.length}
														</p>
														<ul className="space-y-0.5">
															{g.people.map((p) => (
																<PersonRow
																	key={p.id}
																	id={`${uid}-p-${p.id}`}
																	person={p}
																	isSelf={p.id === actor?.id}
																	checked={selected.has(p.id)}
																	onChange={(on) => toggle(p.id, on)}
																/>
															))}
														</ul>
													</div>
												)
											)}
											{groups.every((g) => g.people.length === 0) && (
												<p className="px-1.5 py-2 text-xs text-muted-foreground">
													{q ? `Nobody matches "${query.trim()}".` : "No active account covers this district."}
												</p>
											)}
										</div>
									)}
								</div>

								<p id={`${uid}-people-status`} className="text-xs tabular-nums text-muted-foreground" aria-live="polite">
									{chosen.length} chosen
									{chosen.length > chosenEligible ? `, ${chosen.length - chosenEligible} of them can't open the signals right now` : ""}.
								</p>
								{shownError("userIds") && (
									<p
										id={`${uid}-people-error`}
										data-problem="true"
										className="text-xs font-medium text-destructive"
										role="alert"
									>
										{shownError("userIds")}
									</p>
								)}
								{leftOffWorkers.length > 0 && !loadingPeople && (
									<p className="flex items-start gap-1.5 text-xs text-warning">
										<TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
										<span className="text-pretty">
											{leftOffWorkers.length === 1 ? "1 account" : `${leftOffWorkers.length} accounts`} that
											work {where}&apos;s signals {leftOffWorkers.length === 1 ? "is" : "are"} not chosen:{" "}
											{viewerSentence(leftOffWorkers.map((p) => p.name), 3)}. Left off, they can&apos;t triage,
											verify, assess or record feedback on its signals.
										</span>
									</p>
								)}
							</fieldset>
						)}

						{mode === "mark" && district && (
							<Field
								label="Reason"
								required
								error={shownError("reason")}
								hint="Kept in the district's history with your name. Removing the mark asks for one too."
								labelAside={
									<span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
										{reason.length}/{REASON_MAX}
									</span>
								}
							>
								<Textarea
									value={reason}
									onChange={(e) => {
										setReason(e.target.value.slice(0, REASON_MAX));
										setFieldErrors((f) => ({ ...f, reason: "" }));
									}}
									rows={2}
									className="resize-y"
								/>
							</Field>
						)}
					</DialogBody>

					<FormFooter
						status={
							formError ? (
								<span className="font-medium text-destructive" role="alert">
									{formError}
								</span>
							) : mode === "mark" && !district ? (
								"Choose a district first."
							) : mode === "mark" ? (
								"Unused verification links for its signals stop working."
							) : null
						}
					>
						<Button type="button" variant="outline" onClick={onClose} disabled={saving}>
							Cancel
						</Button>
						<Button type="submit" disabled={saving || (mode === "mark" && !district)}>
							{saving && <Loader2 className="animate-spin" aria-hidden />}
							{mode === "mark" ? (district ? `Mark ${district} confidential` : "Mark confidential") : "Save the list"}
						</Button>
					</FormFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

function PersonRow({
	id,
	person,
	isSelf,
	checked,
	onChange,
}: {
	id: string;
	person: DistrictViewer;
	isSelf: boolean;
	checked: boolean;
	onChange: (on: boolean) => void;
}) {
	return (
		<li>
			<label htmlFor={id} className="flex cursor-pointer items-start gap-2.5 rounded px-1.5 py-1.5 hover:bg-muted">
				<Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} className="mt-0.5" />
				<span className="min-w-0 flex-1">
					<span className="block truncate text-sm font-medium">
						{person.name}
						{isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}
					</span>
					<span className={cn("block truncate text-xs", person.eligible ? "text-muted-foreground" : "text-warning")}>
						{person.eligible
							? [person.role, person.scope === "district" ? null : person.area, person.username].filter(Boolean).join(" · ")
							: "Can't open them right now: deactivated, or no longer covers the district"}
					</span>
				</span>
				{person.doesSignalWork && (
					<span className="mt-0.5 shrink-0 rounded border px-1.5 py-px text-[10px] font-medium text-muted-foreground">
						Works its signals
					</span>
				)}
			</label>
		</li>
	);
}

// ── Remove the mark ─────────────────────────────────────────────────────────

function UnmarkDialog({ cd, onClose, onSaved }: { cd: ConfidentialDistrict; onClose: () => void; onSaved: () => void }) {
	const { toast } = useToast();
	const [reason, setReason] = useState("");
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [tried, setTried] = useState(false);
	const missing = !reason.trim();

	const submit = async (e: React.FormEvent) => {
		e.preventDefault();
		setTried(true);
		if (missing) return;
		setSaving(true);
		setError(null);
		try {
			await unmarkDistrictConfidential(cd.id, reason.trim());
			toast({ title: `${cd.district} is no longer confidential`, description: "Its signals are open again to everyone whose area covers it." });
			onSaved();
			onClose();
		} catch (err) {
			setError(errorText(err, "Could not remove the mark. Check your connection and try again."));
		} finally {
			setSaving(false);
		}
	};

	return (
		<Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
			<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-lg">
				<DialogHeader>
					<DialogTitle className="text-lg">Remove {cd.district}&apos;s confidential mark?</DialogTitle>
					<DialogDescription className="text-pretty">
						Its {COUNT.format(cd.signals)} signal{cd.signals === 1 ? "" : "s"} open again at once to every account
						whose area covers {cd.district}, national accounts included. Signals marked confidential on their own
						stay confidential. The list is discarded.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={submit} className="contents" noValidate>
					<DialogBody className="py-4">
						<Field
							label="Reason"
							required
							error={tried && missing ? "Say why. The reason is kept in the district's history." : undefined}
							labelAside={
								<span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
									{reason.length}/{REASON_MAX}
								</span>
							}
						>
							<Textarea value={reason} onChange={(e) => setReason(e.target.value.slice(0, REASON_MAX))} rows={2} />
						</Field>
					</DialogBody>
					<FormFooter
						status={
							error ? (
								<span className="font-medium text-destructive" role="alert">
									{error}
								</span>
							) : null
						}
					>
						<Button type="button" variant="outline" onClick={onClose} disabled={saving}>
							Keep it confidential
						</Button>
						<Button type="submit" disabled={saving}>
							{saving && <Loader2 className="animate-spin" aria-hidden />}
							Remove the mark
						</Button>
					</FormFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

// ── History ─────────────────────────────────────────────────────────────────

function historyHeadline(e: DistrictHistoryEntry): string {
	const who = e.actor || "Someone";
	switch (e.action) {
		case "district_confidential_set":
			return `${who} marked ${e.detail.district ?? "the district"} confidential`;
		case "district_confidential_cleared":
			return `${who} removed the mark`;
		case "district_confidential_access_changed":
			return `${who} changed who can open its signals`;
		default:
			return `${who}: ${e.action}`;
	}
}

function HistoryDialog({ cd, onClose }: { cd: ConfidentialDistrict; onClose: () => void }) {
	const [entries, setEntries] = useState<DistrictHistoryEntry[] | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		fetchDistrictHistory(cd.id)
			.then((h) => !cancelled && setEntries(h))
			.catch((err) => !cancelled && setError(errorText(err, "Could not load the history.")));
		return () => {
			cancelled = true;
		};
	}, [cd.id]);

	return (
		<Dialog open onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-xl">
				<DialogHeader>
					<DialogTitle className="text-lg">{cd.district}: history</DialogTitle>
					<DialogDescription>Every mark, list change and removal, newest first.</DialogDescription>
				</DialogHeader>
				<DialogBody className="py-3">
					{error ? (
						<p className="text-sm text-destructive">{error}</p>
					) : !entries ? (
						<div className="space-y-2" aria-busy="true" aria-label="Loading the history">
							<Skeleton className="h-12 w-full" />
							<Skeleton className="h-12 w-full" />
						</div>
					) : entries.length === 0 ? (
						<p className="text-sm text-muted-foreground">Nothing recorded yet.</p>
					) : (
						<ol className="space-y-3">
							{entries.map((e) => (
								<li key={e.id} className="space-y-0.5 border-l pl-3">
									<p className="text-sm font-medium">{historyHeadline(e)}</p>
									<p className="text-xs tabular-nums text-muted-foreground">{formatTableDateTime(e.timestamp, "")}</p>
									{e.detail.reason && (
										<p className="text-sm text-pretty [overflow-wrap:anywhere]">
											<span className="text-muted-foreground">Reason: </span>
											{e.detail.reason}
										</p>
									)}
									{e.action === "district_confidential_set" && e.detail.viewers?.length ? (
										<p className="text-xs text-muted-foreground">List: {viewerSentence(e.detail.viewers, 6)}</p>
									) : null}
									{e.detail.added?.length ? (
										<p className="text-xs text-muted-foreground">Added: {viewerSentence(e.detail.added, 6)}</p>
									) : null}
									{e.detail.removed?.length ? (
										<p className="text-xs text-muted-foreground">Taken off: {viewerSentence(e.detail.removed, 6)}</p>
									) : null}
									{e.detail.voidedLinks ? (
										<p className="text-xs text-muted-foreground">
											{e.detail.voidedLinks} unused verification link{e.detail.voidedLinks === 1 ? "" : "s"} stopped working.
										</p>
									) : null}
								</li>
							))}
						</ol>
					)}
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
