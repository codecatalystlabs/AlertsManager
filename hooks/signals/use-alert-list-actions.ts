"use client";

import { useCallback, useState } from "react";
import { AuthService, type Alert as AlertType } from "@/lib/auth";
import { isRestricted, type ConfidentialFlags } from "@/lib/confidential";

/** Load complete records for details and reports while retaining usable fallback data. */
export function useAlertListActions() {
	const [selectedAlert, setSelectedAlert] = useState<AlertType | null>(null);
	const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);

	const handleViewAlert = useCallback(async (alert: AlertType) => {
		// A locked placeholder cannot be opened: the API answers 404, and the
		// row itself holds nothing worth showing.
		if (isRestricted(alert as ConfidentialFlags)) return;
		try {
			const fullAlert = await AuthService.fetchAlert(alert.id as number);
			setSelectedAlert(fullAlert);
		} catch (error) {
			console.error("Failed to load full alert details:", error);
			setSelectedAlert(alert);
		}
		setIsDetailsDialogOpen(true);
	}, []);

	// Spot report (EBS step 5), issued from this list because this list IS the
	// pipeline's output. Unlike the row menus upstream it reads the WHOLE record
	// — the verifier's note, the lab result, the risk worksheet all end up in the
	// narrative — and the list endpoint does not carry every one of those
	// columns. So the full alert is fetched, and the composer opens immediately
	// with a loading state rather than after the round trip.
	const [spotRepOpen, setSpotRepOpen] = useState(false);
	const [spotRepAlert, setSpotRepAlert] = useState<AlertType | null>(null);
	const [spotRepLoading, setSpotRepLoading] = useState(false);
	const handleGenerateSpotRep = useCallback(async (alert: AlertType) => {
		if (isRestricted(alert as ConfidentialFlags)) return;
		setSpotRepAlert(null);
		setSpotRepLoading(true);
		setSpotRepOpen(true);
		try {
			setSpotRepAlert(await AuthService.fetchAlert(alert.id as number));
		} catch (error) {
			console.error("Failed to load full alert for the spot report:", error);
			// The row itself still carries most of the report; drafting from it is
			// better than an empty dialog.
			setSpotRepAlert(alert);
		} finally {
			setSpotRepLoading(false);
		}
	}, []);

	const closeDialogs = useCallback(() => {
		setIsDetailsDialogOpen(false);
		setSelectedAlert(null);
	}, []);

	return {
		selectedAlert, isDetailsDialogOpen, handleViewAlert, closeDialogs,
		spotRepOpen, setSpotRepOpen, spotRepAlert, setSpotRepAlert, spotRepLoading, handleGenerateSpotRep
	};
}
