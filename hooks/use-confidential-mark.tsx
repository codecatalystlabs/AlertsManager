"use client";

import { useCallback, useState } from "react";
import hotToast from "react-hot-toast";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { altCode } from "@/lib/alt-code";
import { setSignalConfidential } from "@/lib/confidential-api";
import { districtAccounts } from "@/lib/confidential";
import { useInvalidateAlerts } from "@/hooks/use-invalidate-alerts";
import type { ApiAlert } from "@/lib/alert-normalize";

export interface MarkableSignal {
	id: number;
	alertCaseDistrict?: string | null;
	isConfidential?: boolean | null;
}

/**
 * Marking and unmarking a signal confidential, for any screen that lists or
 * opens signals.
 *
 * Marking happens at once: it only narrows who can see the signal, and the
 * toast says exactly who that now is. REMOVING the mark asks first, because it
 * hands the signal — its names, phone numbers and history — to every national
 * and regional account, and nothing can take that back.
 *
 * Returns `toggle(signal)` for a row action or button, `pending` (the id being
 * changed) and `dialog`, which the caller renders as a SIBLING of its table
 * (never inside a dropdown — see delete-alert-dialog.tsx).
 */
export function useConfidentialMark(onChanged?: (updated: ApiAlert) => void) {
	const invalidateAlerts = useInvalidateAlerts();
	const [pending, setPending] = useState<number | null>(null);
	const [confirm, setConfirm] = useState<MarkableSignal | null>(null);

	const apply = useCallback(
		async (signal: MarkableSignal, on: boolean) => {
			setPending(signal.id);
			try {
				const updated = await setSignalConfidential(signal.id, on);
				hotToast.success(
					on
						? `${altCode(signal.id)} is confidential. Only ${districtAccounts(signal.alertCaseDistrict)} can open it.`
						: `${altCode(signal.id)} is no longer confidential. National and regional accounts can see it again.`
				);
				onChanged?.(updated);
				void invalidateAlerts();
			} catch (e) {
				hotToast.error(e instanceof Error ? e.message : "Could not change the confidential mark");
			} finally {
				setPending(null);
			}
		},
		[invalidateAlerts, onChanged]
	);

	const toggle = useCallback(
		(signal: MarkableSignal) => {
			if (signal.isConfidential) setConfirm(signal);
			else void apply(signal, true);
		},
		[apply]
	);

	const dialog = (
		<AlertDialog open={confirm !== null} onOpenChange={(open) => !open && setConfirm(null)}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>Remove the confidential mark?</AlertDialogTitle>
					<AlertDialogDescription>
						{confirm ? <span className="font-semibold text-foreground">{altCode(confirm.id)}</span> : null}{" "}
						becomes an ordinary signal. Every national and regional account will be able to open it,
						including its names, phone numbers and full history. This cannot be undone by marking it
						again: anyone who opens it in the meantime will have seen it.
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel>Keep it confidential</AlertDialogCancel>
					<AlertDialogAction
						className={buttonVariants({ variant: "destructive" })}
						onClick={() => {
							const target = confirm;
							setConfirm(null);
							if (target) void apply(target, false);
						}}
					>
						Remove the mark
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);

	return { toggle, pending, dialog };
}
