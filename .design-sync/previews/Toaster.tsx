import { useEffect, useRef } from "react";
import { Button, Toaster, toast } from "moh-alerts-ui";
import { RefreshCw } from "lucide-react";

// `toast` is the app's compat API (hooks/use-toast.ts → react-hot-toast):
// toast({ title, description, variant }) — "destructive" renders the red error
// toast, anything else the green success toast. The <Toaster> outlet is fixed
// top-right, so toasts land in the cell's top-right corner.
function useFireOnce(fire: () => void) {
  const fired = useRef(false);
  useEffect(() => {
    if (fired.current) return;
    fired.current = true;
    fire();
  }, []);
}

const SyncContext = ({ label }: { label: string }) => (
  <div className="p-4">
    <Button variant="outline" size="sm">
      <RefreshCw />
      {label}
    </Button>
  </div>
);

export const AllOutcomes = () => {
  useFireOnce(() => {
    toast({
      title: "Synced 2,140 eCHIS records",
      description: "38 new signals logged into Raw Information.",
      duration: Infinity,
    });
    toast({
      title: "Could not pull data from eIDSR",
      description: "The request timed out. Signals already logged are kept.",
      variant: "destructive",
      duration: Infinity,
    });
  });
  return (
    <>
      <SyncContext label="Sync all sources" />
      <Toaster />
    </>
  );
};

export const Success = () => {
  useFireOnce(() => {
    toast({
      title: "Signal forwarded to Kasese",
      description: "ALT20431 (suspected cholera) is now at triage in the district.",
      duration: Infinity,
    });
  });
  return (
    <>
      <SyncContext label="Forward signal" />
      <Toaster />
    </>
  );
};

export const ErrorToast = () => {
  useFireOnce(() => {
    toast({
      title: "Could not save the verification",
      description: "The server did not answer. Your desk-verification notes are kept.",
      variant: "destructive",
      duration: Infinity,
    });
  });
  return (
    <>
      <SyncContext label="Save verification" />
      <Toaster />
    </>
  );
};

export const TitleOnly = () => {
  useFireOnce(() => {
    toast({ title: "Lab request sent to CPHL", duration: Infinity });
  });
  return (
    <>
      <SyncContext label="Request lab test" />
      <Toaster />
    </>
  );
};
