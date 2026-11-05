import React, { memo, useMemo } from "react";
import type { ColumnDef, ColumnFiltersState } from "@tanstack/react-table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
	DataTable,
	TextSummaryCell,
	WhenCell,
	dateRangeFilter,
	exactStringFilter,
	textIncludesFilter,
} from "@/components/ui/data-table";
import {
	resolveRegisterRef,
	type EidsrMessage,
} from "@/lib/eidsr-message-normalize";
import { LAYOUT } from "@/constants/layout";
import { can, PERM } from "@/lib/access";
import { useCurrentUser } from "@/hooks/use-current-user";
import { RawInformationCell } from "@/components/eidsr-alerts/raw-information-cell";
import { formatDateTime, formatTimeAgo } from "@/lib/format-date";
import { reportedAt } from "@/lib/signal-received";
import { hiddenByDefault } from "@/lib/table-columns";
import { arrivedRecently } from "@/lib/signal-origin";
import { LOCKED_ROW_CLASS, lockRestrictedColumns } from "@/components/confidential";
import { LOCKED_FEED_TEXT, isRestricted } from "@/lib/confidential";
import {
	Eye,
	MoreHorizontal,
	Pencil,
	Send,
} from "lucide-react";

interface EidsrAlertsTableProps {
	messages: EidsrMessage[];
	totalCount: number;
	page: number;
	pageSize: number;
	totalPages: number;
	isLoading?: boolean;
	onPageChange: (page: number) => void;
	onPageSizeChange: (pageSize: number) => void;
	onInAlertsFilterChange?: (filter: "all" | "linked" | "unlinked") => void;
	/** Receives per-column header filter changes so they query the whole dataset. */
	onColumnFiltersChange?: (filters: ColumnFiltersState) => void;
	/** Bumped when the filter bar is cleared, to also clear the header funnels. */
	filtersResetKey?: number;
	onView: (message: EidsrMessage) => void;
	onEdit: (message: EidsrMessage) => void;
	/** Opens the log-into-Raw-Information dialog (for signals not yet in it). */
	onMove: (message: EidsrMessage) => void;
	/**
	 * Start of the sync that just finished on this page (ISO). Rows the mirror
	 * first saw at or after it arrived in that sync and are highlighted.
	 */
	highlightSince?: string | null;
}

/** Arrived in the sync that started at `since` (both ISO timestamps). */
function arrivedInSync(message: EidsrMessage, since: string | null | undefined): boolean {
	if (!since || !message.createdAt) return false;
	const at = new Date(message.createdAt).getTime();
	const start = new Date(since).getTime();
	return Number.isFinite(at) && Number.isFinite(start) && at >= start;
}

/** Contact details, off by default per the column standard (lib/table-columns.ts). */
const EIDSR_HIDDEN_COLUMNS = hiddenByDefault("personReporting", "contactNumber");

/**
 * What the locked row of a message behind a confidential signal keeps: when it
 * came, where from, its register link and sync time. The message cell says
 * why it is empty; the reporter and phone stay blank.
 */
const EIDSR_LOCKED_KEEP = ["date", "messageText", "location", "inRegister", "synced"] as const;

function createColumns(handlers: Parameters<typeof baseColumns>[0]): ColumnDef<EidsrMessage>[] {
	return lockRestrictedColumns(baseColumns(handlers), {
		keep: EIDSR_LOCKED_KEEP,
		district: (row) => row.alertCaseDistrict || row.forwardedToDistrict,
	});
}

