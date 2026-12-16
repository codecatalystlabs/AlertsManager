"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { useApiKeys, useCreateApiKey, useRevokeApiKey } from "@/hooks/system/use-api-keys";
import { Ban, Check, Copy, KeyRound, Loader2, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FormFooter } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PENDING_BADGE_CLASS, VERIFIED_BADGE_CLASS } from "@/components/ui/status-badges";
import { formatTableDateTime, formatTimeAgo } from "@/lib/format-date";
import {
	type IntegrationKey,
	type IntegrationKeys,
} from "@/lib/system-config-api";
import { cn } from "@/lib/utils";

/** What each partner system is, in the words its administrator uses. */
const INTEGRATIONS: Record<string, { name: string; setting: string }> = {
	poesgo: {
		name: "poesGo",
		setting: "ALERTSMIS_API_KEY",
	},
};

function describe(integration: string) {
	return INTEGRATIONS[integration] ?? { name: integration, setting: "" };
}

const LABEL_MAX = 120;

// ── The page body ───────────────────────────────────────────────────────────

/**
 * The API keys partner systems send to alertsMIS, one card per system. Only
 * the built-in administrator reaches it (lib/access.ts superAdminOnly); the
 * API refuses everyone else regardless.
 */
export function ApiKeysPanel() {
	const { list, loading, error, reload } = useApiKeys();

	if (loading && list.length === 0) {
		return (
			<Card>
				<CardContent className="space-y-2.5 p-2.5" aria-busy="true" aria-label="Loading the API keys">
					<Skeleton className="h-5 w-32" />
					<Skeleton className="h-10 w-full max-w-prose" />
					<Skeleton className="h-20 w-full" />
				</CardContent>
			</Card>
		);
	}
	if (error && list.length === 0) {
		return (
			<Card>
				<CardContent className="p-2.5">
					<div className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-sm">
						<span className="text-destructive" role="alert">
							{error}
						</span>
						<Button size="sm" variant="outline" onClick={reload}>
							Try again
						</Button>
					</div>
				</CardContent>
			</Card>
		);
	}
	return (
		<div className="space-y-2.5">
			{/* A refresh after a change failed: the list below may be out of date. */}
			{error && (
				<div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 px-3 py-2 text-sm">
					<span className="text-destructive" role="alert">
						The list could not be refreshed, so it may be out of date. {error}
					</span>
					<Button size="sm" variant="outline" onClick={reload} disabled={loading}>
						{loading && <Loader2 className="animate-spin" aria-hidden />}
						Try again
					</Button>
				</div>
			)}
			{list.map((integration) => (
				<IntegrationCard key={integration.integration} data={integration} onChanged={reload} />
			))}
		</div>
	);
}

// ── One partner system ──────────────────────────────────────────────────────

