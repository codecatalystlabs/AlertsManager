import { useState } from "react";
import { ChoiceGroup, FieldGroup } from "moh-alerts-ui";
import { CheckCircle, MapPin, XCircle } from "lucide-react";

export const VerificationAnswer = () => {
  const [value, setValue] = useState("confirm");
  return (
    <FieldGroup
      required
      legend="Is this a true signal?"
      hint="Answer from what the reporter and the facility told you."
    >
      <ChoiceGroup
        aria-required
        layout="stack"
        value={value}
        onValueChange={setValue}
        options={[
          {
            value: "confirm",
            label: "Yes — it is a true signal",
            description: "A real or probable public-health event. It becomes an event and goes for risk assessment.",
            icon: CheckCircle,
            tone: "success",
          },
          {
            value: "discard",
            label: "No — it is not",
            description: "Checked and found not to be an event. Closed, with a reason, and the reporter is owed feedback.",
            icon: XCircle,
            tone: "danger",
          },
          {
            value: "escalate",
            label: "I cannot tell from here",
            description: "The desk cannot settle it. Send a field team; the question stays open until they answer.",
            icon: MapPin,
            tone: "warning",
          },
        ]}
      />
    </FieldGroup>
  );
};

export const RowWithClear = () => {
  const [sex, setSex] = useState("Female");
  return (
    <ChoiceGroup
      aria-label="Patient sex"
      value={sex}
      onValueChange={setSex}
      onClear={() => setSex("")}
      options={[
        { value: "Male", label: "Male" },
        { value: "Female", label: "Female" },
      ]}
    />
  );
};

export const GridLayout = () => {
  const [source, setSource] = useState("Health facility");
  return (
    <ChoiceGroup
      aria-label="Source of the signal"
      layout="grid"
      value={source}
      onValueChange={setSource}
      options={[
        { value: "Community", label: "Community" },
        { value: "Health facility", label: "Health facility" },
        { value: "Animal or wildlife", label: "Animal or wildlife" },
        { value: "Environment", label: "Environment" },
        { value: "Media", label: "Media" },
        { value: "Point of entry", label: "Point of entry" },
      ]}
    />
  );
};

export const Unanswered = () => {
  const [value, setValue] = useState("");
  return (
    <ChoiceGroup
      aria-label="Patient status"
      value={value}
      onValueChange={setValue}
      options={[
        { value: "Alive", label: "Alive" },
        { value: "Dead", label: "Dead" },
        { value: "Unknown", label: "Unknown" },
      ]}
    />
  );
};

export const Invalid = () => {
  const [value, setValue] = useState("");
  return (
    <FieldGroup legend="Reported before?" required error="Answer the first triage question before forwarding.">
      <ChoiceGroup
        aria-invalid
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

export const Disabled = () => {
  const [value, setValue] = useState("Monitor");
  return (
    <div className="grid gap-3">
      <ChoiceGroup
        aria-label="Action taken"
        disabled
        value={value}
        onValueChange={setValue}
        options={[
          { value: "Respond", label: "Respond" },
          { value: "Monitor", label: "Monitor" },
          { value: "No Investigation", label: "No Investigation" },
        ]}
      />
      <ChoiceGroup
        aria-label="Escalation"
        value="desk"
        onValueChange={() => {}}
        options={[
          { value: "desk", label: "Desk verification" },
          { value: "field", label: "Field verification", disabled: true },
        ]}
      />
    </div>
  );
};
