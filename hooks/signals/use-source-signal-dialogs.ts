"use client";

import { useCallback, useMemo, useState } from "react";

/** Shared details, district forwarding and verification flow for NDW feeds. */
export function useSourceSignalDialogs<TRow, TAlert>(toAlertShape: (row: TRow) => TAlert) {
	const [selected, setSelected] = useState<TRow | null>(null);
	const [detailsOpen, setDetailsOpen] = useState(false);
	const [forwardTarget, setForwardTarget] = useState<TRow | null>(null);
	const [forwardOpen, setForwardOpen] = useState(false);
	const [verifyTarget, setVerifyTarget] = useState<TRow | null>(null);
	const [verifyOpen, setVerifyOpen] = useState(false);

	// A stable prefill prevents background feed refreshes from resetting a form.
	const verifyAlertShape = useMemo(
		() => verifyTarget ? toAlertShape(verifyTarget) : null,
		[verifyTarget, toAlertShape],
	);
	const openDetails = useCallback((row: TRow) => {
		setSelected(row);
		setDetailsOpen(true);
	}, []);
	const openForward = useCallback((row: TRow) => {
		setDetailsOpen(false);
		setForwardTarget(row);
		setForwardOpen(true);
	}, []);
	const openVerify = useCallback((row: TRow) => {
		setDetailsOpen(false);
		setVerifyTarget(row);
		setVerifyOpen(true);
	}, []);
	const closeVerification = useCallback(() => {
		setVerifyOpen(false);
		setVerifyTarget(null);
	}, []);

	return {
		selected, detailsOpen, setDetailsOpen, openDetails,
		forwardTarget, forwardOpen, setForwardOpen, openForward,
		verifyTarget, verifyOpen, verifyAlertShape, openVerify, closeVerification,
	};
}
