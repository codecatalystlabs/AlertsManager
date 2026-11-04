import { formatDate } from "@/lib/format-date";
import { altCode } from "@/lib/alt-code";
import React from "react";
import { VerificationBadge } from "@/components/ui/status-badges";
import { ConfidentialBadge } from "@/components/confidential";

/**
 * Minimal shape this chip needs from a downstream alert. Both EidsrAlertRef
 * (6767 linked/forwarded alerts) and ForwardedAlertRef (eCHIS/POE forwarded
 * alerts) satisfy it, so the same chip renders verification status everywhere.
 */
export interface VerifiableAlertRef {
	id: number;
	isVerified: boolean;
	verifiedBy?: string;
	verificationDate?: string;
	/** A confidential signal the viewer cannot see: no verifier, no date. */
	confidential?: boolean;
}


function shortDate(value: string | undefined): string {
	return formatDate(value, "");
}

/** Human title describing the downstream alert's verification state. */
export function alertVerifyTitle(alert: VerifiableAlertRef): string {
	if (!alert.isVerified) return `${altCode(alert.id)} not yet verified`;
	const who = alert.verifiedBy?.trim();
	const when = shortDate(alert.verificationDate);
	const tail = [who && `by ${who}`, when && `on ${when}`]
		.filter(Boolean)
		.join(" ");
	return `${altCode(alert.id)} verified${tail ? ` ${tail}` : ""}`;
}

/**
 * Verified/Pending chip for a downstream alert (the verify-linked or forwarded
 * alert a 6767 event points at). Renders nothing when there is no alert to
 * describe (e.g. the alert was deleted), so callers can drop it in unconditionally.
 */
export function AlertVerifyChip({
	alert,
}: {
	alert: VerifiableAlertRef | null | undefined;
}) {
	if (!alert) return null;
	// Its verification state is not ours to show outside its district.
	if (alert.confidential) return <ConfidentialBadge restricted />;

	return (
		<VerificationBadge
			verified={alert.isVerified}
			title={alertVerifyTitle(alert)}
		/>
	);
}
