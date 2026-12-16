"use client";

import { useCallback, useEffect, useState } from "react";
import { AuthService } from "@/lib/auth";
import { altCode } from "@/lib/alt-code";
import { verifyEidsrMessage } from "@/lib/fetch-eidsr-messages";
import { verifyEchisAlert, verifyPoeAlert } from "@/lib/fetch-ndw-alerts";
import { buildEidsrVerifyPayload } from "@/lib/eidsr-verify-payload";
import {
	VERIFICATION_CONFIRMED, VERIFICATION_DISCARDED, VERIFICATION_ESCALATED_FIELD,
	VERIFICATION_LEVEL_DESK, VERIFICATION_LEVEL_FIELD, legacyDeskValue,
	type VerificationLevel, type VerificationOutcome,
} from "@/lib/verification-options";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from "@/hooks/use-current-user";
import { userFullName } from "@/lib/user-name";
import { alertEntryStatus } from "@/constants";
import { resolveAlertResponseCode } from "@/lib/resolve-alert-response";
import { traumaAnswerOf, traumaDeathPayload, type TraumaAnswer } from "@/lib/trauma-death";

/** The verification fields used by the form; callers may carry the full signal. */
export interface VerificationSignal {
	id: number;
	status?: string | null;
	isTraumaDeath?: boolean | null;
	response?: string | null;
	escalatedToFieldAt?: string | null;
	escalatedToFieldBy?: string | null;
	fieldVerificationRequest?: string | null;
	verificationOutcome?: string | null;
}

export interface AlertVerificationFormOptions {
	isOpen: boolean;
	onClose: () => void;
	alert: VerificationSignal;
	onVerificationComplete: () => void;
	/**
	 * Which level is answering. Desk by default; "Field" is opened from the
	 * register row of a signal the desk escalated (or straight from the
	 * register, for a team already going out) and offers no escalation.
	 */
	level?: VerificationLevel;
	/** When `eidsr`, verifies via POST /eidsr/local/messages/:id/verify (JWT only, no body token). */
	verificationMode?: "alert" | "eidsr";
	eidsrMessageId?: number;
	/** Local event id for POST /eidsr/local/events/:id/verify */
	eidsrEventLocalId?: number;
	onEidsrVerified?: (alertId: number | null) => void;
	onVerifyingChange?: (verifying: boolean) => void;
	/** When set, verifies an NDW signal via POST /ndw/{echis|poe}/:id/verify (JWT only). */
	ndwSource?: "echis" | "poe";
	ndwId?: number;
}

/**
 * What the verifier answered. Three branches, not a yes/no: "I cannot tell
 * from here" is a real answer to the verification question, and the one the
 * field level exists to receive.
 */
export type VerificationAnswer = "" | "confirm" | "discard" | "escalate";

/**
 * The signal's recorded status, matched to one of the options this dialog
 * offers. The register also holds legacy values ("Pending", "COMPLETED", a
 * blank), which the select cannot show — those prefill as empty, and leaving
 * the field alone leaves the stored status untouched.
 */
function entryStatusOf(value: unknown): string {
	const v = String(value ?? "").trim().toLowerCase();
	return alertEntryStatus.find((s) => s.name.toLowerCase() === v)?.name ?? "";
}

