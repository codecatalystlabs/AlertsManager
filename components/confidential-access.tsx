"use client";

import { useId, useMemo, useState } from "react";
import useSWR, { useSWRConfig } from "swr";
import hotToast from "react-hot-toast";
import { Loader2, Lock, LockOpen, Search, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Skeleton } from "@/components/ui/skeleton";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useInvalidateAlerts } from "@/hooks/use-invalidate-alerts";
import { altCode } from "@/lib/alt-code";
import {
	fetchConfidentialAccess,
	fetchConfidentialColleagues,
	saveConfidentialAccess,
} from "@/lib/confidential-api";
import {
	type ConfidentialAccess,
	type ConfidentialViewer,
	districtAccounts,
	everyoneInDistrictLabel,
	PEOPLE_ONLY_LABEL,
	viewerSentence,
} from "@/lib/confidential";
import { cn } from "@/lib/utils";

/**
 * Choosing who, inside the district, may open a confidential signal.
 *
 * Two settings: everyone of the district with confidential access (the
 * default — accounts that join later see it too), or only named people. The
 * person choosing always stays on the list, so nobody locks themselves out.
 * Everyone left off sees the same locked row national accounts see.
 */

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

/** The list shows a search box once it is longer than this. */
const SEARCH_FROM = 7;

interface PickerProps {
	district?: string | null;
	peopleOnly: boolean;
	onPeopleOnlyChange: (peopleOnly: boolean) => void;
	selected: ReadonlySet<number>;
	onSelectedChange: (next: Set<number>) => void;
	/**
	 * People already on the list who cannot open the signal right now. Shown,
	 * kept ticked unless taken off: the list re-applies to them if that
	 * changes.
	 */
	inactiveMembers?: ConfidentialViewer[];
	disabled?: boolean;
}

/**
 * The two settings and, for "Only these people", the district's accounts to
 * tick. Controlled; fetches the district's accounts itself.
 */
