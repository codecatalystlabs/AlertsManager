import { AspectRatio } from "moh-alerts-ui";
import { ImageIcon, Map } from "lucide-react";

// A field-verification photo slot held at 16:9 before the image loads.
export const PhotoSlot = () => (
  <figure className="space-y-1.5" style={{ width: 320 }}>
    <AspectRatio ratio={16 / 9} className="overflow-hidden rounded-lg border border-border bg-muted">
      <div className="flex h-full w-full flex-col items-center justify-center gap-1 text-muted-foreground">
        <ImageIcon className="h-6 w-6" aria-hidden />
        <span className="text-xs">bwera-borehole-site-visit.jpg</span>
      </div>
    </AspectRatio>
    <figcaption className="text-xs text-muted-foreground">Field verification, Bwera, Kasese · 29 Nov 2026</figcaption>
  </figure>
);

const RATIOS = [
  { label: "1:1", ratio: 1 },
  { label: "4:3", ratio: 4 / 3 },
  { label: "16:9", ratio: 16 / 9 },
];

export const Ratios = () => (
  <div className="flex items-start gap-3">
    {RATIOS.map((r) => (
      <div key={r.label} className="space-y-1" style={{ width: 140 }}>
        <AspectRatio ratio={r.ratio} className="rounded-md border border-border bg-muted/50">
          <div className="flex h-full w-full items-center justify-center">
            <Map className="h-5 w-5 text-muted-foreground" aria-hidden />
          </div>
        </AspectRatio>
        <p className="text-center text-xs font-medium text-muted-foreground">{r.label}</p>
      </div>
    ))}
  </div>
);
