/**
 * The look every text-like form control shares (`Input`, `Textarea`,
 * `SelectTrigger`, the searchable select): outline, surface, focus, and the
 * disabled and invalid states. Each control adds only its own height, padding
 * and type size, so a select and an input side by side match exactly.
 *
 * Copied from the POE frontend (poesGo/frontend/components/ui/control.ts) and
 * translated from Tailwind v4 to v3: `focus-ring` → the focus-visible outline
 * below (2px, offset 2px), `shadow-xs` → `shadow-sm` (the same shadow), and
 * `aria-invalid:` → `aria-[invalid=true]:`. There is deliberately no hover
 * state, as in POE.
 *
 * `aria-invalid` (set by <Field> when there's an error) turns the border and
 * the focus outline destructive, alongside the error message itself.
 */
export const CONTROL_SURFACE =
	"w-full rounded-md border border-input bg-background text-foreground shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:outline-destructive";

/**
 * Surface plus the text-entry type size: 16px on phones so iOS doesn't zoom on
 * focus, 14px from `sm` up.
 */
export const CONTROL_CLASSES = `${CONTROL_SURFACE} text-base sm:text-sm`;
