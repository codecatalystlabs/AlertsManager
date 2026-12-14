import { Field, Input } from "moh-alerts-ui";
import { Search } from "lucide-react";

export const ReporterContact = () => (
  <div className="grid gap-4">
    <Field label="Person reporting the signal" required>
      <Input defaultValue="Akello Grace" autoComplete="off" />
    </Field>
    <Field label="Reporter phone number" required hint="So desk verification can call them back.">
      <Input type="tel" inputMode="tel" placeholder="e.g. 0701 234567" defaultValue="0772 123 456" />
    </Field>
  </div>
);

export const Placeholder = () => (
  <div className="grid gap-4">
    <Field label="Village or facility" optional>
      <Input placeholder="e.g. Bwera HCIV" />
    </Field>
    <Field label="Number affected" optional>
      <Input type="number" inputMode="numeric" placeholder="Estimate is fine" className="sm:max-w-40" />
    </Field>
  </div>
);

export const States = () => (
  <div className="grid gap-4">
    <Field label="Reporter phone number" required error="Enter the reporter's phone number, e.g. 0772 123 456.">
      <Input type="tel" defaultValue="0772 12" />
    </Field>
    <Field label="Signal ID" hint="Assigned when the signal is saved.">
      <Input defaultValue="ALT20431" disabled />
    </Field>
  </div>
);

export const SearchFilter = () => (
  <div className="grid gap-3">
    <div className="relative">
      <Search aria-hidden className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input placeholder="Search name or uid…" aria-label="Search facilities by name or uid" className="h-8 pl-7 text-xs" />
    </div>
    <div className="relative">
      <Search aria-hidden className="pointer-events-none absolute left-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input defaultValue="Kasese" aria-label="Search signals" className="h-8 pl-7 text-xs" />
    </div>
  </div>
);

export const DateAndTime = () => (
  <div className="grid grid-cols-2 gap-3">
    <Field label="Date of detection" required>
      <Input type="date" defaultValue="2026-11-28" />
    </Field>
    <Field label="Time of detection" required>
      <Input type="time" defaultValue="14:35" />
    </Field>
  </div>
);
