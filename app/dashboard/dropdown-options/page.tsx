"use client";

import { PageHeader } from "@/components/ui/page-header";
import { useState } from "react";
import { useLookupManagement, useEbsSignalManagement } from "@/hooks/use-lookup-management";
import {
	AlertCircle,
	ArrowDown,
	ArrowUp,
	Edit,
	EyeOff,
	ListTree,
	Loader2,
	Plus,
	RotateCcw,
	Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Field, FormFooter, RequiredLegend } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import {
	LOOKUP_CHANNEL_OF_REPORTING,
	LOOKUP_KIND_LABELS,
	LOOKUP_SOURCE_OF_ALERT,
	type LookupKind,
} from "@/lib/lookup-options";
import {
	SIGNAL_DOMAIN_LABEL,
	SIGNAL_SETTING_LABEL,
	type SignalDomain,
	type SignalSetting,
} from "@/lib/ebs-signals";

/**
 * Administration → Dropdown Options.
 *
 * Both "Source of Alert" and "Channel of Reporting" were hard-coded lists that
 * needed a code change and a redeploy to extend. This screen is the CRUD front
 * end for /lookups/:kind; whatever an admin saves here is what every signal
 * form, filter and export offers — including the PUBLIC self-report page.
 */

/** The EBS signal list is a third tab but not a LookupKind — it has its own API. */
const TAB_EBS_SIGNALS = "ebs_signals";
type OptionsTab = LookupKind | typeof TAB_EBS_SIGNALS;

export default function DropdownOptionsPage() {
	const [tab, setTab] = useState<OptionsTab>(LOOKUP_SOURCE_OF_ALERT);

	return (
		<div className="space-y-2.5">
			<PageHeader
				title="Dropdown Options"
			/>

			<Tabs
				value={tab}
				onValueChange={(value) => setTab(value as OptionsTab)}
			>
				<TabsList>
					<TabsTrigger value={LOOKUP_SOURCE_OF_ALERT}>
						{LOOKUP_KIND_LABELS[LOOKUP_SOURCE_OF_ALERT]}
					</TabsTrigger>
					<TabsTrigger value={LOOKUP_CHANNEL_OF_REPORTING}>
						{LOOKUP_KIND_LABELS[LOOKUP_CHANNEL_OF_REPORTING]}
					</TabsTrigger>
					<TabsTrigger value={TAB_EBS_SIGNALS}>EBS Signals</TabsTrigger>
				</TabsList>

				<TabsContent value={LOOKUP_SOURCE_OF_ALERT} className="mt-2.5">
					<OptionListCard kind={LOOKUP_SOURCE_OF_ALERT} />
				</TabsContent>
				<TabsContent value={LOOKUP_CHANNEL_OF_REPORTING} className="mt-2.5">
					<OptionListCard kind={LOOKUP_CHANNEL_OF_REPORTING} />
				</TabsContent>
				<TabsContent value={TAB_EBS_SIGNALS} className="mt-2.5">
					<EbsSignalsCard />
				</TabsContent>
			</Tabs>
		</div>
	);
}

