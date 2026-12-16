"use client";

import { memo } from "react";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";

interface DeleteAlertDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Display code, e.g. "ALT6178". */
	alertCode: string;
	/** Optional case name shown for context. */
	caseName?: string | null;
	/** True while the delete request is in flight (drives the spinner + lock). */
	isDeleting: boolean;
	onConfirm: () => void;
	error?: string | null;
	onCloseAutoFocus?: (event: Event) => void;
}

/**
 * Confirmation for deleting an alert. Thin wrapper over the shared
 * ConfirmDeleteDialog with alert-specific copy.
 */
export const DeleteAlertDialog = memo<DeleteAlertDialogProps>(
	({ open, onOpenChange, alertCode, caseName, isDeleting, onConfirm, error, onCloseAutoFocus }) => (
		<ConfirmDeleteDialog
			open={open}
			onOpenChange={onOpenChange}
			onCloseAutoFocus={onCloseAutoFocus}
			isDeleting={isDeleting}
			onConfirm={onConfirm}
			confirmLabel="Delete signal"
			confirmingLabel="Deleting…"
			title="Delete signal?"
			itemName={alertCode}
			itemDescription={caseName}
			description="This signal will be permanently deleted. This action cannot be undone."
			error={error}
		/>
	)
);
DeleteAlertDialog.displayName = "DeleteAlertDialog";