function baseColumns(handlers: {
	onView: (m: EidsrMessage) => void;
	onEdit: (m: EidsrMessage) => void;
	onMove: (m: EidsrMessage) => void;
	/** What the account's role allows (lib/access). */
	canMove: boolean;
	canEdit: boolean;
	/** Start of the sync just finished here; its arrivals get a "New" tag. */
	highlightSince?: string | null;
}): ColumnDef<EidsrMessage>[] {
	return [
		{
			accessorKey: "id",
			header: "ID",
			enableColumnFilter: false,
			// This sync's arrivals are tagged, not tinted: the tag keeps "what
			// just came in" findable after paging without colouring the row.
			cell: ({ row }) => (
				<span className="inline-flex items-center gap-1.5">
					<span className="font-medium tabular-nums">{row.original.id}</span>
					{arrivedInSync(row.original, handlers.highlightSince) && (
						<span
							className="rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-primary"
							title="Arrived in the sync that just finished"
						>
							New
						</span>
					)}
				</span>
			),
		},
		// WHEN, then WHAT, then WHERE — the column standard (lib/table-columns.ts).
		{
			id: "date",
			accessorFn: (row) => row.receivedAt || row.createdAt || "",
			// The reporter's own time, as eIDSR has it (date only when that is all
			// it recorded). Distinct from "Synced", which is when it reached us.
			header: "Reported",
			filterFn: dateRangeFilter,
			meta: {
				filterVariant: "dateRange",
			},
			cell: ({ row }) => {
				const { at, hasTime } = reportedAt(row.original.receivedAt || row.original.createdAt);
				return <WhenCell value={at} hasTime={hasTime} />;
			},
		},
		{
			accessorKey: "messageText",
			header: "Message",
			// No dedicated server filter — searchable via the top filter bar.
			enableColumnFilter: false,
			cell: ({ row }) =>
				isRestricted(row.original) ? (
					<span className="text-xs italic text-muted-foreground">{LOCKED_FEED_TEXT}</span>
				) : (
					<TextSummaryCell text={row.original.messageText} />
				),
		},
		{
			id: "location",
			accessorFn: (row) =>
				[row.village, row.alertCaseDistrict].filter(Boolean).join(", "),
			header: "Location",
			filterFn: textIncludesFilter,
			meta: {
				filterPlaceholder: "District",
			},
			cell: ({ row }) => {
				const text = [row.original.village, row.original.alertCaseDistrict]
					.filter(Boolean)
					.join(", ");
				return (
					<span
						className="block max-w-[200px] truncate"
						title={text || undefined}
					>
						{text || "—"}
					</span>
				);
			},
		},
		{
			// Where it went — the status column of the standard
			// (lib/table-columns.ts). With contact details hidden the table no
			// longer scrolls it out of view.
			id: "inRegister",
			accessorFn: (row) =>
				resolveRegisterRef(row) != null ? "moved" : "not_moved",
			header: "Raw Information",
			filterFn: exactStringFilter,
			meta: {
				filterVariant: "select",
				filterOptions: [
					{ value: "moved", label: "In Raw Information" },
					{ value: "not_moved", label: "Not logged" },
				],
			},
			cell: ({ row }) => <RawInformationCell message={row.original} />,
		},
		{
			// When the mirror first saw it — the order the list is in, so the
			// newest sync's arrivals read as the top block of the table.
			id: "synced",
			header: "Synced",
			enableColumnFilter: false,
			cell: ({ row }) => {
				const at = row.original.createdAt;
				return (
					<span
						className="inline-flex items-center gap-1 whitespace-nowrap text-xs text-muted-foreground"
						title={at ? `Synced ${formatDateTime(at)}` : undefined}
					>
						{formatTimeAgo(at, "—")}
						{arrivedRecently(at) && (
							<span className="rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold uppercase tracking-wide text-primary">
								New
							</span>
						)}
					</span>
				);
			},
		},
		// Contact details: hidden by default (EIDSR_HIDDEN_COLUMNS).
		{
			accessorKey: "personReporting",
			header: "Reporter",
			// No dedicated server filter — searchable via the top filter bar.
			enableColumnFilter: false,
			cell: ({ row }) => row.original.personReporting || "—",
		},
		{
			accessorKey: "contactNumber",
			header: "Phone",
			// No dedicated server filter — searchable via the top filter bar.
			enableColumnFilter: false,
			cell: ({ row }) => row.original.contactNumber || "—",
		},
		{
			id: "actions",
			header: () => <span className="sr-only">Actions</span>,
			enableColumnFilter: false,
			cell: ({ row }) => {
				const m = row.original;
				// Once a signal has its Raw Information row there is nothing left
				// to move: the server would refuse a second one (409). The row's
				// column links to where it is.
				const canMove = handlers.canMove && resolveRegisterRef(m) == null;

				return (
					<div className="text-right">
						<DropdownMenu>
							<DropdownMenuTrigger asChild>
								<Button
									variant="ghost"
									className="h-8 w-8 p-0 hover:bg-uganda-yellow/10"
									aria-label={`Actions for 6767 message ${m.id}`}
								>
									<span className="sr-only">Open menu</span>
									<MoreHorizontal className="h-4 w-4" />
								</Button>
							</DropdownMenuTrigger>
							<DropdownMenuContent align="end">
								<DropdownMenuLabel>Actions</DropdownMenuLabel>
								<DropdownMenuItem
									className="flex items-center gap-2"
									onClick={() => handlers.onView(m)}
								>
									<Eye className="h-4 w-4" />
									View details
								</DropdownMenuItem>
								{handlers.canEdit && (
									<DropdownMenuItem
										className="flex items-center gap-2"
										onClick={() => handlers.onEdit(m)}
									>
										<Pencil className="h-4 w-4" />
										Edit
									</DropdownMenuItem>
								)}
								{canMove && (
									<>
										<DropdownMenuSeparator />
										<DropdownMenuItem
											className="flex items-center gap-2"
											onClick={() => handlers.onMove(m)}
										>
											<Send className="h-4 w-4" />
											Log into Raw Information
										</DropdownMenuItem>
									</>
								)}
							</DropdownMenuContent>
						</DropdownMenu>
					</div>
				);
			},
		},
	];
}

