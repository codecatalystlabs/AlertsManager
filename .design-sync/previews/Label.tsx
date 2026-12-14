import { Checkbox, Input, Label, Switch } from "moh-alerts-ui";
import { Lock } from "lucide-react";

export const WithInput = () => (
  <div className="grid gap-1.5">
    <Label htmlFor="lbl-district">District</Label>
    <Input id="lbl-district" defaultValue="Mbale" />
  </div>
);

export const WithCheckbox = () => (
  <div className="flex items-start gap-2.5">
    <Checkbox id="lbl-confidential" defaultChecked className="mt-0.5" />
    <Label htmlFor="lbl-confidential" className="flex cursor-pointer items-center gap-1.5">
      <Lock className="h-3.5 w-3.5" aria-hidden />
      Mark confidential
    </Label>
  </div>
);

export const WithSwitch = () => (
  <div className="flex items-center justify-between gap-4">
    <Label htmlFor="lbl-active">Show in pickers</Label>
    <Switch id="lbl-active" defaultChecked />
  </div>
);

export const DisabledPeer = () => (
  <div className="flex items-center gap-2.5">
    <Checkbox id="lbl-ems" disabled />
    <Label htmlFor="lbl-ems">EMS Evacuation</Label>
  </div>
);
