"use client";

import type { CellContext, ColumnDef } from "@tanstack/react-table";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useCurrentUser } from "@/hooks/use-current-user";
import { lockedByPeopleList } from "@/lib/access";
import { cn } from "@/lib/utils";
import {
	CONFIDENTIAL_LABEL,
	type ConfidentialFlags,
	confidentialHint,
	isConfidentialRow,
	isInConfidentialDistrict,
	isPeopleOnly,
	isRestricted,
	restrictedHint,
} from "@/lib/confidential";

/**
 * The confidential mark, everywhere a signal appears. Neutral rather than a
 * status colour on purpose: it is not good or bad news about the signal, it
 * says who may read it — so it must not compete with the SLA tint, the
 * verification chips or the crimson actions.
 */
const BADGE_CLASS =
	"gap-1 whitespace-nowrap border border-foreground/20 bg-muted px-1.5 py-0 text-[10px] font-medium text-foreground hover:bg-muted";

function HintTooltip({ hint, children }: { hint: string; children: React.ReactElement }) {
	return (
		<TooltipProvider delayDuration={150}>
			<Tooltip>
				<TooltipTrigger asChild>{children}</TooltipTrigger>
				<TooltipContent side="top" className="max-w-xs whitespace-normal text-xs">
					{hint}
				</TooltipContent>
			</Tooltip>
		</TooltipProvider>
	);
}

/**
 * "Confidential" chip with the reason on hover, focus and tap. `restricted`
 * switches the wording to the outsider's: you cannot open this one — and, for
 * a colleague of the district itself, that it is limited to chosen people.
 */
export function ConfidentialBadge({
	district,
	restricted = false,
	peopleOnly = false,
	districtWide = false,
	interactive = true,
	className,
}: {
	district?: string | null;
	restricted?: boolean;
	/** A signal the viewer CAN open that is limited to chosen people. */
	peopleOnly?: boolean;
	/**
	 * A signal the viewer CAN open because they are on its confidential
	 * district's list (and it is not confidential on its own).
	 */
	districtWide?: boolean;
	/**
	 * false where the reason is already spelled out beside it (the details
	 * dialog's notice): a plain chip, not a focus stop — a dialog focuses its
	 * first focusable element on open, which would pop the tooltip over the title.
	 */
	interactive?: boolean;
	className?: string;
}) {
	const user = useCurrentUser();
	const hint = restricted
		? restrictedHint(district, lockedByPeopleList(user, district))
		: confidentialHint(district, peopleOnly, districtWide);
	if (!interactive) {
		return (
			<Badge className={cn(BADGE_CLASS, className)}>
				<Lock className="h-3 w-3" aria-hidden />
				{CONFIDENTIAL_LABEL}
			</Badge>
		);
	}
	return (
		<HintTooltip hint={hint}>
			<Badge
				tabIndex={0}
				aria-label={hint}
				className={cn(
					BADGE_CLASS,
					"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
					className
				)}
			>
				<Lock className="h-3 w-3" aria-hidden />
				{CONFIDENTIAL_LABEL}
			</Badge>
		</HintTooltip>
	);
}

/**
 * What a locked row shows where its actions menu would be: a lock, not a menu
 * of things the API would refuse.
 */
export function LockedRowMark({ district }: { district?: string | null }) {
	const user = useCurrentUser();
	const hint = restrictedHint(district, lockedByPeopleList(user, district));
	return (
		<HintTooltip hint={hint}>
			<span
				tabIndex={0}
				role="img"
				aria-label={hint}
				className="inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
			>
				<Lock className="h-3.5 w-3.5" aria-hidden />
			</span>
		</HintTooltip>
	);
}

interface LockOptions<T> {
	/** Columns a locked row still shows (its id, when, where, pipeline position). */
	keep: readonly string[];
	/** The id column: gets the Confidential badge on every confidential row. */
	idColumn?: string;
	/** The actions column: a lock instead of the menu on a locked row. */
	actionsColumn?: string;
	/** Where the row is, for the badge's wording. */
	district?: (row: T) => string | null | undefined;
}

function columnId<T>(col: ColumnDef<T>): string | undefined {
	const c = col as { id?: string; accessorKey?: string };
	return c.id ?? (typeof c.accessorKey === "string" ? c.accessorKey : undefined);
}

function renderOriginal<T>(col: ColumnDef<T>, ctx: CellContext<T, unknown>): React.ReactNode {
	const cell = col.cell;
	if (typeof cell === "function") return cell(ctx);
	if (cell !== undefined) return cell;
	const value = ctx.getValue();
	return value == null ? null : String(value);
}

/**
 * Wraps a table's columns so a locked placeholder row (`restricted`) shows
 * only the columns in `keep`, a lock in place of its actions and the
 * Confidential badge beside its id — and so a confidential row the viewer CAN
 * see carries the badge too. Every other cell of a locked row is empty: the
 * API sent nothing to put there, and a default ("Direct", "Unknown", "Pending")
 * would state something untrue about the signal.
 */
export function lockRestrictedColumns<T extends ConfidentialFlags>(
	columns: ColumnDef<T>[],
	{ keep, idColumn = "id", actionsColumn = "actions", district }: LockOptions<T>
): ColumnDef<T>[] {
	const kept = new Set(keep);
	return columns.map((col) => {
		const id = columnId(col);
		if (id === idColumn) {
			return {
				...col,
				cell: (ctx: CellContext<T, unknown>) => {
					const row = ctx.row.original;
					const original = renderOriginal(col, ctx);
					if (!isConfidentialRow(row)) return original;
					return (
						<span className="inline-flex items-center gap-1.5">
							{original}
							<ConfidentialBadge
								district={district?.(row)}
								restricted={isRestricted(row)}
								peopleOnly={isPeopleOnly(row)}
								districtWide={isInConfidentialDistrict(row) && row.isConfidential !== true}
							/>
						</span>
					);
				},
			} as ColumnDef<T>;
		}
		if (id === actionsColumn) {
			return {
				...col,
				cell: (ctx: CellContext<T, unknown>) =>
					isRestricted(ctx.row.original) ? (
						<LockedRowMark district={district?.(ctx.row.original)} />
					) : (
						renderOriginal(col, ctx)
					),
			} as ColumnDef<T>;
		}
		if (id !== undefined && kept.has(id)) return col;
		return {
			...col,
			cell: (ctx: CellContext<T, unknown>) =>
				isRestricted(ctx.row.original) ? null : renderOriginal(col, ctx),
		} as ColumnDef<T>;
	});
}

/** Row tint for a locked placeholder: quieter, so it reads as "not yours". */
export const LOCKED_ROW_CLASS = "text-muted-foreground";