function IntegrationCard({ data, onChanged }: { data: IntegrationKeys; onChanged: () => void }) {
	const meta = describe(data.integration);
	const headingId = useId();
	const [creating, setCreating] = useState(false);
	const [revoking, setRevoking] = useState<IntegrationKey | null>(null);
	// Radix returns focus only to a DialogTrigger, and these dialogs open from
	// plain buttons, so focus is put back by hand when they close.
	const createButtonRef = useRef<HTMLButtonElement>(null);
	const revokeOpenerRef = useRef<HTMLButtonElement | null>(null);
	const justRevokedRef = useRef(false);
	const focusAfterRevokeDialog = (e: Event) => {
		e.preventDefault();
		// A revoked row loses its button, so focus goes to the next likely step.
		const opener = revokeOpenerRef.current;
		const target = justRevokedRef.current || !opener?.isConnected ? createButtonRef.current : opener;
		justRevokedRef.current = false;
		target?.focus();
	};

	const working = data.keys.filter((k) => !k.revokedAt);
	const canSend = working.length > 0 || data.settingKeys > 0;

	return (
		<Card>
			<section aria-labelledby={headingId}>
				<CardContent className="space-y-2.5 p-2.5">
					<div className="flex flex-wrap items-start justify-between gap-2">
						<div className="min-w-0 flex-1 basis-72 space-y-1">
							<h2 id={headingId} className="text-base font-semibold">
								{meta.name}
							</h2>
						</div>
						<Button ref={createButtonRef} size="sm" onClick={() => setCreating(true)} className="shrink-0">
							<KeyRound aria-hidden />
							Create key
						</Button>
					</div>

					{!canSend && data.keys.length > 0 && (
						<p className="flex items-start gap-1.5 text-sm font-medium text-destructive" role="status">
							<TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
							{meta.name} can&apos;t send alerts: every key here is revoked. Create a new one and put it in{" "}
							{meta.name}&apos;s settings.
						</p>
					)}

					{data.keys.length === 0 ? (
						<div className="rounded-md border border-dashed px-4 py-8 text-center">
							<p className="text-sm font-medium">No keys created here yet.</p>
							<p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground text-pretty">
								{data.settingKeys > 0
									? `${meta.name} uses a key in ${data.settingName}. Replace it with a managed key to revoke it here.`
									: `${meta.name} needs a key to send alerts.`}
							</p>
						</div>
					) : (
						<ul className="divide-y rounded-md border" aria-label={`${meta.name} keys`}>
							{data.keys.map((k) => (
								<KeyRow
									key={k.id}
									k={k}
									onRevoke={(opener) => {
										revokeOpenerRef.current = opener;
										setRevoking(k);
									}}
								/>
							))}
						</ul>
					)}

					<ServerSettings data={data} name={meta.name} />
				</CardContent>
			</section>

			{creating && (
				<CreateKeyDialog
					integration={data.integration}
					onClose={() => setCreating(false)}
					onCreated={onChanged}
					returnFocusTo={createButtonRef}
				/>
			)}
			<RevokeDialog
				target={revoking}
				name={meta.name}
				lastWorking={!!revoking && working.length === 1 && data.settingKeys === 0}
				onClose={() => setRevoking(null)}
				onRevoked={() => {
					justRevokedRef.current = true;
					onChanged();
				}}
				onCloseAutoFocus={focusAfterRevokeDialog}
			/>
		</Card>
	);
}

/** A server setting's name. On narrow screens it breaks after an underscore, not mid-word. */
function SettingName({ children }: { children: string }) {
	return (
		<code translate="no" className="rounded bg-muted px-1 py-px font-mono text-[0.85em] text-foreground [overflow-wrap:anywhere]">
			{children.split("_").map((part, i) => (
				<Fragment key={i}>
					{i > 0 && (
						<>
							_<wbr />
						</>
					)}
					{part}
				</Fragment>
			))}
		</code>
	);
}

// ── One key ─────────────────────────────────────────────────────────────────

function KeyRow({ k, onRevoke }: { k: IntegrationKey; onRevoke: (opener: HTMLButtonElement) => void }) {
	const revoked = !!k.revokedAt;
	return (
		<li className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2 p-3">
			<div className="min-w-0 flex-1 basis-64 space-y-1">
				{/* A div, not a p: Badge renders a div. */}
				<div className="flex flex-wrap items-center gap-x-2 gap-y-1">
					<span className={cn("min-w-0 text-sm font-semibold [overflow-wrap:anywhere]", revoked && "text-muted-foreground")}>
						{k.label}
					</span>
					{revoked ? (
						<Badge variant="secondary" className="whitespace-nowrap">
							Revoked
						</Badge>
					) : k.lastUsedAt ? (
						<Badge className={VERIFIED_BADGE_CLASS}>Working</Badge>
					) : (
						<Badge className={PENDING_BADGE_CLASS}>Not used yet</Badge>
					)}
				</div>
				<p className="font-mono text-xs text-foreground" translate="no">
					<span className="sr-only">Key starting </span>
					{k.prefix}
					<span aria-hidden>…</span>
				</p>
				<p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
					Created {formatTableDateTime(k.createdAt, "—")}
					{k.createdBy ? ` by ${k.createdBy}` : ""}
					{". "}
					{/* Kept on one line, so "Never used." doesn't split across lines. */}
					{k.lastUsedAt ? (
						<span className="whitespace-nowrap" title={formatTableDateTime(k.lastUsedAt)}>
							Last used {formatTimeAgo(k.lastUsedAt)}.
						</span>
					) : (
						<span className="whitespace-nowrap">Never used.</span>
					)}
				</p>
				{revoked && (
					<p className="text-xs text-muted-foreground [overflow-wrap:anywhere]">
						Revoked {formatTableDateTime(k.revokedAt, "—")}
						{k.revokedBy ? ` by ${k.revokedBy}` : ""}.
					</p>
				)}
			</div>
			{!revoked && (
				<Button size="sm" variant="ghost-destructive" className="h-8" onClick={(e) => onRevoke(e.currentTarget)}>
					<Ban aria-hidden />
					{/* One span, so the button's gap doesn't split "Revoke" from "…". */}
					<span>
						Revoke<span className="sr-only"> {k.label}</span>…
					</span>
				</Button>
			)}
		</li>
	);
}

