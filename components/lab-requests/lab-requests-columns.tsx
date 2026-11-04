import { type ColumnDef } from "@tanstack/react-table";
import { FileJson, Loader2, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTableDateTime, formatTimeAgo } from "@/lib/format-date";
import type { LabRequestRow } from "@/lib/lab-requests-api";
import { ConfidentialBadge } from "@/components/confidential";
import { CONFIDENTIAL_LABEL } from "@/lib/confidential";
import {
	canResendLabRequest,
	labDeliveryLabel,
	labDeliveryTone,
	labResultTone,
	type LabView,
} from "@/lib/lab-requests";

export interface LabColumnOptions {
	/** The account may resend (labs.request). */
	canResend: boolean;
	onResend: (row: LabRequestRow) => void;
	/** The row whose resend is in flight. */
	resendingId: number | null;
	/** Open the exact body sent to the lab. */
	onViewPayload: (row: LabRequestRow) => void;
}

function Chip({ tone, children, title }: { tone: string; children: React.ReactNode; title?: string }) {
	return (
		<span
			title={title}
			className={cn("inline-flex rounded border px-1.5 py-px text-[11px] font-medium", tone)}
		>
			{children}
		</span>
	);
}

const muted = (text: string) => <span className="text-xs text-muted-foreground">{text}</span>;

// One definition per column, picked per tab below. Server-paged and
// server-searched, so no column sorts or filters on its own.
const base = { enableSorting: false, enableColumnFilter: false } as const;

function request(options: LabColumnOptions): ColumnDef<LabRequestRow> {
	return {
		...base,
		id: "request",
		header: "Request",
		meta: { exportValue: (r: LabRequestRow) => r.requestId },
		cell: ({ row }) => (
			<span className="inline-flex items-center gap-1">
				<span className="font-mono text-xs" title={row.original.requestId}>
					{row.original.requestId.slice(0, 8)}
				</span>
				{!row.original.confidential && (
				<button
					type="button"
					onClick={() => options.onViewPayload(row.original)}
					title="View the exact body sent to the lab"
					aria-label={`View what was sent for ${row.original.alertCode}`}
					className="rounded p-0.5 text-muted-foreground hover:bg-gray-100 hover:text-uganda-red"
				>
					<FileJson className="h-3.5 w-3.5" />
				</button>
				)}
			</span>
		),
	};
}

const signal: ColumnDef<LabRequestRow> = {
	...base,
	id: "signal",
	header: "Signal",
	meta: {
		exportValue: (r: LabRequestRow) => (r.confidential ? `${r.alertCode} (${CONFIDENTIAL_LABEL})` : r.alertCode),
	},
	cell: ({ row }) => (
		<span className="inline-flex items-center gap-1.5">
			<span className="font-mono text-xs">{row.original.alertCode}</span>
			{row.original.confidential && <ConfidentialBadge district={row.original.district} restricted />}
		</span>
	),
};

const requested: ColumnDef<LabRequestRow> = {
	...base,
	id: "requested",
	header: "Requested",
	meta: { exportValue: (r: LabRequestRow) => r.createdAt },
	cell: ({ row }) => (
		<span className="text-xs" title={row.original.requestedBy ? `by ${row.original.requestedBy}` : undefined}>
			{formatTableDateTime(row.original.createdAt)}
		</span>
	),
};

const caseName: ColumnDef<LabRequestRow> = {
	...base,
	id: "caseName",
	header: "Case",
	meta: { exportValue: (r: LabRequestRow) => r.caseName },
	cell: ({ row }) => <span className="text-xs">{row.original.caseName || "—"}</span>,
};

const tests: ColumnDef<LabRequestRow> = {
	...base,
	id: "tests",
	header: "Tests",
	meta: { wrap: true, minWidth: 180, exportValue: (r: LabRequestRow) => r.testsRequested.join("; ") },
	cell: ({ row }) => <span className="text-xs">{row.original.testsRequested.join(", ")}</span>,
};

const sample: ColumnDef<LabRequestRow> = {
	...base,
	id: "sample",
	header: "Sample",
	meta: { exportValue: (r: LabRequestRow) => r.sampleType },
	cell: ({ row }) => (
		<div className="text-xs">
			{row.original.sampleType}
			{row.original.labSpecimenId && (
				<div className="font-mono text-[11px] text-muted-foreground">ID {row.original.labSpecimenId}</div>
			)}
			{row.original.sampleCollectedAt && (
				<div className="text-[11px] text-muted-foreground">
					taken {formatTableDateTime(row.original.sampleCollectedAt)}
				</div>
			)}
		</div>
	),
};

const lab: ColumnDef<LabRequestRow> = {
	...base,
	id: "lab",
	header: "Laboratory",
	meta: { exportValue: (r: LabRequestRow) => r.destinationLab },
	cell: ({ row }) => (
		<div className="text-xs">
			{row.original.destinationLab}
			{row.original.labReference && (
				<div className="font-mono text-[11px] text-muted-foreground">{row.original.labReference}</div>
			)}
		</div>
	),
};

const district: ColumnDef<LabRequestRow> = {
	...base,
	id: "district",
	header: "District",
	meta: { exportValue: (r: LabRequestRow) => r.district },
	cell: ({ row }) => <span className="text-xs">{row.original.district || "—"}</span>,
};

