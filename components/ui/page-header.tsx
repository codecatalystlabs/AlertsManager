import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { LAYOUT } from "@/constants/layout";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
	title: ReactNode;
	/** One line under the title saying what this page holds. */
	description?: ReactNode;
	icon?: LucideIcon;
	/** Page-level buttons, right-aligned on wide screens. */
	actions?: ReactNode;
	/** h2 when the header heads a section inside a page that already has an h1. */
	as?: "h1" | "h2";
	className?: string;
}

/**
 * The heading row every dashboard page opens with: title (+ optional icon and
 * one-line description) on the left, page actions on the right.
 *
 * The actions group never shrinks on wide screens — the title block wraps
 * instead — so a long description cannot squeeze a button onto a second line
 * of its own. Below `md` the actions drop under the title and wrap as a group.
 */
export function PageHeader({
	title,
	description,
	icon: Icon,
	actions,
	as: Heading = "h1",
	className,
}: PageHeaderProps) {
	return (
		<header
			className={cn(
				"flex flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-4",
				className
			)}
		>
			<div className="min-w-0">
				<Heading
					className={cn(
						Heading === "h1" ? LAYOUT.pageTitle : "text-base font-semibold text-foreground",
						"flex items-center gap-2"
					)}
				>
					{Icon && (
						<Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden />
					)}
					<span className="min-w-0 text-balance">{title}</span>
				</Heading>
				{description && (
					<p className="mt-0.5 max-w-[75ch] text-pretty text-xs text-muted-foreground">
						{description}
					</p>
				)}
			</div>
			{actions && (
				<div className="flex flex-wrap items-center gap-1.5 md:shrink-0 md:justify-end">
					{actions}
				</div>
			)}
		</header>
	);
}
