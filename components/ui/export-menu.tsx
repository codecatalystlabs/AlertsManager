"use client";

import type { ReactNode } from "react";
import { ChevronDown, Download, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface ExportMenuItem {
	key: string;
	label: string;
	icon: ReactNode;
	onSelect: () => void;
	/** Second line in the menu: what the file contains. */
	description?: string;
}

interface ExportMenuProps {
	items: ExportMenuItem[];
	/** Key of the export in progress, if any — spins the trigger. */
	busyKey?: string | null;
	disabled?: boolean;
	label?: string;
	className?: string;
}

/**
 * One "Export" button that opens the file formats, instead of a row of
 * Export CSV / Export Excel / Export … buttons beside every list. The formats
 * are the same everywhere, so they read as one action with a choice, not as
 * three different actions competing with Refresh and the page's real work.
 */
export function ExportMenu({
	items,
	busyKey = null,
	disabled = false,
	label = "Export",
	className,
}: ExportMenuProps) {
	const busy = busyKey !== null && busyKey !== undefined;
	return (
		<DropdownMenu>
			<DropdownMenuTrigger asChild>
				<Button
					variant="outline"
					size="sm"
					className={cn("h-8 gap-1.5", className)}
					disabled={disabled || busy}
					aria-busy={busy || undefined}
				>
					{busy ? (
						<Loader2 className="animate-spin" aria-hidden />
					) : (
						<Download aria-hidden />
					)}
					{busy ? "Exporting…" : label}
					<ChevronDown className="-mr-0.5 text-muted-foreground" aria-hidden />
				</Button>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="min-w-52">
				{items.map((item) => (
					<DropdownMenuItem
						key={item.key}
						onSelect={item.onSelect}
						className="items-start gap-2"
					>
						<span className="mt-0.5 flex shrink-0" aria-hidden>
							{item.icon}
						</span>
						<span className="min-w-0">
							<span className="block text-sm">{item.label}</span>
							{item.description && (
								<span className="block max-w-64 text-[11px] leading-snug text-muted-foreground">
									{item.description}
								</span>
							)}
						</span>
					</DropdownMenuItem>
				))}
			</DropdownMenuContent>
		</DropdownMenu>
	);
}
