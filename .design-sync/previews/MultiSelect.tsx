import { Label, MultiSelect } from "moh-alerts-ui";
import { useEffect, useRef, useState } from "react";

const REGIONS = [
  { value: "Acholi", label: "Acholi" },
  { value: "Lango", label: "Lango" },
  { value: "Elgon", label: "Elgon" },
  { value: "Kampala", label: "Kampala" },
  { value: "Rwenzori", label: "Rwenzori" },
  { value: "West Nile", label: "West Nile" },
];

const DISTRICTS = [
  { value: "Arua", label: "Arua" },
  { value: "Gulu", label: "Gulu" },
  { value: "Kampala", label: "Kampala" },
  { value: "Kasese", label: "Kasese" },
  { value: "Mbale", label: "Mbale" },
  { value: "Wakiso", label: "Wakiso" },
];

const OUTCOMES = [
  { value: "Confirmed", label: "Confirmed" },
  { value: "Field Case Verification", label: "Field Case Verification" },
  { value: "Sample Collected", label: "Sample Collected" },
  { value: "Validated for EMS Evacuation", label: "Validated for EMS Evacuation" },
  { value: "Discarded", label: "Discarded" },
];

// MultiSelect keeps its open state internally (no `open` prop), so the face
// opens the real popover by clicking its trigger once after mount.
function useOpenOnMount() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const trigger = ref.current?.querySelector<HTMLElement>('[role="combobox"]');
    trigger?.click();
  }, []);
  return ref;
}

function FilterField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label className="text-[11px]">{label}</Label>
      {children}
    </div>
  );
}

// Card face: the region filter open, two regions ticked, with "Clear selection".
export const OpenRegionFilter = () => {
  const [selected, setSelected] = useState<string[]>(["Elgon", "Rwenzori"]);
  const ref = useOpenOnMount();
  return (
    <div ref={ref} className="flex justify-end" style={{ width: 352, minHeight: 400, padding: 16 }}>
      <FilterField label="Regions">
        <MultiSelect
          options={REGIONS}
          selected={selected}
          onChange={setSelected}
          allLabel="All regions"
          searchPlaceholder="Search regions…"
          ariaLabel="Regions"
          className="w-[170px]"
        />
      </FilterField>
    </div>
  );
};

// Trigger text sweep: nothing picked ("all"), one picked (its label), several (count).
export const SelectionStates = () => (
  <div className="flex flex-wrap items-end gap-3">
    <FilterField label="Districts">
      <MultiSelect
        options={DISTRICTS}
        selected={[]}
        onChange={() => {}}
        allLabel="All districts"
        ariaLabel="Districts"
        className="w-[170px]"
      />
    </FilterField>
    <FilterField label="Districts">
      <MultiSelect
        options={DISTRICTS}
        selected={["Kasese"]}
        onChange={() => {}}
        allLabel="All districts"
        ariaLabel="Districts"
        className="w-[170px]"
      />
    </FilterField>
    <FilterField label="Districts">
      <MultiSelect
        options={DISTRICTS}
        selected={["Arua", "Gulu", "Mbale"]}
        onChange={() => {}}
        allLabel="All districts"
        ariaLabel="Districts"
        className="w-[170px]"
      />
    </FilterField>
  </div>
);

export const MapFilterBar = () => (
  <div className="flex flex-wrap items-center gap-2">
    <MultiSelect
      options={[
        { value: "cholera", label: "Cholera" },
        { value: "measles", label: "Measles" },
        { value: "anthrax", label: "Anthrax" },
      ]}
      selected={["cholera", "anthrax"]}
      onChange={() => {}}
      allLabel="All response types"
      ariaLabel="Filter by response type"
      className="w-[170px]"
    />
    <MultiSelect
      options={OUTCOMES}
      selected={["Confirmed"]}
      onChange={() => {}}
      allLabel="All outcomes"
      ariaLabel="Filter by verification outcome"
      className="w-[150px]"
    />
  </div>
);

export const Disabled = () => (
  <FilterField label="Regions">
    <MultiSelect
      options={REGIONS}
      selected={[]}
      onChange={() => {}}
      allLabel="All regions"
      ariaLabel="Regions"
      disabled
      className="w-[170px]"
    />
  </FilterField>
);
