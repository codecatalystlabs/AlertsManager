import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "moh-alerts-ui";

function FilterRow({ label, op, value, placeholder }: { label: string; op: string; value?: string; placeholder?: string }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs text-muted-foreground">{label}</Label>
      <div className="flex gap-1.5">
        <Select defaultValue={op}>
          <SelectTrigger className="h-8 w-[110px] shrink-0 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ilike.">Contains</SelectItem>
            <SelectItem value="eq.">Equals</SelectItem>
            <SelectItem value="gte.">≥</SelectItem>
            <SelectItem value="lte.">≤</SelectItem>
          </SelectContent>
        </Select>
        <Input className="h-8 flex-1 text-xs" defaultValue={value} placeholder={placeholder} />
      </div>
    </div>
  );
}

// The PoE live-filter sheet: its real field groups, all open (type="multiple").
export const FilterGroups = () => (
  <Accordion type="multiple" defaultValue={["Traveller", "Travel"]} style={{ maxWidth: 420 }}>
    <AccordionItem value="Traveller">
      <AccordionTrigger className="py-2 text-sm">Traveller</AccordionTrigger>
      <AccordionContent>
        <div className="grid gap-3 pt-1">
          <FilterRow label="Nationality" op="ilike." value="Congolese" />
          <FilterRow label="Phone (Uganda)" op="eq." placeholder="e.g. 0772 123 456" />
        </div>
      </AccordionContent>
    </AccordionItem>
    <AccordionItem value="Travel">
      <AccordionTrigger className="py-2 text-sm">Travel</AccordionTrigger>
      <AccordionContent>
        <div className="grid gap-3 pt-1">
          <FilterRow label="Port of entry" op="ilike." value="Mpondwe" />
          <FilterRow label="Duration (days)" op="gte." value="21" />
        </div>
      </AccordionContent>
    </AccordionItem>
    <AccordionItem value="Health">
      <AccordionTrigger className="py-2 text-sm">Health</AccordionTrigger>
      <AccordionContent>
        <div className="grid gap-3 pt-1">
          <FilterRow label="Symptom count" op="gte." placeholder="e.g. 1" />
        </div>
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);

// Default trigger size, one item open at a time (type="single" collapsible).
export const SingleOpen = () => (
  <Accordion type="single" collapsible defaultValue="triage" style={{ maxWidth: 560 }}>
    <AccordionItem value="signal">
      <AccordionTrigger>What counts as a signal?</AccordionTrigger>
      <AccordionContent>
        Any report of an unusual health event — a cluster of illness, sudden deaths of people or animals — that may
        point to a public-health threat.
      </AccordionContent>
    </AccordionItem>
    <AccordionItem value="triage">
      <AccordionTrigger>How quickly must a signal be triaged?</AccordionTrigger>
      <AccordionContent>
        Within 24 hours of being logged. Triage names the Annex I/II signal it matches before it can be forwarded for
        verification.
      </AccordionContent>
    </AccordionItem>
    <AccordionItem value="verify">
      <AccordionTrigger>Who verifies it?</AccordionTrigger>
      <AccordionContent>
        The district surveillance focal person: first at the desk, then in the field if the desk check cannot confirm
        it.
      </AccordionContent>
    </AccordionItem>
  </Accordion>
);

export const AllClosed = () => (
  <Accordion type="single" collapsible style={{ maxWidth: 560 }}>
    <AccordionItem value="cholera">
      <AccordionTrigger>Cholera — suspected case definition</AccordionTrigger>
      <AccordionContent>Acute watery diarrhoea with or without vomiting in a person aged 2 years or more.</AccordionContent>
    </AccordionItem>
    <AccordionItem value="measles">
      <AccordionTrigger>Measles — suspected case definition</AccordionTrigger>
      <AccordionContent>Fever and maculopapular rash with cough, coryza or conjunctivitis.</AccordionContent>
    </AccordionItem>
    <AccordionItem value="anthrax">
      <AccordionTrigger>Anthrax — suspected case definition</AccordionTrigger>
      <AccordionContent>A painless skin lesion turning into a black eschar, after contact with sick or dead animals.</AccordionContent>
    </AccordionItem>
  </Accordion>
);
