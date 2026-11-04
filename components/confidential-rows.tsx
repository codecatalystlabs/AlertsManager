"use client";

import { ConfidentialBadge } from "@/components/confidential";
import { altCode } from "@/lib/alt-code";

/**
 * The one thing a locked placeholder row says in a hand-built list (map
 * drill-downs, the risk-matrix cell, the notification bell): which signal it
 * is, and that it is confidential. The row keeps its place — it still counts —
 * but its case cells stay empty and it never opens.
 */
export function LockedSignalLabel({
	id,
	district,
	className,
}: {
	id?: number | null;
	district?: string | null;
	className?: string;
}) {
	return (
		<span className={`inline-flex items-center gap-1.5 ${className ?? ""}`}>
			{id != null && <span className="font-mono text-muted-foreground">{altCode(id)}</span>}
			<ConfidentialBadge district={district} restricted />
		</span>
	);
}
