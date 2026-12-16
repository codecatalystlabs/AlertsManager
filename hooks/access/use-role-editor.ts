"use client";

import { useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { Scope } from "@/lib/access";
import { applyScopeDefaults, requiresMap } from "@/lib/access-admin";
import { AccessApiError, createRole, updateRole, type PermissionGroup, type Role } from "@/lib/access-api";
import { AuthService, type User } from "@/lib/auth";

/** What the editor opens with. */
export interface RoleDraft {
	/** The role being edited; null creates (or duplicates into) a new one. */
	role: Role | null;
	name: string;
	description: string;
	scope: Scope;
	permissions: string[];
}

export function draftFor(role: Role | null, duplicate = false): RoleDraft {
	return {
		role: duplicate ? null : role,
		name: role ? (duplicate ? `Copy of ${role.name}`.slice(0, 50) : role.name) : "",
		description: role?.description ?? "",
		scope: role?.scope ?? "national",
		permissions: role && !role.isSystem ? [...role.permissions] : [],
	};
}

export interface RoleEditorOptions {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	draft: RoleDraft;
	groups: PermissionGroup[];
	/** Read-only: the viewer may see roles but not change them. */
	readOnly: boolean;
	actor: User | null;
	onSaved: (role: Role) => void;
}

/** Role form state, permission dependencies and persistence. */
export function useRoleEditor({ open, onOpenChange, draft, groups, readOnly, actor, onSaved }: RoleEditorOptions) {
	const { toast } = useToast();
	const isSystem = draft.role?.isSystem === true;
	const locked = readOnly || isSystem;
	const [name, setName] = useState(draft.name);
	const [description, setDescription] = useState(draft.description);
	const [scope, setScope] = useState<Scope>(draft.scope);
	const [selected, setSelected] = useState<string[]>(draft.permissions);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [formError, setFormError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!open) return;
		setName(draft.name);
		setDescription(draft.description);
		setScope(draft.scope);
		setSelected(draft.permissions);
		setErrors({});
		setFormError(null);
	}, [open, draft]);

	const requires = useMemo(() => requiresMap(groups), [groups]);
	const total = useMemo(() => groups.reduce((n, g) => n + g.permissions.length, 0), [groups]);
	const labels = useMemo(() => {
		const m = new Map<string, string>();
		for (const g of groups) for (const p of g.permissions) m.set(p.code, p.label);
		return m;
	}, [groups]);
	const held = useMemo(() => new Set(actor?.permissions ?? []), [actor]);
	const mayGrant = (code: string) => actor?.isSuperAdmin === true || held.has(code);
	const ticked = (code: string) => isSystem || selected.includes(code);

	const handleSave = async () => {
		const trimmed = name.trim();
		const e: Record<string, string> = {};
		if (trimmed.length < 2 || trimmed.length > 50) e.name = "Name must be 2–50 characters";
		setErrors(e);
		setFormError(null);
		if (Object.keys(e).length) return;

		setSaving(true);
		try {
			const input = { name: trimmed, description: description.trim(), scope, permissions: selected };
			const saved = draft.role ? await updateRole(draft.role.id, input) : await createRole(input);
			toast({ title: draft.role ? `Role ${saved.name} updated` : `Role ${saved.name} created` });
			// The administrator may have edited their own role.
			void AuthService.fetchUserProfile().catch(() => {});
			onSaved(saved);
			onOpenChange(false);
		} catch (err) {
			if (err instanceof AccessApiError) {
				const fields = { ...err.fields };
				if (err.status === 409 && !fields.name) fields.name = err.message;
				setErrors(fields);
				setFormError(Object.keys(fields).length ? null : err.message);
			} else {
				setFormError(err instanceof Error ? err.message : "Could not save the role");
			}
		} finally {
			setSaving(false);
		}
	};

	const changeScope = (v: string) => {
		const next = v as Scope;
		setScope(next);
		// A NEW district role starts able to see and mark its
		// district's confidential signals; an edited role keeps
		// exactly the permissions it has.
		if (!draft.role) {
			setSelected((cur) => applyScopeDefaults(cur, next, requires, mayGrant));
		}
	};

	return {
		isSystem, locked, name, setName, description, setDescription, scope, selected, setSelected, errors,
		formError, saving, requires, total, labels, mayGrant, ticked, handleSave, changeScope,
	};
}