export const EidsrAlertsTable = memo<EidsrAlertsTableProps>(
	({
		messages,
		totalCount,
		page,
		pageSize,
		totalPages,
		isLoading = false,
		onPageChange,
		onPageSizeChange,
		onInAlertsFilterChange,
		onColumnFiltersChange,
		filtersResetKey,
		onView,
		onEdit,
		onMove,
		highlightSince,
	}) => {
		const user = useCurrentUser();
		const canMove = can(user, PERM.eidsrMove);
		const canEdit = can(user, PERM.eidsrEdit);
		const columns = useMemo(
			() =>
				createColumns({
					onView,
					onEdit,
					onMove,
					canMove,
					canEdit,
					highlightSince,
				}),
			[onView, onEdit, onMove, canMove, canEdit, highlightSince]
		);
		// This table is server-paginated, so header filters run server-side
		// (manualFiltering): onColumnFiltersChange routes them to the hook, which
		// re-queries the WHOLE dataset, not just the loaded page. Only the columns
		// the backend can filter expose a funnel (Raw Information, Location,
		// Reported); the free-text columns opt out (enableColumnFilter: false) and
		// stay searchable via the dedicated EidsrAlertsFilters bar, which also
		// still filters by eIDSR status. The legacy onInAlertsFilterChange prop is
		// kept for API compatibility but unused — the Raw Information column
		// header filter covers it.
		void onInAlertsFilterChange;

		return (
			<Card className={LAYOUT.card}>
				<CardHeader className={LAYOUT.cardHeader}>
					<CardTitle className={LAYOUT.cardTitle}>
						6767 messages ({totalCount.toLocaleString()})
					</CardTitle>
				</CardHeader>
				<CardContent className={LAYOUT.cardContent}>
					<DataTable
						id="eidsr-6767"
						columns={columns}
						initialState={{ columnVisibility: EIDSR_HIDDEN_COLUMNS }}
						data={messages}
						enableHeaderFilters
						manualFiltering
						onColumnFiltersChange={onColumnFiltersChange}
						filtersResetKey={filtersResetKey}
						pageSize={pageSize}
						manualPagination
						pageCount={totalPages}
						totalRowCount={totalCount}
						pageIndex={page - 1}
						onPageChange={(pageIndex) => onPageChange(pageIndex + 1)}
						onPageSizeChange={onPageSizeChange}
						isLoading={isLoading}
						getRowClassName={(row) =>
							isRestricted(row.original) ? LOCKED_ROW_CLASS : undefined
						}
					/>
				</CardContent>
			</Card>
		);
	}
);

EidsrAlertsTable.displayName = "EidsrAlertsTable";
