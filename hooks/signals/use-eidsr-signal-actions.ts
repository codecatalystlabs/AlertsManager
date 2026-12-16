"use client";

import { useCallback, useState } from "react";
import type { useEidsrEventsData } from "@/hooks/use-eidsr-events-data";
import { useInvalidateAlerts } from "@/hooks/use-invalidate-alerts";
import { useToast } from "@/hooks/use-toast";
import type { EidsrMessage } from "@/lib/eidsr-message-normalize";
import { getEidsr6767ById } from "@/lib/fetch-eidsr-6767";

type SignalActions = Pick<ReturnType<typeof useEidsrEventsData>, "refetch" | "markMessageForwarded" | "updateLocalMessage">;

/** 6767 message selection, editing and district forwarding. */
export function useEidsrSignalActions({ refetch, markMessageForwarded, updateLocalMessage }: SignalActions) {
	const { toast } = useToast();
	const invalidateAlerts = useInvalidateAlerts();

	const [selected, setSelected] = useState<EidsrMessage | null>(null);
	const [detailsOpen, setDetailsOpen] = useState(false);
	const [editOpen, setEditOpen] = useState(false);
	const [moveOpen, setMoveOpen] = useState(false);
	const loadMessageForAction = useCallback(
		async (message: EidsrMessage) => {
			try {
				const { message: fresh } = await getEidsr6767ById(message.id);
				return fresh;
			} catch (err) {
				toast({
					title: "Could not load message",
					description:
						err instanceof Error
							? err.message
							: "GET /eidsr/local/messages/{id} failed",
					variant: "destructive",
				});
				return message;
			}
		},
		[toast]
	);

	// A locked row (the message behind a confidential signal) never opens: the
	// API answers 404 for it, and the row offers no actions anyway.
	const handleView = useCallback(
		async (message: EidsrMessage) => {
			if (message.restricted) return;
			const fresh = await loadMessageForAction(message);
			setSelected(fresh);
			setDetailsOpen(true);
		},
		[loadMessageForAction]
	);

	const handleEdit = useCallback((message: EidsrMessage) => {
		if (message.restricted) return;
		setSelected(message);
		setEditOpen(true);
	}, []);

	const handleMove = useCallback((message: EidsrMessage) => {
		if (message.restricted) return;
		setSelected(message);
		setMoveOpen(true);
	}, []);

	const handleMoved = useCallback(
		(district: string) => {
			if (selected) {
				// Stamp the district AND the link so the row shows its new ALT id
				// straight away; the revalidate then drops it off the "Not logged"
				// tab, if that is where the user is standing.
				markMessageForwarded(selected.id, district);
			}
			void invalidateAlerts();
			void refetch();
		},
		[selected, markMessageForwarded, invalidateAlerts, refetch]
	);


	const handleSaved = useCallback((updated: EidsrMessage) => {
		updateLocalMessage(updated);
		setSelected(updated);
		toast({ title: "Message updated", description: "6767 SMS message saved." });
	}, [updateLocalMessage, toast]);

	return {
		selected, setSelected, detailsOpen, setDetailsOpen, editOpen, setEditOpen,
		moveOpen, setMoveOpen, handleView, handleEdit, handleMove, handleMoved, handleSaved,
	};
}
