"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useToast } from "@/hooks/use-toast";
import { createApiKey, fetchApiKeys, FieldErrors, revokeApiKey, type IntegrationKey, type IntegrationKeys } from "@/lib/system-config-api";

function errorText(err: unknown, fallback: string): string {
	return err instanceof Error && err.message ? err.message : fallback;
}

/** API key summaries stay in component memory, outside persistent SWR storage. */
export function useApiKeys() {
	const [list, setList] = useState<IntegrationKeys[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [version, setVersion] = useState(0);
	const reload = useCallback(() => setVersion((v) => v + 1), []);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		fetchApiKeys()
			.then((d) => {
				if (cancelled) return;
				setList(d);
				setError(null);
			})
			.catch((err) => {
				if (!cancelled) setError(errorText(err, "Could not load the API keys. Check your connection and try again."));
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [version]);

	return { list, loading, error, reload };
}

/** The generated secret exists only for the mounted creation dialog. */
export function useCreateApiKey(integration: string, fieldId: string, onCreated: () => void) {
	const [label, setLabel] = useState("");
	const [tried, setTried] = useState(false);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [fieldError, setFieldError] = useState<string | null>(null);
	// The new key, held only while this dialog is open.
	const [created, setCreated] = useState<{ key: IntegrationKey; secret: string } | null>(null);
	const missing = !label.trim();

	const submit = async (e: FormEvent) => {
		e.preventDefault();
		setTried(true);
		if (missing) {
			document.getElementById(fieldId)?.focus();
			return;
		}
		setSaving(true);
		setError(null);
		setFieldError(null);
		try {
			const result = await createApiKey(integration, label.trim());
			setCreated(result);
			onCreated();
		} catch (err) {
			if (err instanceof FieldErrors && err.fields.label) {
				setFieldError(err.fields.label);
				document.getElementById(fieldId)?.focus();
			} else {
				setError(errorText(err, "Could not create the key. Check your connection and try again."));
			}
		} finally {
			setSaving(false);
		}
	};

	return { label, setLabel, tried, saving, error, fieldError, setFieldError, created, missing, submit };
}

export function useRevokeApiKey({ target, name, onRevoked, onClose }: {
	target: IntegrationKey | null;
	name: string;
	onRevoked: () => void;
	onClose: () => void;
}) {
	const { toast } = useToast();
	const [revoking, setRevoking] = useState(false);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => setError(null), [target?.id]);

	const confirm = async () => {
		if (!target || revoking) return;
		setRevoking(true);
		setError(null);
		try {
			await revokeApiKey(target.id);
			toast({
				title: "Key revoked",
				description: `${name} calls using ${target.prefix}… are now refused.`,
			});
			onRevoked();
			onClose();
		} catch (err) {
			setError(errorText(err, "Could not revoke the key. Check your connection and try again."));
		} finally {
			setRevoking(false);
		}
	};

	return { revoking, error, confirm };
}
