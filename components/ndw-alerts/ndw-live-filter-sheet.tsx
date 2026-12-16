"use client";

import { memo, useEffect, useId, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Sheet,
	SheetContent,
	SheetDescription,
	SheetFooter,
	SheetHeader,
	SheetTitle,
} from "@/components/ui/sheet";
import {
	Accordion,
	AccordionContent,
	AccordionItem,
	AccordionTrigger,
} from "@/components/ui/accordion";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	buildNdwFilterValue,
	groupNdwFields,
	NDW_FILTER_OPERATORS,
	type NdwFilterField,
} from "@/constants/ndw-filter-fields";

export interface NdwLiveFilterSheetProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	fields: NdwFilterField[];
	/** The live filters currently applied; the sheet edits a copy. */
	filters: Record<string, string>;
	operators: Record<string, string>;
	onApply: (filters: Record<string, string>, operators: Record<string, string>) => void;
}

function defaultOperator(field: NdwFilterField): string {
	return field.type === "text" ? "ilike." : "eq.";
}

/**
 * Advanced query against the LIVE NDW API (not the synced copy), with NDW's
 * own operators. Opened from the quick-filter panel; applying it
 * switches the list into live mode.
 */
export const NdwLiveFilterSheet = memo<NdwLiveFilterSheetProps>(
	({ open, onOpenChange, fields, filters, operators, onApply }) => {
		const [draft, setDraft] = useState<Record<string, string>>({});
		const [draftOps, setDraftOps] = useState<Record<string, string>>({});
		const grouped = useMemo(() => groupNdwFields(fields), [fields]);
		const [expandedGroups, setExpandedGroups] = useState<string[]>([]);
		const idPrefix = useId();

		// Start every opening from what is applied.
		useEffect(() => {
			if (!open) return;
			setDraft({ ...filters });
			setDraftOps({ ...operators });
			const activeGroups = Object.entries(grouped)
				.filter(([, groupFields]) => groupFields.some(
					(field) => Boolean(filters[field.key]) || operators[field.key]?.startsWith("is.")
				))
				.map(([group]) => group);
			setExpandedGroups(activeGroups.length > 0 ? activeGroups : Object.keys(grouped).slice(0, 1));
		}, [open, filters, operators, grouped]);

		const applySheet = () => {
			const built: Record<string, string> = {};
			for (const field of fields) {
				const raw = draft[field.key] ?? "";
				const op = draftOps[field.key] ?? defaultOperator(field);
				const val = buildNdwFilterValue(field, op, raw);
				if (val) built[field.key] = val;
			}
			onApply(built, { ...draftOps });
			onOpenChange(false);
		};

		return (
			<Sheet open={open} onOpenChange={onOpenChange}>
				<SheetContent className="flex w-full flex-col gap-0 p-0 sm:max-w-lg">
					<SheetHeader className="shrink-0 border-b border-border px-4 py-4 pr-12 text-left">
						<SheetTitle>Query NDW live</SheetTitle>
						<SheetDescription>
							Local quick filters are paused in live mode.
						</SheetDescription>
					</SheetHeader>
					<div className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
						<Accordion
							type="multiple"
							value={expandedGroups}
							onValueChange={setExpandedGroups}
						>
							{Object.entries(grouped).map(([group, groupFields]) => {
								const activeCount = groupFields.filter(
									(field) => Boolean(draft[field.key]) || draftOps[field.key]?.startsWith("is.")
								).length;
								return (
									<AccordionItem key={group} value={group}>
										<AccordionTrigger className="text-sm py-2">
											<span className="flex items-center gap-2">
												{group}
												{activeCount > 0 && (
													<span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
														{activeCount}
													</span>
												)}
											</span>
										</AccordionTrigger>
										<AccordionContent>
											<div className="grid gap-3 pt-1">
												{groupFields.map((field) => (
													<div key={field.key} className="space-y-1">
														<Label htmlFor={`${idPrefix}-${encodeURIComponent(field.key)}`} className="text-xs">
															{field.label}
														</Label>
														<div className="flex gap-1.5">
															<Select
																value={
																	draftOps[field.key] ?? defaultOperator(field)
																}
																onValueChange={(v) =>
																	setDraftOps((o) => ({
																		...o,
																		[field.key]: v,
																	}))
																}
															>
																<SelectTrigger aria-label={`${field.label} condition`} className="h-9 w-[110px] shrink-0 text-xs">
																	<SelectValue />
																</SelectTrigger>
																<SelectContent>
																	{NDW_FILTER_OPERATORS.map((op) => (
																		<SelectItem key={op.value} value={op.value}>
																			{op.label}
																		</SelectItem>
																	))}
																</SelectContent>
															</Select>
															{field.type === "boolean" ? (
																<Select
																	value={draft[field.key] ?? ""}
																	onValueChange={(v) =>
																		setDraft((d) => ({
																			...d,
																			[field.key]: v,
																		}))
																	}
																>
																	<SelectTrigger id={`${idPrefix}-${encodeURIComponent(field.key)}`} className="h-9 min-w-0 flex-1 text-sm">
																		<SelectValue placeholder="Any" />
																	</SelectTrigger>
																	<SelectContent>
																		<SelectItem value="true">Yes</SelectItem>
																		<SelectItem value="false">No</SelectItem>
																	</SelectContent>
																</Select>
															) : (
																<Input
																	id={`${idPrefix}-${encodeURIComponent(field.key)}`}
																	className="h-9 min-w-0 flex-1 text-sm"
																	type={
																		field.type === "number"
																			? "number"
																			: field.type === "date"
																				? "date"
																				: "text"
																	}
																	placeholder={field.placeholder}
																	value={draft[field.key] ?? ""}
																	onChange={(e) =>
																		setDraft((d) => ({
																			...d,
																			[field.key]: e.target.value,
																		}))
																	}
																/>
															)}
														</div>
													</div>
												))}
											</div>
										</AccordionContent>
									</AccordionItem>
								);
							})}
						</Accordion>
					</div>
					<SheetFooter className="shrink-0 flex-row flex-wrap gap-2 border-t border-border bg-card p-4 sm:space-x-0">
						<Button variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button onClick={applySheet}>Apply filters</Button>
					</SheetFooter>
				</SheetContent>
			</Sheet>
		);
	}
);
NdwLiveFilterSheet.displayName = "NdwLiveFilterSheet";
