"use client";

import { useRoleEditor, type RoleEditorOptions } from "@/hooks/access/use-role-editor";
import { Loader2, Lock, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	ChoiceGroup,
	Field,
	FieldGroup,
	FieldMessage,
	FormFooter,
	FormSection,
	RequiredLegend,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { type Scope } from "@/lib/access";
import { neededBy, toggleGroup, togglePermission } from "@/lib/access-admin";
import { cn } from "@/lib/utils";

const SCOPES: { value: Scope; label: string; hint: string }[] = [
	{ value: "national", label: "National", hint: "Sees all of Uganda." },
	{
		value: "region",
		label: "Region + districts",
		hint: "Sees one or more regions and/or a set of districts; both are chosen on each account.",
	},
	{ value: "district", label: "One district", hint: "Sees one district; the district is chosen on each account." },
];

export { draftFor, type RoleDraft } from "@/hooks/access/use-role-editor";

type RoleEditorDialogProps = RoleEditorOptions;

/**
 * Create, edit, duplicate or inspect a role: its name, how much of the country
 * it sees, and its permissions, grouped as the catalogue groups them.
 *
 * Ticking a permission ticks what it needs; unticking one unticks what needs
 * it, so the saved role is always exactly what the screen shows. A permission
 * the administrator does not hold is shown but cannot be ticked — the server
 * would refuse to grant it.
 */
export function RoleEditorDialog({ open, onOpenChange, draft, groups, readOnly, actor, onSaved }: RoleEditorDialogProps) {
	const {
		isSystem, locked, name, setName, description, setDescription, scope, selected, setSelected, errors,
		formError, saving, requires, total, labels, mayGrant, ticked, handleSave, changeScope,
	} = useRoleEditor({ open, onOpenChange, draft, groups, readOnly, actor, onSaved });

	const title = isSystem
		? `${draft.name} (built-in)`
		: readOnly
			? draft.name
			: draft.role
				? `Edit role ${draft.role.name}`
				: "New role";


	return (
		<Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
			<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-4xl">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2">
						{isSystem && <Lock aria-hidden className="h-4 w-4 text-primary" />}
						{title}
					</DialogTitle>
					<DialogDescription>
						{isSystem
							? "All permissions. This built-in role cannot be changed or deleted."
							: readOnly
								? "Read-only role."
								: "Changes apply to all holders of this role."}
					</DialogDescription>
				</DialogHeader>

				<DialogBody className="space-y-5">
					{!locked && <RequiredLegend />}

					<div className="grid gap-4 sm:grid-cols-2">
						<Field
							label="Name"
							htmlFor="role-name"
							required={!locked}
							error={errors.name}
							hint={!locked ? "2–50 characters." : undefined}
						>
							<Input
								value={name}
								onChange={(e) => setName(e.target.value)}
								maxLength={50}
								disabled={locked}
								placeholder="e.g. Surveillance Officer"
							/>
						</Field>
						<Field
							label="Description"
							htmlFor="role-description"
							optional={!locked}
							error={errors.description}
							className="sm:row-span-2"
						>
							<Textarea
								value={description}
								onChange={(e) => setDescription(e.target.value)}
								maxLength={255}
								rows={3}
								disabled={locked}
								placeholder="Who holds this role and what they do"
							/>
						</Field>
						<FieldGroup legend="Sees" error={errors.scope}>
							<ChoiceGroup
								aria-label="Sees"
								value={scope}
								onValueChange={changeScope}
								layout="stack"
								disabled={locked}
								options={SCOPES.map((s) => ({
									value: s.value,
									label: s.label,
									description: s.hint,
								}))}
							/>
						</FieldGroup>
					</div>

					<FormSection
						title="Permissions"
						divided
						description={
							locked
								? undefined
								: "Related permissions update automatically."
						}
					>
						{errors.permissions && <FieldMessage>{errors.permissions}</FieldMessage>}
						{groups.length === 0 && (
							<p role="status" className="text-sm text-muted-foreground">
								Loading the permission list…
							</p>
						)}
						<div className="grid gap-3 md:grid-cols-2">
							{groups.map((group) => {
								const codes = group.permissions.map((p) => p.code);
								const on = codes.filter(ticked).length;
								const grantable = codes.filter(mayGrant);
								return (
									<fieldset key={group.name} className="min-w-0 rounded-lg border border-border p-3">
										<legend className="flex w-full items-center justify-between gap-2 px-1">
											<span className="text-[13px] font-semibold text-foreground">{group.name}</span>
											{!locked && grantable.length > 0 && (
												<label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground">
													<Checkbox
														checked={on === codes.length ? true : on > 0 ? "indeterminate" : false}
														onCheckedChange={(v) =>
															setSelected((s) => toggleGroup(s, grantable, v === true, requires))
														}
														aria-label={`All of ${group.name}`}
													/>
													All
												</label>
											)}
										</legend>
										<ul className="space-y-2">
											{group.permissions.map((p) => {
												const dependants = neededBy(selected, p.code, requires);
												// Removing is always allowed (a duplicated role may carry
												// permissions this administrator lacks); granting is not.
												const grantOk = mayGrant(p.code) || ticked(p.code);
												return (
													<li key={p.code}>
														<label
															className={cn(
																"flex items-start gap-2",
																locked || !grantOk ? "cursor-default" : "cursor-pointer"
															)}
															title={
																!locked && !grantOk
																	? "You can only grant permissions you hold yourself"
																	: undefined
															}
														>
															<Checkbox
																className="mt-0.5"
																checked={ticked(p.code)}
																disabled={locked || !grantOk}
																onCheckedChange={(v) =>
																	setSelected((s) => togglePermission(s, p.code, v === true, requires))
																}
															/>
															<span className="min-w-0 text-sm leading-tight">
																<span className="inline-flex items-center gap-1 font-medium">
																	{p.label}
																	{p.sensitive && (
																		<span title="Sensitive: deletes data or grants access">
																			<TriangleAlert
																				role="img"
																				className="h-3 w-3 text-warning"
																				aria-label="Sensitive"
																			/>
																		</span>
																	)}
																</span>
																<span className="block text-xs text-muted-foreground">{p.description}</span>
																{!locked && dependants.length > 0 && (
																	<span className="block text-xs text-muted-foreground">
																		Needed by {dependants.map((d) => labels.get(d) ?? d).join(", ")}
																	</span>
																)}
																{!locked && !grantOk && (
																	<span className="sr-only">
																		You can only grant permissions you hold yourself.
																	</span>
																)}
															</span>
														</label>
													</li>
												);
											})}
										</ul>
									</fieldset>
								);
							})}
						</div>
					</FormSection>
				</DialogBody>

				<div className="space-y-3">
					{formError && (
						<p
							role="alert"
							className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
						>
							{formError}
						</p>
					)}
					<FormFooter
						status={
							groups.length > 0
								? isSystem
									? "All permissions"
									: `${selected.length} of ${total} permissions selected`
								: undefined
						}
					>
						<Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
							{locked ? "Close" : "Cancel"}
						</Button>
						{!locked && (
							<Button onClick={handleSave} disabled={saving}>
								{saving && <Loader2 aria-hidden className="animate-spin" />}
								{saving ? "Saving…" : draft.role ? "Save role" : "Create role"}
							</Button>
						)}
					</FormFooter>
				</div>
			</DialogContent>
		</Dialog>
	);
}
