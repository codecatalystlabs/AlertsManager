"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PlaneLanding, PlugZap, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { PageHeader } from "@/components/ui/page-header";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ErrorAlert } from "@/components/dashboard";
import { LAYOUT } from "@/constants/layout";
import { POE_ALERTS_CONFIG } from "@/constants/poe-alerts";
import { usePoesgoAlerts } from "@/hooks/use-poesgo";
import { formatTimeAgo } from "@/lib/format-date";
import { POESGO_VIEWS, parsePoesgoView, type PoesgoView } from "@/lib/poesgo";
import {
	EMPTY_POESGO_FILTERS,
	countPoesgoFilters,
	poesgoFiltersFromParams,
	poesgoFiltersToParams,
	type PoesgoFilters,
} from "@/lib/poesgo-filters";
import { cn } from "@/lib/utils";

import { poesgoAlertColumns } from "./poesgo-alerts-columns";
import { PoesgoAlertsFilters } from "./poesgo-alerts-filters";

const PAGE_SIZE = 50;

/** What an empty list says, per list: an empty Overdue list is good news. */
function emptyText(view: PoesgoView, searching: boolean, filtered: boolean, enabled: boolean): string {
	if (filtered) return "No poesGo alerts on this list match the filters. Remove a filter, or reset them all.";
	if (searching) return "No poesGo alerts match the search on this list.";
	switch (view) {
		case "awaiting":
			return "Nothing is waiting. Every poesGo alert for your area has been risk assessed.";
		case "overdue":
			return "Nothing is overdue.";
		case "no_district":
			return "Every poesGo alert has a district.";
		default:
			return enabled
				? "No alerts from poesGo yet. One appears here when a port health officer completes a flagged traveller's case in poesGo."
				: "No alerts from poesGo yet.";
	}
}

/** The count pill on a tab: red or amber only where a number above zero needs someone. */
function countTone(view: PoesgoView, count: number): string {
	if (count > 0 && view === "overdue") return "bg-red-100 text-red-700";
	if (count > 0 && view === "no_district") return "bg-amber-100 text-amber-800";
	return "bg-muted text-muted-foreground";
}

/**
 * poesGo alerts: one row per alert a port health officer raised, the signal it
 * became here and where that signal stands. The list lives in the URL (?list=)
 * so a link opens the same one.
 *
 * Nothing is decided on this screen. A row opens its signal in the Signal
 * Register, where the risk assessment is recorded.
 */
export function PoesgoAlertsView() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const view = parsePoesgoView(searchParams.get("list"));

	const [searchInput, setSearchInput] = useState("");
	const [search, setSearch] = useState("");
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(PAGE_SIZE);

	// Typing waits for a pause before it queries the server.
	useEffect(() => {
		const t = setTimeout(() => {
			setSearch(searchInput.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [searchInput]);

	// The filters live in the URL beside ?list=, so a link, a bookmark and the
	// back button all open the same narrowed table; the server applies them.
	const filters = useMemo(() => poesgoFiltersFromParams(searchParams), [searchParams]);
	const filtered = countPoesgoFilters(filters) > 0;

	const query = useMemo(
		() => ({ view, search, filters, limit: pageSize, offset: (page - 1) * pageSize }),
		[view, search, filters, page, pageSize]
	);
	const { page: data, loading, validating, error, refetch } = usePoesgoAlerts(query);

	const changeFilters = useCallback(
		(change: Partial<PoesgoFilters>) => {
			const params = new URLSearchParams(searchParams.toString());
			poesgoFiltersToParams({ ...filters, ...change }, params);
			const next = params.toString();
			router.replace(next ? `${pathname}?${next}` : pathname, { scroll: false });
			setPage(1);
		},
		[router, pathname, searchParams, filters]
	);
	const clearFilters = useCallback(() => changeFilters(EMPTY_POESGO_FILTERS), [changeFilters]);

	const selectView = useCallback(
		(next: string) => {
			const params = new URLSearchParams(searchParams.toString());
			params.set("list", next);
			router.replace(`${pathname}?${params}`, { scroll: false });
			setPage(1);
		},
		[router, pathname, searchParams]
	);

	const counts = data?.counts;
	const total = data?.total ?? 0;
	const lastReceived = data?.lastReceivedAt ? formatTimeAgo(data.lastReceivedAt) : "";

	return (
		<div className={LAYOUT.pageGap}>
			<PageHeader
				title={POE_ALERTS_CONFIG.PAGE_TITLE}
				icon={PlaneLanding}
				actions={
					<>
						{lastReceived && (
							<span className="text-xs text-muted-foreground">Last received {lastReceived}</span>
						)}
						<Button
							onClick={() => void refetch()}
							variant="outline"
							size="sm"
							className="h-8 gap-1.5"
							disabled={validating}
						>
							<RefreshCw className={cn(validating && "animate-spin motion-reduce:animate-none")} />
							{validating ? "Refreshing…" : "Refresh"}
						</Button>
					</>
				}
			/>

			{data && !data.enabled && (
				<div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
					<PlugZap className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
					<p>
						poesGo is not connected. Ask an administrator to issue an API key.
					</p>
				</div>
			)}
			{data && data.enabled && data.landing === "raw" && (
				<div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
					<PlugZap className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
					<p>
						New poesGo alerts enter Raw Information for triage. POE assessments are shown for reference.
					</p>
				</div>
			)}

			<PoesgoAlertsFilters
				filters={filters}
				onChange={changeFilters}
				onClear={clearFilters}
				poes={data?.poes ?? []}
			/>

			{/* Filtering re-queries the server, so say what came back: a screen reader
			    hears the new count, where a sighted reader sees the rows change. */}
			<p role="status" aria-live="polite" className="sr-only">
				{data ? `${total.toLocaleString()} alert${total === 1 ? "" : "s"} in this list${filtered ? ", with the filters applied" : ""}.` : ""}
			</p>

			<Tabs value={view} onValueChange={selectView}>
				<TabsList className="h-auto flex-wrap justify-start">
					{POESGO_VIEWS.map((v) => (
						<TabsTrigger key={v.key} value={v.key} title={v.hint} className="gap-1.5 text-xs">
							{v.label}
							<span
								className={cn(
									"rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
									countTone(v.key, counts?.[v.key] ?? 0)
								)}
							>
								{counts ? (counts[v.key] ?? 0).toLocaleString() : "–"}
							</span>
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>

			{error && <ErrorAlert error={error} onRetry={() => void refetch()} />}

			<Card className={LAYOUT.card}>
				<CardContent>
					<DataTable
						id={`poesgo-alerts-${view}`}
						columns={poesgoAlertColumns}
						data={data?.alerts ?? []}
						onGlobalFilterChange={setSearchInput}
						searchPlaceholder="Search ALT code, POE, district…"
						manualPagination
						manualFiltering
						pageSize={pageSize}
						pageCount={Math.max(1, Math.ceil(total / pageSize))}
						totalRowCount={total}
						pageIndex={page - 1}
						onPageChange={(i) => setPage(i + 1)}
						onPageSizeChange={(size) => {
							setPageSize(size);
							setPage(1);
						}}
						isLoading={loading}
						exportFilename={`poesgo-alerts-${view}`}
						emptyState={
							<p className="mx-auto max-w-[60ch] py-6 text-center text-xs text-muted-foreground text-pretty">
								{emptyText(view, Boolean(search), filtered, data?.enabled ?? true)}
							</p>
						}
					/>
				</CardContent>
			</Card>
		</div>
	);
}
