import { Field, FormSection, Input, Textarea } from "moh-alerts-ui";
import { Calendar, MapPin, User } from "lucide-react";

// The register's edit dialog: icon + title, fields in a responsive grid.
export const WithIcon = () => (
  <FormSection icon={Calendar} title="Basic information">
    <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
      <Field label="Date detected" required>
        <Input defaultValue="28 Nov 2026" />
      </Field>
      <Field label="Time detected" required>
        <Input defaultValue="14:35" />
      </Field>
      <Field label="Source of alert" required>
        <Input defaultValue="Community (VHT)" />
      </Field>
      <Field label="Channel of reporting" optional>
        <Input defaultValue="6767 SMS hotline" />
      </Field>
    </div>
  </FormSection>
);

// Consecutive sections: `divided` draws the rule and top padding.
export const DividedSections = () => (
  <div className="space-y-4">
    <FormSection icon={User} title="Person reporting the signal">
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
        <Field label="Reporter name" required>
          <Input defaultValue="Grace Atuhaire" autoComplete="off" />
        </Field>
        <Field label="Reporter phone" required>
          <Input defaultValue="0701 234567" className="tabular-nums" />
        </Field>
      </div>
    </FormSection>
    <FormSection icon={MapPin} title="Signal location" divided>
      <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-3">
        <Field label="Region" required>
          <Input defaultValue="Rwenzori" />
        </Field>
        <Field label="District" required>
          <Input defaultValue="Kasese" />
        </Field>
        <Field label="Sub-county" optional>
          <Input defaultValue="Bwera" />
        </Field>
      </div>
    </FormSection>
  </div>
);

// The risk-assessment worksheet: no icon, a one-line description under the title.
export const WithDescription = () => (
  <FormSection
    title="Analysis"
    description="Hazard, exposure and context — the three tiers of analysis behind the level."
  >
    <Field
      label="Hazard assessment"
      optional
      hint="What is the hazard, and how sure are we of it? (e.g. suspected cholera, 3 cases, lab pending)"
    >
      <Textarea
        className="min-h-20"
        defaultValue="Suspected cholera: three adults with acute watery diarrhoea in Bwera, one death. Stool samples sent to CPHL."
      />
    </Field>
    <Field label="Exposure assessment" optional hint="Who is exposed, and how?">
      <Textarea className="min-h-20" defaultValue="" placeholder="e.g. households drawing from the same borehole" />
    </Field>
  </FormSection>
);

export const PlainDivided = () => (
  <div className="space-y-4">
    <FormSection title="Risk level">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Likelihood" required>
          <Input defaultValue="Highly likely (70–94%)" />
        </Field>
        <Field label="Impact" required>
          <Input defaultValue="Major" />
        </Field>
      </div>
    </FormSection>
    <FormSection title="Rapid response team" divided>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="RRT lead" optional>
          <Input placeholder="e.g. DHO Kasese" />
        </Field>
        <Field label="RRT lead phone" optional>
          <Input placeholder="e.g. 0772 123 456" className="tabular-nums" />
        </Field>
      </div>
    </FormSection>
  </div>
);
