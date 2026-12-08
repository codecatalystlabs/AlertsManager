"use client";

import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import { AlertCircle, type LucideIcon } from "lucide-react";

import { Label } from "@/components/ui/label";
import { RadioMark } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";

/**
 * The form field kit — one way to label, mark, hint and error a field, so
 * every form in the app reads the same and every control is wired for
 * assistive tech without each form re-deriving ids.
 *
 * Conventions (after USWDS, whose Public Sans this app uses):
 * - Labels sit above the control, in the Label primitive's style. Never type
 *   "*" or "(optional)" into label text — pass `required` / `optional`.
 * - Required: a crimson asterisk (aria-hidden) plus `aria-required` on the
 *   control. Optional: a muted "(optional)". Forms say which convention they
 *   use once, with <RequiredLegend />.
 * - Hint text sits under the control at 12px and is announced with it
 *   (aria-describedby). Tooltips are for extra guidance, not for the one fact
 *   someone needs to fill the field in.
 * - An error sits under its own control, names the problem and the fix, and
 *   sets aria-invalid. <FormErrorSummary /> repeats them beside the submit
 *   button, where the person is looking when it fails.
 */

/* ------------------------------------------------------------------ marks */

export function RequiredMark() {
	return (
		<span aria-hidden className="ml-0.5 font-semibold text-primary">
			*
		</span>
	);
}

export function OptionalMark() {
	return (
		<span className="ml-1 text-xs font-normal tracking-normal text-muted-foreground">
			(optional)
		</span>
	);
}

/** "A crimson asterisk (*) marks a required field." — once per form. */
export function RequiredLegend({ className }: { className?: string }) {
	return (
		<p className={cn("text-xs text-muted-foreground", className)}>
			Fields marked <RequiredMark /> are required.
		</p>
	);
}

/* ------------------------------------------------------------------ field */

export interface FieldControlProps {
	id: string;
	"aria-describedby"?: string;
	"aria-invalid"?: true;
	"aria-required"?: true;
}

export interface FieldProps {
	label: React.ReactNode;
	/** Explicit control id; generated when omitted. */
	htmlFor?: string;
	required?: boolean;
	optional?: boolean;
	/** Short guidance under the control. */
	hint?: React.ReactNode;
	/** The problem and the fix, e.g. "Enter the reporter's phone number." */
	error?: React.ReactNode;
	/** Sits right of the label — a FieldHint tooltip, a counter, a link. */
	labelAside?: React.ReactNode;
	className?: string;
	/**
	 * The control. A single element gets id / aria-* injected (Input,
	 * Textarea, SelectTrigger, a native select). For composites whose
	 * focusable element is nested (a Radix <Select>), pass a function and
	 * spread the props onto the focusable part yourself.
	 */
	children:
		| React.ReactElement
		| ((control: FieldControlProps) => React.ReactNode);
}

export function Field({
	label,
	htmlFor,
	required,
	optional,
	hint,
	error,
	labelAside,
	className,
	children,
}: FieldProps) {
	const autoId = React.useId();
	const id = htmlFor ?? `f${autoId.replace(/:/g, "")}`;
	const hintId = hint ? `${id}-hint` : undefined;
	const errorId = error ? `${id}-error` : undefined;
	const describedBy = [errorId, hintId].filter(Boolean).join(" ") || undefined;

	const control: FieldControlProps = {
		id,
		"aria-describedby": describedBy,
		"aria-invalid": error ? true : undefined,
		"aria-required": required ? true : undefined,
	};

	return (
		<div className={cn("min-w-0 space-y-1.5", className)}>
			<div className="flex min-h-4 items-center gap-1.5">
				<Label htmlFor={id} className="leading-tight">
					{label}
					{required && <RequiredMark />}
					{optional && !required && <OptionalMark />}
				</Label>
				{labelAside}
			</div>
			{typeof children === "function" ? (
				children(control)
			) : (
				<Slot {...control}>{children}</Slot>
			)}
			{error && <FieldMessage id={errorId}>{error}</FieldMessage>}
			{hint && <FieldHintText id={hintId}>{hint}</FieldHintText>}
		</div>
	);
}

export function FieldHintText({
	id,
	className,
	children,
}: {
	id?: string;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<p id={id} className={cn("text-xs leading-snug text-muted-foreground text-pretty", className)}>
			{children}
		</p>
	);
}

export function FieldMessage({
	id,
	className,
	children,
}: {
	id?: string;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<p
			id={id}
			className={cn(
				"flex items-start gap-1 text-xs font-medium leading-snug text-destructive",
				className
			)}
		>
			<AlertCircle aria-hidden className="mt-px h-3.5 w-3.5 shrink-0" />
			<span>{children}</span>
		</p>
	);
}

/* ------------------------------------------------------------ field group */

export interface FieldGroupProps {
	legend: React.ReactNode;
	required?: boolean;
	optional?: boolean;
	hint?: React.ReactNode;
	error?: React.ReactNode;
	legendAside?: React.ReactNode;
	className?: string;
	children: React.ReactNode;
}

