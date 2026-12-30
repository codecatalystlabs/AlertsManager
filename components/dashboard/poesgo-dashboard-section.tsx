"use client";

import { memo, useMemo } from "react";
import Link from "next/link";
import { Activity, CalendarRange, DoorOpen, ListChecks, MapPin, ShieldAlert, type LucideIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, type ChartConfig } from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { ErrorAlert } from "@/components/dashboard/error-alert";
import { LAYOUT } from "@/constants/layout";
import { usePoesgoSummary } from "@/hooks/use-poesgo";
import type { DashboardScope } from "@/hooks/use-dashboard-scope";
import type { PoesgoBucket, PoesgoSeriesPoint, PoesgoSummary } from "@/lib/poesgo";
import {
	EMPTY_POESGO_FILTERS,
	POESGO_RISKS,
	poesgoRiskColor,
	poesgoRiskName,
	poesgoStageName,
	poesgoTableHref,
	withPick,
	type PoesgoFilters,
	type PoesgoListFilter,
} from "@/lib/poesgo-filters";
import { cn } from "@/lib/utils";

/** The most rows a ranked list shows; the rest are counted in a line beneath. */
const TOP_ROWS = 8;
const CHART_HEIGHT = 240;

const SERIES = [
	...POESGO_RISKS.map((r) => ({ key: r.value.toLowerCase() as keyof PoesgoSeriesPoint, label: r.label, color: r.color })),
	{ key: "other" as const, label: "Not stated", color: "#64748b" },
];

const FOCUS =
	"focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

/** "1 alert", "98,765 alerts": a count as a screen reader should hear it. */
const alertsOf = (n: number) => `${n.toLocaleString()} alert${n === 1 ? "" : "s"}`;

/** 1,500 as "1.5K": an axis label has to fit whatever the count turns out to be. */
const compactNumber = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const compact = (n: number) => compactNumber.format(n);

