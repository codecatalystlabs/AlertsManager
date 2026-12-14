import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  buttonVariants,
} from "moh-alerts-ui";

const noAutoFocus = (e: Event) => e.preventDefault();

export const DiscardSignal = () => (
  <AlertDialog open>
    <AlertDialogContent className="max-w-md" onOpenAutoFocus={noAutoFocus}>
      <AlertDialogHeader>
        <AlertDialogTitle>Discard this signal at triage?</AlertDialogTitle>
        <AlertDialogDescription>
          ALT-20431 (suspected cholera, Kasese) moves to Discarded Events with the reason
          “Duplicate of an earlier 6767 report”. It can be restored from the archive.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep signal</AlertDialogCancel>
        <AlertDialogAction className={buttonVariants({ variant: "destructive" })}>Discard signal</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export const ForwardAgain = () => (
  <AlertDialog open>
    <AlertDialogContent className="max-w-md" onOpenAutoFocus={noAutoFocus}>
      <AlertDialogHeader>
        <AlertDialogTitle>Forward this eCHIS report again?</AlertDialogTitle>
        <AlertDialogDescription>
          It was already forwarded to Mbale on 12 Nov. Forwarding again adds a second row to the
          district’s Raw Information register, which triage can discard as a duplicate.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <AlertDialogAction>Forward again</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);

export const UnsavedRiskAssessment = () => (
  <AlertDialog open>
    <AlertDialogContent className="max-w-md" onOpenAutoFocus={noAutoFocus}>
      <AlertDialogHeader>
        <AlertDialogTitle>Leave without saving?</AlertDialogTitle>
        <AlertDialogDescription>
          Your risk assessment for ALT-20388 (suspected anthrax, Arua) has three answered questions
          that are not saved yet.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Keep editing</AlertDialogCancel>
        <AlertDialogAction className={buttonVariants({ variant: "outline", className: "text-destructive hover:text-destructive" })}>
          Discard changes
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
);
