"use client";

import { useEffect, useState } from "react";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import type { EidsrMessage } from "@/lib/eidsr-message-normalize";
import { useToast } from "@/hooks/use-toast";

interface EidsrMessageDeleteDialogProps {
	isOpen: boolean;
	onClose: () => void;
	message: EidsrMessage | null;
	onConfirm: (id: number) => Promise<void>;
}

export function EidsrMessageDeleteDialog({
	isOpen,
	onClose,
	message,
	onConfirm,
}: EidsrMessageDeleteDialogProps) {
	const { toast } = useToast();
	const [deleting, setDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);

	useEffect(() => setDeleteError(null), [message?.id, isOpen]);

	const handleDelete = async () => {
		if (!message || deleting) return;
		setDeleting(true);
		setDeleteError(null);
		try {
			await onConfirm(message.id);
			toast({
				title: "Message deleted",
				description: `EIDSR SMS #${message.id} was removed.`,
			});
			onClose();
		} catch (err) {
			const msg =
				err instanceof Error ? err.message : "Failed to delete message";
			setDeleteError(msg);
			toast({ title: "Delete failed", description: msg, variant: "destructive" });
		} finally {
			setDeleting(false);
		}
	};

	return (
		<ConfirmDeleteDialog
			open={isOpen}
			onOpenChange={(open) => !open && onClose()}
			isDeleting={deleting}
			onConfirm={() => void handleDelete()}
			title="Delete EIDSR message?"
			itemName={message ? `EIDSR SMS #${message.id}` : undefined}
			itemDescription={message?.personReporting ? `Reported by ${message.personReporting}` : undefined}
			description="This message will be permanently deleted. This action cannot be undone."
			error={deleteError}
			confirmLabel="Delete message"
			confirmingLabel="Deleting…"
		/>
	);
}
