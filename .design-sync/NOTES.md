# design-sync notes — AlertsManager → "MoH Alerts UI" Design System artifact

Repo-specific facts for the next `/design-sync`. Read before running anything.

## How this repo is packaged (why it looks unusual)

- AlertsManager is a **Next.js app, not a component library** — there is no `dist/`. `cfg.buildCmd`
  (`node .design-sync/build-ds.mjs`) assembles a throwaway package in `.design-sync/.cache/pkg/`
  (gitignored) from the repo's own sources, and `cfg.entry` points the converter at it:
  - `index.ts` re-exports every `components/ui/*.tsx|ts` except `sonner.tsx`, plus
    `components/flag-stripe.tsx`, `components/field-hint.tsx` and only `SearchableSelect` from
    `components/searchable-select.tsx`.
  - `types/` = the repo's own `tsc` declaration emit (`@/` specifiers rewritten to relative paths so
    the converter's ts-morph checker follows them). tsc type errors are logged to
    `.design-sync/.cache/pkg/tsc.log` and do not stop the emit.
  - `styles.css` = `app/globals.css` compiled with `.design-sync/tailwind.config.ts` (the app's
    tailwind config + previews in `content` + a safelist of core utilities), Public Sans
    `@font-face` + `--font-sans` (next/font sets that at runtime in the app), and a generated
    `--color-*` literal mirror of the HSL-triplet tokens (see Tokens).
  - `recharts.ts` = `export * as Recharts from "recharts"` (wired via `cfg.extraEntries`).
- PKG_DIR is `.design-sync/.cache/pkg`, so **package-relative config paths start `../../../`**
  (`srcDir`, `tsconfig`, `componentSrcMap` pins, `docsMap`). `cssEntry: "styles.css"` is inside the pkg.
- **Always run `node .design-sync/build-ds.mjs` before the driver** whenever anything under
  `components/`, `app/globals.css`, `tailwind.config.ts`, `constants/layout.ts`, `lib/`, `hooks/`
  changed — the driver does not run `buildCmd` itself.
- Don't `npm ci` while the user's `next dev` (:3000) is running — it deletes `node_modules` under it.
  The 2026-11-30 sync verified the install with `npm ls --depth=0` instead.

## Component list

- 72 roots. shadcn exports every sub-part flat (DialogContent, SelectTrigger, SidebarMenuButton…);
  the converter can't fold flat exports, so the 200 sub-parts are excluded from the component LIST
  with `componentSrcMap: { Name: null }`. They are still on `window.MohAlertsUI` and appear in the
  parent's preview + README examples. New sub-parts added to a ui file must get a `null` entry,
  or they show up as their own card.
- `componentSrcMap` string pins (18) point components whose file name differs from the export
  (`chart.tsx`→ChartContainer, `field.tsx`→Field kit, `skeletons.tsx`, `status-badges.tsx`, …) at
  their source so JSDoc carries over.
- Groups come from `docsMap` → category stubs in `.design-sync/groups/*.md` (frontmatter only; an
  empty body keeps the synthesized prompt). DataTable stays in its own `data-table` group (its
  source dir wins over the stub).
- Name collisions resolved in build-ds.mjs: `Toaster` (sonner.tsx vs toaster.tsx — the app's real
  one is toaster.tsx/react-hot-toast; sonner.tsx is unused shadcn and imports next-themes) and
  `MultiSelect` (components/ui/multi-select.tsx filter picker vs searchable-select.tsx form picker —
  an ambiguous `export *` drops BOTH from the global).

## Global namespace (window.MohAlertsUI)

- `lucide-react` is spread flat (cfg.extraEntries) — icons are `MohAlertsUI.Plus` etc. DS names win
  collisions (Badge, Command, Sheet, Sidebar, Table); use the `<Name>Icon` aliases for those icons.
- `recharts` is a namespace, `MohAlertsUI.Recharts.*`: spread flat, its BarChart/LineChart/PieChart/
  AreaChart collide with lucide icons of the same name and both vanish.
