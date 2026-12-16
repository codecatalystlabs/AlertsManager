"use client";

import { memo } from "react";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, Trash2, CircleAlert } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ConfirmDeleteDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: React.ReactNode;
	description: React.ReactNode;
	/** The specific record or saved item the user is about to delete. */
	itemName?: React.ReactNode;
	itemDescription?: React.ReactNode;
	/** Request failure shown in place so the user can retry or cancel. */
	error?: string | null;
	/** True while the delete request is in flight (drives the spinner + lock). */
	isDeleting: boolean;
	onConfirm: () => void;
	confirmLabel?: string;
	/** Label while deleting; defaults to "Deleting…". */
	confirmingLabel?: string;
	/** Show the delete icon in the header. */
	withIcon?: boolean;
	/** Restore focus to a stable control when the deleted trigger disappears. */
	onCloseAutoFocus?: (event: Event) => void;
}

/**
 * Shared confirmation for a destructive delete. Owns the "don't close while a
 * delete is mid-flight" lock, the destructive-styled action button, and the
 * spinner — the pieces every per-feature delete dialog re-implemented. Rendered
 * as a controlled sibling of any triggering menu (never nested inside
 * DropdownMenuContent, which breaks the portal/focus handoff).
 */
export const ConfirmDeleteDialog = memo<ConfirmDeleteDialogProps>(
	({
		open,
		onOpenChange,
		title,
		description,
		itemName,
		itemDescription,
		error,
		isDeleting,
		onConfirm,
		confirmLabel = "Delete",
		confirmingLabel = "Deleting…",
		withIcon = true,
		onCloseAutoFocus,
	}) => (
		<AlertDialog
			open={open}
			onOpenChange={(next) => {
				if (!isDeleting) onOpenChange(next);
			}}
		>
			<AlertDialogContent
				// Confirmations need a compact width, overriding the form dialogs' 78vw floor.
				className="flex max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] min-w-0 max-w-md flex-col gap-0 overflow-hidden rounded-xl border-border bg-background p-0 shadow-2xl sm:rounded-xl"
				aria-busy={isDeleting}
				onCloseAutoFocus={onCloseAutoFocus}
				onEscapeKeyDown={(event) => {
					if (isDeleting) event.preventDefault();
				}}
			>
				<div className="min-h-0 space-y-5 overflow-y-auto overscroll-contain p-5 sm:p-6">
					<AlertDialogHeader className="flex-row items-start gap-3 space-y-0 text-left">
						{withIcon && (
							<span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-destructive/15 bg-destructive/10 text-destructive" aria-hidden>
								<Trash2 className="h-5 w-5" />
							</span>
						)}
						<div className="min-w-0 space-y-2">
							<AlertDialogTitle className="text-lg font-semibold leading-snug tracking-tight [overflow-wrap:anywhere]">{title}</AlertDialogTitle>
							<AlertDialogDescription asChild>
								<div className="text-sm leading-relaxed [overflow-wrap:anywhere]">
									{itemName && (
										<span className="sr-only">
											{itemName}{itemDescription && <> — {itemDescription}</>}.{" "}
										</span>
									)}
									{description}
								</div>
							</AlertDialogDescription>
						</div>
					</AlertDialogHeader>
					{itemName && (
						<div aria-hidden className="rounded-lg border border-border bg-muted/40 px-4 py-3 [overflow-wrap:anywhere]">
							<p className="text-sm font-semibold text-foreground">{itemName}</p>
							{itemDescription && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{itemDescription}</p>}
						</div>
					)}
					{error && (
						<div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2.5 text-sm leading-relaxed text-foreground">
							<CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden />
							<span className="min-w-0 [overflow-wrap:anywhere]">{error}</span>
						</div>
					)}
				</div>
				<AlertDialogFooter className="shrink-0 gap-2 border-t border-border bg-muted/30 px-5 py-4 sm:space-x-0 sm:px-6">
					<AlertDialogCancel disabled={isDeleting} className="mt-0 h-10 w-full min-w-24 sm:w-auto">Cancel</AlertDialogCancel>
					<AlertDialogAction
						onClick={(e) => {
							// Keep the dialog mounted through the async delete; the
							// caller closes it on success.
							e.preventDefault();
							if (!isDeleting) onConfirm();
						}}
						disabled={isDeleting}
						className={cn(buttonVariants({ variant: "destructive" }), "h-10 w-full min-w-28 sm:w-auto")}
					>
						{isDeleting ? (
							<Loader2 className="h-4 w-4 animate-spin" aria-hidden />
						) : (
							<Trash2 className="h-4 w-4" aria-hidden />
						)}
						<span aria-live="polite">{isDeleting ? confirmingLabel : confirmLabel}</span>
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	)
);
ConfirmDeleteDialog.displayName = "ConfirmDeleteDialog";