export function ConfidentialPeoplePicker({
	district,
	peopleOnly,
	onPeopleOnlyChange,
	selected,
	onSelectedChange,
	inactiveMembers = [],
	disabled = false,
}: PickerProps) {
	const uid = useId();
	const user = useCurrentUser();
	const selfId = user?.id ?? null;
	const colleagues = useConfidentialColleagues(peopleOnly);
	const [query, setQuery] = useState("");

	const people = useMemo(() => {
		const list = [...(colleagues.data ?? [])];
		// You first: you are always on the list.
		list.sort((a, b) => Number(b.id === selfId) - Number(a.id === selfId));
		const known = new Set(list.map((p) => p.id));
		return [...list, ...inactiveMembers.filter((m) => !known.has(m.id))];
	}, [colleagues.data, inactiveMembers, selfId]);

	const q = query.trim().toLowerCase();
	const shown = q
		? people.filter((p) => `${p.name} ${p.username} ${p.role}`.toLowerCase().includes(q))
		: people;
	const chosen = people.filter((p) => selected.has(p.id) || p.id === selfId).length;

	const toggle = (id: number, on: boolean) => {
		const next = new Set(selected);
		if (on) next.add(id);
		else next.delete(id);
		onSelectedChange(next);
	};

	return (
		<div className="space-y-2.5">
			<RadioGroup
				value={peopleOnly ? "people" : "everyone"}
				onValueChange={(v) => onPeopleOnlyChange(v === "people")}
				disabled={disabled}
				className="gap-1.5"
				aria-label="Who can see this signal"
			>
				<label
					htmlFor={`${uid}-everyone`}
					className={cn(
						"flex cursor-pointer items-start gap-2.5 rounded-md border px-2.5 py-2 transition-colors",
						!peopleOnly ? "border-foreground/30 bg-background" : "border-transparent hover:bg-background/60"
					)}
				>
					<RadioGroupItem id={`${uid}-everyone`} value="everyone" className="mt-0.5" />
					<span className="min-w-0 space-y-0.5">
						<span className="block text-sm font-medium">{everyoneInDistrictLabel(district)}</span>
						<span className="block text-xs text-muted-foreground">
							Accounts added to the district later can open it too.
						</span>
					</span>
				</label>
				<label
					htmlFor={`${uid}-people`}
					className={cn(
						"flex cursor-pointer items-start gap-2.5 rounded-md border px-2.5 py-2 transition-colors",
						peopleOnly ? "border-foreground/30 bg-background" : "border-transparent hover:bg-background/60"
					)}
				>
					<RadioGroupItem id={`${uid}-people`} value="people" className="mt-0.5" />
					<span className="min-w-0 space-y-0.5">
						<span className="block text-sm font-medium">{PEOPLE_ONLY_LABEL}</span>
						<span className="block text-xs text-muted-foreground">
							Everyone else in the district sees a locked row, like national accounts do.
						</span>
					</span>
				</label>
			</RadioGroup>

			{peopleOnly && (
				<div className="space-y-1.5 rounded-md border bg-background p-2">
					{people.length >= SEARCH_FROM && (
						<div className="relative">
							<Search
								className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
								aria-hidden
							/>
							<Input
								value={query}
								onChange={(e) => setQuery(e.target.value)}
								placeholder="Find a person"
								aria-label="Find a person"
								className="h-8 pl-7 text-sm"
								disabled={disabled}
							/>
						</div>
					)}

					{colleagues.isLoading ? (
						<div className="space-y-1.5 p-1" aria-busy="true" aria-label="Loading the district's accounts">
							<Skeleton className="h-8 w-full" />
							<Skeleton className="h-8 w-full" />
							<Skeleton className="h-8 w-2/3" />
						</div>
					) : colleagues.error ? (
						<div className="flex flex-wrap items-center justify-between gap-2 px-1 py-1.5 text-xs">
							<span className="text-destructive">
								{colleagues.error instanceof Error
									? colleagues.error.message
									: "Could not load the district's accounts."}
							</span>
							<Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={() => void colleagues.mutate()}>
								Try again
							</Button>
						</div>
					) : (
						<>
							<ul
								className="max-h-56 space-y-0.5 overflow-y-auto overscroll-contain"
								aria-label={`${districtAccounts(district)} with confidential access`}
							>
								{shown.map((p) => {
									const isSelf = p.id === selfId;
									const inactive = !p.eligible;
									const id = `${uid}-p-${p.id}`;
									return (
										<li key={p.id}>
											<label
												htmlFor={id}
												className={cn(
													"flex items-start gap-2.5 rounded px-1.5 py-1.5",
													isSelf || disabled ? "cursor-default" : "cursor-pointer hover:bg-muted"
												)}
											>
												<Checkbox
													id={id}
													checked={isSelf || selected.has(p.id)}
													disabled={isSelf || disabled}
													onCheckedChange={(v) => toggle(p.id, v === true)}
													className="mt-0.5"
												/>
												<span className="min-w-0 flex-1">
													<span className="block truncate text-sm font-medium">
														{p.name}
														{isSelf && <span className="font-normal text-muted-foreground"> (you)</span>}
													</span>
													<span className="block truncate text-xs text-muted-foreground">
														{inactive
															? "Can't open it right now: deactivated, moved or no confidential access"
															: [p.role, p.username].filter(Boolean).join(" · ")}
													</span>
												</span>
											</label>
										</li>
									);
								})}
								{shown.length === 0 && (
									<li className="px-1.5 py-2 text-xs text-muted-foreground">
										{q ? `Nobody matches "${query.trim()}".` : "No accounts to choose from."}
									</li>
								)}
							</ul>
							<p className="px-1.5 text-xs text-muted-foreground">
								{people.length <= 1
									? `You are the only ${districtAccounts(district).replace(/ accounts$/, " account")} with confidential access, so only you will be able to open it.`
									: `${chosen} of ${people.length} chosen. You stay on the list.`}
							</p>
						</>
					)}
				</div>
			)}
		</div>
	);
}

/** What the notice says about who may open a signal, from its access record. */
export function accessSentence(access: ConfidentialAccess | undefined, district?: string | null): string {
	if (!access || !access.peopleOnly) {
		return `Confidential: only ${districtAccounts(district)} can see this signal. National and regional accounts see a locked row.`;
	}
	const names = access.viewers.map((v) => v.name);
	if (access.fallback) {
		return `Confidential. It is limited to ${viewerSentence(names)}, but nobody on that list can open it any more, so ${everyoneInDistrictLabel(district).replace(/^All /, "all ")} can until one of them can again.`;
	}
	return `Confidential: only ${viewerSentence(names.length ? names : ["the people chosen"], 4)} can see this signal. Everyone else sees a locked row.`;
}

interface EditorProps {
	alertId: number;
	district?: string | null;
	access: ConfidentialAccess;
	onDone?: (updated: ConfidentialAccess) => void;
	onCancel?: () => void;
}

