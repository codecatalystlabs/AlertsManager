import React, { memo } from "react";
import { CircleDashed, ClipboardCheck, Layers, type LucideIcon } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/**
 * Has this 6767 signal been logged into Raw Information yet?
 *
 * Since 2026-09-29 a sync logs every new signal into Raw Information by itself,
 * so this page is no longer a to-do list of moves — it is the feed, newest sync
 * first, and the default tab is All so a sync's arrivals are what you see. "Not
 * logged" is what is left for a person: signals older than the auto-log window
 * (and history from before it existed), moved in by hand if they still matter.
 *
 * It replaced a second strip that asked linked/unlinked. That was a real second
 * question only while "verify into alerts" was a separate route into the
 * register; now linked and logged are the same answer, and two strips could
 * only disagree.
 */
export type EidsrForwardTab = "not_moved" | "moved" | "all";

/** The feed, newest sync first — where a sync's arrivals land. */
export const DEFAULT_EIDSR_FORWARD_TAB: EidsrForwardTab = "all";

interface EidsrForwardTabsProps {
	value: EidsrForwardTab;
	onChange: (value: EidsrForwardTab) => void;
	/** Rows in the current tab, shown beside it so the queue size is legible. */
	count?: number;
}

const FORWARD_TABS: Array<{
	value: EidsrForwardTab;
	label: string;
	hint: string;
	Icon: LucideIcon;
}> = [
	{
		value: "all",
		label: "All",
		hint: "All 6767 signals, whether logged into Raw Information or not.",
		Icon: Layers,
	},
	{
		value: "moved",
		label: "Logged",
		hint: "Signals logged into Raw Information, automatically or manually.",
		Icon: ClipboardCheck,
	},
	{
		value: "not_moved",
		label: "Not logged",
		hint: "Signals that have not been logged into Raw Information.",
		Icon: CircleDashed,
	},
];

function isForwardTab(value: string): value is EidsrForwardTab {
	return (
		value === "not_moved" || value === "moved" || value === "all"
	);
}

export const EidsrForwardTabs = memo<EidsrForwardTabsProps>(
	({ value, onChange, count }) => (
		<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
			<span className="shrink-0 text-xs font-medium text-muted-foreground">
				Register status
			</span>
			<Tabs
				value={value}
				onValueChange={(next) => {
					if (isForwardTab(next)) onChange(next);
				}}
				className="min-w-0 max-w-full"
			>
				<TabsList
					aria-label="Filter by whether a signal is logged into Raw Information"
					className="flex h-auto flex-wrap gap-1.5 overflow-visible rounded-none bg-transparent p-0"
				>
					{FORWARD_TABS.map(({ value: tab, label, hint, Icon }) => (
						<TabsTrigger
							key={tab}
							value={tab}
							title={hint}
							className="h-9 gap-2 rounded-full border border-border bg-background px-3 text-xs font-medium text-muted-foreground transition-colors data-[state=inactive]:hover:border-border-strong data-[state=inactive]:hover:bg-muted data-[state=inactive]:hover:text-foreground data-[state=active]:border-foreground data-[state=active]:bg-foreground data-[state=active]:text-background data-[state=active]:shadow-none"
						>
							<Icon className="h-3.5 w-3.5" aria-hidden />
							{label}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>
			{typeof count === "number" && (
				<span className="whitespace-nowrap text-[11px] tabular-nums text-muted-foreground">
					{count.toLocaleString()} {count === 1 ? "signal" : "signals"}
				</span>
			)}
		</div>
	)
);

EidsrForwardTabs.displayName = "EidsrForwardTabs";
