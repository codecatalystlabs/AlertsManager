# MoH Alerts UI — conventions for building with this system

The UI kit of the Uganda Ministry of Health **Health Alert Management System (alertsMIS)**: Event-Based
Surveillance screens where staff carry a health **signal** through triage → desk/field verification →
risk assessment → **alert** → feedback. Every component, every lucide icon and recharts are on
`window.MohAlertsUI`.

## Setup

- No root provider is needed: the stylesheet (`components/bundle.css`) sets Public Sans, the page background and text colour.
  Build in the light theme: the stylesheet carries `.dark` tokens, but the product does not ship
  dark mode.
- Context-bound pieces need their parent: wrap `Tooltip`s in one `<TooltipProvider>`; `Sidebar` lives
  inside `<SidebarProvider>` (use `collapsible="none"` for an in-flow sidebar; its `bg-sidebar*` colour
  classes are not in the theme, so give it `className="border-r border-border bg-card text-foreground"`
  and the active `SidebarMenuButton` `className="bg-primary/10 font-semibold text-primary"`). Mount
  `<Toaster />` once and call `MohAlertsUI.toast({ title, description })` — green — or with
  `variant: "destructive"` — red.
- Compound families use flat names: `Dialog` + `DialogContent`, `DialogHeader`, `DialogTitle`,
  `DialogDescription`, `DialogBody`, `DialogFooter`; `Select` + `SelectTrigger`, `SelectValue`,
  `SelectContent`, `SelectItem`; `Card` + `CardHeader`, `CardTitle`, `CardContent`; `Table` +
  `TableHeader`, `TableRow`, `TableHead`, `TableBody`, `TableCell`. All are on the global; each
  family's README shows the composition.
- Icons: `MohAlertsUI.Plus`, `Download`, `RefreshCw`, `ShieldAlert`… (lucide-react names). Where a DS
  component owns the name (`Badge`, `Table`, `Sheet`, `Sidebar`, `Command`) use the icon alias
  (`TableIcon`). Charts: `MohAlertsUI.Recharts.BarChart` etc. inside `ChartContainer`, with
  `ChartTooltip` + `ChartTooltipContent` for tooltips.

## Styling idiom: Tailwind utilities on theme tokens

Style your own layout with Tailwind classes. Only classes compiled into `components/bundle.css` exist —
check there before using an unusual one; for a one-off size use an inline `style`.

| Use | Classes |
|---|---|
| Surfaces | `bg-background`, `bg-card`, `bg-muted`, `bg-popover` |
| Text | `text-foreground`, `text-muted-foreground` (metadata), `text-primary` |
| Lines | `border-border` (dividers), `border-input` (controls), `rounded-lg` (0.5rem) / `rounded-md` |
| Brand / next step | `bg-primary text-primary-foreground hover:bg-primary-hover` (crimson) |
| Status | `text-destructive`, `bg-destructive`, `text-success`, `bg-success/10`, `text-warning`, `bg-warning/15` |
| Status panels | `<Alert className="surface-warning">` (also `surface-success`, `surface-info`; red: `<Alert variant="destructive" className="surface-danger">`), or any div with `surface-* border rounded-lg p-3` |
| Flag motif only | `bg-uganda-black`, `bg-uganda-yellow`, `bg-uganda-red` — or just `<FlagStripe />` |
| Type | `text-sm` body, `text-xs` / `text-[11px]` metadata, `font-semibold` headings, `tabular-nums` for counts |

Crimson is the brand AND the next-step colour: primary buttons, "Desk verify", "Triage". A blue
action colour was tried and reverted; `--action` / `bg-action/10` survives only as the tint of the
active row in data tables — never use it for buttons. Red (`destructive`) means overdue, discard,
high priority. Don't introduce other hues for actions.

## Content

- Plain operational English in the EBS guideline's terms: signal, event, triage, verification, risk
  assessment, alert, feedback. Buttons name the step they take ("Desk verify", "Forward signal").
- Signals are identified by ALT code (`ALT19546`), never a database id. Places: region → district →
  subcounty → parish → village (Kasese, Mbale, Arua, Gulu…). Sources: 6767 SMS / eIDSR, eCHIS, PoE,
  hotline, public form.
- One signal, one next step: a row offers exactly one primary action. Layouts must work at 390px.

## Where the truth lives

`components/bundle.css` (every class), `tokens.css` / `tokens.json` (colours as `--color-*`),
`components/index.d.ts` (props), `components/<Name>/README.md` (usage + examples).

## Example

```jsx
const { PageHeader, Button, StatCard, tintedInk, Card, CardHeader, CardTitle, CardContent, Badge,
        RefreshCw, Inbox, CheckCircle2, Clock } = window.MohAlertsUI;

<div className="space-y-4 p-6">
  <PageHeader title="Signal Register" description="Every signal in your district, newest first."
    actions={<Button variant="outline" size="sm"><RefreshCw /> Refresh</Button>} />
  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
    <StatCard title="Awaiting triage" value="87" icon={Clock} ink={tintedInk("warning")} />
    <StatCard title="Verified" value="962" icon={CheckCircle2} ink={tintedInk("success")} />
    <StatCard title="Signals this week" value="1,284" icon={Inbox} ink={tintedInk("primary")} />
  </div>
  <Card>
    <CardHeader><CardTitle>ALT19546 · Suspected cholera, Kasese</CardTitle></CardHeader>
    <CardContent className="flex items-center justify-between gap-3">
      <Badge variant="secondary">Untriaged</Badge>
      <Button size="xs" className="font-semibold">Triage</Button>
    </CardContent>
  </Card>
</div>
```