// ── What the server settings add ────────────────────────────────────────────

function ServerSettings({ data, name }: { data: IntegrationKeys; name: string }) {
	const environments = data.acceptEnvironments.filter(Boolean);
	return (
		<dl className="grid gap-x-4 gap-y-2 border-t pt-2.5 text-xs sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
			<dt className="font-medium text-foreground">Keys in the server settings</dt>
			<dd className="text-muted-foreground text-pretty [overflow-wrap:anywhere]">
				{data.settingKeys === 0 ? (
					<>
						None in <SettingName>{data.settingName}</SettingName>.
					</>
				) : (
					<>
						{data.settingKeys === 1 ? "1 key" : `${data.settingKeys} keys`} in{" "}
						<SettingName>{data.settingName}</SettingName>, also accepted. They are changed on the server, not
						here.
					</>
				)}
			</dd>
			<dt className="font-medium text-foreground">Environments accepted</dt>
			<dd className="text-muted-foreground text-pretty [overflow-wrap:anywhere]">
				{environments.length > 0 ? (
					<span className="font-medium text-foreground">{environments.join(", ")}</span>
				) : (
					"None"
				)}
				. A {name} server whose environment isn&apos;t listed is refused even with a working key. Set in{" "}
				<SettingName>POESGO_ACCEPT_ENVIRONMENTS</SettingName>.
			</dd>
		</dl>
	);
}

// ── Create a key, then show it once ─────────────────────────────────────────

function CreateKeyDialog({
	integration,
	onClose,
	onCreated,
	returnFocusTo,
}: {
	integration: string;
	onClose: () => void;
	onCreated: () => void;
	/** Where focus goes when the dialog closes: the button that opened it. */
	returnFocusTo: React.RefObject<HTMLElement | null>;
}) {
	const meta = describe(integration);
	const uid = useId();
	const {
		label, setLabel, tried, saving, error, fieldError, setFieldError, created, missing, submit,
	} = useCreateApiKey(integration, `${uid}-label`, onCreated);

	return (
		<Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
			<DialogContent
				className="flex max-h-[92dvh] flex-col sm:max-w-lg"
				// Once the key is on screen, a stray click outside must not throw it away.
				onInteractOutside={(e) => {
					if (created) e.preventDefault();
				}}
				onCloseAutoFocus={(e) => {
					e.preventDefault();
					returnFocusTo.current?.focus();
				}}
			>
				{created ? (
					<ShowKeyOnce name={meta.name} setting={meta.setting} created={created} onDone={onClose} />
				) : (
					<>
						<DialogHeader>
							<DialogTitle className="text-lg">Create a {meta.name} key</DialogTitle>
							<DialogDescription className="sr-only">Create an integration API key</DialogDescription>
						</DialogHeader>
						<form onSubmit={submit} className="contents" noValidate>
							<DialogBody className="py-4">
								<Field
									label="Label"
									htmlFor={`${uid}-label`}
									required
									error={fieldError ?? (tried && missing ? "Enter a label, so you can tell this key from the others." : undefined)}
									labelAside={
										<span className="ml-auto text-[11px] tabular-nums text-muted-foreground">
											{label.length}/{LABEL_MAX}
										</span>
									}
								>
									<Input
										name="label"
										value={label}
										placeholder={`${meta.name} production`}
										autoComplete="off"
										onChange={(e) => {
											setLabel(e.target.value.slice(0, LABEL_MAX));
											setFieldError(null);
										}}
									/>
								</Field>
							</DialogBody>
							<FormFooter
								status={
									error ? (
										<span className="font-medium text-destructive" role="alert">
											{error}
										</span>
									) : null
								}
							>
								<Button type="button" variant="outline" onClick={onClose} disabled={saving}>
									Cancel
								</Button>
								<Button type="submit" disabled={saving}>
									{saving ? <Loader2 className="animate-spin" aria-hidden /> : <KeyRound aria-hidden />}
									{saving ? "Creating…" : "Create key"}
								</Button>
							</FormFooter>
						</form>
					</>
				)}
			</DialogContent>
		</Dialog>
	);
}

