import React, { memo } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { Card, cardActiveClassName, cardInteractiveClassName, cardSurfaceClassName } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Compact metric layout shared by dashboard, alert, feed and account cards. */

export interface StatCardInk {
	/** Card face (background + border). */
	face?: string;
	title?: string;
	value?: string;
	/** Caption line colour. */
	sub?: string;
	/** Legacy icon metadata, retained for existing callers. */
	icon?: string;
	/** Legacy icon-chip background. */
	chipBg?: string;
	/** Skeleton tone that stays visible on this face. */
	skeleton?: string;
}

/** Neutral tile that follows the current theme. */
export const DEFAULT_STAT_INK: StatCardInk = {
	face: "border-border bg-card",
	title: "text-muted-foreground",
	value: "text-foreground",
	sub: "text-muted-foreground",
	icon: "text-muted-foreground",
	chipBg: "bg-muted",
};

/** White ink on a saturated/gradient face. Pass the face classes. */
export function solidInk(face: string): StatCardInk {
	return {
		face: `border-0 ${face}`,
		title: "text-white",
		value: "text-white",
		sub: "text-white/95",
		icon: "text-white",
		chipBg: "bg-white/20",
		skeleton: "bg-white/40",
	};
}

/** Semantic tone, not a palette colour — these follow the theme. */
export type StatTone =
	| "primary"
	| "success"
	| "warning"
	| "destructive"
	| "muted";

/** Legacy colour presets retain their shape for existing callers. */
const TONE_INK: Record<StatTone, { icon: string; chip: string }> = {
	primary: { icon: "text-primary", chip: "bg-primary/[0.08]" },
	success: { icon: "text-success", chip: "bg-success/[0.08]" },
	warning: { icon: "text-warning", chip: "bg-warning/10" },
	destructive: { icon: "text-destructive-hover dark:text-primary", chip: "bg-destructive/[0.08]" },
	muted: { icon: "text-muted-foreground", chip: "bg-muted" },
};

/** Every preset keeps the current metric surface and text neutral. */
export function accentInk(tone: StatTone): StatCardInk {
	const map = TONE_INK[tone];
	return {
		...DEFAULT_STAT_INK,
		icon: map.icon,
		chipBg: map.chip,
	};
}

export function tintedInk(tone: StatTone): StatCardInk {
	return accentInk(tone);
}

// Keep existing preset names while giving every grid the same theme treatment.
export const AMBER_INK = accentInk("warning");
export const SLATE_INK = accentInk("muted");
export const EMERALD_INK = accentInk("success");
export const SKY_INK = accentInk("primary");
export const TEAL_INK = accentInk("success");
export const ROSE_INK = accentInk("destructive");
export const VIOLET_INK = accentInk("primary");
export const INDIGO_INK = accentInk("primary");

export interface StatCardProps {
	title: string;
	/** Pre-formatted; numbers are localised by the caller. */
	value: string | number;
	/** Retained for callers; the compact layout no longer renders decorative icons. */
	icon?: LucideIcon;
	/** Single-line caption; the full text is available on hover and to screen readers. */
	subText?: string;
	subTextTone?: "muted" | "danger";
	/** Secondary context beside the value, such as a running total. */
	secondaryText?: string;
	/** Small contextual label, such as the pipeline step number. */
	headerMeta?: React.ReactNode;
	/** Colour only — never size. */
	ink?: StatCardInk;
	/** Native tooltip explaining what the number counts. */
	hint?: string;
	/** Makes the tile an interactive button (filter toggle / navigation). */
	onClick?: () => void;
	/** Navigation uses a real link with the same layout as other metrics. */
	href?: string;
	/** Pressed state for toggle tiles. */
	isActive?: boolean;
	/** Placeholder skeletons in place of value/caption while data loads. */
	isLoading?: boolean;
	className?: string;
}

/** Three reserved rows keep labels, figures and captions aligned in every grid. */
export const statCardLayoutClassName =
	"grid min-w-0 grid-rows-[16px_24px_14px] gap-y-0.5 px-3 py-2 text-left";

export const StatCard = memo<StatCardProps>(
	({
		title,
		value,
		subText,
		subTextTone = "muted",
		secondaryText,
		headerMeta,
		ink = DEFAULT_STAT_INK,
		hint,
		onClick,
		href,
		isActive,
		isLoading,
		className,
	}) => {
		const interactive = Boolean(href || onClick);
		const shell = cn(
			cardSurfaceClassName,
			statCardLayoutClassName,
			ink.face,
			interactive && cn("cursor-pointer", cardInteractiveClassName),
			isActive && cardActiveClassName,
			className
		);
		const content = (
			<>
				<div className="flex min-w-0 items-center justify-between gap-2">
					<p className={cn("truncate text-xs font-medium leading-4", ink.title)} title={title}>
						{title}
					</p>
					{headerMeta && (
						<span className="shrink-0 text-[11px] leading-4 tabular-nums text-muted-foreground">
							{headerMeta}
						</span>
					)}
				</div>
				<div className="flex min-w-0 items-baseline justify-between gap-2">
					{isLoading ? (
						<Skeleton className={cn("h-6 w-12", ink.skeleton)} />
					) : (
						<p
							className={cn("max-w-full shrink-0 truncate text-xl font-semibold leading-6 tracking-tight tabular-nums", ink.value)}
							title={typeof value === "number" ? value.toLocaleString() : value}
						>
							{typeof value === "number" ? value.toLocaleString() : value}
						</p>
					)}
					{secondaryText && !isLoading && (
						<span className="min-w-0 truncate text-right text-[11px] leading-[14px] tabular-nums text-muted-foreground" title={secondaryText}>
							{secondaryText}
						</span>
					)}
				</div>
				<div className="min-w-0">
					{isLoading ? (
						subText !== undefined && <Skeleton className={cn("h-3.5 w-20 max-w-full", ink.skeleton)} />
					) : subText ? (
						<p
							className={cn(
								"truncate text-[11px] leading-[14px]",
								subTextTone === "danger" ? "font-medium text-destructive-hover dark:text-red-300" : ink.sub
							)}
							title={subText}
						>
							{subText}
						</p>
					) : null}
				</div>
			</>
		);

		if (href) {
			return (
				<Link
					href={href}
					onClick={onClick}
					aria-current={isActive ? "page" : undefined}
					aria-busy={isLoading || undefined}
					title={hint}
					className={shell}
				>
					{content}
				</Link>
			);
		}

		return (
			<Card
				role={interactive ? "button" : undefined}
				tabIndex={interactive ? 0 : undefined}
				aria-pressed={interactive ? isActive : undefined}
				aria-busy={isLoading || undefined}
				onClick={onClick}
				onKeyDown={
					interactive
						? (e) => {
								if (e.key === "Enter" || e.key === " ") {
									e.preventDefault();
									onClick?.();
								}
							}
						: undefined
				}
				title={hint}
				className={shell}
			>
				{content}
			</Card>
		);
	}
);

StatCard.displayName = "StatCard";
