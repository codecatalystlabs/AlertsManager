"use client";

import { cn } from "@/lib/utils";
import React from "react";
import dynamic from "next/dynamic";
import { Activity, History, MapPin, Radio, RefreshCw } from "lucide-react";

import { LAYOUT } from "@/constants/layout";
import { ErrorAlert } from "@/components/dashboard";
import { DashboardRangePicker } from "@/components/dashboard/dashboard-range-picker";
import { Button } from "@/components/ui/button";
import { MultiSelect } from "@/components/ui/multi-select";
import { Label } from "@/components/ui/label";
import { GEO_OUTCOME_FILTER_OPTIONS } from "@/lib/geo-outcome-filter";
import { useMapWorkspace } from "@/hooks/map/use-map-workspace";

// Leaflet touches `window`, so the map workspace is client-only (no SSR) and lazy-loaded.
const SignalsMapExplorer = dynamic(
	() =>
		import("@/components/map/signals-map-explorer").then((m) => ({
			default: m.SignalsMapExplorer,
		})),
	{
		ssr: false,
		loading: () => (
			<div className="h-[72vh] min-h-[420px] w-full animate-pulse rounded-md bg-gray-100" />
		),
	}
);

/**
 * Signals Map — a click-to-drill map of signal volume across Uganda. The overview
 * shows every region; clicking a region opens just that region's districts, and
 * clicking a district opens just that district's subcounties. A breadcrumb climbs
 * back up. Counts honour the same date window, canonical district matching and
 * RBAC scope as the dashboard.
 *
 * Around the map: trend comparison with hotspot rings, timeline playback, an
 * area insights panel, search, live updates, full screen, deep links, image and
 * Excel exports, and keyboard shortcuts (see SignalsMapExplorer).
 */
export default function MapPage(): React.JSX.Element {
	const {
		setRange, responses, setResponses, outcomes, setOutcomes,
		live, setLive, liveAvailable, timelineOpen, setTimelineOpen,
		insightsOpen, changeInsightsOpen, query, responseOptions,
		regions, districts, loading, validating, error, refetch,
		toggleResponse, toggleOutcome, rangeLabel, filterLabel,
	} = useMapWorkspace();

	return (
		<div className={LAYOUT.pageGap}>
			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className="min-w-0">
					<h1 className={cn(LAYOUT.pageTitle, "flex items-center gap-2")}>
						<MapPin className="h-5 w-5 shrink-0 text-primary" aria-hidden />
						Signals Map
					</h1>
				</div>
				<div role="group" aria-label="Map view controls" className="flex flex-wrap items-center gap-1.5">
					<Button
						variant={live ? "secondary" : "outline"}
						size="sm"
						className={`h-8 ${live ? "text-emerald-700" : ""}`}
						onClick={() => setLive((v) => !v)}
						disabled={!liveAvailable}
						title={
							!liveAvailable
								? "Live updates need a date range that includes today"
								: live
									? "Stop live updates (L)"
									: "Refresh every minute and flash areas that get new signals (L)"
						}
						aria-pressed={live}
					>
						<Radio className={live ? "animate-pulse" : ""} aria-hidden />
						Live
					</Button>
					<Button
						variant={timelineOpen ? "secondary" : "outline"}
						size="sm"
						className="h-8"
						onClick={() => setTimelineOpen((v) => !v)}
						title={
							timelineOpen
								? "Close the timeline (T)"
								: "Play the map back over time (T)"
						}
						aria-pressed={timelineOpen}
					>
						<History aria-hidden />
						Timeline
					</Button>
					<Button
						variant={insightsOpen ? "secondary" : "outline"}
						size="sm"
						className="h-8"
						onClick={() => changeInsightsOpen(!insightsOpen)}
						title={
							insightsOpen
								? "Hide the insights panel (I)"
								: "Show the insights panel (I)"
						}
						aria-pressed={insightsOpen}
					>
						<Activity aria-hidden />
						Insights
					</Button>
					<Button
						variant="outline"
						size="sm"
						className="h-8"
						onClick={refetch}
						disabled={validating}
					>
						<RefreshCw
							className={validating ? "animate-spin" : ""}
							aria-hidden
						/>
						Refresh
					</Button>
				</div>
			</div>

			<div
				role="group"
				aria-label="Map filters"
				className="flex flex-wrap items-start gap-3 rounded-lg border border-border bg-card p-3"
			>
				<div className="min-w-0 flex-1 basis-full space-y-1.5 sm:basis-48">
					<Label htmlFor="map-response" className="text-xs">Response type</Label>
					{/* Empty selection means all response types. */}
					<MultiSelect
						id="map-response"
						options={responseOptions}
						selected={responses}
						onChange={setResponses}
						allLabel="All response types"
						searchPlaceholder="Search response type…"
						emptyText="No response types."
						ariaLabel="Filter by response type"
						disabled={loading}
						className="h-8 w-full text-xs"
						contentClassName="w-[280px]"
					/>
				</div>
				<div className="min-w-0 flex-1 basis-full space-y-1.5 sm:basis-48">
					<Label htmlFor="map-outcome" className="text-xs">Verification outcome</Label>
					<MultiSelect
						id="map-outcome"
						options={GEO_OUTCOME_FILTER_OPTIONS}
						selected={outcomes}
						onChange={setOutcomes}
						allLabel="All outcomes"
						searchPlaceholder="Search outcome…"
						emptyText="No outcomes."
						ariaLabel="Filter by verification outcome"
						disabled={loading}
						className="h-8 w-full text-xs"
					/>
				</div>
				<DashboardRangePicker onChange={setRange} disabled={loading} />
			</div>

			{error && <ErrorAlert error={error.message} onRetry={refetch} />}

			<SignalsMapExplorer
				query={query}
				regions={regions}
				districts={districts}
				loading={loading}
				validating={validating}
				live={live}
				liveAvailable={liveAvailable}
				onLiveChange={setLive}
				timelineOpen={timelineOpen}
				onTimelineOpenChange={setTimelineOpen}
				insightsOpen={insightsOpen}
				onInsightsOpenChange={changeInsightsOpen}
				onToggleResponse={toggleResponse}
				onToggleOutcome={toggleOutcome}
				rangeLabel={rangeLabel}
				filterLabel={filterLabel}
			/>

			<p className="text-[11px] text-muted-foreground">
				Signals without a matched location are not plotted.
			</p>
		</div>
	);
}