/** The picker with its Save button, for one signal. */
export function ConfidentialAccessEditor({ alertId, district, access, onDone, onCancel }: EditorProps) {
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

	return (
		<div className="space-y-2.5">
			<ConfidentialPeoplePicker
				district={district}
				peopleOnly={peopleOnly}
				onPeopleOnlyChange={setPeopleOnly}
				selected={selected}
				onSelectedChange={setSelected}
				inactiveMembers={inactiveMembers}
				disabled={saving}
			/>
			{narrowing && changed && (
				<p className="text-xs text-muted-foreground">
					Saving also cancels any verification links already sent for this signal. Send new ones if they are
					still needed.
				</p>
			)}
			<div className="flex flex-wrap justify-end gap-2">
				{onCancel && (
					<Button type="button" variant="ghost" size="sm" onClick={onCancel} disabled={saving}>
						Cancel
					</Button>
				)}
				<Button type="button" size="sm" onClick={() => void save()} disabled={!changed || saving}>
					{saving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" aria-hidden />}
					Save who can see it
				</Button>
			</div>
		</div>
	);
}

export interface AccessTarget {
	id: number;
	alertCaseDistrict?: string | null;
}

/**
 * "Who can see it" from a row's menu: the editor in a dialog. Render it as a
 * SIBLING of the table, never inside the dropdown (delete-alert-dialog.tsx).
 */
export function ConfidentialAccessDialog({
	target,
	onClose,
}: {
	target: AccessTarget | null;
	onClose: () => void;
}) {
	const access = useConfidentialAccess(target?.id, target !== null);
	return (
		<Dialog open={target !== null} onOpenChange={(open) => !open && onClose()}>
			<DialogContent className="max-w-md gap-3">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-base">
						<Users className="h-4 w-4" aria-hidden />
						Who can see {target ? altCode(target.id) : "this signal"}?
					</DialogTitle>
					<DialogDescription className="text-xs">
						Only {districtAccounts(target?.alertCaseDistrict)} with confidential access can be chosen. National
						and regional accounts never can.
					</DialogDescription>
				</DialogHeader>
				{target && access.data ? (
					<ConfidentialAccessEditor
						key={`${target.id}-${access.data.peopleOnly}-${access.data.viewers.length}`}
						alertId={target.id}
						district={target.alertCaseDistrict}
						access={access.data}
						onDone={onClose}
						onCancel={onClose}
					/>
				) : access.error ? (
					<p className="text-sm text-destructive">
						{access.error instanceof Error ? access.error.message : "Could not load who can see this signal."}
					</p>
				) : (
					<div className="space-y-1.5" aria-busy="true" aria-label="Loading who can see this signal">
						<Skeleton className="h-14 w-full" />
						<Skeleton className="h-14 w-full" />
					</div>
				)}
			</DialogContent>
		</Dialog>
	);
}

/**
 * The details dialog's notice: who may open the signal, who marked it, and —
 * for an account that may — the controls to change who, inline (no dialog
 * over the dialog), and to remove the mark.
 */
export function ConfidentialAccessNotice({
	alertId,
	district,
	confidentialBy,
	confidentialAt,
	canEdit,
	onRemoveMark,
	formatWhen,
}: {
	alertId: number;
	district?: string | null;
	confidentialBy?: string | null;
	confidentialAt?: string | null;
	/** The account may choose who sees it (its district, the mark permission). */
	canEdit: boolean;
	onRemoveMark?: () => void;
	formatWhen: (iso: string) => string;
}) {
	const access = useConfidentialAccess(alertId, true);
	const [editing, setEditing] = useState(false);
	const sentence = accessSentence(access.data, district);

	return (
		<div
			role="note"
			className="space-y-2 rounded-md border border-foreground/15 bg-muted px-2.5 py-2 text-xs text-foreground"
		>
			<div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
				<p className="flex min-w-0 flex-1 basis-64 items-start gap-1.5">
					<Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
					<span className="min-w-0">
						{sentence}
						{confidentialBy || confidentialAt ? (
							<span className="text-muted-foreground">
								{" "}Marked
								{confidentialBy ? ` by ${confidentialBy}` : ""}
								{confidentialAt ? ` on ${formatWhen(confidentialAt)}` : ""}.
							</span>
						) : null}
					</span>
				</p>
				{!editing && (canEdit || onRemoveMark) && (
					<div className="flex shrink-0 flex-wrap gap-1.5">
						{canEdit && (
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={() => setEditing(true)}
								disabled={!access.data}
								className="h-7 gap-1.5 px-2 text-xs"
							>
								<Users className="h-3.5 w-3.5" aria-hidden />
								Who can see it
							</Button>
						)}
						{onRemoveMark && (
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={onRemoveMark}
								className="h-7 gap-1.5 px-2 text-xs"
							>
								<LockOpen className="h-3.5 w-3.5" aria-hidden />
								Remove the mark
							</Button>
						)}
					</div>
				)}
			</div>
			{access.error && !access.data && (
				<p className="text-destructive">
					{access.error instanceof Error ? access.error.message : "Could not load who can see this signal."}
				</p>
			)}
			{editing && access.data && (
				<div className="border-t border-foreground/10 pt-2">
					<ConfidentialAccessEditor
						alertId={alertId}
						district={district}
						access={access.data}
						onDone={() => setEditing(false)}
						onCancel={() => setEditing(false)}
					/>
				</div>
			)}
		</div>
	);
}
