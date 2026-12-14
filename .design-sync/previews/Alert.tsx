import { Alert, AlertDescription, AlertTitle } from "moh-alerts-ui";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, RadioTower, XCircle } from "lucide-react";

export const Default = () => (
  <Alert>
    <RadioTower className="h-4 w-4" aria-hidden />
    <AlertTitle>eCHIS sync finished</AlertTitle>
    <AlertDescription>
      Synced 2,140 eCHIS records. 38 new signals were logged into Raw Information for triage.
    </AlertDescription>
  </Alert>
);

export const Destructive = () => (
  <Alert variant="destructive">
    <AlertCircle className="h-4 w-4" aria-hidden />
    <AlertTitle>Could not pull data from eIDSR</AlertTitle>
    <AlertDescription>
      The request timed out after 60 seconds. Run the sync again — signals already logged are kept.
    </AlertDescription>
  </Alert>
);

export const StatusSurfaces = () => (
  <div className="space-y-3">
    <Alert role="status" className="surface-success">
      <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
      <AlertDescription className="font-medium text-foreground">
        Signal ALT20431 saved. It is now waiting at triage in Kasese.
      </AlertDescription>
    </Alert>
    <Alert className="surface-warning">
      <AlertTriangle className="h-4 w-4 text-warning" aria-hidden />
      <AlertDescription className="text-warning">
        Already forwarded to Mbale. A signal has one row in the Signal Register: to move it, change the
        district on that row instead.
      </AlertDescription>
    </Alert>
    <Alert role="alert" variant="destructive" className="surface-danger">
      <XCircle className="h-4 w-4 text-destructive" aria-hidden />
      <AlertDescription className="font-medium text-destructive">
        Choose the EBS signal before forwarding — triage must name the Annex I/II signal.
      </AlertDescription>
    </Alert>
    <Alert className="surface-info">
      <Info className="h-4 w-4" aria-hidden />
      <AlertDescription>
        No laboratory system is connected yet. Lab requests are recorded and wait on the Failed tab until
        an administrator connects one.
      </AlertDescription>
    </Alert>
  </div>
);

export const EmergencyNotice = () => (
  <Alert className="py-2 surface-danger">
    <AlertTriangle className="h-4 w-4 text-destructive" aria-hidden />
    <AlertDescription className="text-xs text-foreground">
      <strong>Medical emergency?</strong> Call <strong>0800-100-066</strong> (toll-free), SMS{" "}
      <strong>6767</strong> or <strong>912</strong>, or go to the nearest health facility. This form is for
      reporting suspected disease outbreaks and public health concerns.
    </AlertDescription>
  </Alert>
);
