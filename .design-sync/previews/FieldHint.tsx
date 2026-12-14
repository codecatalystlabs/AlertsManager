import { useEffect, useRef, useState } from "react";
import {
  ChoiceGroup,
  Field,
  FieldGroup,
  FieldHint,
  Input,
  Label,
  RequiredMark,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "moh-alerts-ui";

export const BesideFieldLabel = () => (
  <Field
    label="Date of detection"
    required
    labelAside={
      <FieldHint text="Date the unusual occurrence was detected, not the date you are entering it. Every signal must be reported within 24 hours of detection." />
    }
  >
    <Input type="date" defaultValue="2026-11-28" />
  </Field>
);

/** Hovered: the tooltip carries the EBS guidance for the field. */
export const TooltipOpen = () => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const btn = ref.current?.querySelector("button");
    if (!btn) return;
    const t = setTimeout(() => {
      btn.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }));
    }, 50);
    return () => clearTimeout(t);
  }, []);
  return (
    <div ref={ref} className="pt-24">
      <Field
        label="Channel of reporting"
        required
        labelAside={
          <FieldHint text="How the signal arrived: SMS 6767, toll-free 0800100066, web form, eCHIS, direct call, WhatsApp or email." />
        }
      >
        <Input defaultValue="SMS 6767" />
      </Field>
    </div>
  );
};

export const BesideLegend = () => {
  const [value, setValue] = useState("Male");
  return (
    <FieldGroup legend="Patient sex" optional legendAside={<FieldHint text="Sex of the person affected, if known." />}>
      <ChoiceGroup
        value={value}
        onValueChange={setValue}
        onClear={() => setValue("")}
        options={[
          { value: "Male", label: "Male" },
          { value: "Female", label: "Female" },
        ]}
      />
    </FieldGroup>
  );
};

/** Ported from CaseLocationSelect: a bare Label row + FieldHint above a Radix Select. */
export const LocationSelects = () => (
  <div className="grid grid-cols-2 gap-3">
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label htmlFor="fh-region">
          Region
          <RequiredMark />
        </Label>
        <FieldHint text="Region the district falls under. Determines which Regional PHEOC receives and supports this signal." />
      </div>
      <Select defaultValue="Rwenzori">
        <SelectTrigger id="fh-region">
          <SelectValue placeholder="Select region" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Rwenzori">Rwenzori</SelectItem>
          <SelectItem value="Bugisu">Bugisu</SelectItem>
          <SelectItem value="West Nile">West Nile</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <div className="space-y-1.5">
      <div className="flex items-center gap-1.5">
        <Label htmlFor="fh-district">
          District
          <RequiredMark />
        </Label>
        <FieldHint text="District where the event is happening. The District Surveillance Focal Person triages and verifies signals here." />
      </div>
      <Select defaultValue="Kasese">
        <SelectTrigger id="fh-district">
          <SelectValue placeholder="Select district" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Kasese">Kasese</SelectItem>
          <SelectItem value="Bundibugyo">Bundibugyo</SelectItem>
        </SelectContent>
      </Select>
    </div>
  </div>
);
