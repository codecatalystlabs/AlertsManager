import {
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastProvider,
  ToastTitle,
  ToastViewport,
} from "moh-alerts-ui";

// The viewport is position:fixed in the app (bottom-right). In a preview card
// it is pinned in-flow with `relative` so the toast renders inside the cell.
const inCard = "relative ml-auto";

export const Default = () => (
  <ToastProvider duration={Infinity}>
    <Toast open>
      <div className="grid gap-1">
        <ToastTitle>Signal forwarded to Kasese</ToastTitle>
        <ToastDescription>ALT20431 (suspected cholera) is now at triage in the district register.</ToastDescription>
      </div>
      <ToastAction altText="View signal ALT20431 in the Signal Register">View</ToastAction>
      <ToastClose />
    </Toast>
    <ToastViewport className={inCard} />
  </ToastProvider>
);

export const Destructive = () => (
  <ToastProvider duration={Infinity}>
    <Toast open variant="destructive">
      <div className="grid gap-1">
        <ToastTitle>Could not save the verification</ToastTitle>
        <ToastDescription>The server did not answer. Your desk-verification notes are kept.</ToastDescription>
      </div>
      <ToastAction altText="Retry saving the verification">Try again</ToastAction>
      <ToastClose />
    </Toast>
    <ToastViewport className={inCard} />
  </ToastProvider>
);

export const TitleOnly = () => (
  <ToastProvider duration={Infinity}>
    <Toast open>
      <ToastTitle>Synced 2,140 eCHIS records</ToastTitle>
      <ToastClose />
    </Toast>
    <ToastViewport className={inCard} />
  </ToastProvider>
);

export const Stacked = () => (
  <ToastProvider duration={Infinity}>
    <Toast open>
      <div className="grid gap-1">
        <ToastTitle>Risk assessment saved</ToastTitle>
        <ToastDescription>Measles, Arua — rated High. The signal moves to reporter feedback.</ToastDescription>
      </div>
      <ToastClose />
    </Toast>
    <Toast open variant="destructive">
      <div className="grid gap-1">
        <ToastTitle>PoE sync failed</ToastTitle>
        <ToastDescription>Points of entry feed timed out after 60 seconds.</ToastDescription>
      </div>
      <ToastClose />
    </Toast>
    <ToastViewport className={inCard} />
  </ToastProvider>
);
