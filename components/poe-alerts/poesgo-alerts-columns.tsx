import Link from "next/link";
import { type ColumnDef } from "@tanstack/react-table";

import { RiskBadge } from "@/components/risk";
import { cn } from "@/lib/utils";
import { formatTableDateTime } from "@/lib/format-date";
import { STAGE_ALERT, STAGE_RISK, STAGE_TRIAGE, stageLabel } from "@/lib/pipeline";
import { poesgoStatusLabel, type PoesgoAlertRow } from "@/lib/poesgo";
import { poesgoRiskColor, poesgoRiskName } from "@/lib/poesgo-filters";

// Server-paged and server-searched, so no column sorts or filters on its own.
const base = { enableSorting: false, enableColumnFilter: false } as const;

const TONE = {
	late: "border-red-200 bg-red-50 text-red-700",
	soon: "border-amber-200 bg-amber-50 text-amber-800",
	waiting: "border-sky-200 bg-sky-50 text-sky-700",
	quiet: "border-slate-300 bg-slate-100 text-slate-700",
} as const;

function Chip({ tone, title, children }: { tone: string; title?: string; children: React.ReactNode }) {
	return (
		<span
			title={title}
			className={cn(
				"inline-flex whitespace-nowrap rounded border px-1.5 py-px text-[11px] font-medium",
				tone
			)}
		>
			{children}
		</span>
	);
}

/** "5 h", "40 min", "2 d": a span of time, without a direction. */
export function spanLabel(ms: number): string {
	const minutes = Math.max(1, Math.round(Math.abs(ms) / 60000));
	if (minutes < 60) return `${minutes} min`;
	const hours = Math.round(minutes / 60);
	if (hours < 48) return `${hours} h`;
	return `${Math.round(hours / 24)} d`;
}

/** Where a waiting risk assessment stands against its 24 hours. */
export function riskDueState(
	dueAt: string | null,
	now: number = Date.now()
): { label: string; tone: string } | null {
	if (!dueAt) return null;
	const due = new Date(dueAt).getTime();
	if (!Number.isFinite(due)) return null;
	const left = due - now;
	if (left < 0) return { label: `Risk assessment overdue by ${spanLabel(left)}`, tone: TONE.late };
	return {
		label: `Risk assessment due in ${spanLabel(left)}`,
		tone: left < 6 * 60 * 60 * 1000 ? TONE.soon : TONE.waiting,
	};
}

/** The register list the signal is in, narrowed to that signal. */
export function signalHref(row: PoesgoAlertRow): string {
	const list =
		row.stage && row.stage !== STAGE_ALERT ? `stage=${encodeURIComponent(row.stage)}` : "view=all";
	return `/dashboard/signal-logs?${list}&alert_id=${row.registerAlertId}`;
}

function standing(row: PoesgoAlertRow): string {
	if (row.stage === STAGE_RISK) return riskDueState(row.riskAssessmentDueAt)?.label ?? "Awaiting risk assessment";
	if (row.riskLevel) return `Risk assessed: ${row.riskLevel}`;
	return stageLabel(row.stage) ?? "";
}

export const poesgoAlertColumns: ColumnDef<PoesgoAlertRow>[] = [
	{
		...base,
		id: "signal",
		header: "Signal",
		meta: { exportValue: (r: PoesgoAlertRow) => r.alertCode },
		cell: ({ row }) => (
			<div className="text-xs">
				<Link
					href={signalHref(row.original)}
					title={`Open ${row.original.alertCode} in the Signal Register`}
					className="rounded-sm font-mono font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					{row.original.alertCode}
				</Link>
				{row.original.poesgoAlertId > 0 && (
					<div className="text-[11px] text-muted-foreground">poesGo #{row.original.poesgoAlertId}</div>
				)}
			</div>
		),
	},
	{
		...base,
		id: "standing",
		header: "Stands at",
		meta: { exportValue: standing },
		cell: ({ row }) => {
			const r = row.original;
			if (r.stage === STAGE_RISK) {
				const due = riskDueState(r.riskAssessmentDueAt);
				return due ? (
					<Chip tone={due.tone} title={`Due ${formatTableDateTime(r.riskAssessmentDueAt)}`}>
						{due.label}
					</Chip>
				) : (
					<Chip tone={TONE.waiting}>Awaiting risk assessment</Chip>
				);
			}
			if (r.riskLevel) return <RiskBadge level={r.riskLevel} />;
			const label = stageLabel(r.stage);
			if (!label) return <span className="text-xs text-muted-foreground">—</span>;
			return <Chip tone={r.stage === STAGE_TRIAGE ? TONE.waiting : TONE.quiet}>{label}</Chip>;
		},
	},
	{
		...base,
		id: "poe",
		header: "Point of entry",
		meta: { wrap: true, minWidth: 160, exportValue: (r: PoesgoAlertRow) => `${r.poeName} (${r.poeCode})` },
		cell: ({ row }) => (
			<div className="text-xs [overflow-wrap:anywhere]">
				{row.original.poeName || "—"}
				{row.original.poeCode && (
					<div className="font-mono text-[11px] text-muted-foreground">{row.original.poeCode}</div>
				)}
			</div>
		),
	},
	{
		...base,
		id: "district",
		header: "District",
		meta: { exportValue: (r: PoesgoAlertRow) => r.district },
		cell: ({ row }) =>
			row.original.district ? (
				<span className="text-xs">{row.original.district}</span>
			) : (
				<Chip
					tone={TONE.soon}
					title="The point of entry named a district this system does not have. Open the signal and set its district."
				>
					No district
				</Chip>
			),
	},
	{
		// poesGo's own screening risk, which the filter and the dashboard use;
		// "Stands at" is the district's later assessment, on the register's scale.
		...base,
		id: "poesgoRisk",
		header: "Risk at the POE",
		meta: { exportValue: (r: PoesgoAlertRow) => poesgoRiskName(r.poesgoRiskLevel) },
		cell: ({ row }) => {
			const level = row.original.poesgoRiskLevel;
			if (!level) return <span className="text-xs text-muted-foreground">—</span>;
			return (
				<span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs">
					<span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: poesgoRiskColor(level) }} />
					{poesgoRiskName(level)}
				</span>
			);
		},
	},
	{
		...base,
		id: "raised",
		header: "Raised at the POE",
		meta: { exportValue: (r: PoesgoAlertRow) => r.raisedAt },
		cell: ({ row }) => (
			<span
				className="whitespace-nowrap text-xs tabular-nums"
				title={`Received here ${formatTableDateTime(row.original.receivedAt)}`}
			>
				{formatTableDateTime(row.original.raisedAt, "—")}
			</span>
		),
	},
	{
		...base,
		id: "poesgoStatus",
		header: "In poesGo",
		meta: { exportValue: (r: PoesgoAlertRow) => poesgoStatusLabel(r.poesgoStatus) },
		cell: ({ row }) => (
			<span className="text-xs text-muted-foreground">
				{poesgoStatusLabel(row.original.poesgoStatus) || "—"}
			</span>
		),
	},
];