function OptionListCard({ kind }: { kind: LookupKind }) {
	const {
		options, loading, error, label, dialogOpen, setDialogOpen, editing, form, setForm, saving, formError,
		deleting, setDeleting, isDeleting, deleteError, busyId, refreshEverywhere, openCreate, openEdit,
		handleSave, toggleActive, move, handleDelete, activeCount,
	} = useLookupManagement(kind);

	return (
		<>
			<Card>
				<CardHeader className="flex flex-col gap-2 space-y-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
					<div>
						<CardTitle className="text-base flex items-center gap-2">
							<ListTree className="h-4 w-4 text-muted-foreground" />
							{label}
						</CardTitle>
						<p className="mt-1 text-xs text-muted-foreground">
							{activeCount} shown in pickers ·{" "}
							{options.length - activeCount} retired
						</p>
					</div>
					<Button className="shrink-0" onClick={openCreate}>
						<Plus aria-hidden />
						Add option
					</Button>
				</CardHeader>
				<CardContent>
					{error && (
						<Alert variant="destructive" className="mb-3">
							<AlertCircle className="h-4 w-4" />
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}

					{loading && options.length === 0 ? (
						<div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
							<Loader2 className="h-4 w-4 animate-spin" />
							Loading options…
						</div>
					) : options.length === 0 ? (
						<p className="py-8 text-sm text-muted-foreground">
							No options yet. Add the first one — until then the
							pickers fall back to the built-in list.
						</p>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="w-16">Order</TableHead>
										<TableHead>Name</TableHead>
										<TableHead>
											Also matches
											<span className="ml-1 font-normal text-muted-foreground">
												(legacy spellings)
											</span>
										</TableHead>
										<TableHead className="w-28">Status</TableHead>
										<TableHead className="w-28">Signals</TableHead>
										<TableHead className="w-44 text-right">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{options.map((option, index) => (
										<TableRow
											key={option.id}
											className={
												option.active ? undefined : "opacity-75"
											}
										>
											<TableCell>
												<div className="flex items-center gap-0.5">
													<Button
														variant="ghost"
														size="sm"
														className="h-6 w-6 p-0"
														aria-label={`Move ${option.name} up`}
														disabled={
															index === 0 || busyId !== null
														}
														onClick={() => move(index, -1)}
													>
														<ArrowUp className="h-3.5 w-3.5" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														className="h-6 w-6 p-0"
														aria-label={`Move ${option.name} down`}
														disabled={
															index === options.length - 1 ||
															busyId !== null
														}
														onClick={() => move(index, 1)}
													>
														<ArrowDown className="h-3.5 w-3.5" />
													</Button>
												</div>
											</TableCell>
											<TableCell className="font-medium">
												{option.name}
											</TableCell>
											<TableCell className="text-xs text-muted-foreground">
												{option.aliases.length > 0
													? option.aliases.join(", ")
													: "—"}
											</TableCell>
											<TableCell>
												{option.active ? (
													<Badge
														variant="outline"
														className="border-emerald-600 text-emerald-700"
													>
														Active
													</Badge>
												) : (
													<Badge
														variant="outline"
														className="border-muted-foreground text-muted-foreground"
													>
														Retired
													</Badge>
												)}
											</TableCell>
											<TableCell className="text-sm tabular-nums">
												{option.usageCount.toLocaleString()}
											</TableCell>
											<TableCell>
												<div className="flex items-center justify-end gap-1">
													<Button
														variant="ghost"
														size="sm"
														onClick={() => openEdit(option)}
														disabled={busyId !== null}
													>
														<Edit className="h-4 w-4" />
														<span className="sr-only">
															Edit {option.name}
														</span>
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => toggleActive(option)}
														disabled={busyId !== null}
														title={
															option.active
																? "Retire (hide from pickers, keep resolving on old signals)"
																: "Restore to the pickers"
														}
													>
														{busyId === option.id ? (
															<Loader2 className="h-4 w-4 animate-spin" />
														) : option.active ? (
															<EyeOff className="h-4 w-4" />
														) : (
															<RotateCcw className="h-4 w-4" />
														)}
														<span className="sr-only">
															{option.active
																? "Retire"
																: "Restore"}{" "}
															{option.name}
														</span>
													</Button>
													<Button
														variant="ghost-destructive"
														size="sm"
														onClick={() => setDeleting(option)}
														disabled={busyId !== null}
													>
														<Trash2 className="h-4 w-4" />
														<span className="sr-only">
															Delete {option.name}
														</span>
													</Button>
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>

			<Dialog
				open={dialogOpen}
				onOpenChange={(open) => {
					if (!saving) setDialogOpen(open);
				}}
			>
				<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-2xl">
					<DialogHeader>
						<DialogTitle>
							{editing ? `Edit ${label} option` : `Add ${label} option`}
						</DialogTitle>
						<DialogDescription className="sr-only">Dropdown option details</DialogDescription>
					</DialogHeader>

					<DialogBody className="space-y-5">
						<RequiredLegend />

						<Field
							label="Name"
							htmlFor="option-name"
							required
							hint={
								editing ? (
									<>
										{editing.usageCount.toLocaleString()} existing signal(s) keep the old value, mapped to this name.
									</>
								) : undefined
							}
						>
							<Input
								value={form.name}
								onChange={(e) =>
									setForm({ ...form, name: e.target.value })
								}
								placeholder={
									kind === LOOKUP_SOURCE_OF_ALERT
										? "e.g. Prison"
										: "e.g. WhatsApp"
								}
								disabled={saving}
							/>
						</Field>

						<Field
							label="Also matches"
							htmlFor="option-aliases"
							optional
							hint="Comma-separated alternative spellings."
						>
							<Input
								value={form.aliases}
								onChange={(e) =>
									setForm({ ...form, aliases: e.target.value })
								}
								placeholder="e.g. Community Member, Mass gathering"
								disabled={saving}
							/>
						</Field>

						<Field
							label="Order"
							htmlFor="option-order"
							optional
							hint="Lower numbers appear first."
						>
							<Input
								type="number"
								inputMode="numeric"
								value={form.sortOrder}
								onChange={(e) =>
									setForm({ ...form, sortOrder: e.target.value })
								}
								placeholder="End of the list"
								disabled={saving}
								className="sm:max-w-40"
							/>
						</Field>

						<div className="flex items-start justify-between gap-4 rounded-lg border border-border p-3">
							<div className="min-w-0 space-y-1">
								<Label htmlFor="option-active">Show in pickers</Label>
								<p
									id="option-active-hint"
									className="text-xs leading-snug text-muted-foreground text-pretty"
								>
									Turning this off hides the option from pickers and keeps existing records.
								</p>
							</div>
							<Switch
								id="option-active"
								aria-describedby="option-active-hint"
								checked={form.active}
								onCheckedChange={(checked) =>
									setForm({ ...form, active: checked })
								}
								disabled={saving}
							/>
						</div>
					</DialogBody>

					<div className="space-y-3">
						{formError && (
							<Alert variant="destructive">
								<AlertCircle aria-hidden className="h-4 w-4" />
								<AlertDescription>{formError}</AlertDescription>
							</Alert>
						)}
						<FormFooter>
							<Button
								variant="outline"
								onClick={() => setDialogOpen(false)}
								disabled={saving}
							>
								Cancel
							</Button>
							<Button onClick={handleSave} disabled={saving}>
								{saving ? (
									<>
										<Loader2 aria-hidden className="animate-spin" />
										Saving…
									</>
								) : editing ? (
									"Save changes"
								) : (
									"Add option"
								)}
							</Button>
						</FormFooter>
					</div>
				</DialogContent>
			</Dialog>

			<ConfirmDeleteDialog
				open={deleting !== null}
				onOpenChange={(open) => {
					if (!open) setDeleting(null);
				}}
				title="Delete dropdown option?"
				itemName={deleting?.name}
				itemDescription={label}
				description={
					deleting && deleting.usageCount > 0
						? `${deleting.usageCount.toLocaleString()} signal(s) use this value. Deleting removes its picker and filter grouping. Retire it to preserve that grouping.`
						: `This removes the option from the ${label} list. No signal currently records it.`
				}
				error={deleteError}
				isDeleting={isDeleting}
				onConfirm={handleDelete}
				confirmLabel={
					deleting && deleting.usageCount > 0 ? "Delete anyway" : "Delete option"
				}
				confirmingLabel="Deleting…"
			/>
		</>
	);
}

/* -------------------------------------------------------------------------- *
 * EBS signal list (Annex I / Annex II)
 *
 * Managed separately from the two name/alias lists because a signal carries the
 * CODE alerts store, a long definition, and the setting/domain axes the triage
 * picker groups by. The guidelines describe the list as reviewed annually by
 * IES&PHE, which is exactly why it is editable here rather than compiled in.
 * -------------------------------------------------------------------------- */

function EbsSignalsCard() {
	const {
		signals, loading, error, dialogOpen, setDialogOpen, editing, form, setForm, saving, formError, deleting,
		setDeleting, isDeleting, deleteError, busyId, refreshEverywhere, openCreate, openEdit, handleSave,
		toggleActive, move, handleDelete, activeCount,
	} = useEbsSignalManagement();

	return (
		<>
			<Card>
				<CardHeader className="flex flex-col gap-2 space-y-0 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
					<div>
						<CardTitle className="text-base flex items-center gap-2">
							<ListTree className="h-4 w-4 text-muted-foreground" />
							EBS Signals (Annex I &amp; II)
						</CardTitle>
						<p className="mt-1 text-xs text-muted-foreground">
							{activeCount} offered at triage ·{" "}
							{signals.length - activeCount} retired
						</p>
					</div>
					<Button className="shrink-0" onClick={openCreate}>
						<Plus aria-hidden />
						Add signal
					</Button>
				</CardHeader>
				<CardContent>
					{error && (
						<Alert variant="destructive" className="mb-3">
							<AlertCircle className="h-4 w-4" />
							<AlertDescription>{error}</AlertDescription>
						</Alert>
					)}

					{loading && signals.length === 0 ? (
						<div className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
							<Loader2 className="h-4 w-4 animate-spin" />
							Loading signals…
						</div>
					) : signals.length === 0 ? (
						<p className="py-8 text-sm text-muted-foreground">
							No signals yet. Add the first one — until then the triage
							picker falls back to the published Annex lists.
						</p>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead className="w-16">Order</TableHead>
										<TableHead className="w-20">Code</TableHead>
										<TableHead>Definition</TableHead>
										<TableHead className="w-40">Setting</TableHead>
										<TableHead className="w-32">Domain</TableHead>
										<TableHead className="w-24">Status</TableHead>
										<TableHead className="w-20">Signals</TableHead>
										<TableHead className="w-40 text-right">
											Actions
										</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{signals.map((signal, index) => (
										<TableRow
											key={signal.id}
											className={
												signal.active ? undefined : "opacity-75"
											}
										>
											<TableCell>
												<div className="flex items-center gap-0.5">
													<Button
														variant="ghost"
														size="sm"
														className="h-6 w-6 p-0"
														aria-label={`Move ${signal.code} up`}
														disabled={
															index === 0 || busyId !== null
														}
														onClick={() => move(index, -1)}
													>
														<ArrowUp className="h-3.5 w-3.5" />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														className="h-6 w-6 p-0"
														aria-label={`Move ${signal.code} down`}
														disabled={
															index === signals.length - 1 ||
															busyId !== null
														}
														onClick={() => move(index, 1)}
													>
														<ArrowDown className="h-3.5 w-3.5" />
													</Button>
												</div>
											</TableCell>
											<TableCell className="font-mono font-medium">
												{signal.code}
											</TableCell>
											<TableCell className="text-sm">
												{signal.label}
											</TableCell>
											<TableCell className="text-xs text-muted-foreground">
												{SIGNAL_SETTING_LABEL[signal.setting]}
											</TableCell>
											<TableCell className="text-xs text-muted-foreground">
												{SIGNAL_DOMAIN_LABEL[signal.domain]}
											</TableCell>
											<TableCell>
												{signal.active ? (
													<Badge
														variant="outline"
														className="border-emerald-600 text-emerald-700"
													>
														Active
													</Badge>
												) : (
													<Badge
														variant="outline"
														className="border-muted-foreground text-muted-foreground"
													>
														Retired
													</Badge>
												)}
											</TableCell>
											<TableCell className="text-sm tabular-nums">
												{signal.usageCount.toLocaleString()}
											</TableCell>
											<TableCell>
												<div className="flex items-center justify-end gap-1">
													<Button
														variant="ghost"
														size="sm"
														onClick={() => openEdit(signal)}
														disabled={busyId !== null}
													>
														<Edit className="h-4 w-4" />
														<span className="sr-only">
															Edit {signal.code}
														</span>
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => toggleActive(signal)}
														disabled={busyId !== null}
														title={
															signal.active
																? "Retire (hide from the triage picker, keep resolving on classified signals)"
																: "Restore to the triage picker"
														}
													>
														{busyId === signal.id ? (
															<Loader2 className="h-4 w-4 animate-spin" />
														) : signal.active ? (
															<EyeOff className="h-4 w-4" />
														) : (
															<RotateCcw className="h-4 w-4" />
														)}
														<span className="sr-only">
															{signal.active
																? "Retire"
																: "Restore"}{" "}
															{signal.code}
														</span>
													</Button>
													<Button
														variant="ghost-destructive"
														size="sm"
														onClick={() => setDeleting(signal)}
														disabled={busyId !== null}
													>
														<Trash2 className="h-4 w-4" />
														<span className="sr-only">
															Delete {signal.code}
														</span>
													</Button>
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>

			<Dialog
				open={dialogOpen}
				onOpenChange={(open) => {
					if (!saving) setDialogOpen(open);
				}}
			>
				<DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-2xl">
					<DialogHeader>
						<DialogTitle>
							{editing ? `Edit signal ${editing.code}` : "Add EBS signal"}
						</DialogTitle>
						<DialogDescription className="sr-only">Signal definition</DialogDescription>
					</DialogHeader>

					<DialogBody className="space-y-5">
						<RequiredLegend />

						<div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
							<Field
								label="Code"
								htmlFor="signal-code"
								required
							>
								{(control) => (
									<Input
										{...control}
										aria-describedby={
											[
												control["aria-describedby"],
												editing && editing.usageCount > 0
													? "signal-code-locked"
													: undefined,
											]
												.filter(Boolean)
												.join(" ") || undefined
										}
										value={form.code}
										onChange={(e) =>
											setForm({ ...form, code: e.target.value })
										}
										placeholder="e.g. CH12"
										autoCapitalize="characters"
										autoCorrect="off"
										spellCheck={false}
										className="font-mono"
										disabled={
											saving || (editing !== null && editing.usageCount > 0)
										}
									/>
								)}
							</Field>
							{/* Sits under the code on phones; below the whole row from
							    sm up (order-last), so the code column stays narrow. */}
							{editing && editing.usageCount > 0 && (
								<p
									id="signal-code-locked"
									className="-mt-2 text-xs leading-snug text-muted-foreground text-pretty sm:order-last sm:col-span-3"
								>
									Code locked: used by {editing.usageCount.toLocaleString()} signal(s). Retire this definition to replace the code.
								</p>
							)}
							<Field
								label="Where it is detected"
								htmlFor="signal-setting"
								className="sm:col-span-2"
							>
								{(control) => (
									<Select
										value={form.setting}
										onValueChange={(value) =>
											setForm({ ...form, setting: value as SignalSetting })
										}
										disabled={saving}
									>
										<SelectTrigger {...control}>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="community">
												{SIGNAL_SETTING_LABEL.community}
											</SelectItem>
											<SelectItem value="facility">
												{SIGNAL_SETTING_LABEL.facility}
											</SelectItem>
										</SelectContent>
									</Select>
								)}
							</Field>
						</div>

						<Field
							label="Definition"
							htmlFor="signal-label"
							required
							hint="Describe the observable occurrence, not a diagnosis."
						>
							<Textarea
								value={form.label}
								onChange={(e) =>
									setForm({ ...form, label: e.target.value })
								}
								placeholder="e.g. Two or more persons with similar signs and symptoms in the same location"
								rows={3}
								disabled={saving}
							/>
						</Field>

						<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
							<Field
								label="Domain"
								htmlFor="signal-domain"
							>
								{(control) => (
									<Select
										value={form.domain}
										onValueChange={(value) =>
											setForm({ ...form, domain: value as SignalDomain })
										}
										disabled={saving}
									>
										<SelectTrigger {...control}>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="human">
												{SIGNAL_DOMAIN_LABEL.human}
											</SelectItem>
											<SelectItem value="animal">
												{SIGNAL_DOMAIN_LABEL.animal}
											</SelectItem>
											<SelectItem value="environment">
												{SIGNAL_DOMAIN_LABEL.environment}
											</SelectItem>
										</SelectContent>
									</Select>
								)}
							</Field>
							<Field
								label="Order"
								htmlFor="signal-order"
								optional
								hint="Lower numbers appear first."
							>
								<Input
									type="number"
									inputMode="numeric"
									value={form.sortOrder}
									onChange={(e) =>
										setForm({ ...form, sortOrder: e.target.value })
									}
									placeholder="End of the list"
									disabled={saving}
								/>
							</Field>
						</div>

						<div className="flex items-start justify-between gap-4 rounded-lg border border-border p-3">
							<div className="min-w-0 space-y-1">
								<Label htmlFor="signal-active">Offer at triage</Label>
								<p
									id="signal-active-hint"
									className="text-xs leading-snug text-muted-foreground text-pretty"
								>
									Turning this off hides the definition from triage and keeps existing records.
								</p>
							</div>
							<Switch
								id="signal-active"
								aria-describedby="signal-active-hint"
								checked={form.active}
								onCheckedChange={(checked) =>
									setForm({ ...form, active: checked })
								}
								disabled={saving}
							/>
						</div>
					</DialogBody>

					<div className="space-y-3">
						{formError && (
							<Alert variant="destructive">
								<AlertCircle aria-hidden className="h-4 w-4" />
								<AlertDescription>{formError}</AlertDescription>
							</Alert>
						)}
						<FormFooter>
							<Button
								variant="outline"
								onClick={() => setDialogOpen(false)}
								disabled={saving}
							>
								Cancel
							</Button>
							<Button onClick={handleSave} disabled={saving}>
								{saving ? (
									<>
										<Loader2 aria-hidden className="animate-spin" />
										Saving…
									</>
								) : editing ? (
									"Save changes"
								) : (
									"Add signal"
								)}
							</Button>
						</FormFooter>
					</div>
				</DialogContent>
			</Dialog>

			<ConfirmDeleteDialog
				open={deleting !== null}
				onOpenChange={(open) => {
					if (!open) setDeleting(null);
				}}
				title="Delete signal definition?"
				itemName={deleting?.code}
				itemDescription={deleting?.label}
				description={
					deleting && deleting.usageCount > 0
						? `${deleting.usageCount.toLocaleString()} signal(s) will keep a code with no definition. Retire it instead to preserve existing records.`
						: "This removes the definition from the signal list. No signal is currently classified under it."
				}
				error={deleteError}
				isDeleting={isDeleting}
				onConfirm={handleDelete}
				confirmLabel={
					deleting && deleting.usageCount > 0 ? "Delete anyway" : "Delete definition"
				}
				confirmingLabel="Deleting…"
			/>
		</>
	);
}