/**
 * A question answered by several controls — a radio group, a set of
 * checkboxes, yes/no buttons. The question is the fieldset's legend, so a
 * screen reader announces it with every option.
 */
export function FieldGroup({
	legend,
	required,
	optional,
	hint,
	error,
	legendAside,
	className,
	children,
}: FieldGroupProps) {
	const autoId = React.useId().replace(/:/g, "");
	const hintId = hint ? `g${autoId}-hint` : undefined;
	const errorId = error ? `g${autoId}-error` : undefined;
	return (
		<fieldset
			className={cn("min-w-0", className)}
			aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
			aria-invalid={error ? true : undefined}
			aria-required={required ? true : undefined}
		>
			{/* The legend must be the fieldset's first child to name it. It
			    floats so the aside (a tooltip button) can sit beside it
			    without being read as part of the question. */}
			<legend className="float-left mr-1.5 font-sans text-[13px] font-semibold leading-tight text-foreground">
				{legend}
				{required && <RequiredMark />}
				{optional && !required && <OptionalMark />}
			</legend>
			{legendAside && <span className="inline-flex align-middle">{legendAside}</span>}
			<div className="clear-left pt-1.5">{children}</div>
			{error && <FieldMessage id={errorId} className="mt-1.5">{error}</FieldMessage>}
			{hint && <FieldHintText id={hintId} className="mt-1.5">{hint}</FieldHintText>}
		</fieldset>
	);
}

/* ---------------------------------------------------------- choice group */

export interface ChoiceOption<V extends string = string> {
	value: V;
	label: React.ReactNode;
	description?: React.ReactNode;
	icon?: LucideIcon;
	/** Colour of the SELECTED state only; unselected options stay neutral. */
	tone?: "default" | "danger" | "success" | "warning";
	disabled?: boolean;
}

/** Ink of an option's ICON once chosen. The radio itself stays monochrome
 *  (Carbon); a tone only says which way a chosen answer leads. */
const CHOICE_TONE: Record<NonNullable<ChoiceOption["tone"]>, string> = {
	default: "group-data-[state=checked]:text-foreground",
	danger: "group-data-[state=checked]:text-destructive",
	success: "group-data-[state=checked]:text-success",
	warning: "group-data-[state=checked]:text-warning",
};

export interface ChoiceGroupProps<V extends string = string> {
	value: V | "" | null | undefined;
	onValueChange: (value: V) => void;
	options: ChoiceOption<V>[];
	/** "row" for short labels (Yes / No), "stack" for options with descriptions. */
	layout?: "row" | "stack" | "grid";
	/** Adds a "Clear" button so an optional answer can be taken back. */
	onClear?: () => void;
	disabled?: boolean;
	className?: string;
	"aria-label"?: string;
	"aria-labelledby"?: string;
	"aria-describedby"?: string;
	"aria-invalid"?: boolean;
	"aria-required"?: boolean;
	name?: string;
	/** Id of the radiogroup itself, e.g. for an error-summary link. */
	id?: string;
}

/**
 * Single choice as a group of IBM Carbon radio buttons — the same look and
 * keyboard behaviour (Tab in, arrow keys between options) everywhere a form
 * asks one question with a few answers. Built on Radix RadioGroup, so it is a
 * real radiogroup to assistive tech rather than a row of aria-pressed buttons.
 *
 * Carbon anatomy: no box around an option; an 18px ring + label at 14/18px,
 * the whole label is the hit target (24px tall at minimum), options 16px
 * apart in a row. A description sits under its label at 12/16px.
 */
export function ChoiceGroup<V extends string = string>({
	value,
	onValueChange,
	options,
	layout = "row",
	onClear,
	disabled,
	className,
	...aria
}: ChoiceGroupProps<V>) {
	const described = options.some((o) => o.description);
	return (
		<div className={cn("space-y-2", className)}>
			<RadioGroupPrimitive.Root
				value={value ?? ""}
				onValueChange={(v) => onValueChange(v as V)}
				disabled={disabled}
				className={cn(
					layout === "row" && "flex flex-wrap gap-x-4 gap-y-2",
					layout === "stack" && (described ? "grid gap-3" : "grid gap-2"),
					layout === "grid" && "grid gap-x-6 gap-y-3 sm:grid-cols-2"
				)}
				{...aria}
			>
				{options.map((opt) => {
					const Icon = opt.icon;
					return (
						<RadioGroupPrimitive.Item
							key={opt.value}
							value={opt.value}
							disabled={opt.disabled}
							className={cn(
								"group flex min-h-6 cursor-pointer items-start gap-2 rounded-sm py-[3px] text-left text-sm leading-[18px] text-foreground outline-none",
								"disabled:cursor-not-allowed disabled:text-muted-foreground"
							)}
						>
							<RadioMark />
							{Icon && (
								<Icon
									aria-hidden
									className={cn(
										"mt-px h-4 w-4 shrink-0 text-muted-foreground",
										CHOICE_TONE[opt.tone ?? "default"]
									)}
								/>
							)}
							<span className="min-w-0">
								<span className="block">{opt.label}</span>
								{opt.description && (
									<span className="mt-0.5 block text-xs leading-4 text-muted-foreground text-pretty">
										{opt.description}
									</span>
								)}
							</span>
						</RadioGroupPrimitive.Item>
					);
				})}
			</RadioGroupPrimitive.Root>
			{onClear && value && (
				<button
					type="button"
					onClick={onClear}
					disabled={disabled}
					className="text-xs font-medium text-muted-foreground underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
				>
					Clear answer
				</button>
			)}
		</div>
	);
}

