import {
  Field,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "moh-alerts-ui";

const noop = () => {};

// Card face: the district picker open, grouped by region (Label + Separator).
export const OpenGroupedByRegion = () => (
  <div style={{ width: 352, minHeight: 420, padding: 16 }}>
    <Field label="District" required>
      {(control) => (
        <Select open onOpenChange={noop} defaultValue="kasese">
          <SelectTrigger {...control}>
            <SelectValue placeholder="Choose a district" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>Rwenzori</SelectLabel>
              <SelectItem value="kasese">Kasese</SelectItem>
              <SelectItem value="kabarole">Kabarole</SelectItem>
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>Elgon</SelectLabel>
              <SelectItem value="mbale">Mbale</SelectItem>
              <SelectItem value="bududa">Bududa</SelectItem>
            </SelectGroup>
            <SelectSeparator />
            <SelectGroup>
              <SelectLabel>West Nile</SelectLabel>
              <SelectItem value="arua">Arua</SelectItem>
              <SelectItem value="koboko" disabled>
                Koboko (confidential)
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      )}
    </Field>
  </div>
);

export const WithValue = () => (
  <div style={{ width: 320 }}>
    <Field label="Likelihood" required hint="How likely the event is to spread beyond the affected village.">
      {(control) => (
        <Select defaultValue="highly-likely">
          <SelectTrigger {...control}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="almost-certain">Almost certain (≥95%)</SelectItem>
            <SelectItem value="highly-likely">Highly likely (70–94%)</SelectItem>
            <SelectItem value="likely">Likely (30–69%)</SelectItem>
            <SelectItem value="unlikely">Unlikely (5–29%)</SelectItem>
            <SelectItem value="very-unlikely">Very unlikely (&lt;5%)</SelectItem>
          </SelectContent>
        </Select>
      )}
    </Field>
  </div>
);

export const Placeholder = () => (
  <div style={{ width: 320 }}>
    <Field label="Impact" required>
      {(control) => (
        <Select>
          <SelectTrigger {...control}>
            <SelectValue placeholder="Select impact" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="severe">Severe</SelectItem>
            <SelectItem value="major">Major</SelectItem>
            <SelectItem value="moderate">Moderate</SelectItem>
          </SelectContent>
        </Select>
      )}
    </Field>
  </div>
);

// The compact h-8 / text-xs triggers used across report and list filter bars.
export const CompactFilterBar = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Select defaultValue="6767">
      <SelectTrigger className="h-8 w-[150px] text-xs" aria-label="Came in via">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">Any origin</SelectItem>
        <SelectItem value="6767">6767 SMS</SelectItem>
        <SelectItem value="echis">eCHIS</SelectItem>
        <SelectItem value="poe">PoE</SelectItem>
      </SelectContent>
    </Select>
    <Select>
      <SelectTrigger className="h-8 w-[170px] text-xs" aria-label="Division">
        <SelectValue placeholder="All divisions" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="nakawa">Nakawa</SelectItem>
        <SelectItem value="kawempe">Kawempe</SelectItem>
      </SelectContent>
    </Select>
    <Select defaultValue="signals">
      <SelectTrigger className="h-8 w-[150px] text-xs" aria-label="Sort districts by">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="signals">Most signals</SelectItem>
        <SelectItem value="alerts">Most alerts issued</SelectItem>
      </SelectContent>
    </Select>
  </div>
);

export const InvalidAndDisabled = () => (
  <div className="grid grid-cols-2 gap-4" style={{ width: 560 }}>
    <Field label="Likelihood" required error="Choose a likelihood to save the assessment.">
      {(control) => (
        <Select>
          <SelectTrigger {...control}>
            <SelectValue placeholder="Select likelihood" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="likely">Likely (30–69%)</SelectItem>
          </SelectContent>
        </Select>
      )}
    </Field>
    <Field label="Division" hint="Choose one district first.">
      {(control) => (
        <Select disabled>
          <SelectTrigger {...control}>
            <SelectValue placeholder="All divisions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="nakawa">Nakawa</SelectItem>
          </SelectContent>
        </Select>
      )}
    </Field>
  </div>
);
