"use client";

import useSWR from "swr";

import { cn } from "@/lib/utils";
import {
	STAGE_ALERT,
	STAGE_INTAKE,
	STAGE_TRIAGE,
	STAGE_DESCRIPTION,
	STAGE_STEP,
	fetchPipeline,
	stageHref,
	type PipelineStage,
} from "@/lib/pipeline";
import { AlertTriangle, Lock, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatCard } from "@/components/ui/stat-card";
import { StatCardSkeleton } from "@/components/ui/skeletons";
import { LAYOUT } from "@/constants/layout";

/** Each stage shows its current worklist count, with the cumulative total as context. */
export function PipelineStrip({
	/** Scope filters passed through, so the strip matches the list beneath it. */
	params,
	/** The stage the page is currently showing, highlighted in the strip. */
	activeStage,
	className,
}: {
	params?: Record<string, string | undefined>;
	activeStage?: string | null;
	className?: string;
}) {
	const key = ["pipeline", JSON.stringify(params ?? {})];
	const { data, error, isLoading, isValidating, mutate } = useSWR(
		key,
		() => fetchPipeline(params),
		{
			revalidateOnFocus: false,
			keepPreviousData: true,
		}
	);

	if (error) {
		// Non-blocking by construction: the strip is a summary OF the list, so
		// losing it costs context, not data. Amber rather than red says exactly
		// that — a red banner nobody can clear is how people learn to stop
		// reading red banners — and Retry means a transient blip costs a click
		// instead of a page reload.
		return (
			<div
				role="status"
				className={cn(
					"flex flex-wrap items-center gap-x-3 gap-y-2 rounded-lg border surface-warning px-4 py-3",
					className
				)}
			>
				<AlertTriangle className="h-4 w-4 shrink-0 text-warning" aria-hidden />
				<div className="min-w-0 flex-1">
					<p className="text-sm font-medium">Pipeline summary unavailable</p>
					<p className="text-xs text-muted-foreground">
						The signal list is still available.
					</p>
				</div>
				<Button
					type="button"
					size="sm"
					variant="outline"
					className="h-8 gap-1.5"
					onClick={() => void mutate()}
					disabled={isValidating}
				>
					<RefreshCw
						className={cn("h-3.5 w-3.5", isValidating && "animate-spin")}
					/>
					{isValidating ? "Retrying…" : "Retry"}
				</Button>
			</div>
		);
	}

	const stages = data?.stages ?? [];

	return (
		<nav
			aria-label="EBS steps"
			className={cn("min-w-0", className)}
		>
			<h2 className="sr-only">EBS steps</h2>

			<ol className={LAYOUT.statsGrid}>
				{isLoading && stages.length === 0
					? Array.from({ length: 4 }).map((_, i) => (
						<li key={i} className="min-w-0">
							<StatCardSkeleton />
						</li>
					))
					: stages.map((stage) => (
						<li key={stage.key} className="min-w-0">
							<StageTile
								stage={stage}
								active={
									activeStage === stage.key ||
									(stage.key === STAGE_INTAKE && activeStage === STAGE_TRIAGE)
								}
							/>
						</li>
					))}
			</ol>
		</nav>
	);
}

function StageTile({ stage, active }: { stage: PipelineStage; active: boolean }) {
	const step = STAGE_STEP[stage.key];
	const overdue = stage.overdue > 0 ? stage.overdue : 0;
	// Older backends predate the running total; absent totals are not zero.
	const toDate = typeof stage.toDate === "number" ? stage.toDate : -1;
	const description = STAGE_DESCRIPTION[stage.key];
	const caption = overdue > 0
		? `${overdue.toLocaleString()} overdue`
		: stage.overdue < 0
			? undefined
			: stage.count > 0
				? "none overdue"
				: "nothing waiting";

	return (
		<StatCard
			title={stage.label}
			value={stage.available ? stage.count : "—"}
			secondaryText={stage.available && toDate >= 0 ? `${toDate.toLocaleString()} to date` : undefined}
			subText={caption}
			subTextTone={overdue > 0 ? "danger" : "muted"}
			headerMeta={
				<span className="inline-flex items-center gap-1.5">
					{!stage.available && (
						<>
							<Lock aria-hidden className="h-3 w-3" />
							<span className="sr-only">Unavailable</span>
						</>
					)}
					{step != null && String(step).padStart(2, "0")}
				</span>
			}
			href={stage.available ? stageHref(stage.key) : undefined}
			isActive={active}
			hint={!stage.available ? stage.note ?? description : description}
		/>
	);
}

export { STAGE_ALERT };
