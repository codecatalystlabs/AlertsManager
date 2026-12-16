"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useEbsSignalOptions, useInvalidateLookupOptions, useLookupOptions } from "@/hooks/use-lookup-options";
import { LOOKUP_KIND_LABELS, createLookupOption, deleteLookupOption, updateLookupOption, createEbsSignal, deleteEbsSignal, updateEbsSignal, type EbsSignalInput, type LookupKind, type LookupOption } from "@/lib/lookup-options";
import type { EbsSignalRow, SignalDomain, SignalSetting } from "@/lib/ebs-signals";

interface OptionFormState {
	name: string;
	aliases: string;
	sortOrder: string;
	active: boolean;
}

const EMPTY_FORM: OptionFormState = {
	name: "",
	aliases: "",
	sortOrder: "",
	active: true,
};

function formFromOption(option: LookupOption): OptionFormState {
	return {
		name: option.name,
		aliases: option.aliases.join(", "),
		sortOrder: String(option.sortOrder),
		active: option.active,
	};
}

function errorMessage(error: unknown, fallback: string): string {
	return error instanceof Error && error.message ? error.message : fallback;
}

/** Editable source/channel options and their picker invalidation. */
export function useLookupManagement(kind: LookupKind) {
	const { toast } = useToast();
	// include_inactive is on in useLookupOptions, so retired options are listed
	// here (they're hidden from the pickers, not from the admin).
	const { options, loading, error } = useLookupOptions(kind);
	const invalidateLookups = useInvalidateLookupOptions();

	const [dialogOpen, setDialogOpen] = useState(false);
	const [editing, setEditing] = useState<LookupOption | null>(null);
	const [form, setForm] = useState<OptionFormState>(EMPTY_FORM);
	const [saving, setSaving] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);

	const [deleting, setDeleting] = useState<LookupOption | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [busyId, setBusyId] = useState<number | null>(null);

	useEffect(() => setDeleteError(null), [deleting?.id, kind]);

	const label = LOOKUP_KIND_LABELS[kind];

	/**
	 * Revalidate every option list after a write, so this table AND the module
	 * registries behind every open picker pick the change up at once. This kind's
	 * own key is one of them — no separate reload, which would just refetch it a
	 * second time.
	 */
	const refreshEverywhere = useCallback(
		() => invalidateLookups(),
		[invalidateLookups]
	);

	const openCreate = () => {
		setEditing(null);
		setForm(EMPTY_FORM);
		setFormError(null);
		setDialogOpen(true);
	};

	const openEdit = (option: LookupOption) => {
		setEditing(option);
		setForm(formFromOption(option));
		setFormError(null);
		setDialogOpen(true);
	};

	const handleSave = async () => {
		const name = form.name.trim();
		if (!name) {
			setFormError("Name is required.");
			return;
		}
		const sortOrder = form.sortOrder.trim()
			? Number(form.sortOrder.trim())
			: undefined;
		if (sortOrder !== undefined && !Number.isFinite(sortOrder)) {
			setFormError("Order must be a number.");
			return;
		}

		setSaving(true);
		setFormError(null);
		try {
			const input = {
				name,
				aliases: form.aliases
					.split(",")
					.map((alias) => alias.trim())
					.filter(Boolean),
				active: form.active,
				...(sortOrder !== undefined ? { sortOrder } : {}),
			};
			if (editing) {
				await updateLookupOption(kind, editing.id, input);
			} else {
				await createLookupOption(kind, input);
			}
			await refreshEverywhere();
			setDialogOpen(false);
			toast({
				title: editing ? "Option updated" : "Option added",
				description: `"${name}" is now part of the ${label} list.`,
			});
		} catch (err) {
			setFormError(
				errorMessage(err, "Could not save the option. Please retry.")
			);
		} finally {
			setSaving(false);
		}
	};

	/** Retire / restore without opening the dialog — the common everyday action. */
	const toggleActive = async (option: LookupOption) => {
		setBusyId(option.id);
		try {
			await updateLookupOption(kind, option.id, { active: !option.active });
			await refreshEverywhere();
			toast({
				title: option.active ? "Option retired" : "Option restored",
				description: option.active
					? `"${option.name}" no longer appears in pickers. Signals that already record it still display it.`
					: `"${option.name}" is offered in the ${label} pickers again.`,
			});
		} catch (err) {
			toast({
				variant: "destructive",
				title: "Could not update the option",
				description: errorMessage(err, "Please retry."),
			});
		} finally {
			setBusyId(null);
		}
	};

	/** Swap sort_order with the neighbouring row to move an option up or down. */
	const move = async (index: number, direction: -1 | 1) => {
		const option = options[index];
		const neighbour = options[index + direction];
		if (!option || !neighbour) return;
		setBusyId(option.id);
		try {
			await updateLookupOption(kind, option.id, {
				sortOrder: neighbour.sortOrder,
			});
			await updateLookupOption(kind, neighbour.id, {
				sortOrder: option.sortOrder,
			});
			await refreshEverywhere();
		} catch (err) {
			toast({
				variant: "destructive",
				title: "Could not reorder the list",
				description: errorMessage(err, "Please retry."),
			});
		} finally {
			setBusyId(null);
		}
	};

	const handleDelete = async () => {
		if (!deleting || isDeleting) return;
		setIsDeleting(true);
		setDeleteError(null);
		try {
			// The API refuses (409) to delete an in-use option unless forced. The
			// dialog has already spelled out the consequence for this exact row,
			// so an in-use delete confirmed here is a deliberate one.
			await deleteLookupOption(kind, deleting.id, deleting.usageCount > 0);
			await refreshEverywhere();
			toast({
				title: "Option deleted",
				description: `"${deleting.name}" was removed from the ${label} list.`,
			});
			setDeleting(null);
		} catch (err) {
			const message = errorMessage(err, "Could not delete the option. Please try again.");
			setDeleteError(message);
			toast({
				variant: "destructive",
				title: "Could not delete the option",
				description: message,
			});
		} finally {
			setIsDeleting(false);
		}
	};

	const activeCount = useMemo(
		() => options.filter((option) => option.active).length,
		[options]
	);

	return {
		options, loading, error, label, dialogOpen, setDialogOpen, editing, form, setForm, saving, formError,
		deleting, setDeleting, isDeleting, deleteError, busyId, refreshEverywhere, openCreate, openEdit,
		handleSave, toggleActive, move, handleDelete, activeCount,
	};
}