const sent: ColumnDef<LabRequestRow> = {
	...base,
	id: "sent",
	header: "Sent",
	meta: { exportValue: (r: LabRequestRow) => r.sentAt ?? "" },
	cell: ({ row }) => <span className="text-xs">{formatTableDateTime(row.original.sentAt, "—")}</span>,
};

const waiting: ColumnDef<LabRequestRow> = {
	...base,
	id: "waiting",
	header: "Waiting",
	// How long the lab has had it: the number worth chasing.
	cell: ({ row }) => (
		<span className="text-xs" title={formatTableDateTime(row.original.sentAt)}>
			{formatTimeAgo(row.original.sentAt, "—").replace(" ago", "")}
		</span>
	),
};

const resultState: ColumnDef<LabRequestRow> = {
	...base,
	id: "resultState",
	header: "Result",
	meta: { exportValue: (r: LabRequestRow) => r.result || "Awaiting" },
	cell: ({ row }) =>
		row.original.result ? (
			<Chip tone={labResultTone(row.original.result)}>{row.original.result}</Chip>
		) : (
			muted("Awaiting result")
		),
};

const resultReceived: ColumnDef<LabRequestRow> = {
	...base,
	id: "resultReceived",
	header: "Result received",
	meta: { exportValue: (r: LabRequestRow) => r.resultReceivedAt ?? "" },
	cell: ({ row }) => (
		<span
			className="text-xs"
			title={row.original.resultedAt ? `Tested ${formatTableDateTime(row.original.resultedAt)}` : undefined}
		>
			{formatTableDateTime(row.original.resultReceivedAt)}
		</span>
	),
};

const resultDetails: ColumnDef<LabRequestRow> = {
	...base,
	id: "resultDetails",
	header: "Details",
	meta: { wrap: true, minWidth: 220, exportValue: (r: LabRequestRow) => r.resultDetails },
	cell: ({ row }) => <span className="text-xs">{row.original.resultDetails || "—"}</span>,
};

const delivery: ColumnDef<LabRequestRow> = {
	...base,
	id: "delivery",
	header: "Delivery",
	meta: { wrap: true, minWidth: 200, exportValue: (r: LabRequestRow) => labDeliveryLabel(r) },
	cell: ({ row }) => (
		<div className="space-y-0.5">
			<Chip tone={labDeliveryTone(row.original.deliveryStatus)}>{labDeliveryLabel(row.original)}</Chip>
			{row.original.lastError && (
				<div className="text-[11px] text-red-700">{row.original.lastError}</div>
			)}
		</div>
	),
};

function resend(options: LabColumnOptions): ColumnDef<LabRequestRow> {
	return {
		...base,
		id: "resend",
		header: "Next step",
		meta: { exportable: false },
		cell: ({ row }) => {
			const r = row.original;
			// A request on a confidential signal is resent from its district.
			if (r.confidential || !options.canResend || !canResendLabRequest(r.deliveryStatus)) return muted("—");
			const busy = options.resendingId === r.id;
			return (
				<Button
					size="sm"
					variant="outline"
					className="h-6 gap-1 px-2 text-xs"
					disabled={busy}
					onClick={() => options.onResend(r)}
				>
					{busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
					Resend
				</Button>
			);
		},
	};
}

/**
 * The columns a tab shows, in the table column standard's order: the request,
 * the next step, the signal, when, what, where, then status. Each tab leads
 * with what its reader came for — the error on Failed, the result on Results.
 */
export function labRequestColumns(view: LabView, options: LabColumnOptions): ColumnDef<LabRequestRow>[] {
	return lockConfidentialRequests(tabColumns(view, options));
}

function tabColumns(view: LabView, options: LabColumnOptions): ColumnDef<LabRequestRow>[] {
	switch (view) {
		case "failed":
			return [request(options), resend(options), signal, requested, caseName, tests, sample, lab, district, delivery];
		case "pending":
			return [request(options), signal, sent, waiting, caseName, tests, sample, lab, district];
		case "results":
			return [request(options), signal, resultState, resultReceived, caseName, tests, sample, lab, district, resultDetails];
		default:
			return [request(options), signal, requested, caseName, tests, sample, lab, district, sent, resultState];
	}
}

/**
 * What a request on a confidential signal keeps outside its district: which
 * request and signal, when, where, and how delivery went. The case, tests,
 * sample, laboratory and result cells stay blank, on screen and in the export.
 */
const LOCKED_KEEP = new Set(["request", "resend", "signal", "requested", "sent", "waiting", "resultReceived", "district", "delivery"]);

function lockConfidentialRequests(columns: ColumnDef<LabRequestRow>[]): ColumnDef<LabRequestRow>[] {
	return columns.map((col) => {
		if (col.id && LOCKED_KEEP.has(col.id)) return col;
		const cell = col.cell;
		const exportValue = col.meta?.exportValue;
		return {
			...col,
			meta: {
				...col.meta,
				...(exportValue
					? { exportValue: (r: LabRequestRow) => (r.confidential ? "" : exportValue(r)) }
					: {}),
			},
			cell: (ctx) =>
				ctx.row.original.confidential ? null : typeof cell === "function" ? cell(ctx) : (cell ?? null),
		} as ColumnDef<LabRequestRow>;
	});
}
