"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Link2Off, Loader2, Lock, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Field,
	FieldGroup,
	FormErrorSummary,
	FormFooter,
	FormSection,
	RequiredLegend,
	focusFirstInvalid,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { MultiSelect } from "@/components/ui/multi-select";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useDistrictOptions } from "@/hooks/use-district-options";
import { useRegionOptions } from "@/hooks/use-region-options";
import { SCOPE_LABEL } from "@/lib/access";
import { canGiveRole, canonicalArea, matchAreaOption } from "@/lib/access-admin";
import {
	AccessApiError,
	createUser,
	updateUser,
	type ManagedUser,
	type Role,
	type UserInput,
} from "@/lib/access-api";
import type { SsoLink, User } from "@/lib/auth";
import { formatDateTime } from "@/lib/format-date";
import { ssoInUse, unlinkUser, useAuthConfig } from "@/lib/sso";
import { SsoBadge } from "@/components/access/access-bits";

/** User types offered by the form; an account's own value is kept if it differs. */
const USER_TYPES = ["District", "REOC", "MoH", "MoH Call Centre", "EMS"] as const;
const NO_USER_TYPE = "__none__";
const NO_REGION = "__none__";
const MIN_PASSWORD = 8;

interface FormState {
	username: string;
	firstName: string;
	lastName: string;
	otherName: string;
	email: string;
	affiliation: string;
	userType: string;
	roleId: number | null;
	region: string;
	district: string;
	/** A region-scoped role's extra districts. */
	districts: string[];
	password: string;
}

function initialState(user: ManagedUser | null): FormState {
	return {
		username: user?.username ?? "",
		firstName: user?.firstName ?? "",
		lastName: user?.lastName ?? "",
		otherName: user?.otherName ?? "",
		email: user?.email ?? "",
		affiliation: user?.affiliation ?? "",
		userType: user?.userType ?? "",
		roleId: user?.role?.id ?? null,
		region: user?.region ?? "",
		district: user?.district ?? "",
		districts: user?.districts ?? [],
		password: "",
	};
}

interface UserFormDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** null creates a new account. */
	user: ManagedUser | null;
	roles: Role[];
	/** The administrator filling the form. */
	actor: User | null;
	onSaved: (user: ManagedUser) => void;
}

/**
 * Create or edit an account. The role decides the area: one district, or — for
 * a region-scoped role such as the REOC — a region, extra districts, or both;
 * the account then sees all of them. Only roles the administrator may hand out
 * are offered. On
 * their own account an administrator can edit their details but not their
 * role, area or password — the server refuses those, so the form locks them.
 */
