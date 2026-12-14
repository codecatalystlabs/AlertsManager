import { Field, Textarea } from "moh-alerts-ui";

export const CaseDescription = () => (
  <Field label="Describe the unusual occurrence" required hint="What was seen, when it started, how many are affected.">
    <Textarea
      rows={4}
      defaultValue="Three children in Bwera sub-county with watery diarrhoea and vomiting since Tuesday. One died at home on Thursday. Neighbours report the borehole has been broken for a week."
    />
  </Field>
);

export const Empty = () => (
  <Field
    label="Assessment notes"
    optional
    hint="Kept on the signal's traceability timeline, so a later re-assessment does not erase the original reasoning."
  >
    <Textarea placeholder="e.g. no vaccine stock in district; border sub-county with daily crossings" className="min-h-20" />
  </Field>
);

export const Invalid = () => (
  <Field label="Reason for discarding" required error="Say why this signal is not an event, so the reporter can be given feedback.">
    <Textarea rows={3} defaultValue="" placeholder="e.g. Already reported as ALT20398 and under investigation" />
  </Field>
);

export const Disabled = () => (
  <Field label="Verification note" hint="Locked once the signal has been risk assessed.">
    <Textarea
      rows={3}
      disabled
      defaultValue="Called reporter on 0772 123 456. Confirmed two suspected measles cases at Arua RRH, both under 5, unvaccinated."
    />
  </Field>
);
