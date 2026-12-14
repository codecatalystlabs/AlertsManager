import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  Input,
  Textarea,
} from "moh-alerts-ui";

export const ForwardSignal = () => (
  <Dialog open modal={false}>
    <DialogContent className="flex max-h-[92dvh] flex-col sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
      <DialogHeader>
        <DialogTitle>Forward signal to district</DialogTitle>
        <DialogDescription>
          The district surveillance focal person receives it as a new signal at triage.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <div className="space-y-4 py-1">
          <Field label="District" required hint="Where the event is happening, not where it was reported.">
            <Input defaultValue="Kasese" />
          </Field>
          <Field label="Note to the district" optional>
            <Textarea rows={3} defaultValue="Three suspected cholera cases reported via 6767 from Bwera sub-county." />
          </Field>
        </div>
      </DialogBody>
      <DialogFooter>
        <Button variant="outline">Cancel</Button>
        <Button>Forward signal</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);

export const Confirmation = () => (
  <Dialog open modal={false}>
    <DialogContent className="sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
      <DialogHeader>
        <DialogTitle>Mark signal as verified?</DialogTitle>
        <DialogDescription>
          ALT19546 (suspected measles, Arua) moves to the risk-assessment queue.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline">Not yet</Button>
        <Button>Mark verified</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
);
