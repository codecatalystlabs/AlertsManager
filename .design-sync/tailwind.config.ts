// Tailwind config for the design-system build (.design-sync/build-ds.mjs).
// It is the app's own tailwind.config.ts, plus:
//  - the authored previews in `content`, so classes they use are generated;
//  - a safelist of the core utility vocabulary (layout, spacing, type, and the
//    theme-token colours), so a design built from the published system can use
//    those classes even where no app screen happens to use a given value yet.
import type { Config } from "tailwindcss"
import base from "../tailwind.config"

const tokens = [
  "background", "foreground", "card", "card-foreground", "popover", "popover-foreground",
  "primary", "primary-foreground", "primary-hover", "secondary", "secondary-foreground", "secondary-hover",
  "muted", "muted-foreground", "accent", "accent-foreground",
  "destructive", "destructive-foreground", "destructive-hover",
  "success", "success-foreground", "warning", "warning-foreground",
  "action", "action-foreground", "border", "input", "ring",
  "uganda-red", "uganda-yellow", "uganda-black", "uganda-blue",
].join("|")
const space = "0|0.5|1|1.5|2|2.5|3|4|5|6|8|10|12|16|20|24"

const config: Config = {
  ...base,
  content: [...(base.content as string[]), "./.design-sync/previews/**/*.{ts,tsx}"],
  safelist: [
    { pattern: new RegExp(`^(p|px|py|pt|pr|pb|pl|m|mx|my|mt|mr|mb|ml|gap|gap-x|gap-y|space-x|space-y)-(${space})$`) },
    { pattern: new RegExp(`^(w|h|size)-(${space}|full|auto|fit)$`) },
    { pattern: /^(grid-cols|col-span)-(1|2|3|4|5|6|12)$/, variants: ["sm", "md", "lg", "xl"] },
    { pattern: /^(flex|inline-flex|grid|block|inline-block|hidden|contents)$/, variants: ["sm", "md", "lg"] },
    { pattern: /^(flex-row|flex-col|flex-wrap|flex-1|flex-none|shrink-0|grow|items-(start|center|end|stretch|baseline)|justify-(start|center|end|between)|self-(start|center|end))$/ },
    { pattern: /^text-(xs|sm|base|lg|xl|2xl|3xl)$/ },
    { pattern: /^font-(normal|medium|semibold|bold)$/ },
    { pattern: /^(rounded|rounded-sm|rounded-md|rounded-lg|rounded-full|border|border-t|border-b|border-l|border-r|shadow-sm|shadow|truncate|uppercase|tabular-nums|tracking-wide)$/ },
    { pattern: new RegExp(`^(bg|text|border)-(${tokens})$`), variants: ["hover"] },
    { pattern: new RegExp(`^bg-(${tokens})\\/(5|10|15|20|50)$`) },
  ],
}
export default config