interface SignalFormState {
	code: string;
	label: string;
	setting: SignalSetting;
	domain: SignalDomain;
	sortOrder: string;
	active: boolean;
}

const EMPTY_SIGNAL_FORM: SignalFormState = {
	code: "",
	label: "",
	setting: "community",
	domain: "human",
	sortOrder: "",
	active: true,
};

function formFromSignal(signal: EbsSignalRow): SignalFormState {
	return {
		code: signal.code,
		label: signal.label,
		setting: signal.setting,
		domain: signal.domain,
		sortOrder: String(signal.sortOrder),
		active: signal.active,
	};
}

/** EBS definitions keep their own input validation and API contract. */
export function useEbsSignalManagement() {
	const { toast } = useToast();
	// Fetched with retired signals included — the admin sees the whole list.
	const { signals, loading, error } = useEbsSignalOptions();
	const invalidateLookups = useInvalidateLookupOptions();

	const [dialogOpen, setDialogOpen] = useState(false);
	const [editing, setEditing] = useState<EbsSignalRow | null>(null);
	const [form, setForm] = useState<SignalFormState>(EMPTY_SIGNAL_FORM);
	const [saving, setSaving] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);

	const [deleting, setDeleting] = useState<EbsSignalRow | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);
	const [busyId, setBusyId] = useState<number | null>(null);

	useEffect(() => setDeleteError(null), [deleting?.id]);

	const refreshEverywhere = useCallback(
		() => invalidateLookups(),
		[invalidateLookups]
	);

	const openCreate = () => {
		setEditing(null);
		setForm(EMPTY_SIGNAL_FORM);
		setFormError(null);
		setDialogOpen(true);
	};

	const openEdit = (signal: EbsSignalRow) => {
		setEditing(signal);
		setForm(formFromSignal(signal));
		setFormError(null);
		setDialogOpen(true);
	};

	const handleSave = async () => {
		const code = form.code.trim().toUpperCase();
		const label = form.label.trim();
		if (!code) {
			setFormError("Code is required.");
			return;
		}
		if (!label) {
			setFormError(
				"A definition is required — it is what a detector is trained to recognise."
			);
			return;
		}
		const sortOrder = form.sortOrder.trim()
			? Number(form.sortOrder.trim())
			: undefined;
		if (sortOrder !== undefined && !Number.isFinite(sortOrder)) {
			setFormError("Order must be a number.");
			return;
		}

		setSaving(true);
		setFormError(null);
		try {
			const input: EbsSignalInput = {
				code,
				label,
				setting: form.setting,
				domain: form.domain,
				active: form.active,
				...(sortOrder !== undefined ? { sortOrder } : {}),
			};
			if (editing) {
				await updateEbsSignal(editing.id, input);
			} else {
				await createEbsSignal(input);
			}
			await refreshEverywhere();
			setDialogOpen(false);
			toast({
				title: editing ? "Signal updated" : "Signal added",
				description: `${code} is now part of the Annex ${
					form.setting === "facility" ? "I" : "II"
				} list.`,
			});
		} catch (err) {
			setFormError(
				errorMessage(err, "Could not save the signal. Please retry.")
			);
		} finally {
			setSaving(false);
		}
	};

	const toggleActive = async (signal: EbsSignalRow) => {
		setBusyId(signal.id);
		try {
			await updateEbsSignal(signal.id, { active: !signal.active });
			await refreshEverywhere();
			toast({
				title: signal.active ? "Signal retired" : "Signal restored",
				description: signal.active
					? `${signal.code} is no longer offered at triage. Signals already classified under it still resolve to its definition.`
					: `${signal.code} can be picked at triage again.`,
			});
		} catch (err) {
			toast({
				variant: "destructive",
				title: "Could not update the signal",
				description: errorMessage(err, "Please retry."),
			});
		} finally {
			setBusyId(null);
		}
	};

	const move = async (index: number, direction: -1 | 1) => {
		const signal = signals[index];
		const neighbour = signals[index + direction];
		if (!signal || !neighbour) return;
		setBusyId(signal.id);
		try {
			await updateEbsSignal(signal.id, { sortOrder: neighbour.sortOrder });
			await updateEbsSignal(neighbour.id, { sortOrder: signal.sortOrder });
			await refreshEverywhere();
		} catch (err) {
			toast({
				variant: "destructive",
				title: "Could not reorder the list",
				description: errorMessage(err, "Please retry."),
			});
		} finally {
			setBusyId(null);
		}
	};

	const handleDelete = async () => {
		if (!deleting || isDeleting) return;
		setIsDeleting(true);
		setDeleteError(null);
		try {
			await deleteEbsSignal(deleting.id, deleting.usageCount > 0);
			await refreshEverywhere();
			toast({
				title: "Signal deleted",
				description: `${deleting.code} was removed from the signal list.`,
			});
			setDeleting(null);
		} catch (err) {
			const message = errorMessage(err, "Could not delete the signal definition. Please try again.");
			setDeleteError(message);
			toast({
				variant: "destructive",
				title: "Could not delete the signal",
				description: message,
			});
		} finally {
			setIsDeleting(false);
		}
	};

	const activeCount = useMemo(
		() => signals.filter((signal) => signal.active).length,
		[signals]
	);

	return {
		signals, loading, error, dialogOpen, setDialogOpen, editing, form, setForm, saving, formError, deleting,
		setDeleting, isDeleting, deleteError, busyId, refreshEverywhere, openCreate, openEdit, handleSave,
		toggleActive, move, handleDelete, activeCount,
	};
}
