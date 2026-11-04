"use client";

import { useState } from "react";
import hotToast from "react-hot-toast";
import { Check, Copy, FileJson, Loader2 } from "lucide-react";

import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatTableDateTime } from "@/lib/format-date";
import { useLabRequestPayload } from "@/hooks/use-lab-requests";
import { labPayloadSpecimenIds, prettyLabResponse } from "@/lib/lab-requests";
import type { LabRequestRow } from "@/lib/lab-requests-api";

function CopyButton({ text, what }: { text: string; what: string }) {
	const [copied, setCopied] = useState(false);
	return (
		<Button
			type="button"
			variant="outline"
			size="sm"
			className="h-6 gap-1 px-2 text-[11px]"
			onClick={async () => {
				try {
					await navigator.clipboard.writeText(text);
					setCopied(true);
					setTimeout(() => setCopied(false), 1500);
				} catch {
					hotToast.error(`Could not copy the ${what}`);
				}
			}}
		>
			{copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
			{copied ? "Copied" : "Copy"}
		</Button>
	);
}

/**
 * The exact JSON body sent to the laboratory for one request, and the lab's
 * raw answer to the latest attempt — what to show CPHL when a request and a
 * sample do not match up. The specimen ID it carried is pulled to the top.
 */
export function LabPayloadDialog({
	request,
	onOpenChange,
}: {
	request: LabRequestRow | null;
	onOpenChange: (open: boolean) => void;
}) {
	const { sent, loading, error } = useLabRequestPayload(request?.id ?? null);
	const body = sent ? JSON.stringify(sent.payload, null, 2) : "";
	const specimenIds = sent ? labPayloadSpecimenIds(sent.payload) : [];
	const answer = sent?.lastResponse ? prettyLabResponse(sent.lastResponse) : "";

	return (
		<Dialog open={request !== null} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
				<DialogHeader>
					<DialogTitle className="flex items-center gap-2 text-base">
						<FileJson className="h-4 w-4 text-uganda-red" />
						Sent to {request?.destinationLab || "the laboratory"} — {request?.alertCode}
					</DialogTitle>
					<DialogDescription className="text-xs">
						The exact request body, as posted. Every attempt and resend sends this same body.
					</DialogDescription>
				</DialogHeader>

				{loading && !sent ? (
					<p className="py-6 text-center text-xs text-muted-foreground">
						<Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
						Loading…
					</p>
				) : error ? (
					<p className="rounded-md border border-red-200 bg-red-50 p-2 text-xs text-red-700">{error}</p>
				) : sent ? (
					<div className="space-y-3">
						<dl className="grid gap-x-4 gap-y-1 rounded-lg border border-gray-200 bg-gray-50/60 p-3 text-xs sm:grid-cols-[auto_1fr]">
							<dt className="text-muted-foreground">Specimen ID sent</dt>
							<dd className="font-mono font-medium">
								{specimenIds.length === 0 || specimenIds.every((id) => !id) ? (
									<span className="font-sans text-red-700">None — lab_specimen_id is not in the payload</span>
								) : (
									specimenIds.map((id) => id || "(blank)").join(", ")
								)}
							</dd>
							<dt className="text-muted-foreground">Request ID</dt>
							<dd className="font-mono">{sent.requestId}</dd>
							<dt className="text-muted-foreground">Delivery</dt>
							<dd>
								{sent.deliveryStatus}
								{sent.attempts > 0 && ` · ${sent.attempts} attempt${sent.attempts === 1 ? "" : "s"}`}
								{sent.sentAt && ` · accepted ${formatTableDateTime(sent.sentAt)}`}
							</dd>
						</dl>

						<section className="space-y-1">
							<div className="flex items-center justify-between">
								<h3 className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
									Request body
								</h3>
								<CopyButton text={body} what="request body" />
							</div>
							<pre className="max-h-80 overflow-auto rounded-md border border-gray-200 bg-gray-950 p-3 font-mono text-[11px] leading-relaxed text-gray-100">
								{body}
							</pre>
						</section>

						<section className="space-y-1">
							<div className="flex items-center justify-between">
								<h3 className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
									Laboratory&apos;s answer
									{sent.httpStatus > 0 && (
										<span
											className={cn(
												"ml-2 rounded border px-1.5 py-px font-mono normal-case",
												sent.httpStatus >= 200 && sent.httpStatus < 300
													? "border-emerald-200 bg-emerald-50 text-emerald-700"
													: "border-red-200 bg-red-50 text-red-700"
											)}
										>
											HTTP {sent.httpStatus}
										</span>
									)}
								</h3>
								{answer && <CopyButton text={answer} what="answer" />}
							</div>
							{answer ? (
								<pre className="max-h-60 overflow-auto rounded-md border border-gray-200 bg-gray-50 p-3 font-mono text-[11px] leading-relaxed">
									{answer}
								</pre>
							) : (
								<p className="text-xs text-muted-foreground">
									{sent.attempts === 0
										? "Not sent yet, so there is no answer."
										: "No answer recorded — the lab did not reply, or the request was sent before answers were kept."}
								</p>
							)}
						</section>
					</div>
				) : null}
			</DialogContent>
		</Dialog>
	);
}