/* --------------------------------------------------------------- sections */

export interface FormSectionProps {
	title: React.ReactNode;
	description?: React.ReactNode;
	icon?: LucideIcon;
	/** h3 inside dialogs and cards (the dialog/card title is the h2). */
	as?: "h2" | "h3" | "h4";
	/** Separates the section from the one above with a rule. */
	divided?: boolean;
	className?: string;
	children: React.ReactNode;
}

/** A titled group of fields. The one section-heading style for every form. */
export function FormSection({
	title,
	description,
	icon: Icon,
	as: Heading = "h3",
	divided,
	className,
	children,
}: FormSectionProps) {
	const id = `s${React.useId().replace(/:/g, "")}`;
	return (
		<section
			aria-labelledby={id}
			className={cn("min-w-0 space-y-3", divided && "border-t border-border pt-4", className)}
		>
			<div className="flex items-start gap-2">
				{Icon && (
					<span className="mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10">
						<Icon aria-hidden className="h-3.5 w-3.5 text-primary" />
					</span>
				)}
				<div className="min-w-0">
					<Heading id={id} className="text-sm font-semibold leading-6 text-foreground">
						{title}
					</Heading>
					{description && (
						<p className="text-xs leading-snug text-muted-foreground text-pretty">{description}</p>
					)}
				</div>
			</div>
			{children}
		</section>
	);
}

/* ---------------------------------------------------------- error summary */

/**
 * Every problem stopping submission, listed beside the submit button. Each
 * item names the field; give it `onFocusField` and the first click/Enter
 * takes the person to it.
 */
export function FormErrorSummary({
	problems,
	title = "Check these before saving",
	className,
}: {
	problems: { message: React.ReactNode; fieldId?: string }[];
	title?: React.ReactNode;
	className?: string;
}) {
	if (problems.length === 0) return null;
	return (
		<div
			role="alert"
			className={cn("rounded-lg border surface-danger px-3 py-2 text-sm", className)}
		>
			<p className="flex items-center gap-1.5 font-semibold text-destructive">
				<AlertCircle aria-hidden className="h-4 w-4 shrink-0" />
				{title}
			</p>
			<ul className="mt-1 list-disc space-y-0.5 pl-6 text-xs text-foreground">
				{problems.map((p, i) => (
					<li key={i}>
						{p.fieldId ? (
							<a
								href={`#${p.fieldId}`}
								onClick={(e) => {
									const el = document.getElementById(p.fieldId!);
									if (!el) return;
									e.preventDefault();
									el.scrollIntoView({ block: "center", behavior: "smooth" });
									el.focus({ preventScroll: true });
								}}
								className="underline underline-offset-2 hover:text-destructive"
							>
								{p.message}
							</a>
						) : (
							p.message
						)}
					</li>
				))}
			</ul>
		</div>
	);
}

/** Focus (and scroll to) the first control marked aria-invalid inside `root`. */
export function focusFirstInvalid(root?: HTMLElement | null) {
	const scope = root ?? document;
	const el = scope.querySelector<HTMLElement>('[aria-invalid="true"]');
	if (!el) return;
	// A FieldGroup marks its fieldset invalid, and a fieldset takes no focus:
	// send focus to the first control inside it instead.
	const target =
		el.tagName === "FIELDSET"
			? (el.querySelector<HTMLElement>('button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])') ?? el)
			: el;
	el.scrollIntoView({ block: "center", behavior: "smooth" });
	target.focus({ preventScroll: true });
}

/* ----------------------------------------------------------------- footer */

/**
 * The bottom row of a form: an optional status on the left (why Save is
 * disabled, what is still missing) and the actions on the right — Cancel
 * then the primary action, whose label names what it does.
 */
export function FormFooter({
	status,
	className,
	children,
}: {
	status?: React.ReactNode;
	className?: string;
	children: React.ReactNode;
}) {
	return (
		<div
			className={cn(
				"flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between",
				className
			)}
		>
			<div className="min-w-0 text-xs text-muted-foreground sm:max-w-[55%]" aria-live="polite">
				{status}
			</div>
			<div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{children}</div>
		</div>
	);
}
