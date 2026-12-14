import { useState } from "react";
import { Checkbox, ChoiceGroup, FieldGroup, FieldHint } from "moh-alerts-ui";

export const ReportedBefore = () => {
  const [value, setValue] = useState("no");
  return (
    <FieldGroup
      legend="Reported before?"
      optional
      legendAside={
        <FieldHint text="First triage question: if this was reported before and is already under investigation, it is discarded — but the discard is still recorded." />
      }
    >
      <ChoiceGroup
        name="fg-reported-before"
        value={value}
        onValueChange={setValue}
        onClear={() => setValue("")}
        options={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
      />
    </FieldGroup>
  );
};

export const WithHint = () => {
  const [value, setValue] = useState("");
  return (
    <FieldGroup
      legend="Was the death due to trauma?"
      optional
      hint="Trauma means a physical injury. Leave unanswered if you do not know."
    >
      <ChoiceGroup
        name="fg-trauma"
        value={value}
        onValueChange={setValue}
        options={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
      />
    </FieldGroup>
  );
};

export const RequiredWithError = () => {
  const [value, setValue] = useState("");
  return (
    <FieldGroup legend="Patient status" required error="Choose the patient's status at the time of reporting.">
      <ChoiceGroup
        name="fg-status"
        aria-invalid
        value={value}
        onValueChange={setValue}
        options={[
          { value: "Alive", label: "Alive" },
          { value: "Dead", label: "Dead" },
          { value: "Unknown", label: "Unknown" },
        ]}
      />
    </FieldGroup>
  );
};

const RESPONSE = ["Sample Collected", "EMS Evacuation", "SDB"];

export const CheckboxSet = () => (
  <FieldGroup legend="What did the response involve?" optional hint="Tick any that apply.">
    <div className="grid gap-1">
      {RESPONSE.map((r, i) => (
        <label key={r} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5">
          <Checkbox defaultChecked={i !== 1} />
          <span className="text-sm font-medium leading-snug">{r}</span>
        </label>
      ))}
    </div>
  </FieldGroup>
);