export function UserFormDialog({ open, onOpenChange, user, roles, actor, onSaved }: UserFormDialogProps) {
	const { toast } = useToast();
	const isEdit = user !== null;
	const isSelf = isEdit && actor?.id === user.id;
	const isNational = actor?.isSuperAdmin || actor?.scope === "national";
	const [form, setForm] = useState<FormState>(() => initialState(user));
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [formError, setFormError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const bodyRef = useRef<HTMLDivElement>(null);

	// MoH single sign-on. A linked account's name and email come from its MoH
	// account (copied at every sign-in), so they are read-only here while
	// sign-in is through MoH; and only administrator accounts keep a password
	// here, for emergency sign-in.
	const { config: authConfig } = useAuthConfig();
	const ssoMode = authConfig?.provider === "keycloak";
	const [link, setLink] = useState<SsoLink | undefined>(user?.sso);
	const [confirmUnlink, setConfirmUnlink] = useState(false);
	const [unlinking, setUnlinking] = useState(false);
	const kcOwned = ssoMode && Boolean(link?.linked);
	const confirmRef = useRef<HTMLDivElement>(null);
	const keepLinkedRef = useRef<HTMLButtonElement>(null);
	const unlinkRef = useRef<HTMLButtonElement>(null);
	const confirmWasOpen = useRef(false);
	// The Unlink button gives way to the confirmation, so focus moves with it
	// (and back on "Keep linked"); the dialog body scrolls, so it is brought
	// into view too, or it could open below the fold and look like nothing
	// happened.
	useEffect(() => {
		if (confirmUnlink) {
			confirmRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
			keepLinkedRef.current?.focus({ preventScroll: true });
		} else if (confirmWasOpen.current) {
			unlinkRef.current?.focus({ preventScroll: true });
		}
		confirmWasOpen.current = confirmUnlink;
	}, [confirmUnlink]);

	useEffect(() => {
		if (!open) return;
		setForm(initialState(user));
		setErrors({});
		setFormError(null);
		setLink(user?.sso);
		setConfirmUnlink(false);
	}, [open, user]);

	const doUnlink = async () => {
		if (!user) return;
		setUnlinking(true);
		try {
			const saved = await unlinkUser(user.id);
			setLink(saved.sso);
			setConfirmUnlink(false);
			toast({ title: `${user.username} unlinked`, description: "Their MoH account no longer opens this account." });
			onSaved(saved);
		} catch (err) {
			toast({
				title: "Could not unlink",
				description: err instanceof Error ? err.message : undefined,
				variant: "destructive",
			});
		} finally {
			setUnlinking(false);
		}
	};

	const { regions, regionOptions } = useRegionOptions();
	const { districts } = useDistrictOptions();
	const role = roles.find((r) => r.id === form.roleId) ?? null;
	const area = actor?.userAdminArea;
	const allowedDistricts = useMemo(
		() => isNational ? districts : districts.filter((d) => area?.districts.includes(canonicalArea(d))),
		[isNational, districts, area]
	);
	const allowedRegions = useMemo(
		() => isNational ? regions : regions.filter((r) => area?.regions.includes(r.trim().toLowerCase())),
		[isNational, regions, area]
	);

	// The chosen region's own districts are covered already, so the extra-
	// district picker leaves them out (unless already picked, so they can be
	// removed).
	const regionId = regionOptions.find((r) => r.name === form.region)?.id;
	const { districts: inRegion } = useDistrictOptions(undefined, regionId);
	const extraDistrictOptions = useMemo(() => {
		const covered = new Set(regionId ? inRegion.map(canonicalArea) : []);
		return allowedDistricts
			.filter((d) => !covered.has(canonicalArea(d)) || form.districts.includes(d))
			.map((d) => ({ value: d, label: d }));
	}, [allowedDistricts, inRegion, regionId, form.districts]);

	// Preselect the stored area even when the picker spells it differently.
	useEffect(() => {
		if (!open || !user) return;
		setForm((f) => ({
			...f,
			region: matchAreaOption(regions, f.region),
			district: matchAreaOption(districts, f.district),
			districts: f.districts.map((d) => matchAreaOption(districts, d)),
		}));
	}, [open, user, regions, districts]);

	const assignable = useMemo(
		() => roles.filter((r) => !isNational || canGiveRole(actor, r) || r.id === user?.role?.id),
		[roles, actor, isNational, user]
	);

	const userTypes = useMemo(() => {
		const current = form.userType.trim();
		return current && !USER_TYPES.includes(current as (typeof USER_TYPES)[number])
			? [...USER_TYPES, current]
			: [...USER_TYPES];
	}, [form.userType]);

	const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
		setForm((f) => ({ ...f, [key]: value }));
		setErrors((e) => {
			if (!e[key]) return e;
			const next = { ...e };
			delete next[key];
			return next;
		});
	};

	const validate = (): Record<string, string> => {
		const e: Record<string, string> = {};
		if (!form.username.trim()) e.username = "Username is required";
		if (!form.firstName.trim()) e.firstName = "First name is required";
		if (!form.lastName.trim()) e.lastName = "Last name is required";
		if (!form.email.trim()) e.email = "Email is required";
		if (!form.roleId) e.roleId = "Choose a role";
		if (role?.scope === "region" && !form.region && form.districts.length === 0)
			e.region = "This role is limited to a region and/or districts: choose at least one";
		if (role?.scope === "district" && !form.district) e.district = "This role is limited to one district: choose it";
		if (form.password && form.password.length < MIN_PASSWORD)
			e.password = `Password must be at least ${MIN_PASSWORD} characters`;
		return e;
	};

	const handleSubmit = async () => {
		const e = validate();
		setErrors(e);
		setFormError(null);
		if (Object.keys(e).length > 0) {
			// Take the person to the first problem once the errors render.
			requestAnimationFrame(() => focusFirstInvalid(bodyRef.current));
			return;
		}

		const input: UserInput = {
			username: form.username.trim(),
			firstName: form.firstName.trim(),
			lastName: form.lastName.trim(),
			otherName: form.otherName.trim(),
			email: form.email.trim(),
			affiliation: form.affiliation.trim(),
			userType: form.userType.trim(),
			roleId: form.roleId,
			region: role?.scope === "region" ? form.region || null : null,
			district: role?.scope === "district" ? form.district : null,
			districts: role?.scope === "region" ? form.districts : null,
			password: isSelf || !showPassword ? "" : form.password,
		};
		if (isSelf) {
			// Role and area are locked on one's own account; send them back
			// exactly as stored so a re-spelled area cannot read as a change.
			input.region = user.region;
			input.district = user.district;
			input.districts = user.districts;
		}

		setSaving(true);
		try {
			const saved = isEdit ? await updateUser(user.id, input) : await createUser(input);
			toast({
				title: isEdit ? `${saved.username} updated` : `Account ${saved.username} created`,
				description: saved.confidentialDistricts?.length
					? `Signals in ${saved.confidentialDistricts.join(", ")} are restricted. A national admin can give this person access.`
					: undefined,
			});
			onSaved(saved);
			onOpenChange(false);
		} catch (err) {
			if (err instanceof AccessApiError) {
				setErrors(err.fields);
				setFormError(Object.keys(err.fields).length ? null : err.message);
			} else {
				setFormError(err instanceof Error ? err.message : "Could not save the account");
			}
		} finally {
			setSaving(false);
		}
	};

	// While sign-in is through MoH, only an administrator account keeps a
	// password here (emergency sign-in); everyone else's is on the MoH side.
	const showPassword = !isSelf && (!ssoMode || Boolean(role?.isSystem));

	const fromMoh = (key: keyof FormState) => kcOwned && (key === "firstName" || key === "lastName" || key === "email");

	const text = (
		key: keyof FormState,
		label: string,
		mark: "required" | "optional",
		props: React.ComponentProps<typeof Input> = {}
	) => (
		<Field
			label={label}
			htmlFor={`user-${key}`}
			required={mark === "required"}
			optional={mark === "optional"}
			error={errors[key]}
			hint={fromMoh(key) ? "From their MoH account; changed there." : undefined}
		>
			<Input
				value={String(form[key] ?? "")}
				onChange={(ev) => set(key, ev.target.value as never)}
				readOnly={fromMoh(key)}
				className={fromMoh(key) ? "bg-muted/60 text-muted-foreground" : undefined}
				{...props}
			/>
		</Field>
	);

	/** Labels for the summary beside Save, in the order the fields appear. */
	const ERROR_FIELDS: { key: string; label: string; id?: string }[] = [
		{ key: "username", label: "Username", id: "user-username" },
		{ key: "email", label: "Email", id: "user-email" },
		{ key: "firstName", label: "First name", id: "user-firstName" },
		{ key: "lastName", label: "Last name", id: "user-lastName" },
		{ key: "otherName", label: "Other name", id: "user-otherName" },
		{ key: "affiliation", label: "Affiliation", id: "user-affiliation" },
		{ key: "userType", label: "User type", id: "user-userType" },
		{ key: "roleId", label: "Role", id: "user-roleId" },
		{ key: "region", label: "Region", id: "user-region" },
		{ key: "district", label: "District", id: "user-district" },
		{ key: "districts", label: form.region ? "Additional districts" : "Districts" },
		{ key: "password", label: "Password", id: "user-password" },
	];
	const known = new Set(ERROR_FIELDS.map((f) => f.key));
	const problems = [
		...ERROR_FIELDS.filter((f) => errors[f.key]).map((f) => ({
			// Client messages already name their field; a bare server message
			// ("already taken") gets the field's name in front.
			message: errors[f.key].toLowerCase().includes(f.label.toLowerCase())
				? errors[f.key]
				: `${f.label}: ${errors[f.key]}`,
			fieldId: f.id,
		})),
		...Object.entries(errors)
			.filter(([k, v]) => v && !known.has(k))
			.map(([, v]) => ({ message: v })),
	];

	return (
		<Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
			<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-4xl">
				<DialogHeader>
					<DialogTitle>{isEdit ? `Edit ${user.username}` : "New account"}</DialogTitle>
					<DialogDescription>
						{isEdit
							? "Changes to the role or area apply on the account's next request. There is no need to sign out."
							: "The account can sign in as soon as it is created."}
					</DialogDescription>
				</DialogHeader>

				<DialogBody>
					<div ref={bodyRef} className="space-y-5">
						<RequiredLegend />

						<FormSection title="Identity">
							<div className="grid gap-4 sm:grid-cols-2">
								{text("username", "Username", "required", {
									autoComplete: "off",
									autoCapitalize: "none",
									autoCorrect: "off",
									spellCheck: false,
									placeholder: "e.g. jdoe",
								})}
								{text("email", "Email", "required", {
									type: "email",
									inputMode: "email",
									// Someone else's address: the browser must not offer the
									// administrator's own.
									autoComplete: "off",
									autoCapitalize: "none",
									spellCheck: false,
									placeholder: "name@health.go.ug",
								})}
								{text("firstName", "First name", "required")}
								{text("lastName", "Last name", "required")}
								{text("otherName", "Other name", "optional")}
								{text("affiliation", "Affiliation", "optional", { placeholder: "e.g. MoH Call Centre" })}

								<Field label="User type" htmlFor="user-userType" optional error={errors.userType}>
									{(control) => (
										<Select
											value={form.userType.trim() || NO_USER_TYPE}
											onValueChange={(v) => set("userType", v === NO_USER_TYPE ? "" : v)}
										>
											<SelectTrigger {...control}>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value={NO_USER_TYPE}>Not specified</SelectItem>
												{userTypes.map((t) => (
													<SelectItem key={t} value={t}>
														{t}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>
							</div>
						</FormSection>

						<FormSection
							title="Access"
							divided
							description={
								isSelf ? (
									<span className="inline-flex items-center gap-1">
										<Lock aria-hidden className="h-3 w-3" />
										This is your own account: ask another administrator to change its role or area.
									</span>
								) : undefined
							}
						>
							<div className="grid gap-4 sm:grid-cols-2">
								<Field
									label="Role"
									htmlFor="user-roleId"
									required
									error={errors.roleId}
									hint={
										assignable.length < roles.length && !isSelf
											? "Roles with permissions you do not hold are not listed."
											: undefined
									}
								>
									{(control) => (
										<Select
											value={form.roleId ? String(form.roleId) : ""}
											onValueChange={(v) => set("roleId", Number(v))}
											disabled={isSelf}
										>
											<SelectTrigger {...control}>
												<SelectValue placeholder="Choose a role" />
											</SelectTrigger>
											<SelectContent>
												{assignable.map((r) => (
													<SelectItem key={r.id} value={String(r.id)}>
														{r.name} · {SCOPE_LABEL[r.scope] ?? r.scope}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									)}
								</Field>

								{role?.scope === "region" && (
									<Field
										label="Region"
										htmlFor="user-region"
										error={errors.region}
										hint="Choose a region, districts below, or both."
									>
										{(control) => (
											<Select
												value={form.region || NO_REGION}
												onValueChange={(v) => set("region", v === NO_REGION ? "" : v)}
												disabled={isSelf}
											>
												<SelectTrigger {...control}>
													<SelectValue placeholder="Choose the region" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value={NO_REGION}>No region (districts only)</SelectItem>
													{allowedRegions.map((r) => (
														<SelectItem key={r} value={r}>
															{r}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										)}
									</Field>
								)}
								{role?.scope === "district" && (
									<Field label="District" htmlFor="user-district" required error={errors.district}>
										{(control) => (
											<Select value={form.district} onValueChange={(v) => set("district", v)} disabled={isSelf}>
												<SelectTrigger {...control}>
													<SelectValue placeholder="Choose the district" />
												</SelectTrigger>
												<SelectContent>
													{allowedDistricts.map((d) => (
														<SelectItem key={d} value={d}>
															{d}
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										)}
									</Field>
								)}
								{role?.scope === "national" && (
									<p className="self-end pb-2.5 text-xs text-muted-foreground">
										A national role sees all of Uganda.
									</p>
								)}
							</div>
							{role?.scope === "region" && (
								<FieldGroup
									legend={form.region ? "Additional districts" : "Districts"}
									error={errors.districts}
								>
									<div className="space-y-2">
										<MultiSelect
											options={extraDistrictOptions}
											selected={form.districts}
											onChange={(v) => set("districts", v)}
											allLabel={form.region ? "None: the region only" : "Choose districts"}
											searchPlaceholder="Search districts…"
											ariaLabel={form.region ? "Additional districts" : "Districts"}
											disabled={isSelf}
											modal
											className="h-10 w-full text-sm sm:w-72"
											contentClassName="w-[280px]"
										/>
										{form.districts.length > 0 && (
											<ul className="flex flex-wrap gap-1.5" aria-label="Chosen districts">
												{form.districts.map((d) => (
													<li
														key={d}
														className="inline-flex items-center gap-1 rounded-md border bg-background py-0.5 pl-2 pr-0.5 text-xs"
													>
														{d}
														{!isSelf && (
															<button
																type="button"
																onClick={() => set("districts", form.districts.filter((x) => x !== d))}
																className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
																aria-label={`Remove ${d}`}
															>
																<X aria-hidden className="h-3 w-3" />
															</button>
														)}
													</li>
												))}
											</ul>
										)}
									</div>
								</FieldGroup>
							)}
							{role && role.scope !== "national" && (
								<p className="text-xs text-muted-foreground">
									The account will only see signals, feeds and reports for{" "}
									{role.scope === "district"
										? "this district"
										: form.region && form.districts.length
											? "this region and these districts"
											: form.districts.length
												? "these districts"
												: "this region"}
									.
								</p>
							)}
						</FormSection>

						{isEdit && ssoInUse(authConfig) && (
							<FormSection
								title="MoH sign-in"
								divided
								description={
									link?.linked
										? "This account opens when its linked MoH account signs in."
										: `Links on its own when someone signs in with a verified MoH email matching ${user.email || "this account's email"} — as long as no other active account shares it. Otherwise link it from the MoH sign-in tab.`
								}
							>
								<div className="flex flex-wrap items-center gap-x-3 gap-y-2">
									<SsoBadge sso={link} />
									{link?.linked && link.linkedAt && (
										<span className="text-xs text-muted-foreground">since {formatDateTime(link.linkedAt)}</span>
									)}
									{link?.linked && !isSelf && !confirmUnlink && (
										<Button
											ref={unlinkRef}
											type="button"
											variant="ghost-destructive"
											size="xs"
											className="gap-1"
											onClick={() => setConfirmUnlink(true)}
										>
											<Link2Off aria-hidden className="h-3.5 w-3.5" />
											Unlink
										</Button>
									)}
								</div>
								{link?.syncStatus === "failed" && link.syncError && (
									<p className="surface-warning rounded-md border px-3 py-2 text-xs text-foreground">
										Its roles could not be pushed to Keycloak: {link.syncError}
									</p>
								)}
								{confirmUnlink && (
									<div
										ref={confirmRef}
										role="group"
										aria-label="Confirm unlinking"
										className="surface-danger flex flex-wrap items-center gap-2 rounded-md border px-3 py-2"
									>
										<p className="min-w-0 flex-1 basis-60 text-xs leading-snug text-foreground">
											Their MoH account will no longer open this account, and loses this
											system&apos;s roles in Keycloak. Their next MoH sign-in waits on the MoH
											sign-in tab to be linked again.
										</p>
										<div className="flex gap-2">
											<Button
												ref={keepLinkedRef}
												type="button"
												variant="outline"
												size="xs"
												onClick={() => setConfirmUnlink(false)}
												disabled={unlinking}
											>
												Keep linked
											</Button>
											<Button type="button" variant="destructive" size="xs" onClick={doUnlink} disabled={unlinking}>
												{unlinking ? (
													<Loader2 aria-hidden className="animate-spin" />
												) : (
													<Link2Off aria-hidden className="h-3.5 w-3.5" />
												)}
												Unlink
											</Button>
										</div>
									</div>
								)}
							</FormSection>
						)}

						{showPassword && (
							<FormSection title="Password" divided>
								<Field
									label={isEdit ? "Set a new password" : "Password"}
									htmlFor="user-password"
									optional
									error={errors.password}
									hint={
										ssoMode
											? "Only for emergency sign-in when MoH sign-in is unavailable. At least " +
												MIN_PASSWORD +
												" characters."
											: isEdit
												? `At least ${MIN_PASSWORD} characters.`
												: "Blank = default password 123456789. The user can change it from their profile."
									}
								>
									<PasswordInput
										autoComplete="new-password"
										value={form.password}
										onChange={(ev) => set("password", ev.target.value)}
										placeholder={isEdit ? "Leave blank to keep the current password" : "Leave blank to use the default: 123456789"}
										className="sm:max-w-sm"
									/>
								</Field>
							</FormSection>
						)}
					</div>
				</DialogBody>

				<div className="space-y-3">
					<FormErrorSummary problems={problems} />
					{formError && (
						<p
							role="alert"
							className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
						>
							{formError}
						</p>
					)}
					<FormFooter>
						<Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
							Cancel
						</Button>
						<Button onClick={handleSubmit} disabled={saving}>
							{saving && <Loader2 aria-hidden className="animate-spin" />}
							{saving ? "Saving…" : isEdit ? "Save changes" : "Create account"}
						</Button>
					</FormFooter>
				</div>
			</DialogContent>
		</Dialog>
	);
}
