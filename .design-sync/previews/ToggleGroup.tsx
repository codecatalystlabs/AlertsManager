import { ToggleGroup, ToggleGroupItem } from "moh-alerts-ui";
import { LayoutGrid, List, Map as MapIcon, Rows3 } from "lucide-react";

export const ViewMode = () => (
  <ToggleGroup type="single" defaultValue="table" variant="outline" size="sm" className="justify-start">
    <ToggleGroupItem value="table" aria-label="Table view">
      <Rows3 />
      Table
    </ToggleGroupItem>
    <ToggleGroupItem value="cards" aria-label="Card view">
      <LayoutGrid />
      Cards
    </ToggleGroupItem>
    <ToggleGroupItem value="map" aria-label="Map view">
      <MapIcon />
      Map
    </ToggleGroupItem>
  </ToggleGroup>
);

export const CameInVia = () => (
  <ToggleGroup type="multiple" defaultValue={["6767", "eidsr"]} className="justify-start">
    <ToggleGroupItem value="6767">6767</ToggleGroupItem>
    <ToggleGroupItem value="eidsr">eIDSR</ToggleGroupItem>
    <ToggleGroupItem value="echis">eCHIS</ToggleGroupItem>
    <ToggleGroupItem value="poe">PoE</ToggleGroupItem>
  </ToggleGroup>
);

export const RecentActivityWindow = () => (
  <ToggleGroup type="single" defaultValue="24h" variant="outline" size="sm" className="justify-start">
    <ToggleGroupItem value="12h">12h</ToggleGroupItem>
    <ToggleGroupItem value="24h">24h</ToggleGroupItem>
    <ToggleGroupItem value="48h">48h</ToggleGroupItem>
    <ToggleGroupItem value="7d">7d</ToggleGroupItem>
    <ToggleGroupItem value="30d">30d</ToggleGroupItem>
  </ToggleGroup>
);

export const Sizes = () => (
  <div className="space-y-3">
    {(["sm", "default", "lg"] as const).map((size) => (
      <ToggleGroup key={size} type="single" defaultValue="desk" variant="outline" size={size} className="justify-start">
        <ToggleGroupItem value="desk">Desk</ToggleGroupItem>
        <ToggleGroupItem value="field">Field</ToggleGroupItem>
      </ToggleGroup>
    ))}
  </div>
);

export const WithDisabledItem = () => (
  <ToggleGroup type="single" defaultValue="list" variant="outline" size="sm" className="justify-start">
    <ToggleGroupItem value="list" aria-label="List">
      <List />
      Register
    </ToggleGroupItem>
    <ToggleGroupItem value="map" aria-label="Map" disabled>
      <MapIcon />
      Map (no boundaries loaded)
    </ToggleGroupItem>
  </ToggleGroup>
);
