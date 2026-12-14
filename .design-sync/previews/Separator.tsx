import { Separator } from "moh-alerts-ui";
import { CircleUser, MapPin } from "lucide-react";

// The signal details dialog: sections split by a horizontal rule.
export const BetweenSections = () => (
  <div className="space-y-3" style={{ width: 380 }}>
    <section className="space-y-1.5">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
        <CircleUser className="h-4 w-4 text-primary" aria-hidden />
        Reporter information
      </h3>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-muted-foreground">Name</dt>
          <dd className="font-medium">Grace Atuhaire</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Phone</dt>
          <dd className="font-medium tabular-nums">0701 234567</dd>
        </div>
      </dl>
    </section>
    <Separator />
    <section className="space-y-1.5">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
        <MapPin className="h-4 w-4 text-primary" aria-hidden />
        Location information
      </h3>
      <dl className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <dt className="text-muted-foreground">District</dt>
          <dd className="font-medium">Kasese</dd>
        </div>
        <div>
          <dt className="text-muted-foreground">Sub-county</dt>
          <dd className="font-medium">Bwera</dd>
        </div>
      </dl>
    </section>
  </div>
);

// Vertical: dividing inline metadata in a row.
export const Vertical = () => (
  <div className="flex h-5 items-center gap-3 text-xs text-muted-foreground">
    <span className="font-medium text-foreground">ALT20431</span>
    <Separator orientation="vertical" />
    <span>Suspected measles</span>
    <Separator orientation="vertical" />
    <span>Arua · West Nile</span>
    <Separator orientation="vertical" />
    <span>6767 SMS</span>
  </div>
);

// The EVD case definition: a rule before the alternative criteria.
export const InCaseDefinition = () => (
  <div className="text-sm" style={{ width: 380 }}>
    <p className="text-foreground">Sudden onset of high fever and contact with a suspected, probable or confirmed EVD case.</p>
    <Separator className="my-4" />
    <h4 className="mb-2 font-semibold text-foreground">OR any of the following:</h4>
    <p className="text-muted-foreground">Any person with sudden onset of high fever and at least three of: headache, vomiting, loss of appetite, diarrhoea.</p>
  </div>
);
