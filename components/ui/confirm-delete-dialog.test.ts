// Run with: node --experimental-strip-types components/ui/confirm-delete-dialog.test.ts
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import type { ConfirmDeleteDialogProps } from "./confirm-delete-dialog";

// Render the real component tree without a browser or an extra test framework.
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/")) {
			const base = resolve(root, specifier.slice(2));
			const file = [`${base}.ts`, `${base}.tsx`].find(existsSync);
			if (file) return { url: pathToFileURL(file).href, shortCircuit: true };
		}
		return nextResolve(specifier, context);
	},
	load(url, context, nextLoad) {
		if (url.endsWith(".tsx")) {
			const source = ts.transpileModule(readFileSync(fileURLToPath(url), "utf8"), {
				compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext },
			}).outputText;
			return { format: "module", source, shortCircuit: true };
		}
		return nextLoad(url, context);
	},
});

const { ConfirmDeleteDialog } = await import("./confirm-delete-dialog.tsx");
const { AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription } = await import("./alert-dialog.tsx");
const render = (ConfirmDeleteDialog as unknown as {
	type: (props: ConfirmDeleteDialogProps) => React.ReactElement;
}).type;

function find(node: React.ReactNode, type: unknown): React.ReactElement<Record<string, unknown>> | undefined {
	for (const child of React.Children.toArray(node)) {
		if (!React.isValidElement<Record<string, unknown>>(child)) continue;
		if (child.type === type) return child;
		const nested = find(child.props.children as React.ReactNode, type);
		if (nested) return nested;
	}
	return undefined;
}

let confirmations = 0;
const openChanges: boolean[] = [];
const restoreFocus = () => {};
const props: ConfirmDeleteDialogProps = {
	open: true,
	onOpenChange: (open) => openChanges.push(open),
	title: "Delete signal?",
	description: "This cannot be undone.",
	itemName: "ALT18249",
	itemDescription: "Example signal",
	isDeleting: false,
	onConfirm: () => { confirmations += 1; },
	onCloseAutoFocus: restoreFocus,
};

const idle = render(props);
assert.equal(confirmations, 0, "Opening the dialog must never delete anything");
const description = renderToStaticMarkup(find(idle, AlertDialogDescription)!.props.children as React.ReactNode);
assert.match(description, /ALT18249/, "The dialog announcement must identify the target record");
assert.match(description, /Example signal/, "Target details must be included in the accessible description");
const action = find(idle, AlertDialogAction)!;
let prevented = false;
(action.props.onClick as (event: { preventDefault: () => void }) => void)({ preventDefault: () => { prevented = true; } });
assert.equal(prevented, true, "Confirmation must prevent Radix from closing before the request finishes");
assert.equal(confirmations, 1);
assert.deepEqual(openChanges, [], "Only the caller closes the dialog after success");
(idle.props as { onOpenChange: (open: boolean) => void }).onOpenChange(false);
assert.deepEqual(openChanges, [false], "Cancel must be available before deletion");

const busy = render({ ...props, isDeleting: true });
assert.equal(find(busy, AlertDialogAction)!.props.disabled, true);
assert.equal(find(busy, AlertDialogCancel)!.props.disabled, true);
(find(busy, AlertDialogAction)!.props.onClick as (event: { preventDefault: () => void }) => void)({ preventDefault() {} });
assert.equal(confirmations, 1, "A second confirmation while deleting must be ignored");
(busy.props as { onOpenChange: (open: boolean) => void }).onOpenChange(false);
assert.deepEqual(openChanges, [false], "An in-flight delete must keep its confirmation visible");
prevented = false;
(find(busy, AlertDialogContent)!.props.onEscapeKeyDown as (event: { preventDefault: () => void }) => void)({ preventDefault: () => { prevented = true; } });
assert.equal(prevented, true, "Escape must not dismiss an in-flight delete");

const failed = render({ ...props, error: "The signal could not be deleted." });
assert.equal(find(failed, AlertDialogAction)!.props.disabled, false, "A failed request can be retried");
assert.equal(find(failed, AlertDialogCancel)!.props.disabled, false, "A failed request can be cancelled");
assert.equal(find(failed, AlertDialogContent)!.props.onCloseAutoFocus, restoreFocus);
const [body] = React.Children.toArray(find(failed, AlertDialogContent)!.props.children as React.ReactNode);
assert.ok(React.isValidElement<{ children: React.ReactNode }>(body));
const errorRegion = React.Children.toArray(body.props.children)
	.find((node) => React.isValidElement<{ role?: string }>(node) && node.props.role === "alert");
assert.ok(errorRegion, "Request failures must be announced inside the open dialog");

console.log("confirm-delete-dialog: confirmation, pending lock, retry, errors and focus checks passed");
