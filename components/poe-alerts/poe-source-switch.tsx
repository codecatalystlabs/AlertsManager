"use client";

import Link from "next/link";

import { cn } from "@/lib/utils";

export type PoeSource = "ndw" | "poesgo";

const SOURCES: { key: PoeSource; label: string; hint: string; href: string }[] = [
	{
		key: "ndw",
		label: "Traveller declarations",
		hint: "Health declarations travellers fill in, synced from NDW. They arrive untriaged.",
		href: "/dashboard/poe-alerts",
	},
	{
		key: "poesgo",
		label: "poesGo alerts",
		hint: "Alerts a port health officer raised in poesGo. They arrive triaged and verified, waiting for risk assessment.",
		href: "/dashboard/poe-alerts?source=poesgo",
	},
];

export function parsePoeSource(value: string | null | undefined): PoeSource {
	return value === "poesgo" ? "poesgo" : "ndw";
}

/**
 * The two things a point of entry sends, on one page. The same segmented track
 * as the register's one-of-several choices; links, because each side is a URL
 * someone can be sent.
 */
export function PoeSourceSwitch({ value }: { value: PoeSource }) {
	return (
		<nav aria-label="Point of entry source" className="flex min-w-0 items-center gap-1.5">
			<span className="shrink-0 text-[11px] text-muted-foreground">Showing</span>
			<div className="inline-flex min-w-0 max-w-full items-center gap-0.5 overflow-x-auto rounded-md bg-muted p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
				{SOURCES.map((source) => {
					const active = source.key === value;
					return (
						<Link
							key={source.key}
							href={source.href}
							scroll={false}
							title={source.hint}
							aria-current={active ? "page" : undefined}
							className={cn(
								"inline-flex h-6 shrink-0 items-center whitespace-nowrap rounded-[5px] px-2 text-xs font-medium transition-colors",
								"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
								active
									? "bg-background text-foreground shadow-sm ring-1 ring-border"
									: "text-muted-foreground hover:bg-background/60 hover:text-foreground"
							)}
						>
							{source.label}
						</Link>
					);
				})}
			</div>
		</nav>
	);
}
