import { DetailGrid, DetailRow } from "moh-alerts-ui";

export const PoeDeclaration = () => (
  <DetailGrid
    rows={[
      { label: "Traveller", value: "Mukasa Robert" },
      { label: "Nationality", value: "Ugandan" },
      { label: "Point of entry", value: "Mpondwe border post" },
      { label: "Arriving from", value: "Beni, DR Congo" },
      { label: "Destination district", value: "Kasese" },
      { label: "Phone", value: "0772 123 456" },
      {
        label: "Address in Uganda",
        value: "Rukoki village, Kilembe sub-county, Kasese — staying with family for two weeks",
        span: true,
      },
      { label: "Declared", value: "27 Nov 2026, 14:57" },
      { label: "Ref code", value: "POE-MPD-88213" },
    ]}
  />
);

export const ThreeColumns = () => (
  <DetailGrid
    columns={3}
    rows={[
      { label: "Signal", value: "ALT20438" },
      { label: "District", value: "Kasese" },
      { label: "Sub-county", value: "Bwera" },
      { label: "Suspected disease", value: "Cholera" },
      { label: "Cases", value: "3" },
      { label: "Deaths", value: "1" },
      { label: "Triaged by", value: "Sarah Nakato" },
      { label: "Desk verified", value: "28 Nov 2026, 13:10" },
      { label: "Risk level", value: "High" },
    ]}
  />
);

export const MissingValues = () => (
  <DetailGrid
    rows={[
      { label: "Reporter", value: "Okello James (VHT)" },
      { label: "Contact", value: "" },
      { label: "Lab sample collected", value: null },
      { label: "Channel of reporting", value: "eCHIS" },
    ]}
  />
);

export const EidsrEventRows = () => (
  <dl className="grid grid-cols-1 gap-2 text-sm">
    <DetailRow label="Org unit" value="Bwera HC IV · Kasese" />
    <DetailRow label="Event date" value="28 Nov 2026" />
    <DetailRow label="Caller" value="Village health team member" />
    <DetailRow label="Condition" value="Suspected cholera — watery diarrhoea and vomiting" />
    <DetailRow label="Empty field (hidden)" value="" />
    <DetailRow label="Notes" value={"Three adults affected after a funeral.\nOne death reported at home."} />
  </dl>
);