/** Owns verification tokens, form state, and each source-specific submission. */
export function useAlertVerificationForm({
	isOpen,
	onClose,
	alert,
	onVerificationComplete,
	level = VERIFICATION_LEVEL_DESK,
	verificationMode = "alert",
	eidsrMessageId,
	eidsrEventLocalId,
	onEidsrVerified,
	onVerifyingChange,
	ndwSource,
	ndwId,
}: AlertVerificationFormOptions) {
	const isEidsrMode = verificationMode === "eidsr";
	const isNdwMode = !!ndwSource;
	// EIDSR and NDW both verify via a JWT-only endpoint that builds the alert
	// server-side, so neither needs the per-alert verification token.
	const isTokenlessMode = isEidsrMode || isNdwMode;
	const { toast } = useToast();
	// Who is doing the verifying, read from the signed-in account rather than
	// asked for: this is the actor recorded against the signal, and a verifier
	// retyping their own name is how "Verified By" ends up blank or as initials.
	const currentUser = useCurrentUser();
	const currentUserName = userFullName(currentUser);

	const [answer, setAnswer] = useState<VerificationAnswer>("");
	// Required on a discard, from the fixed list — the note explains it, the
	// reason makes discards countable.
	const [discardReason, setDiscardReason] = useState("");
	// What the desk is asking the field team to check. Optional, and the first
	// thing the field verifier sees when they open the signal.
	const [note, setNote] = useState("");
	// Prefilled from the signal — verification is where a status recorded at
	// intake gets corrected, not re-entered from scratch. Optional: left blank,
	// no status is sent and the stored one stands.
	const [status, setStatus] = useState("");
	// Whether a death was due to trauma. Asked only beside a Dead status — a
	// 6767, eCHIS or POE signal arrives without it, so verification is the
	// first place anyone can answer it. Prefilled from the signal; optional.
	const [traumaDeath, setTraumaDeath] = useState<TraumaAnswer>("");
	// Suspected etiology — what the verifier thinks this is. Also prefilled, and
	// also optional: "we do not know yet" is a normal answer at verification.
	const [etiology, setEtiology] = useState("");
	const [verificationToken, setVerificationToken] = useState("");
	const [isGeneratingToken, setIsGeneratingToken] = useState(false);
	const [isVerifying, setIsVerifying] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [success, setSuccess] = useState<string | null>(null);

	const generateTokenAutomatically = useCallback(async () => {
		if (isTokenlessMode || !alert?.id) return;
		setIsGeneratingToken(true);
		setError(null);
		try {
			const result = await AuthService.generateVerificationToken(alert.id);
			setVerificationToken(result.token);
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to generate token";
			setError(message);
			toast({
				title: "Could not open verification",
				description: message,
				variant: "destructive",
				duration: 5000,
			});
		} finally {
			setIsGeneratingToken(false);
		}
	}, [alert?.id, isTokenlessMode, toast]);

	// Reset on open. Keyed off the stable alert id, NOT the `alert` object
	// reference: the eCHIS/POE pages rebuild the alert shape on every render, so
	// depending on `alert` would re-run this on each SWR refresh and wipe what
	// the verifier has typed.
	useEffect(() => {
		if (!isOpen || !alert) return;
		setAnswer("");
		setDiscardReason("");
		setNote("");
		setStatus(entryStatusOf(alert.status));
		setTraumaDeath(traumaAnswerOf(alert.isTraumaDeath));
		setEtiology(resolveAlertResponseCode(String(alert.response ?? "")));
		setError(null);
		setSuccess(null);
		if (isTokenlessMode) {
			setVerificationToken("ndw-jwt");
		} else {
			setVerificationToken("");
			generateTokenAutomatically();
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [isOpen, alert?.id, isTokenlessMode]);

	const isFieldLevel = level === VERIFICATION_LEVEL_FIELD;

	const outcome: VerificationOutcome | "" =
		answer === "confirm"
			? VERIFICATION_CONFIRMED
			: answer === "discard"
			? VERIFICATION_DISCARDED
			: answer === "escalate"
			? VERIFICATION_ESCALATED_FIELD
			: "";

	// The outcome carries the decision, so the note is supporting detail and
	// must not block recording it. A DISCARD is the exception: it ends the
	// signal's life, and the reason is what makes a register full of
	// duplicates distinguishable from one full of hoaxes.
	// `!success`: after a save the dialog stays up ~1.5s before closing; the
	// button must not come back in that window, or a second click records the
	// verification again (for a 6767/eCHIS/POE event, a second alert).
	const canSubmit =
		!!answer &&
		(answer !== "discard" || !!discardReason) &&
		!isVerifying &&
		!success;
	/** An answer that SETTLES the question, as opposed to passing it on. */

	/** The handover this signal is already carrying, if the desk escalated it. */
	const escalation = {
		at: String(alert?.escalatedToFieldAt ?? ""),
		by: String(alert?.escalatedToFieldBy ?? ""),
		request: String(alert?.fieldVerificationRequest ?? ""),
	};
	const wasEscalated =
		!!escalation.at ||
		String(alert?.verificationOutcome ?? "") === VERIFICATION_ESCALATED_FIELD;

	const submit = async () => {
		if (!canSubmit) return;
		setIsVerifying(true);
		onVerifyingChange?.(true);
		setError(null);

		const trimmedNote = note.trim();
		const verifiedBy = currentUserName;

		try {
			// ---- 6767 / eCHIS / POE: verify the signal into alerts --------
			if (isTokenlessMode) {
				const sentStatus = answer === "confirm" ? status : "";
				const payload = buildEidsrVerifyPayload({
					status: sentStatus,
					isTraumaDeath: sentStatus
						? traumaDeathPayload(sentStatus, traumaDeath)
						: undefined,
					response: answer === "confirm" ? etiology : "",
					verificationOutcome: outcome,
					verificationNote: trimmedNote,
					verificationLevel: level,
					discardReason: answer === "discard" ? discardReason : "",
					fieldVerificationRequest: "",
					deskVerificationActions: legacyDeskValue(outcome, []),
					verifiedBy,
					// No verification date/time: the server stamps it from its
					// own clock, because this device's clock may be wrong.
				});

				let alertId: number | null = null;
				if (isEidsrMode) {
					const result = await verifyEidsrMessage(
						eidsrMessageId!,
						payload,
						eidsrEventLocalId ?? eidsrMessageId!
					);
					alertId =
						result.alertId ?? result.message?.linkedAlertId ?? null;
					onEidsrVerified?.(alertId);
				} else {
					const result =
						ndwSource === "echis"
							? await verifyEchisAlert(ndwId!, payload)
							: await verifyPoeAlert(ndwId!, payload);
					alertId = result.alertId || null;
				}

				setSuccess(
					answer === "escalate"
						? "Escalated for field verification."
						: "Verified into alerts successfully."
				);
				toast({
					title:
						answer === "escalate"
							? "Sent for field verification"
							: outcome === VERIFICATION_CONFIRMED
							? "Confirmed as an event"
							: "Discarded",
					description:
						alertId != null
							? `Saved as alert ${altCode(alertId)}.`
							: "Signal verified into alerts.",
					duration: 5000,
				});
				setTimeout(() => {
					onVerificationComplete();
					onClose();
				}, 1500);
				return;
			}

			// ---- A signal already on the register -------------------------
			const escalating = answer === "escalate";
			await AuthService.verifyAlert(alert.id, {
				token: verificationToken,
				// "The verifier answered the form", not "the signal is
				// verified": the server decides what an escalation means for
				// is_verified. It is what makes the outcome and the discard
				// reason mandatory server-side.
				verified: true,
				verificationOutcome: outcome,
				verificationNote: trimmedNote,
				verificationLevel: level,
				discardReason: answer === "discard" ? discardReason : undefined,
				// Omitted when blank, so an untouched field never overwrites
				// the status or etiology the signal already carries.
				status: (answer === "confirm" && status) || undefined,
				// Sent with the status and only with it: the server writes
				// the two together, so null clears an answer the verifier
				// removed, and an untouched status leaves both alone.
				isTraumaDeath:
					answer === "confirm" && status
						? traumaDeathPayload(status, traumaDeath)
						: undefined,
				response: (answer === "confirm" && etiology) || undefined,
				// No verification date/time: the server stamps it from its own
				// clock when this answer verifies the signal (an escalation
				// gets none). This device's clock may be wrong.
				verifiedBy,
				isVerified: !escalating,
			});

			setSuccess(
				escalating
					? "Sent for field verification."
					: "Verification recorded."
			);
			toast({
				title: escalating
					? "Sent for field verification"
					: outcome === VERIFICATION_CONFIRMED
					? "Confirmed as an event"
					: "Discarded",
				description: escalating
					? `${altCode(
							alert.id
					  )} stays in the verification queue, now waiting on a field team.`
					: outcome === VERIFICATION_CONFIRMED
					? `${altCode(alert.id)} moved to Verified and now awaits risk assessment.`
					: `${altCode(alert.id)} is closed. The reporter is owed feedback.`,
				duration: 5000,
			});
			setTimeout(() => {
				onVerificationComplete();
				onClose();
			}, 1500);
		} catch (err) {
			const message =
				err instanceof Error ? err.message : "Failed to save verification";
			setError(message);
			toast({
				title: "Could not save",
				description: message,
				variant: "destructive",
				duration: 5000,
			});
		} finally {
			setIsVerifying(false);
			onVerifyingChange?.(false);
		}
	};

	const ready = (verificationToken || isTokenlessMode) && !isGeneratingToken;

	// Why the button is not ready yet, said beside it — read off the same
	// conditions as canSubmit.
	const footerStatus =
		!ready || isVerifying
			? null
			: !answer
				? "Answer “Is this a true signal?” to continue."
				: answer === "discard" && !discardReason
					? "Pick the reason it is being discarded to continue."
					: null;

	return {
		isEidsrMode,
		isNdwMode,
		currentUserName,
		answer,
		setAnswer,
		discardReason,
		setDiscardReason,
		note,
		setNote,
		status,
		setStatus,
		traumaDeath,
		setTraumaDeath,
		etiology,
		setEtiology,
		isGeneratingToken,
		isVerifying,
		error,
		isFieldLevel,
		outcome,
		canSubmit,
		escalation,
		wasEscalated,
		submit,
		ready,
		footerStatus,
	};
}
