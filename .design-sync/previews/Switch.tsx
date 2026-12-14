import { Label, Switch } from "moh-alerts-ui";

export const SettingRow = () => (
  <div className="flex items-start justify-between gap-4 rounded-lg border border-border p-3">
    <div className="min-w-0 space-y-1">
      <Label htmlFor="sw-active">Show in pickers</Label>
      <p id="sw-active-hint" className="text-xs leading-snug text-muted-foreground text-pretty">
        Turn off to retire the option: hidden from every dropdown, still resolved on the signals that already record it.
      </p>
    </div>
    <Switch id="sw-active" aria-describedby="sw-active-hint" defaultChecked />
  </div>
);

const DECK = [
  { label: "Signals by district", hint: "Kasese, Mbale, Arua lead this week", checked: true },
  { label: "Verification within 24h", hint: "Per region, vs. previous period", checked: true },
  { label: "PoE screening summary", hint: "No PoE records this period", checked: false, disabled: true },
];

export const DeckOptions = () => (
  <div className="grid gap-3">
    {DECK.map((d) => (
      <label key={d.label} className="flex cursor-pointer items-start justify-between gap-3">
        <span className="text-xs">
          {d.label}
          <span className="block text-[11px] text-muted-foreground">{d.hint}</span>
        </span>
        <Switch defaultChecked={d.checked} disabled={d.disabled} className="mt-0.5 shrink-0" />
      </label>
    ))}
  </div>
);

export const States = () => (
  <div className="flex flex-wrap items-center gap-6">
    <div className="flex items-center gap-2">
      <Switch id="sw-off" aria-label="Off" />
      <Label htmlFor="sw-off">Off</Label>
    </div>
    <div className="flex items-center gap-2">
      <Switch id="sw-on" defaultChecked />
      <Label htmlFor="sw-on">On</Label>
    </div>
    <div className="flex items-center gap-2">
      <Switch id="sw-dis" disabled />
      <Label htmlFor="sw-dis">Disabled</Label>
    </div>
    <div className="flex items-center gap-2">
      <Switch id="sw-dis-on" disabled defaultChecked />
      <Label htmlFor="sw-dis-on">Disabled on</Label>
    </div>
  </div>
);