/** "2026-12-15" as "15 Dec", read as a calendar day so no time zone can move it. */
function dayLabel(date: string): string {
	const [y, m, d] = date.split("-").map(Number);
	if (!y || !m || !d) return date;
	return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function pointLabel(date: string, granularity: PoesgoSummary["granularity"]): string {
	return granularity === "week" ? `Week of ${dayLabel(date)}` : dayLabel(date);
}

function Empty({ message, height }: { message: string; height?: number }) {
	return (
		<div
			className="flex items-center justify-center rounded-lg border border-dashed bg-muted/30 px-4 text-center text-sm text-muted-foreground"
			style={height ? { height } : { minHeight: 96 }}
		>
			{message}
		</div>
	);
}

/* ------------------------------------------------------------ ranked list */

interface BarListProps {
	buckets: PoesgoBucket[];
	/** The filter a row opens the table with, given the row. */
	href: (bucket: PoesgoBucket) => string;
	/** What a row's link is called to a screen reader. */
	linkLabel: (bucket: PoesgoBucket) => string;
	/** Row label, when it is not the bucket's own. */
	label?: (bucket: PoesgoBucket) => string;
	color?: (bucket: PoesgoBucket) => string;
	/** Keep the given order instead of the biggest first. */
	ordered?: boolean;
	loading?: boolean;
	emptyText: string;
}

/**
 * A ranked breakdown as rows rather than as chart axes: a name can be as long
 * as it is, and every row is a link to the alerts it counted. Length carries
 * the count; the figure is also written, so nothing is read from colour or
 * from length alone.
 */
function BarList({ buckets, href, linkLabel, label, color, ordered, loading, emptyText }: BarListProps) {
	if (loading) {
		return (
			<div className="space-y-3" aria-hidden>
				{[0, 1, 2, 3].map((i) => (
					<Skeleton key={i} className="h-8 w-full" />
				))}
			</div>
		);
	}
	if (buckets.length === 0) return <Empty message={emptyText} />;

	const rows = ordered ? buckets : buckets.slice(0, TOP_ROWS);
	const hidden = ordered ? 0 : buckets.length - rows.length;
	const hiddenAlerts = buckets.slice(rows.length).reduce((n, b) => n + b.count, 0);
	const max = Math.max(...buckets.map((b) => b.count), 1);

	return (
		<>
			<ul className="space-y-0.5">
				{rows.map((bucket) => {
					const text = label ? label(bucket) : bucket.label;
					return (
						<li key={bucket.key || "none"}>
							<Link
								href={href(bucket)}
								aria-label={linkLabel(bucket)}
								title={`${text}: ${bucket.count.toLocaleString()}. Open these in the table.`}
								className={cn("group block rounded-md px-1.5 py-1 hover:bg-muted/60", FOCUS)}
							>
								<span className="flex items-baseline justify-between gap-3 text-xs">
									<span className="min-w-0 truncate text-foreground">{text}</span>
									<span className="shrink-0 font-semibold tabular-nums text-foreground">
										{bucket.count.toLocaleString()}
									</span>
								</span>
								<span aria-hidden className="mt-1 block h-1.5 rounded-full bg-muted">
									<span
										className="block h-full rounded-full"
										style={{
											width: `${Math.max((bucket.count / max) * 100, 2)}%`,
											backgroundColor: color ? color(bucket) : "#475569",
										}}
									/>
								</span>
							</Link>
						</li>
					);
				})}
			</ul>
			{hidden > 0 && (
				<p className="mt-2 px-1.5 text-[11px] text-muted-foreground">
					and {hidden.toLocaleString()} more with {hiddenAlerts.toLocaleString()} alert{hiddenAlerts === 1 ? "" : "s"}
				</p>
			)}
		</>
	);
}

/* --------------------------------------------------------------- the chart */

function RaisedTooltip({
	active,
	payload,
	granularity,
}: {
	active?: boolean;
	payload?: { payload: PoesgoSeriesPoint }[];
	granularity: PoesgoSummary["granularity"];
}) {
	const p = payload?.[0]?.payload;
	if (!active || !p) return null;
	return (
		<div className="rounded-md border bg-background px-2.5 py-1.5 text-xs shadow-md">
			<p className="font-medium text-foreground">{pointLabel(p.date, granularity)}</p>
			<div className="mt-1 space-y-0.5">
				{SERIES.filter((s) => Number(p[s.key]) > 0).map((s) => (
					<div key={s.key} className="flex items-center justify-between gap-4">
						<span className="inline-flex items-center gap-1.5 text-muted-foreground">
							<span className="h-2 w-2 rounded-sm" style={{ backgroundColor: s.color }} />
							{s.label}
						</span>
						<span className="font-semibold tabular-nums text-foreground">{Number(p[s.key]).toLocaleString()}</span>
					</div>
				))}
				<div className="flex items-center justify-between gap-4 border-t pt-0.5">
					<span className="text-muted-foreground">All</span>
					<span className="font-semibold tabular-nums text-foreground">{p.total.toLocaleString()}</span>
				</div>
			</div>
		</div>
	);
}

const RaisedChart = memo(function RaisedChart({ summary, loading }: { summary: PoesgoSummary | undefined; loading: boolean }) {
	const data = summary?.series ?? [];
	const used = SERIES.filter((s) => data.some((p) => Number(p[s.key]) > 0));
	const config: ChartConfig = Object.fromEntries(SERIES.map((s) => [s.key, { label: s.label, color: s.color }]));
	const busiest = data.reduce<PoesgoSeriesPoint | null>((best, p) => (!best || p.total > best.total ? p : best), null);
	const span = summary?.from && summary?.to ? `${dayLabel(summary.from)} to ${dayLabel(summary.to)}` : "";

	return (
		<Card className="min-w-0 lg:col-span-2">
			<CardHeader className="space-y-1 pb-3">
				<div className="flex flex-wrap items-start justify-between gap-2">
					<div className="flex min-w-0 items-center gap-1.5">
						<CalendarRange className="h-4 w-4 shrink-0 text-uganda-red" aria-hidden />
						<CardTitle className="text-sm">Alerts raised</CardTitle>
					</div>
					{span && (
						<span className="shrink-0 text-[11px] text-muted-foreground">
							{span} · per {summary?.granularity === "week" ? "week, Monday first" : "day"}
						</span>
					)}
				</div>
				<CardDescription className="text-xs">By poesGo&apos;s own screening risk, on East Africa Time.</CardDescription>
			</CardHeader>
			<CardContent className="pt-0">
				{loading ? (
					<Skeleton style={{ height: CHART_HEIGHT }} className="w-full" />
				) : data.length === 0 || summary?.total === 0 ? (
					<Empty message="No poesGo alerts were raised in this scope." height={CHART_HEIGHT} />
				) : (
					<>
						<p className="sr-only">
							{summary?.total.toLocaleString()} alerts raised between {span}.{" "}
							{busiest ? `Most in one ${summary?.granularity}: ${busiest.total} on ${pointLabel(busiest.date, summary!.granularity)}.` : ""}
						</p>
						<ChartContainer config={config} className="min-w-0 w-full aspect-auto" style={{ height: CHART_HEIGHT }}>
							<BarChart accessibilityLayer data={data} margin={{ left: 0, right: 8, top: 8, bottom: 0 }} barCategoryGap="18%">
								<CartesianGrid strokeDasharray="3 3" vertical={false} />
								<XAxis
									dataKey="date"
									tickLine={false}
									axisLine={false}
									tick={{ fontSize: 10 }}
									interval="preserveStartEnd"
									minTickGap={28}
									tickFormatter={(v: string) => dayLabel(v)}
								/>
								<YAxis tickLine={false} axisLine={false} width={40} tick={{ fontSize: 11 }} allowDecimals={false} tickFormatter={compact} />
								<Tooltip
									content={<RaisedTooltip granularity={summary?.granularity ?? "day"} />}
									cursor={{ fill: "rgba(0,0,0,0.04)" }}
								/>
								{SERIES.map((s, i) => (
									<Bar
										key={s.key}
										dataKey={s.key}
										stackId="risk"
										fill={s.color}
										maxBarSize={56}
										radius={i === SERIES.length - 1 ? [2, 2, 0, 0] : 0}
										isAnimationActive={false}
									/>
								))}
							</BarChart>
						</ChartContainer>
						<ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground" aria-label="Legend">
							{used.map((s) => (
								<li key={s.key} className="inline-flex items-center gap-1.5">
									<span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: s.color }} aria-hidden />
									{s.label}
								</li>
							))}
						</ul>
					</>
				)}
			</CardContent>
		</Card>
	);
});

