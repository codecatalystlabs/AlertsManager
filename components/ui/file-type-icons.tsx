import type { SVGProps } from "react";

/**
 * Two-tone file glyphs: a spreadsheet grid for Excel, separated rows for CSV.
 * Both inherit the control's color, including its hover and dark-theme states.
 * Sizing stays with the caller or the shared Button component.
 */

type FileIconProps = Omit<SVGProps<SVGSVGElement>, "children">;

/** Page silhouette with the folded corner, shared by both icons. */
const PAGE_PATH = "M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z";
const FOLD_PATH = "M14 2l5 5h-4a1 1 0 0 1-1-1z";

export function ExcelIcon(props: FileIconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.75"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			focusable="false"
			{...props}
		>
			<path fill="currentColor" fillOpacity="0.08" d={PAGE_PATH} />
			<path fill="currentColor" fillOpacity="0.18" d={FOLD_PATH} />
			<path d="M8.5 11.5h7v7h-7zM8.5 15h7M12 11.5v7" />
		</svg>
	);
}

export function CsvIcon(props: FileIconProps) {
	return (
		<svg
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.75"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
			focusable="false"
			{...props}
		>
			<path fill="currentColor" fillOpacity="0.08" d={PAGE_PATH} />
			<path fill="currentColor" fillOpacity="0.18" d={FOLD_PATH} />
			<path d="M8.5 12h2M13.5 12h2M8.5 15h2M13.5 15h2M8.5 18h2M13.5 18h2" />
		</svg>
	);
}
