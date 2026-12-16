"use client";

import { useId } from "react";
import {
	useFeedbackForm,
	type FeedbackFormOptions,
} from "@/hooks/workflows/use-feedback-form";
import { usePoeRecord } from "@/hooks/use-poesgo";

import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
	ChoiceGroup,
	Field,
	FieldGroup,
	FormFooter,
	RequiredLegend,
} from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { altCode } from "@/lib/alt-code";
import { FEEDBACK_CHANNELS, type FeedbackChannel } from "@/lib/alert-feedback";
import { Loader2, MessageCircleReply, PhoneOff } from "lucide-react";

/**
 * Close the loop with the reporter — EBS step 7.
 *
 * The dialog shows WHO is being fed back to and on which number, because the
 * whole point of the step is that a specific person hears back. When the signal
 * carries no contact details that is surfaced rather than hidden: the record can
 * still be made (they may have been told at a meeting), but the operator should
 * know they have no phone route.
 */
export function FeedbackDialog({
	open,
	onOpenChange,
	alertId,
	reporterName,
	reporterPhone,
	onRecorded,
}: FeedbackFormOptions & {
	reporterName?: string | null;
	reporterPhone?: string | null;
}) {
	const { channel, setChannel, note, setNote, saving, submit } = useFeedbackForm({
		open,
		onOpenChange,
		alertId,
		onRecorded,
	});

	// A point-of-entry signal is the one case where recording also sends.
	const poe = usePoeRecord(open ? alertId : null);

	const channelLegendId = `fb${useId().replace(/:/g, "")}-channel`;
	const name = (reporterName ?? "").trim();
	const phone = (reporterPhone ?? "").trim();

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="flex max-h-[92dvh] max-w-xl flex-col">
				<DialogHeader className="text-left">
					<DialogTitle className="flex items-center gap-2">
						<MessageCircleReply aria-hidden className="h-5 w-5 shrink-0 text-primary" />
						Record feedback — {altCode(alertId)}
					</DialogTitle>
					<DialogDescription>
						{poe.record
							? "Records your feedback and sends it to the point of entry in poesGo."
							: poe.loaded
								? "Records feedback already given. No message is sent."
								: "Records feedback already given."}
					</DialogDescription>
				</DialogHeader>

				<DialogBody>
					<div className="space-y-5 py-1">
						<RequiredLegend />

						<div className="rounded-lg border border-border bg-muted/40 p-3">
							<p className="text-xs font-medium text-muted-foreground">Reporter</p>
							<p className="mt-0.5 text-sm font-semibold text-foreground">
								{name || "Not recorded"}
							</p>
							{phone ? (
								<p className="text-sm tabular-nums text-muted-foreground">{phone}</p>
							) : (
								<p className="mt-1 flex items-start gap-1.5 text-xs font-medium text-warning">
									<PhoneOff aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
									No contact number on this signal — no phone or SMS route.
								</p>
							)}
						</div>

						<FieldGroup
							required
							legend={<span id={channelLegendId}>How were they reached?</span>}
						>
							<ChoiceGroup<FeedbackChannel>
								aria-labelledby={channelLegendId}
								aria-required
								value={channel}
								onValueChange={setChannel}
								options={FEEDBACK_CHANNELS.map((option) => ({
									value: option,
									label: option,
								}))}
							/>
						</FieldGroup>

						<Field
							htmlFor="feedback-note"
							label="What were they told?"
							optional
						>
							<Textarea
								value={note}
								onChange={(e) => setNote(e.target.value)}
								placeholder="e.g. explained the case was discarded after lab results came back negative"
								className="min-h-20"
							/>
						</Field>
					</div>
				</DialogBody>

				<FormFooter
					status={
						!channel && !saving
							? "Choose how the reporter was reached to record feedback."
							: null
					}
				>
					<Button variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button onClick={submit} disabled={!channel || saving}>
						{saving && <Loader2 aria-hidden className="animate-spin" />}
						Record feedback
					</Button>
				</FormFooter>
			</DialogContent>
		</Dialog>
	);
}
