import { useEffect } from "react";
import { ConfirmDeleteDialog } from "moh-alerts-ui";

const noop = () => {};

/**
 * ConfirmDeleteDialog doesn't forward onOpenAutoFocus, and Radix AlertDialog
 * focuses Cancel on open (a focus ring in a static capture). Blur it once
 * the portal has mounted.
 */
function useDropAutoFocus() {
  useEffect(() => {
    const t = setTimeout(() => (document.activeElement as HTMLElement | null)?.blur(), 60);
    return () => clearTimeout(t);
  }, []);
}

export const DeleteFacility = () => {
  useDropAutoFocus();
  return (
  <ConfirmDeleteDialog
    open
    onOpenChange={noop}
    title="Delete this facility?"
    description="Bwera General Hospital (FqXk2Lm9aPz) will be removed from the master list. If any alert names it, the API will refuse — retire it instead, which keeps it on those alerts but hides it from the pickers."
    isDeleting={false}
    onConfirm={noop}
  />
  );
};

export const Deleting = () => {
  useDropAutoFocus();
  return (
  <ConfirmDeleteDialog
    open
    onOpenChange={noop}
    title="Delete role District Surveillance Focal Person?"
    description="Nobody holds this role. Deleting it cannot be undone; the access log keeps a record of it."
    isDeleting
    onConfirm={noop}
    confirmingLabel="Deleting…"
  />
  );
};

export const StillInUse = () => {
  useDropAutoFocus();
  return (
  <ConfirmDeleteDialog
    open
    onOpenChange={noop}
    title={`Delete "Radio call-in"?`}
    description="214 signal(s) still record this value. Deleting removes it from every picker and filter — those signals keep the value but stop being grouped under it. Retiring it instead hides it from pickers while keeping it resolvable."
    isDeleting={false}
    onConfirm={noop}
    confirmLabel="Delete anyway"
    withIcon={false}
  />
  );
};
