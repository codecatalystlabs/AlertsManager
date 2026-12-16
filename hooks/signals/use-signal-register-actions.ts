"use client";

import { useCallback, useState } from "react";
import type { AlertLog, useCallLogsData } from "@/hooks/use-call-logs-data";
import { useInvalidateAlerts } from "@/hooks/use-invalidate-alerts";
import { AuthService } from "@/lib/auth";
import { isRestricted } from "@/lib/confidential";
import { VERIFICATION_LEVEL_DESK, type VerificationLevel } from "@/lib/verification-options";

type RegisterActions = Pick<ReturnType<typeof useCallLogsData>, "filteredAlerts" | "setSelectedAlert" | "deleteAlert">;

/** Opens register workflows and keeps their completion/deletion lifecycle together. */
export function useSignalRegisterActions({ filteredAlerts, setSelectedAlert, deleteAlert }: RegisterActions) {
	// Revalidates every alerts-derived SWR key (this list + its stats, the Alerts
	// Management table, dashboard cards/charts) — not just this page's list.
	const invalidateAlerts = useInvalidateAlerts();

	// Dialog states
	const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
	const [isVerificationDialogOpen, setIsVerificationDialogOpen] =
		useState(false);
	// Which LEVEL the open verification dialog is asking at. The row decides
	// it: "Desk verify" and "Field verify" are two doors into the same
	// question, and an escalated signal only has the second one left.
	const [verificationLevel, setVerificationLevel] = useState<VerificationLevel>(
		VERIFICATION_LEVEL_DESK
	);
	const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
	const handleViewDetails = useCallback(
		async (alert: AlertLog) => {
			// A confidential signal outside the viewer's district cannot be
			// opened; its row has no way in, and this is the belt to that brace.
			if (isRestricted(alert)) return;
			try {
				const fullAlert = await AuthService.fetchAlert(alert.id);
				setSelectedAlert(fullAlert as AlertLog);
			} catch (error) {
				console.error("Failed to load full alert details:", error);
				setSelectedAlert(alert);
			}
			setIsDetailsDialogOpen(true);
		},
		[setSelectedAlert]
	);

	const handleVerifyAlert = useCallback(
		async (alert: AlertLog, level: VerificationLevel = VERIFICATION_LEVEL_DESK) => {
			setVerificationLevel(level);
			try {
				const fullAlert = await AuthService.fetchAlert(alert.id);
				setSelectedAlert(fullAlert as AlertLog);
			} catch (error) {
				console.error("Failed to load full alert for verification:", error);
				setSelectedAlert(alert);
			}
			setIsVerificationDialogOpen(true);
		},
		[setSelectedAlert]
	);

	// Triage (EBS step 2). No full-alert fetch needed: the decision only writes
	// priority, and the row already carries the current one for a re-triage.
	const [triageAlert, setTriageAlert] = useState<AlertLog | null>(null);
	const handleTriageAlert = useCallback((alert: AlertLog) => {
		setTriageAlert(alert);
	}, []);

	// Risk assessment (EBS step 4). Like triage it only writes its own columns,
	// so the row already carries everything the dialog needs.
	const [riskAlert, setRiskAlert] = useState<AlertLog | null>(null);
	const handleAssessRisk = useCallback((alert: AlertLog) => {
		setRiskAlert(alert);
	}, []);

	// Reporter feedback (EBS step 7).
	const [feedbackAlert, setFeedbackAlert] = useState<AlertLog | null>(null);
	const handleRecordFeedback = useCallback((alert: AlertLog) => {
		setFeedbackAlert(alert);
	}, []);

	// Laboratory test request. Writes only lab_requests, so the register rows
	// need no refresh afterwards.
	const [labAlert, setLabAlert] = useState<AlertLog | null>(null);
	const handleRequestLab = useCallback((alert: AlertLog) => {
		setLabAlert(alert);
	}, []);

	const handleEditAlert = useCallback(
		async (alert: AlertLog) => {
			try {
				const fullAlert = await AuthService.fetchAlert(alert.id);
				setSelectedAlert(fullAlert as AlertLog);
			} catch (error) {
				console.error("Failed to load full alert for editing:", error);
				setSelectedAlert(alert);
			}
			setIsEditDialogOpen(true);
		},
		[setSelectedAlert]
	);

	const [deleteTarget, setDeleteTarget] = useState<Pick<AlertLog, "id" | "alertCaseName"> | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const handleDeleteAlert = useCallback(
		async (alertId: number) => {
			if (isDeleting) return;
			const alert = filteredAlerts.find((row) => row.id === alertId);
			if (alert && isRestricted(alert)) return;
			setDeleteError(null);
			// Keep the chosen record stable if the register refreshes while the
			// confirmation is open; only use context already present in the row.
			setDeleteTarget({ id: alertId, alertCaseName: alert?.alertCaseName ?? "" });
		},
		[filteredAlerts, isDeleting]
	);
	const confirmDeleteAlert = useCallback(async () => {
		if (!deleteTarget || isDeleting) return;
		setIsDeleting(true);
		setDeleteError(null);
		try {
			await deleteAlert(deleteTarget.id);
			setDeleteTarget(null);
		} catch (err) {
			setDeleteError(
				err instanceof Error && err.message.trim()
					? err.message
					: "Could not delete the signal. Please try again."
			);
		} finally {
			setIsDeleting(false);
		}
	}, [deleteAlert, deleteTarget, isDeleting]);

	const handleVerificationComplete = useCallback(() => {
		// Verifying/editing an alert changes data on other alerts-derived views
		// too (the Alerts Management table, dashboard cards/charts). Invalidate
		// every alerts-rooted SWR key — not just this page's list — so those views
		// don't keep painting the pre-verify snapshot from the persisted cache.
		void invalidateAlerts();
	}, [invalidateAlerts]);

	const closeDialogs = useCallback(() => {
		setIsDetailsDialogOpen(false);
		setIsVerificationDialogOpen(false);
		setIsEditDialogOpen(false);
		setSelectedAlert(null);
	}, [setSelectedAlert]);

	return {
		isDetailsDialogOpen, isVerificationDialogOpen, verificationLevel, isEditDialogOpen,
		handleViewDetails, handleVerifyAlert, handleEditAlert, closeDialogs,
		triageAlert, setTriageAlert, handleTriageAlert,
		riskAlert, setRiskAlert, handleAssessRisk,
		feedbackAlert, setFeedbackAlert, handleRecordFeedback,
		labAlert, setLabAlert, handleRequestLab,
		deleteTarget, setDeleteTarget, isDeleting, deleteError, handleDeleteAlert, confirmDeleteAlert,
		handleVerificationComplete
	};
}
