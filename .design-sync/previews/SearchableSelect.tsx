import { Field, SearchableSelect } from "moh-alerts-ui";
import { useEffect, useRef, useState } from "react";

const DISTRICTS = [
  { value: "Arua", label: "Arua" },
  { value: "Gulu", label: "Gulu" },
  { value: "Kampala", label: "Kampala" },
  { value: "Kasese", label: "Kasese" },
  { value: "Mbale", label: "Mbale" },
  { value: "Wakiso", label: "Wakiso" },
];

// SearchableSelect keeps its open state internally (no `open` prop), so the
// face opens the real popover by clicking its trigger once after mount.
function useOpenOnMount() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const trigger = ref.current?.querySelector<HTMLElement>('[role="combobox"]');
    trigger?.click();
  }, []);
  return ref;
}

// Card face: the confidential-districts picker open on Kasese.
export const OpenDistrictPicker = () => {
  const [district, setDistrict] = useState("Kasese");
  const ref = useOpenOnMount();
  return (
    <div ref={ref} style={{ width: 352, minHeight: 380, padding: 16 }}>
      <Field label="District" required hint="Only people named on the list will see its signals.">
        {(control) => (
          <SearchableSelect
            {...control}
            options={DISTRICTS}
            value={district}
            onChange={setDistrict}
            placeholder="Choose a district"
            searchPlaceholder="Find a district"
            emptyText="No district matches."
          />
        )}
      </Field>
    </div>
  );
};

export const Empty = () => (
  <div style={{ width: 320 }}>
    <Field label="District" required>
      {(control) => (
        <SearchableSelect
          {...control}
          options={DISTRICTS}
          value=""
          onChange={() => {}}
          placeholder="Choose a district"
          searchPlaceholder="Find a district"
        />
      )}
    </Field>
  </div>
);

export const WithValue = () => (
  <div style={{ width: 320 }}>
    <Field label="Forward to district" required hint="The district focal person receives it at triage.">
      {(control) => (
        <SearchableSelect
          {...control}
          options={DISTRICTS}
          value="Mbale"
          onChange={() => {}}
          placeholder="Choose a district"
        />
      )}
    </Field>
  </div>
);

export const InvalidAndLoading = () => (
  <div className="grid grid-cols-2 gap-4" style={{ width: 600 }}>
    <Field label="District" required error="Choose the district to mark confidential.">
      {(control) => (
        <SearchableSelect
          {...control}
          options={DISTRICTS}
          value=""
          onChange={() => {}}
          placeholder="Choose a district"
        />
      )}
    </Field>
    <Field label="District" required>
      {(control) => (
        <SearchableSelect
          {...control}
          options={[]}
          value=""
          onChange={() => {}}
          placeholder="Loading districts…"
          disabled
        />
      )}
    </Field>
  </div>
);
