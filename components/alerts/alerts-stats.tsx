import React, { memo } from "react";
import { StatCard } from "@/components/ui/stat-card";
import { LAYOUT } from "@/constants/layout";

interface AlertsStatsProps {
	stats: {
		alive: number;
		dead: number;
		unknown: number;
		total: number;
	};
}

/** Outcome counts use the shared compact metric card. */
export const AlertsStats = memo<AlertsStatsProps>(({ stats }) => {
	// Shares are of the TOTAL, which is not the sum of the three outcomes: a
	// signal can carry an outcome this row does not bucket. Guarded, so an empty
	// scope says so instead of dividing by zero.
	const share = (count: number): string =>
		stats.total > 0
			? `${Math.round((count / stats.total) * 100)}% of all signals`
			: "no signals in scope";

	const statCards = [
		{
			title: "Alive Signals",
			value: stats.alive,
			subText: share(stats.alive),
		},
		{
			title: "Dead Signals",
			value: stats.dead,
			subText: share(stats.dead),
		},
		{
			title: "Unknown Signals",
			value: stats.unknown,
			subText: "outcome not recorded",
		},
		{
			title: "Total Alerts",
			value: stats.total,
			subText: `${stats.alive.toLocaleString()} alive · ${stats.dead.toLocaleString()} dead`,
		},
	];

	return (
		<div className={LAYOUT.statsGrid}>
			{statCards.map((card) => (
				<StatCard key={card.title} {...card} />
			))}
		</div>
	);
});

AlertsStats.displayName = "AlertsStats";
