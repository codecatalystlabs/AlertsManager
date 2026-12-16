"use client";

import { useCallback, useEffect, useState } from "react";
import hotToast from "react-hot-toast";
import { altCode } from "@/lib/alt-code";
import { AuthService } from "@/lib/auth";
import { getClientApiBaseUrl } from "@/lib/api-config";
import type { FeedbackChannel } from "@/lib/alert-feedback";

const API_BASE_URL = getClientApiBaseUrl();

export interface FeedbackFormOptions {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	alertId: number | null;
	onRecorded?: () => void;
}

/** Records feedback already given and resets the draft when the dialog opens. */
export function useFeedbackForm({
	open,
	onOpenChange,
	alertId,
	onRecorded,
}: FeedbackFormOptions) {
	const [channel, setChannel] = useState<FeedbackChannel | null>(null);
	const [note, setNote] = useState("");
	const [saving, setSaving] = useState(false);

	useEffect(() => {
		if (!open) return;
		setChannel(null);
		setNote("");
	}, [open]);

	const submit = useCallback(async () => {
		if (!alertId || !channel) return;
		setSaving(true);
		try {
			const response = await AuthService.makeAuthenticatedRequest(
				`${API_BASE_URL}/alerts/${alertId}/feedback`,
				{
					method: "POST",
					body: JSON.stringify({ channel, note: note.trim() || undefined }),
				}
			);
			if (!response.ok) {
				const data = await response.json().catch(() => ({}));
				throw new Error(data.error || "Failed to record feedback");
			}
			hotToast.success(`${altCode(alertId)} — reporter told via ${channel}`);
			onRecorded?.();
			onOpenChange(false);
		} catch (e) {
			hotToast.error(
				e instanceof Error ? e.message : "Failed to record feedback"
			);
		} finally {
			setSaving(false);
		}
	}, [alertId, channel, note, onRecorded, onOpenChange]);

	return { channel, setChannel, note, setNote, saving, submit };
}