/* -------------------------------------------------------------- the section */

function BreakdownCard({
	icon: Icon,
	title,
	description,
	className,
	children,
}: {
	icon: LucideIcon;
	title: string;
	description?: string;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<Card className={cn("min-w-0", className)}>
			<CardHeader className="space-y-1 pb-2">
				<div className="flex min-w-0 items-center gap-1.5">
					<Icon className="h-4 w-4 shrink-0 text-uganda-red" aria-hidden />
					<CardTitle className="text-sm">{title}</CardTitle>
				</div>
				{description && <CardDescription className="text-xs">{description}</CardDescription>}
			</CardHeader>
			<CardContent className="pt-0">{children}</CardContent>
		</Card>
	);
}

/**
 * The dashboard's point-of-entry section: the alerts port health officers
 * raised in poesGo, inside the dashboard's own date range, regions and
 * districts. Division and response type are not things a poesGo alert carries,
 * so they are left out, and the section says so when either is picked.
 *
 * The figures are taken from the same query as the table, so a bar opens the
 * table on the alerts it counted and the two always agree.
 */
export function PoesgoDashboardSection({ scope }: { scope: DashboardScope }) {
	const { range, regions, districts, divisions, response } = scope;
	const filters = useMemo<PoesgoFilters>(
		() => ({ ...EMPTY_POESGO_FILTERS, fromDate: range.from, toDate: range.to, regions, districts }),
		[range.from, range.to, regions, districts]
	);
	const { summary, loading, error, refetch } = usePoesgoSummary(filters);
	// A new scope loads while the last one is still drawn: dim it, as the rest
	// of the dashboard does, so it is never read as the new scope's figures.
	const isLoading = loading && !summary;
	const isStale = loading && !!summary;
	const ignored = divisions.length > 0 || (response && response !== "all");

	const drill = (field: PoesgoListFilter) => (b: PoesgoBucket) => poesgoTableHref(withPick(filters, field, b.key));
	const counts = summary?.counts;

	return (
		<section aria-labelledby="poesgo-heading" className="min-w-0 space-y-3">
			<div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-1">
				<div className="min-w-0">
					<h2 id="poesgo-heading" className="text-sm font-semibold text-foreground">
						Points of entry
					</h2>
					<p className="text-xs text-muted-foreground">
						Alerts port health officers raised in poesGo, counted by the day they were raised.
						{ignored ? " Division and response type don't apply to them, so they are not used here." : ""}
					</p>
				</div>
				<Link
					href={poesgoTableHref(filters)}
					className={cn("shrink-0 rounded text-xs font-medium text-primary underline-offset-2 hover:underline", FOCUS)}
				>
					Open the table
				</Link>
			</div>

			{error && <ErrorAlert error={error} onRetry={() => void refetch()} />}

			<div className={cn("space-y-3", isStale && "opacity-50 transition-opacity")} aria-busy={isStale}>
				<div className={LAYOUT.statsGrid}>
					<StatCard
						title="Alerts raised"
						value={summary ? summary.total.toLocaleString() : "–"}
						subText="from poesGo"
						hint="Every alert poesGo has sent for this date range and area."
						href={poesgoTableHref(filters)}
						isLoading={isLoading}
					/>
					<StatCard
						title="Risk assessment due"
						value={counts ? counts.awaiting.toLocaleString() : "–"}
						subText={counts ? (counts.overdue > 0 ? `${counts.overdue.toLocaleString()} of them overdue` : "none overdue") : ""}
						hint="Alerts that arrived without a risk assessment and are waiting for one. The overdue ones are counted here too."
						href={poesgoTableHref(filters, "awaiting")}
						isLoading={isLoading}
					/>
					<StatCard
						title="Overdue"
						value={counts ? counts.overdue.toLocaleString() : "–"}
						subText={counts && counts.overdue > 0 ? "past the 24-hour deadline" : "none past the deadline"}
						subTextTone={counts && counts.overdue > 0 ? "danger" : "muted"}
						hint="Raised more than 24 hours ago and still not risk assessed."
						href={poesgoTableHref(filters, "overdue")}
						isLoading={isLoading}
					/>
					<StatCard
						title="No district"
						value={counts ? counts.no_district.toLocaleString() : "–"}
						subText="no district team sees these"
						hint="The point of entry named a district this system does not have."
						href={poesgoTableHref(filters, "no_district")}
						isLoading={isLoading}
					/>
				</div>

				<div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
					<RaisedChart summary={summary} loading={isLoading} />
					<div className="flex min-w-0 flex-col gap-3">
						<BreakdownCard icon={ShieldAlert} title="By risk level" description="poesGo's screening risk">
							<BarList
								buckets={summary?.byRisk ?? []}
								loading={isLoading}
								ordered
								emptyText="No alerts in this scope."
								href={drill("risks")}
								linkLabel={(b) => `${alertsOf(b.count)} at ${poesgoRiskName(b.key)} risk, open in the table`}
								label={(b) => poesgoRiskName(b.key)}
								color={(b) => poesgoRiskColor(b.key)}
							/>
						</BreakdownCard>
						<BreakdownCard icon={Activity} title="By poesGo status" description="Where the alert stands in poesGo itself">
							<BarList
								buckets={summary?.byStatus ?? []}
								loading={isLoading}
								ordered
								emptyText="No alerts in this scope."
								href={drill("statuses")}
								linkLabel={(b) => `${alertsOf(b.count)} marked ${b.label} in poesGo, open in the table`}
							/>
						</BreakdownCard>
					</div>
				</div>

				<div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
					<BreakdownCard icon={ListChecks} title="Where they stand" description="Each alert's step in the pipeline now">
						<BarList
							buckets={summary?.byStage ?? []}
							loading={isLoading}
							ordered
							emptyText="No alerts in this scope."
							href={drill("stages")}
							linkLabel={(b) => `${alertsOf(b.count)} ${poesgoStageName(b.key, b.label)}, open in the table`}
							label={(b) => poesgoStageName(b.key, b.label)}
						/>
					</BreakdownCard>
					<BreakdownCard icon={DoorOpen} title="By point of entry" description="Busiest first">
						<BarList
							buckets={summary?.byPoe ?? []}
							loading={isLoading}
							emptyText="No alerts in this scope."
							href={drill("poes")}
							linkLabel={(b) => `${alertsOf(b.count)} at ${b.label}, open in the table`}
						/>
					</BreakdownCard>
					<BreakdownCard icon={MapPin} title="By district" description="Busiest first" className="md:col-span-2 xl:col-span-1">
						<BarList
							buckets={summary?.byDistrict ?? []}
							loading={isLoading}
							emptyText="No alerts in this scope."
							href={(b) => (b.key ? poesgoTableHref(withPick(filters, "districts", b.key)) : poesgoTableHref(filters, "no_district"))}
							linkLabel={(b) => `${alertsOf(b.count)} in ${b.label}, open in the table`}
						/>
					</BreakdownCard>
				</div>
			</div>
		</section>
	);
}
