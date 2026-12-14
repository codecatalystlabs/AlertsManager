import { Button, FormErrorSummary, FormFooter } from "moh-alerts-ui";

// The public/add-alert form: each problem links to its field.
export const AddAlertForm = () => (
  <FormErrorSummary
    title="Fill in these fields to send the report"
    problems={[
      { message: "Enter the reporter's phone number.", fieldId: "contactNumber" },
      { message: "Choose the district where the event is happening.", fieldId: "alertCaseDistrict" },
      { message: "Describe what was seen — symptoms, how many people, since when.", fieldId: "history" },
    ]}
  />
);

export const DefaultTitle = () => (
  <FormErrorSummary problems={[{ message: "Pick the reason it is being discarded.", fieldId: "discardReason" }]} />
);

// The CPHL lab request dialog: a longer index, flowed into two columns.
export const LabRequestTwoColumns = () => (
  <FormErrorSummary
    title="Fix these before sending to CPHL"
    className="sm:[&_li]:break-inside-avoid sm:[&_ul]:columns-2 sm:[&_ul]:gap-x-8"
    problems={[
      { message: "Choose the requesting facility.", fieldId: "facility" },
      { message: "Enter the patient's age in years.", fieldId: "age" },
      { message: "Choose the sample type (stool, blood, swab).", fieldId: "sampleType" },
      { message: "Enter the date the sample was collected.", fieldId: "collectedAt" },
      { message: "Pick at least one test (e.g. Vibrio cholerae culture).", fieldId: "tests" },
      { message: "Enter the clinician's phone number.", fieldId: "clinicianPhone" },
    ]}
  />
);

// Beside the submit button, where the person is looking when it fails.
export const AboveFormFooter = () => (
  <div className="space-y-2">
    <FormErrorSummary
      title="Fill in these fields to save"
      problems={[
        { message: "Enter the time the signal was detected.", fieldId: "time" },
        { message: "Enter the reporter's name.", fieldId: "personReporting" },
      ]}
    />
    <FormFooter>
      <Button variant="outline">Cancel</Button>
      <Button>Save changes</Button>
    </FormFooter>
  </div>
);
