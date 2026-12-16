import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * The read-only vocabulary of the signal details dialog: a section header, a
 * label over a value, and a label over a block of free text. Shared so a panel
 * that sits inside the dialog (the point-of-entry record) reads as part of it
 * rather than as a second design.
 */

/** A labelled section header: small consistent lucide icon + uppercase title. */
export function SectionHeader({
	icon: Icon,
	title,
	className,
}: {
	icon: LucideIcon;
	title: string;
	className?: string;
}) {
	return (
		<div className="flex items-center gap-1.5">
			<Icon className={cn("h-4 w-4 text-uganda-red", className)} />
			<h3 className="text-xs font-semibold uppercase tracking-wide text-foreground">
				{title}
			</h3>
		</div>
	);
}

/** Compact label/value pair. */
export function Field({
	label,
	value,
	children,
}: {
	label: string;
	value?: string | number | null;
	children?: ReactNode;
}) {
	return (
		<div className="min-w-0">
			<p className="text-[10px] font-medium uppercase leading-none tracking-wide text-muted-foreground">
				{label}
			</p>
			{children ?? (
				<p className="mt-0.5 truncate text-sm leading-snug text-foreground">
					{value === undefined || value === null || value === ""
						? "—"
						: value}
				</p>
			)}
		</div>
	);
}

/**
 * A label over a boxed block of free text — descriptions, notes, actions taken.
 * Six of these were spelled out inline with slightly different classes each
 * time; one component keeps them identical and renders nothing when empty.
 */
export function NoteBlock({
	label,
	value,
	className,
}: {
	label: string;
	value?: string | null;
	className?: string;
}) {
	if (!value) return null;
	return (
		<div className={className}>
			<p className="text-[10px] font-medium uppercase leading-none tracking-wide text-muted-foreground">
				{label}
			</p>
			<p className="mt-1 whitespace-pre-wrap rounded-md bg-muted px-2.5 py-1.5 text-sm leading-snug [overflow-wrap:anywhere]">
				{value}
			</p>
		</div>
	);
}
