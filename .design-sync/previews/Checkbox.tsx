import { Checkbox, FieldGroup, Label } from "moh-alerts-ui";
import { Lock } from "lucide-react";

const RESPONSE = [
  { value: "Sample Collected", hint: "Laboratory samples were taken", checked: true },
  { value: "EMS Evacuation", hint: "The patient was evacuated — say where", checked: false },
  { value: "SDB", hint: "Safe and dignified burial", checked: true },
];

export const ResponseActions = () => (
  <FieldGroup legend="What did the response involve?" optional hint="Tick any that apply.">
    <div className="grid gap-1">
      {RESPONSE.map((r) => (
        <label key={r.value} className="flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5">
          <Checkbox defaultChecked={r.checked} className="mt-0.5" />
          <span className="min-w-0">
            <span className="block text-sm font-medium leading-snug">{r.value}</span>
            <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{r.hint}</span>
          </span>
        </label>
      ))}
    </div>
  </FieldGroup>
);

export const MarkConfidential = () => (
  <div className="space-y-2.5 rounded-lg border border-foreground/15 bg-muted px-3 py-2.5">
    <div className="flex items-start gap-2.5">
      <Checkbox id="cb-confidential" defaultChecked className="mt-0.5" aria-describedby="cb-confidential-hint" />
      <div className="min-w-0 space-y-0.5">
        <Label htmlFor="cb-confidential" className="flex cursor-pointer items-center gap-1.5">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          Mark confidential
        </Label>
        <p id="cb-confidential-hint" className="text-xs text-muted-foreground">
          Only Kasese district accounts will see this signal. National and regional accounts see a locked row that
          still counts in every total.
        </p>
      </div>
    </div>
  </div>
);

export const States = () => (
  <div className="grid gap-2.5">
    <div className="flex items-center gap-2.5">
      <Checkbox id="cb-s1" />
      <Label htmlFor="cb-s1">Unchecked</Label>
    </div>
    <div className="flex items-center gap-2.5">
      <Checkbox id="cb-s2" defaultChecked />
      <Label htmlFor="cb-s2">Checked</Label>
    </div>
    <div className="flex items-center gap-2.5">
      <Checkbox id="cb-s3" disabled />
      <Label htmlFor="cb-s3">Disabled</Label>
    </div>
    <div className="flex items-center gap-2.5">
      <Checkbox id="cb-s4" disabled defaultChecked />
      <Label htmlFor="cb-s4">Disabled, checked</Label>
    </div>
  </div>
);
