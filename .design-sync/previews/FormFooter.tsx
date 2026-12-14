import { Button, FormFooter } from "moh-alerts-ui";
import { Loader2, Send } from "lucide-react";

// Status on the left says why the primary action is not available yet.
export const WithStatus = () => (
  <FormFooter status="Answer “Is this a true signal?” to continue.">
    <Button variant="outline">Cancel</Button>
    <Button disabled>Record verification</Button>
  </FormFooter>
);

export const ForwardToDistrict = () => (
  <FormFooter>
    <Button variant="outline">Cancel</Button>
    <Button>
      <Send aria-hidden />
      Forward to district
    </Button>
  </FormFooter>
);

export const Saving = () => (
  <FormFooter>
    <Button variant="outline" disabled>
      Cancel
    </Button>
    <Button disabled>
      <Loader2 aria-hidden className="animate-spin" />
      Saving…
    </Button>
  </FormFooter>
);

export const Escalate = () => (
  <FormFooter status="The district team will visit Bwera and record what they find.">
    <Button variant="outline">Cancel</Button>
    <Button>Send for field verification</Button>
  </FormFooter>
);
