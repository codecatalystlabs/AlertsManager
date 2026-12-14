import {
  Field,
  FieldHint,
  Input,
  RequiredLegend,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "moh-alerts-ui";

export const ReporterDetails = () => (
  <div className="grid gap-4">
    <RequiredLegend />
    <Field
      label="Person reporting the signal"
      required
      labelAside={
        <FieldHint text="Name of the person reporting the signal — the caller, not the call taker. Desk verification begins by contacting them." />
      }
    >
      <Input defaultValue="Wanyama Peter" autoComplete="off" />
    </Field>
    <Field
      label="Reporter phone number"
      required
      hint="So verification can call them back and feedback can be returned to them."
      labelAside={<FieldHint text="Phone number of the person reporting." />}
    >
      <Input type="tel" defaultValue="0772 123 456" />
    </Field>
  </div>
);

export const RequiredOptional = () => (
  <div className="grid gap-4">
    <Field label="Village or facility" required>
      <Input defaultValue="Nyahuka HCIV" />
    </Field>
    <Field label="Parish" optional hint="Helps the rapid response team find the place during field verification.">
      <Input placeholder="e.g. Bundibugyo Town" />
    </Field>
  </div>
);

export const WithError = () => (
  <div className="grid gap-4">
    <Field label="Reporter phone number" required error="Enter the reporter's phone number, e.g. 0772 123 456." hint="10 digits, starting 07.">
      <Input type="tel" defaultValue="772" />
    </Field>
    <Field label="Describe the unusual occurrence" required error="Describe what was seen and when it started.">
      <Textarea rows={2} placeholder="e.g. Sudden deaths of cattle near the Kazinga channel since Monday" />
    </Field>
  </div>
);

export const CompositeControl = () => (
  <Field label="District" required hint="Where the event is happening, not where it was reported.">
    {(control) => (
      <Select defaultValue="Kasese">
        <SelectTrigger {...control}>
          <SelectValue placeholder="Choose a district" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="Kasese">Kasese</SelectItem>
          <SelectItem value="Mbale">Mbale</SelectItem>
          <SelectItem value="Arua">Arua</SelectItem>
          <SelectItem value="Gulu">Gulu</SelectItem>
        </SelectContent>
      </Select>
    )}
  </Field>
);