function ShowKeyOnce({
	name,
	setting,
	created,
	onDone,
}: {
	name: string;
	setting: string;
	created: { key: IntegrationKey; secret: string };
	onDone: () => void;
}) {
	const uid = useId();
	const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
	const copyButtonRef = useRef<HTMLButtonElement>(null);

	// The form that had focus is gone; land on the one thing to do next.
	useEffect(() => copyButtonRef.current?.focus(), []);

	useEffect(() => {
		if (copied !== "yes") return;
		const t = setTimeout(() => setCopied(null), 2500);
		return () => clearTimeout(t);
	}, [copied]);

	const copy = async () => {
		try {
			await navigator.clipboard.writeText(created.secret);
			setCopied("yes");
		} catch {
			setCopied("failed");
			const field = document.getElementById(`${uid}-key`) as HTMLInputElement | null;
			field?.focus();
			field?.select();
		}
	};

	return (
		<>
			<DialogHeader>
				<DialogTitle className="text-lg">Copy the key now</DialogTitle>
				<DialogDescription className="text-pretty">
					This key is shown only once. Save it before closing.
				</DialogDescription>
			</DialogHeader>
			<DialogBody className="space-y-4 py-4">
				<div className="space-y-1">
					<label htmlFor={`${uid}-key`} className="text-sm font-medium [overflow-wrap:anywhere]">
						{created.key.label}
					</label>
					<div className="flex flex-col gap-2 sm:flex-row">
						<Input
							id={`${uid}-key`}
							readOnly
							value={created.secret}
							spellCheck={false}
							autoComplete="off"
							onFocus={(e) => e.currentTarget.select()}
							// Grow only in the row layout: flex-1 in the narrow column layout collapses its height.
							className="min-w-0 font-mono text-xs sm:flex-1"
							aria-describedby={`${uid}-copy-status`}
						/>
						<Button ref={copyButtonRef} type="button" variant="outline" onClick={copy} className="shrink-0">
							{copied === "yes" ? <Check aria-hidden /> : <Copy aria-hidden />}
							{copied === "yes" ? "Copied" : "Copy key"}
						</Button>
					</div>
					<p id={`${uid}-copy-status`} className="min-h-4 text-xs" aria-live="polite">
						{copied === "failed" ? (
							<span className="text-destructive">Couldn&apos;t copy. The key is selected: copy it yourself.</span>
						) : copied === "yes" ? (
							<span className="text-muted-foreground">Copied to the clipboard.</span>
						) : null}
					</p>
				</div>
				<ol className="list-decimal space-y-1 pl-5 text-sm text-pretty marker:text-muted-foreground">
					<li>
						In {name}&apos;s settings, set {setting ? <SettingName>{setting}</SettingName> : "its key"} to this key.
					</li>
					<li>Restart {name}&apos;s backend so it reads the new setting.</li>
					<li>Once this key shows &ldquo;Last used&rdquo; here, revoke the key it replaces.</li>
				</ol>
			</DialogBody>
			<FormFooter>
				<Button type="button" onClick={onDone}>
					Done
				</Button>
			</FormFooter>
		</>
	);
}

// ── Revoke ──────────────────────────────────────────────────────────────────

function RevokeDialog({
	target,
	name,
	lastWorking,
	onClose,
	onRevoked,
	onCloseAutoFocus,
}: {
	target: IntegrationKey | null;
	name: string;
	lastWorking: boolean;
	onClose: () => void;
	onRevoked: () => void;
	onCloseAutoFocus: (event: Event) => void;
}) {
	const { revoking, error, confirm } = useRevokeApiKey({ target, name, onRevoked, onClose });

	return (
		<ConfirmDeleteDialog
			open={!!target}
			onOpenChange={(open) => !open && onClose()}
			title="Revoke API key?"
			itemName={target?.label}
			itemDescription={target ? `${name} · ${target.prefix}…` : undefined}
			description={
				target ? (
					<span className="block space-y-2">
						<span className="block text-pretty">
							{/* Explicit {" "}: Next's SWC drops a leading space from JSX text that wraps and holds an entity. */}
							{name}{" "}calls using this key will stop immediately. This cannot be undone.
						</span>
						{lastWorking && (
							<span className="block font-medium text-destructive text-pretty">
								It&apos;s {name}&apos;s only working key: {name}{" "}can&apos;t send alerts until it has a new one.
							</span>
						)}
					</span>
				) : (
					""
				)
			}
			isDeleting={revoking}
			error={error}
			onConfirm={confirm}
			confirmLabel="Revoke key"
			confirmingLabel="Revoking…"
			onCloseAutoFocus={onCloseAutoFocus}
		/>
	);
}
