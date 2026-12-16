"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { can, PERM } from "@/lib/access";
import { canAssignRole } from "@/lib/access-admin";
import { deleteRole, type Role } from "@/lib/access-api";
import type { User } from "@/lib/auth";
import { draftFor, type RoleDraft } from "@/hooks/access/use-role-editor";

/** Role-list editor and delete lifecycle, including inline retry errors. */
export function useRolesManagement(actor: User | null, onReload: () => void) {
	const { toast } = useToast();
	const canManage = can(actor, PERM.rolesManage);
	const canSee = canManage || can(actor, PERM.usersView);

	const [editorOpen, setEditorOpen] = useState(false);
	const [draft, setDraft] = useState<RoleDraft>(() => draftFor(null));
	const [deleting, setDeleting] = useState<Role | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);

	useEffect(() => setDeleteError(null), [deleting?.id]);
	/** Whether the actor may edit or delete this role (the server's rule). */
	const mayChange = (r: Role) => canManage && !r.isSystem && canAssignRole(actor, r);

	const open = (role: Role | null, duplicate = false) => {
		setDraft(draftFor(role, duplicate));
		setEditorOpen(true);
	};

	const handleDelete = async () => {
		if (!deleting || isDeleting) return;
		setIsDeleting(true);
		setDeleteError(null);
		try {
			await deleteRole(deleting.id);
			toast({ title: `Role ${deleting.name} deleted` });
			setDeleting(null);
			onReload();
		} catch (err) {
			const message = err instanceof Error ? err.message : "Could not delete the role. Please try again.";
			setDeleteError(message);
			toast({
				title: "Could not delete the role",
				description: message,
				variant: "destructive",
			});
		} finally {
			setIsDeleting(false);
		}
	};

	return {
		canManage, canSee, editorOpen, setEditorOpen, draft, deleting, setDeleting, isDeleting, deleteError,
		mayChange, open, handleDelete,
	};
}
