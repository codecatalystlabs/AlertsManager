import { useState } from "react";
import { FieldGroup, Label, RadioGroup, RadioGroupItem } from "moh-alerts-ui";

const STANCES = [
  { value: "Respond", hint: "A response was mounted for this event" },
  { value: "Monitor", hint: "Kept under enhanced surveillance, no response yet" },
  { value: "No Investigation", hint: "Assessed and no investigation was warranted" },
];

export const ActionTaken = () => {
  const [stance, setStance] = useState("Monitor");
  return (
    <FieldGroup
      legend="What action have you taken?"
      optional
      hint="Leave blank if nothing has been done yet; that is a real state, and guessing one would be worse."
    >
      <RadioGroup value={stance} onValueChange={setStance} aria-label="What action have you taken?" className="grid gap-1">
        {STANCES.map((s) => (
          <label key={s.value} className="flex cursor-pointer items-start gap-2.5 rounded-md px-2 py-1.5">
            <RadioGroupItem value={s.value} className="mt-0.5" />
            <span className="min-w-0">
              <span className="block text-sm font-medium leading-snug">{s.value}</span>
              <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{s.hint}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
    </FieldGroup>
  );
};

export const WhoCanSee = () => {
  const [v, setV] = useState("everyone");
  const card = (on: boolean) =>
    `flex cursor-pointer items-start gap-2.5 rounded-md border px-2.5 py-2 ${
      on ? "border-foreground/30 bg-background" : "border-transparent"
    }`;
  return (
    <div className="rounded-lg border border-foreground/15 bg-muted p-3">
      <RadioGroup value={v} onValueChange={setV} className="gap-1.5" aria-label="Who can see this signal">
        <label htmlFor="rg-everyone" className={card(v === "everyone")}>
          <RadioGroupItem id="rg-everyone" value="everyone" className="mt-0.5" />
          <span className="min-w-0 space-y-0.5">
            <span className="block text-sm font-medium">All Mbale district accounts with confidential access</span>
            <span className="block text-xs text-muted-foreground">Accounts added to the district later can open it too.</span>
          </span>
        </label>
        <label htmlFor="rg-people" className={card(v === "people")}>
          <RadioGroupItem id="rg-people" value="people" className="mt-0.5" />
          <span className="min-w-0 space-y-0.5">
            <span className="block text-sm font-medium">Only these people</span>
            <span className="block text-xs text-muted-foreground">
              Everyone else in the district sees a locked row, like national accounts do.
            </span>
          </span>
        </label>
      </RadioGroup>
    </div>
  );
};

const DESK = ["Field Case Verification", "Discarded", "Validated for EMS Evacuation", "Sample Collected"];

export const SimpleList = () => {
  const [v, setV] = useState("Field Case Verification");
  return (
    <div className="grid gap-1.5">
      <Label className="mb-1">Desk verification</Label>
      <RadioGroup value={v} onValueChange={setV} className="grid gap-2">
        {DESK.map((opt) => (
          <div key={opt} className="flex items-center space-x-2">
            <RadioGroupItem value={opt} id={`rg-desk-${opt}`} />
            <Label htmlFor={`rg-desk-${opt}`} className="font-normal">
              {opt}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </div>
  );
};

export const States = () => (
  <div className="grid gap-4">
    <RadioGroup defaultValue="on" className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Enabled">
      <div className="flex items-center gap-2">
        <RadioGroupItem value="off" id="rg-s-off" />
        <Label htmlFor="rg-s-off" className="font-normal">Unselected</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem value="on" id="rg-s-on" />
        <Label htmlFor="rg-s-on" className="font-normal">Selected</Label>
      </div>
    </RadioGroup>
    <RadioGroup defaultValue="on" disabled className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Disabled">
      <div className="flex items-center gap-2">
        <RadioGroupItem value="off" id="rg-d-off" />
        <Label htmlFor="rg-d-off" className="font-normal text-muted-foreground">Disabled</Label>
      </div>
      <div className="flex items-center gap-2">
        <RadioGroupItem value="on" id="rg-d-on" />
        <Label htmlFor="rg-d-on" className="font-normal text-muted-foreground">Disabled, selected</Label>
      </div>
    </RadioGroup>
    <div aria-invalid="true">
      <RadioGroup className="flex flex-wrap gap-x-4 gap-y-2" aria-label="Invalid">
        <div className="flex items-center gap-2">
          <RadioGroupItem value="yes" id="rg-i-yes" />
          <Label htmlFor="rg-i-yes" className="font-normal">Invalid — Yes</Label>
        </div>
        <div className="flex items-center gap-2">
          <RadioGroupItem value="no" id="rg-i-no" />
          <Label htmlFor="rg-i-no" className="font-normal">No</Label>
        </div>
      </RadioGroup>
    </div>
  </div>
);
