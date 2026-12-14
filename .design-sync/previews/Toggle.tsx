import { Toggle } from "moh-alerts-ui";
import { Flame, Lock, MapPin, Volume2 } from "lucide-react";

export const Variants = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Toggle aria-label="Show hotspots">
      <Flame />
      Hotspots
    </Toggle>
    <Toggle defaultPressed aria-label="Show hotspots">
      <Flame />
      Hotspots
    </Toggle>
    <Toggle variant="outline" aria-label="Show facilities">
      <MapPin />
      Facilities
    </Toggle>
    <Toggle variant="outline" defaultPressed aria-label="Show facilities">
      <MapPin />
      Facilities
    </Toggle>
  </div>
);

export const Sizes = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Toggle variant="outline" size="sm" defaultPressed>
      Confidential only
    </Toggle>
    <Toggle variant="outline" defaultPressed>
      Confidential only
    </Toggle>
    <Toggle variant="outline" size="lg" defaultPressed>
      Confidential only
    </Toggle>
  </div>
);

export const IconOnly = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Toggle variant="outline" size="sm" aria-label="Confidential only">
      <Lock />
    </Toggle>
    <Toggle variant="outline" size="sm" defaultPressed aria-label="Notification sound">
      <Volume2 />
    </Toggle>
    <Toggle size="sm" aria-label="Hotspots">
      <Flame />
    </Toggle>
    <Toggle size="sm" defaultPressed aria-label="Facilities">
      <MapPin />
    </Toggle>
  </div>
);

export const Disabled = () => (
  <div className="flex flex-wrap items-center gap-2">
    <Toggle variant="outline" disabled>
      <MapPin />
      Points of Entry
    </Toggle>
    <Toggle variant="outline" defaultPressed disabled>
      <Lock />
      Confidential only
    </Toggle>
  </div>
);
