"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import hotToast from "react-hot-toast";
import { FlaskConical, PlugZap, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DataTable } from "@/components/ui/data-table";
import { ErrorAlert } from "@/components/dashboard";
import { labRequestColumns } from "@/components/lab-requests/lab-requests-columns";
import { LabPayloadDialog } from "@/components/lab-requests/lab-payload-dialog";
import { LAYOUT } from "@/constants/layout";
import { cn } from "@/lib/utils";
import { can, PERM } from "@/lib/access";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useInvalidateLabRequests, useLabRequests } from "@/hooks/use-lab-requests";
import { resendLabRequest, type LabRequestRow } from "@/lib/lab-requests-api";
import { LAB_RESULTS, LAB_VIEWS, labResultTone, parseLabView, type LabView } from "@/lib/lab-requests";

const PAGE_SIZE = 50;

/**
 * Lab Requests — every laboratory test request raised on a signal, split by
 * where it stands: accepted by the lab, failed to send, waiting on a result, or
 * answered. The tab lives in the URL (?tab=) so a link opens the same list.
 *
 * Requests are raised from the Signal Register's row menu ("Request lab
 * test"), not here: a request always belongs to a signal.
 */
export default function LabRequestsPage() {
	const router = useRouter();
	const pathname = usePathname();
	const searchParams = useSearchParams();
	const view = parseLabView(searchParams.get("tab"));

	const user = useCurrentUser();
	const canRequest = can(user, PERM.labsRequest);

	const [searchInput, setSearchInput] = useState("");
	const [search, setSearch] = useState("");
	const [result, setResult] = useState("all");
	const [page, setPage] = useState(1);
	const [pageSize, setPageSize] = useState(PAGE_SIZE);
	const [resendingId, setResendingId] = useState<number | null>(null);
	const [payloadFor, setPayloadFor] = useState<LabRequestRow | null>(null);

	// Typing waits for a pause before it queries the server.
	useEffect(() => {
		const t = setTimeout(() => {
			setSearch(searchInput.trim());
			setPage(1);
		}, 300);
		return () => clearTimeout(t);
	}, [searchInput]);

	const query = useMemo(
		() => ({
			view,
			search,
			result: view === "results" ? result : undefined,
			limit: pageSize,
			offset: (page - 1) * pageSize,
		}),
		[view, search, result, page, pageSize]
	);
	const { page: data, loading, validating, error, refetch } = useLabRequests(query);
	const invalidate = useInvalidateLabRequests();

	const selectView = useCallback(
		(next: string) => {
			const params = new URLSearchParams(searchParams.toString());
			params.set("tab", next);
			router.replace(`${pathname}?${params}`, { scroll: false });
			setPage(1);
		},
		[router, pathname, searchParams]
	);

	const handleResend = useCallback(
		async (row: LabRequestRow) => {
			setResendingId(row.id);
			try {
				const res = await resendLabRequest(row.id);
				if (res.delivered) {
					hotToast.success(`${row.alertCode} — request sent to ${row.destinationLab}`);
				} else if (!res.labConfigured) {
					hotToast.error("Not sent: no laboratory system is connected yet.");
				} else {
					hotToast.error(
						`${row.alertCode} — the laboratory system still did not accept it${
							res.request.lastError ? ` (${res.request.lastError})` : ""
						}. Retrying in the background.`
					);
				}
				invalidate();
			} catch (e) {
				hotToast.error(e instanceof Error ? e.message : "Failed to resend the request");
			} finally {
				setResendingId(null);
			}
		},
		[invalidate]
	);

	const columns = useMemo(
		() =>
			labRequestColumns(view, {
				canResend: canRequest,
				onResend: handleResend,
				resendingId,
				onViewPayload: setPayloadFor,
			}),
		[view, canRequest, handleResend, resendingId]
	);

	const counts = data?.counts;
	const total = data?.total ?? 0;
	const current = LAB_VIEWS.find((v) => v.key === view);

	return (
		<div className={LAYOUT.pageGap}>
			<div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
				<div>
					<h1 className={cn(LAYOUT.pageTitle, "flex items-center gap-2")}>
						<FlaskConical className="h-5 w-5 text-uganda-red" />
						Lab Requests
					</h1>
					<p className={LAYOUT.pageSubtitle}>
						Test requests sent to the laboratory system, and the results it sends back. Raise a
						request from a signal&apos;s menu in the Signal Register.
					</p>
				</div>
				<Button
					onClick={() => void refetch()}
					variant="outline"
					size="sm"
					className="h-8 gap-1.5"
					disabled={validating}
				>
					<RefreshCw className={cn("h-4 w-4", validating && "animate-spin")} />
					{validating ? "Refreshing..." : "Refresh"}
				</Button>
			</div>

			{data && !data.labConfigured && (
				<div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
					<PlugZap className="mt-0.5 h-4 w-4 shrink-0" />
					<p>
						No laboratory system is connected to this server yet. Requests are recorded but not
						sent; they wait on the Failed tab and can be resent once an administrator connects
						it.
					</p>
				</div>
			)}

			<Tabs value={view} onValueChange={selectView}>
				<TabsList className="h-auto flex-wrap justify-start">
					{LAB_VIEWS.map((v) => (
						<TabsTrigger key={v.key} value={v.key} title={v.hint} className="gap-1.5 text-xs">
							{v.label}
							<span
								className={cn(
									"rounded-full px-1.5 text-[10px] font-semibold tabular-nums",
									v.key === "failed" && (counts?.failed ?? 0) > 0
										? "bg-red-100 text-red-700"
										: "bg-muted text-muted-foreground"
								)}
							>
								{counts ? counts[v.key as LabView].toLocaleString() : "–"}
							</span>
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>

			{current && <p className="text-xs text-muted-foreground">{current.hint}</p>}

			{error && <ErrorAlert error={error} onRetry={() => void refetch()} />}

			<Card className={LAYOUT.card}>
				<CardContent>
					<DataTable
						id={`lab-requests-${view}`}
						columns={columns}
						data={data?.requests ?? []}
						onGlobalFilterChange={setSearchInput}
						searchPlaceholder="Search signal, request, lab, test or case…"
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
						exportFilename={`lab-requests-${view}`}
						toolbarActions={
							view === "results" ? (
								<div className="flex flex-wrap gap-1">
									{["all", ...LAB_RESULTS].map((r) => (
										<button
											key={r}
											type="button"
											aria-pressed={result === r}
											onClick={() => {
												setResult(r);
												setPage(1);
											}}
											className={cn(
												"rounded border px-2 py-0.5 text-[11px] font-medium",
												result === r
													? r === "all"
														? "border-uganda-red bg-uganda-red text-white"
														: cn(labResultTone(r), "ring-1 ring-current")
													: "border-gray-200 text-muted-foreground hover:bg-gray-50"
											)}
										>
											{r === "all" ? "All results" : r}
										</button>
									))}
								</div>
							) : undefined
						}
						emptyState={
							<p className="py-6 text-center text-xs text-muted-foreground">
								{search ? "No requests match the search on this tab." : "Nothing on this tab yet."}
							</p>
						}
					/>
				</CardContent>
			</Card>

			<LabPayloadDialog request={payloadFor} onOpenChange={(open) => !open && setPayloadFor(null)} />
		</div>
	);
}