- `cfg.storyImports.bundle: ["lucide-react","recharts"]` makes previews bundle those from source, so a
  preview's `Table` icon / recharts `Tooltip` aren't swapped for DS components.
- Bundle is ~4.6 MB unminified: xlsx (~920 KB, DataTable's Excel export) + lucide (~1 MB) + recharts.

## Tokens

- globals.css stores colours as bare `H S% L%` triplets (Tailwind composes `hsl(var(--x) / α)`);
  the artifact's Colors page reads only literal colours, so build-ds appends a generated
  `--color-<name>: hsl(…)` mirror (light from `:root`, dark from `.dark`). NEVER emit a token named
  like the triplet vars (`--primary`): the page-generated tokens.css would override the triplet and
  break every Tailwind colour.
- `.dark` tokens exist in CSS but PRODUCT.md says dark mode is not built — the product ships light.

## Previews

- Authored previews live in `.design-sync/previews/`; overlays use `open` + `modal={false}` +
  `onOpenAutoFocus={(e) => e.preventDefault()}` (otherwise a focus ring/selection lands in the
  static capture) with `cfg.overrides.<Name>.cardMode = "single"`.
- Tailwind is precompiled: a class a preview uses only exists after `build-ds.mjs` re-runs (previews
  are in `content`). Arbitrary values (`w-[340px]`) need a rebuild or an inline style.
- Signals are quoted by ALT code (ALT19546), never a database id (PRODUCT.md).
- Review sheets are downscaled; full-size per-cell shots are in
  `ds-bundle/_screenshots/review/raw/<group>__<Name>__<Cell>.png`.
- Checking a class exists: `grep -cF '.gap-2\.5' ds-bundle/_ds_bundle.css` (escaped as in CSS; a
  regex `\.` won't match the backslash). Every class the app source uses exists, arbitrary values
  included; classes it never uses (justify-around, basis-1/3, -space-x-2, fill-foreground) only
  exist once a preview uses them AND build-ds.mjs has re-run.

### Capture flake (harness)
- `package-capture.mjs` waits for `networkidle`; a cold parse of the ~4.7 MB bundle can outlast it,
  so the FIRST card of a run (and any card under heavy load) can report "preview module evaluated to
  no exports (window.__dsCells is empty)" though the preview is fine. Re-run that component; put an
  already-graded component first in `--components` to absorb the cold load; never run several
  captures in parallel (five parallel workers at load 16-21 made it fail 11× in a row, and the
  memory pressure got the user's dev servers killed on 2026-11-30).

### Per-component gotchas (from the 2026-11-30 authoring waves)
- Tooltip has no Portal (content renders inline): give the trigger ~96px headroom (`pt-24`) or it
  flips below. FieldHint has no `open` prop — dispatch a synthetic `pointermove` PointerEvent on its
  button in a `useEffect` (one cell per card).
- MultiSelect / SearchableSelect have no `open` prop: click their `[role="combobox"]` in a mount
  `useEffect`. Open Radix Select needs ~16px padding around the trigger (10px collision padding) and
  no hint text under the open list.
- SearchableSelect's outline-button trigger does NOT turn red on `aria-invalid` (real behaviour).
- InputOTP has no `defaultValue` (use state). Slider renders one thumb (no ranges) and doesn't style
  `data-disabled`. RadioMark goes red from any ancestor `aria-invalid="true"`. ChoiceGroup is
  controlled. FormErrorSummary renders nothing without problems.
- shadcn `Form` (react-hook-form) is never used by the app — the field kit (`Field`/`FieldGroup`/
  `ChoiceGroup`) is the house pattern; Form's text is text-sm vs the kit's text-xs.
- ScrollArea needs `type="always"` for a visible thumb; ResizablePanelGroup needs an explicit
  parent height; Carousel arrows sit at -left-12/-right-12 (wrap in `px-12`).
- ChartContainer: `className="aspect-auto w-full"` + inline height, `isAnimationActive={false}` on
  every series, `ChartTooltip defaultIndex` for a static tooltip. Config colours become
  `var(--color-<key>)` scoped to the chart (overrides the global `--color-*` mirror inside it).
- DataTable: ~6 columns fit 850px; hide extras via `initialState.columnVisibility`; pass
  `enableVirtualization={false}` and no `id` (an id persists layout in localStorage);
  `meta.aggregate` adds a TOTALS row even for hidden columns.
- Avatar images can't load in capture — fallbacks only. Progress's indicator is always bg-primary.
- Single-mode card face = the ALPHABETICALLY first export (esbuild sorts preview exports) unless
  `cfg.overrides.<Name>.primaryStory` names one — pinned for every single-mode card whose canonical
  story doesn't sort first.
- Opening overlays statically: AlertDialog has no `modal` prop (always shows the overlay) and has a
  `min-w-[78vw]` floor; Sheet `modal={false}` drops the overlay; Menubar/NavigationMenu open via a
  controlled `value` + no-op `onValueChange`; ContextMenu via a synthetic `contextmenu` MouseEvent on
  the trigger; ExportMenu via a `pointerdown` PointerEvent (button 0) on `button[aria-haspopup]`;
  ConfirmDeleteDialog doesn't forward `onOpenAutoFocus`, so the story blurs focus in a 60ms timeout.
  Tooltip and HoverCard content are NOT portaled; Popover/DropdownMenu/AlertDialog/Sheet are.
- AlertDialogAction always applies the primary `buttonVariants()` first — a ghost variant passed in
  keeps `bg-primary` (red on crimson). ContextMenuItem/MenubarItem have no icon gap (`mr-2 h-4 w-4`);
  CommandList caps at 300px.
- Alert: the root's `[&>svg]:text-foreground` beats icon colour classes, so only
  `variant="destructive"` recolours the icon (the app pairs it with `surface-danger`).
- shadcn `Sidebar`: the app's tailwind theme has NO `sidebar` colour family, so `bg-sidebar*` classes
  never generate (SOURCE GAP, reported to the user; the app's real rail is components/modern-
  sidebar.tsx). Previews colour it with `border-r border-border bg-card text-foreground` / active
  `bg-primary/10 font-semibold text-primary`; `collapsible="none"` + SidebarProvider
  `style={{minHeight:0,height:N,"--sidebar-width":"14rem"}}`.
- Toast (Radix): `ToastViewport className="relative ml-auto"` renders in-flow; `duration={Infinity}`.
  Toaster: the exported `toast` is the compat shim `toast({title, description, variant, duration})` —
  no `.success/.error/.loading`; the orange loading toast is unreachable through the DS global.
- `LAYOUT.statsGrid` / `filtersGrid` show their 2-column tablet layout at the 900px capture width.
- Never list a component you don't own first in a scoped capture to absorb the cold load: if its
  grade contract changed, the run deletes its grade file.
- MultiSelect props: build-ds renames unexported `<X>Props` in partly-exported EXTRA files (searchable-select.d.ts had its own `MultiSelectProps`, which the converter took for components/ui/multi-select — it scans all .d.ts and takes the first `<Name>Props`).

## Known render warns

- `[EXPORT_COLLISION] lucide-react exports 5 name(s)…` — printed unconditionally; already handled by
  `storyImports.bundle`.

## Re-sync risks

- `build-ds.mjs` hard-codes the EXTRA files and the sonner exclusion; a new collision between two
  re-exported files silently drops both names from the global — `package-validate` reports it as
  `[BUNDLE_EXPORT]` only for listed components, so check new exports.
- The Tailwind safelist in `.design-sync/tailwind.config.ts` enumerates token names; a new colour
  token in `tailwind.config.ts` needs adding there to be safelisted.
- Public Sans files are copied from `app/fonts/` and `public/fonts/` by name — renaming them breaks
  the build loudly.
- Playwright: chromium build 1248 is cached at ~/.cache/ms-playwright; it pairs with
  `playwright@1.64.1` in `.ds-sync/` (install that exact version when re-staging).
