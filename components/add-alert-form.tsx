"use client";

import type React from "react";
import { useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertCircle,
  AlertTriangleIcon,
  CalendarIcon,
  CheckCircle2,
  FileText,
  HeartPulse,
  MapPinIcon,
  UserIcon,
} from "lucide-react";
import {
  ChoiceGroup,
  Field,
  FieldGroup,
  FormErrorSummary,
  FormSection,
  RequiredLegend,
  focusFirstInvalid,
} from "@/components/ui/field";
import { FieldHint } from "@/components/field-hint";
import { Checkbox } from "@/components/ui/checkbox";
import { useCurrentUser } from "@/hooks/use-current-user";
import { canFlagConfidential } from "@/lib/access";
import { districtAccounts } from "@/lib/confidential";
import { ConfidentialPeoplePicker } from "@/components/confidential-access";
import { Lock } from "lucide-react";
import { alertEntryStatus } from "@/constants";
import { CaseLocationSelect } from "@/components/case-location-select";
import { MultiSelect } from "@/components/searchable-select";
import { FacilityPicker } from "@/components/facilities/facility-picker";
import {
  useChannelOfReportingOptions,
  useSourceOfAlertOptions,
} from "@/hooks/use-lookup-options";
import {
  getLocalDateString,
  getLocalDateTimeIsoString,
  getLocalTimeString,
} from "@/lib/utils";

/**
 * Who is filling the form in. The public self-report page and the EOC dashboard
 * share this component but ask for genuinely different things — see
 * AUDIENCE_STRINGS for wording and PUBLIC_DEFAULTS for the intake fields a
 * community reporter is never shown.
 */
export type AlertFormAudience = "public" | "staff";

/**
 * Intake values a community reporter cannot meaningfully supply, so the public
 * form doesn't ask and fills them in instead. The backend applies its own
 * fallbacks for date/time/status (handlers/alert.go CreateAlert), but sending
 * them explicitly keeps the confirmation PDF and the created row consistent.
 */
/**
 * Guidance shown from the info button on each label, taken from the Event-Based
 * Surveillance Guidelines for Uganda (MoH IES&PHE) — see
 * uganda-ebs-operational-reference.md. Step 1 of the EBS cycle defines the
 * minimum dataset for a reported signal, and those seven items are what these
 * fields collect.
 */
const FIELD_HINTS = {
  // Step 1, item 1 — date and time of detection, plus the reporting clock.
  date: "Date the unusual occurrence was detected, not the date you are entering it. Every signal must be reported within 24 hours of detection.",
  time: "Time of detection. With the date, this starts the 24-hour reporting clock and the triage deadline.",
  status:
    "State of the person or case at the time of reporting — Alive, Dead, or Unknown when the reporter cannot say.",
  callTaker:
    "You — the officer at the desk taking this report. The caller's own name goes under Person Reporting the Signal, not here.",
  // Step 2, triage question 1.
  alertReportedBefore:
    "First triage question: if this was reported before and is already under investigation, it is discarded — but the discard is still recorded.",
  // Step 1, item 7 — and Step 3, which begins by calling the reporter back.
  personReporting:
    "Name of the person reporting the signal — the caller, not the call taker. Desk verification begins by contacting them, and feedback on the outcome is owed to them.",
  contactNumber:
    "Phone number of the person reporting, so verification can call them back to confirm the report and feedback can be returned to them.",
  // Section 5 — sources of signals.
  sourceOfAlert:
    "Where did you see this? The setting the signal came from: community, health facility, animal or wildlife, environment, media, point of entry or cross-border.",
  // Section 6 — reporting channels.
  channelOfReporting:
    "How are you reporting this? The route the signal arrived by: SMS 6767, toll-free 0800100066, web form, eCHIS, direct call, WhatsApp or email.",
  // Step 1, item 2 — location, and Section 4 for who receives it.
  region:
    "Region the district falls under. Determines which Regional PHEOC receives and supports this signal.",
  district:
    "District where the event is happening. The District Surveillance Focal Person triages and verifies signals here.",
  subcounty:
    "Sub-county or division. District, sub-county and village are all part of the minimum location detail a signal must carry.",
  village:
    "Village or facility where the event was observed. Completes the required location detail.",
  parish:
    "Parish, where known. Helps the rapid response team find the place during field verification.",
  // A signal is about an event; verification is what resolves it into cases.
  caseName:
    "Name of the person affected, if known. A signal describes an unusual event — leave this blank if no single patient is identified.",
  caseAge: "Age of the person affected, if known.",
  // Step 1, item 4 — the one minimum-dataset field that was captured nowhere.
  numberAffected:
    "Roughly how many people or animals are affected? An estimate is fine — scale is what triage and risk assessment weigh, and one case is a different signal from forty. Leave blank if you genuinely do not know.",
  caseSex: "Sex of the person affected, if known.",
  caseOccupation:
    "What the person affected does for a living, if known. Some work carries its own exposure — handling animals or meat, caring for the sick, mining, trading across a border.",
  historyOfTravel:
    "Has the person affected travelled away from home — to another district or another country — in the weeks before falling ill? Where they have been can show where an illness came from. Leave unanswered if you do not know.",
  nextOfKinName:
    "Next of kin or another contact who can be reached if the affected person cannot be.",
  nextOfKinPhone: "Phone number for the next of kin.",
  // Step 1, items 3, 4 and 6 — the description carries all three.
  caseDescription:
    "Describe the unusual occurrence: what was seen, when it started.",
} as const;

export const PUBLIC_DEFAULTS = {
  status: "Pending",
  sourceOfAlert: "Community",
  channelOfReporting: "Public web form",
  callTaker: "",
} as const;

/** Canonical state of the add-alert form, shared by the public and dashboard pages. */
export interface AlertFormValues {
  date: string;
  time: string;
  callTaker: string;
  alertReportedBefore: "" | "yes" | "no";
  personReporting: string;
  contactNumber: string;
  status: string;
  traumaDeath: "" | "yes" | "no";
  region: string;
  district: string;
  subcounty: string;
  village: string;
  parish: string;
  sourceOfAlert: string; // comma-joined MultiSelect values
  /** Master Facility List name; only meaningful when the source includes "Health facility". */
  facility: string;
  channelOfReporting: string;
  caseDescription: string;
  caseName: string;
  caseAge: string;
  caseSex: string;
  caseOccupation: string;
  /** "History of travel"; "" = not answered. */
  historyOfTravel: "" | "yes" | "no";
  /** Where, when and for how long. Only sent while historyOfTravel is "yes". */
  travelDetails: string;
  /** Minimum dataset item 4. Free text on the way in so "blank" stays distinct from 0. */
  numberAffected: string;
  nextOfKinName: string;
  nextOfKinPhone: string;
  /**
   * Mark the new signal confidential. Offered on the staff form only, to an
   * account of the signal's own district holding the mark permission; the
   * API ignores it from anyone else.
   */
  confidential: boolean;
  /** With `confidential`: limit it to `confidentialViewerIds` (and the creator). */
  confidentialPeopleOnly: boolean;
  confidentialViewerIds: number[];
}

export function createEmptyAlertFormValues(): AlertFormValues {
  return {
    date: "",
    time: getLocalTimeString(),
    callTaker: "",
    alertReportedBefore: "",
    personReporting: "",
    contactNumber: "",
    status: "",
    traumaDeath: "",
    region: "",
    district: "",
    subcounty: "",
    village: "",
    parish: "",
    sourceOfAlert: "",
    facility: "",
    channelOfReporting: "",
    caseDescription: "",
    caseName: "",
    caseAge: "",
    caseSex: "",
    caseOccupation: "",
    historyOfTravel: "",
    travelDetails: "",
    numberAffected: "",
    nextOfKinName: "",
    nextOfKinPhone: "",
    confidential: false,
    confidentialPeopleOnly: false,
    confidentialViewerIds: [],
  };
}

/**
 * Parse the estimated number affected. Returns null for blank or nonsense so an
 * unanswered field never lands in the database as 0 — "I don't know" and "none"
 * are different answers, and only one of them means the event is over.
 */
export function parseNumberAffected(value: string): number | null {
  const n = Number.parseInt(value.trim(), 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** The case's age in whole years, or null when blank or not a number. */
export function parseCaseAge(value: string): number | null {
  const n = Number.parseInt(value.trim(), 10);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Maps form values to the alert-create API body. */
export function buildAlertPayload(
  values: AlertFormValues,
  audience: AlertFormAudience = "public",
) {
  const isPublic = audience === "public";
  // The public form hides the EOC-facing fields; a community reporter's own
  // entry would be a guess at an internal label, so the defaults stand in.
  // Status is the exception — the reporter is asked, and a blank (nobody could
  // say) still falls back to the default rather than posting an empty status.
  const status = isPublic
    ? values.status || PUBLIC_DEFAULTS.status
    : values.status || "Pending";
  // The public form asks where the signal was seen but doesn't force an answer;
  // a blank falls back to "Community", which is what a self-report is.
  const sourceOfAlert = isPublic
    ? values.sourceOfAlert || PUBLIC_DEFAULTS.sourceOfAlert
    : values.sourceOfAlert;
  const channelOfReporting = isPublic
    ? values.channelOfReporting || PUBLIC_DEFAULTS.channelOfReporting
    : values.channelOfReporting || "";
  const callTaker = isPublic
    ? PUBLIC_DEFAULTS.callTaker
    : values.callTaker || "";
  return {
    date: values.date
      ? new Date(values.date).toISOString()
      : new Date().toISOString(),
    time: getLocalDateTimeIsoString(values.date, values.time),
    alertReportedBefore: values.alertReportedBefore === "yes" ? "Yes" : "No",
    personReporting: values.personReporting,
    village: values.village || "",
    contactNumber: values.contactNumber,
    status,
    isTraumaDeath:
      status === "Dead" && values.traumaDeath !== ""
        ? values.traumaDeath === "yes"
        : null,
    // Response type, symptoms, lab samples and notes are staff findings
    // recorded on the verification form, not reporter input — a new signal
    // is created with them unset rather than guessed at intake.
    response: "",
    region: values.region,
    alertCaseDistrict: values.district,
    subCounty: values.subcounty || "",
    alertCaseVillage: values.village || "",
    alertCaseSubCounty: values.subcounty || "",
    alertCaseParish: values.parish || "",
    alertCaseNationality: "Ugandan",
    sourceOfAlert,
    // Only kept while "Health facility" is still a selected source, so a
    // facility picked and then abandoned is not saved against the alert.
    facility: /health facility/i.test(sourceOfAlert)
      ? values.facility.trim()
      : "",
    channelOfReporting,
    callTaker,
    history: values.caseDescription,
    alertCaseName: values.caseName,
    // Blank is "not given", never 0 — a zero would record the person as a
    // newborn. Left out of the body, the API stores NULL.
    alertCaseAge: parseCaseAge(values.caseAge) ?? undefined,
    // Sent as null when unanswered: "the reporter did not know" and "nobody is
    // affected" are different facts, and 0 would assert the second.
    numberAffected: parseNumberAffected(values.numberAffected),
    alertCaseSex: values.caseSex,
    alertCaseOccupation: values.caseOccupation.trim(),
    // null when unanswered — "did not ask / did not know" is not "No".
    alertCaseHistoryOfTravel:
      values.historyOfTravel === "yes"
        ? "Yes"
        : values.historyOfTravel === "no"
          ? "No"
          : null,
    // Only with a "Yes", so details typed and then answered "No" are not saved.
    alertCaseTravelDetails:
      values.historyOfTravel === "yes" ? values.travelDetails.trim() : "",
    labSamplesCollected: "",
    pointOfContactName: values.nextOfKinName || "",
    pointOfContactRelationship: "Family",
    pointOfContactPhone: values.nextOfKinPhone || "",
    healthFacilityVisit: "No",
    traditionalHealerVisit: "No",
    actions: "Alert reported",
    narrative: "",
    symptoms: "",
    isHighlighted: false,
    isVerified: false,
    // Never from the public form, whatever the values say.
    isConfidential: !isPublic && values.confidential === true,
    confidentialPeopleOnly:
      !isPublic && values.confidential === true && values.confidentialPeopleOnly === true,
    confidentialViewerIds:
      !isPublic && values.confidential === true && values.confidentialPeopleOnly === true
        ? values.confidentialViewerIds
        : [],
  };
}

export type AlertPayload = ReturnType<typeof buildAlertPayload>;

const STAFF_REQUIRED_FIELDS: (keyof AlertFormValues)[] = [
  "date",
  "time",
  "status",
  "personReporting",
  "contactNumber",
  "sourceOfAlert",
  "region",
  "district",
  "subcounty",
  "caseDescription",
];

/**
 * What the public form actually requires. Date/time/status are filled from
 * PUBLIC_DEFAULTS, and source/channel are asked but optional. Region is listed
 * because the location picker is a cascade — district can't be chosen until a
 * region is, so it is always set by the time the form is submitted.
 *
 * The patient's identity is optional on purpose: a community member reporting
 * "several children in my village are vomiting" cannot name one patient, and
 * forcing the field would either block the report or fill the case line-list
 * with guesses. Verification is where a health worker resolves it into cases.
 */
const PUBLIC_REQUIRED_FIELDS: (keyof AlertFormValues)[] = [
  "personReporting",
  "contactNumber",
  "region",
  "district",
  "subcounty",
  "caseDescription",
];

/** Required fields still blank — the same rule as before, now per field. */
function missingRequiredFields(
  values: AlertFormValues,
  audience: AlertFormAudience,
): (keyof AlertFormValues)[] {
  const required =
    audience === "public" ? PUBLIC_REQUIRED_FIELDS : STAFF_REQUIRED_FIELDS;
  return required.filter((field) => !values[field]);
}

/** What to tell the person for each required field left blank. */
const MISSING_MESSAGE: Record<
  AlertFormAudience,
  Partial<Record<keyof AlertFormValues, string>>
> = {
  public: {
    personReporting: "Enter your name.",
    contactNumber: "Enter a phone number we can call you back on.",
    region: "Choose the region.",
    district: "Choose the district where it is happening.",
    subcounty: "Choose the division or subcounty.",
    caseDescription: "Describe what you have seen or heard.",
  },
  staff: {
    date: "Enter the date the signal was detected.",
    time: "Enter the time it was detected.",
    status: "Choose the patient's status — Alive, Dead or Unknown.",
    personReporting: "Enter the reporter's name.",
    contactNumber: "Enter the reporter's phone number.",
    sourceOfAlert: "Choose where the signal came from.",
    region: "Choose the region.",
    district: "Choose the district.",
    subcounty: "Choose the division or subcounty.",
    caseDescription: "Describe the signal.",
  },
};

/** Wording that differs between the public self-report page and the staff page. */
const AUDIENCE_STRINGS = {
  public: {
    reporterName: "Your name",
    reporterNamePlaceholder: "Your full name",
    reporterPhone: "Your phone number",
    sourceLabel: "Where did you see or hear it?",
    sourcePlaceholder: "Community, health facility, school…",
    channelLabel: "How are you reporting?",
    channelPlaceholder: "Choose how you are reporting",
    descriptionLabel: "What is happening?",
    descriptionPlaceholder: "What have you seen or heard? When did it start? How many people are affected?",
  },
  staff: {
    reporterName: "Reporter name",
    reporterNamePlaceholder: "Reporter's full name",
    reporterPhone: "Reporter phone",
    sourceLabel: "Source of signal",
    sourcePlaceholder: "Choose the signal source",
    channelLabel: "Channel of reporting",
    channelPlaceholder: "Choose the channel",
    descriptionLabel: "Signal description",
    descriptionPlaceholder: "What happened, when it started, who is affected, and anything else that helps verification",
  },
} as const;

// Compact density: 36px controls (was 32px — too small a target for a form
// filled in on phones and at a call desk), tight grid gaps. Kept here rather
// than in the Input/Select primitives, which the rest of the app renders at
// their default size. Focus and border colours come from the primitives.
const FIELD_CLASS = "h-9 py-1";
const SELECT_CLASS = "h-9 py-1";
const GRID = "grid grid-cols-1 gap-x-3 gap-y-3";

function TextField({
  id,
  label,
  value,
  onChange,
  required,
  optional,
  tip,
  note,
  error,
  ...inputProps
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  optional?: boolean;
  /** EBS guidance from the info button beside the label. */
  tip?: string;
  /** Short guidance printed under the field. */
  note?: ReactNode;
  error?: string;
} & Omit<React.ComponentProps<typeof Input>, "id" | "value" | "onChange" | "required">) {
  return (
    <Field
      htmlFor={id}
      label={label}
      required={required}
      optional={optional}
      hint={note}
      error={error}
      labelAside={tip ? <FieldHint text={tip} /> : undefined}
    >
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required={required}
        className={FIELD_CLASS}
        {...inputProps}
      />
    </Field>
  );
}

export interface AddAlertFormProps {
  /** Adjusts reporter-facing wording; defaults to the public self-report copy. */
  audience?: AlertFormAudience;
  /** Sends the payload to the API and resolves the created alert id (null if unknown). */
  submitAlert: (payload: AlertPayload) => Promise<number | null>;
  successMessage: string;
  /** Called as a submission starts, before validation (e.g. clear page-level state). */
  onSubmitStart?: () => void;
  /** Called on success with the submitted values (the form itself is reset after). */
  onSuccess?: (values: AlertFormValues, createdId: number | null) => void;
  /** Rendered under the success message, e.g. the public page's PDF download offer. */
  successExtra?: ReactNode;
  /** Submit/cancel controls, rendered at the end of the form. */
  renderActions: (isSubmitting: boolean) => ReactNode;
}

export function AddAlertForm({
  audience = "public",
  submitAlert,
  successMessage,
  onSubmitStart,
  onSuccess,
  successExtra,
  renderActions,
}: AddAlertFormProps) {
  const strings = AUDIENCE_STRINGS[audience];
  const user = useCurrentUser();
  // Admin-managed lists (Administration -> Dropdown Options). These start on the
  // built-in fallbacks and re-render once the API responds, so the PUBLIC form
  // still shows pickers if the lookup call is slow or fails.
  const sourceOptions = useSourceOfAlertOptions();
  const channelOptions = useChannelOfReportingOptions();
  const [values, setValues] = useState<AlertFormValues>(
    createEmptyAlertFormValues,
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error" | null;
    message: string;
  }>({ type: null, message: "" });
  // Field errors appear only after a submit attempt, then track the values
  // live so each one clears the moment its field is filled.
  const [showErrors, setShowErrors] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  // Ids are per instance: the add form and the edit dialog can be mounted
  // together, and bare "yes"/"male" ids would collide.
  const uid = useId().replace(/:/g, "");
  const locationPrefix = `loc${uid}`;

  const setField = <K extends keyof AlertFormValues>(
    field: K,
    value: AlertFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [field]: value }));
  };

  const missing = useMemo(
    () => missingRequiredFields(values, audience),
    [values, audience],
  );
  const errorFor = (field: keyof AlertFormValues) =>
    showErrors && missing.includes(field)
      ? MISSING_MESSAGE[audience][field]
      : undefined;
  const required = (field: keyof AlertFormValues) =>
    (audience === "public" ? PUBLIC_REQUIRED_FIELDS : STAFF_REQUIRED_FIELDS).includes(field);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus({ type: null, message: "" });
    onSubmitStart?.();

    try {
      if (missing.length > 0) {
        setShowErrors(true);
        // Take the person to the first blank field rather than leaving them
        // to hunt for it from a message at the bottom.
        requestAnimationFrame(() => focusFirstInvalid(formRef.current));
        throw new Error(
          missing.length === 1
            ? "One required field is still empty."
            : `${missing.length} required fields are still empty.`,
        );
      }

      const createdId = await submitAlert(
        buildAlertPayload(
          // Only while the chosen district is the account's own.
          { ...values, confidential: values.confidential && canMarkConfidential },
          audience,
        ),
      );
      onSuccess?.(values, createdId);
      setSubmitStatus({ type: "success", message: successMessage });
      setValues(createEmptyAlertFormValues());
      setShowErrors(false);
    } catch (err) {
      setSubmitStatus({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "The alert could not be sent. Check your connection and try again.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const isPublic = audience === "public";
  const canMarkConfidential = !isPublic && canFlagConfidential(user, values.district);

  // Fields both audiences ask for, defined once and composed into each layout
  // below. Only the required-marker and wording differ between them.
  const reporterNameField = (
    <TextField
      id="personReporting"
      tip={FIELD_HINTS.personReporting}
      label={strings.reporterName}
      required={required("personReporting")}
      error={errorFor("personReporting")}
      value={values.personReporting}
      onChange={(v) => setField("personReporting", v)}
      placeholder={strings.reporterNamePlaceholder}
      // The public reporter is filling in their own details; at the desk the
      // name is someone else's, so the browser must not offer the officer's.
      autoComplete={isPublic ? "name" : "off"}
    />
  );

  const reporterPhoneField = (
    <TextField
      id="contactNumber"
      tip={FIELD_HINTS.contactNumber}
      label={strings.reporterPhone}
      required={required("contactNumber")}
      error={errorFor("contactNumber")}
      value={values.contactNumber}
      onChange={(v) => setField("contactNumber", v)}
      placeholder="e.g. 0701 234567"
      type="tel"
      inputMode="tel"
      autoComplete={isPublic ? "tel" : "off"}
    />
  );

  const locationSelect = (
    <CaseLocationSelect
      idPrefix={locationPrefix}
      value={{
        region: values.region,
        district: values.district,
        subcounty: values.subcounty,
      }}
      onChange={(loc) =>
        setValues((prev) => ({
          ...prev,
          region: loc.region,
          district: loc.district,
          subcounty: loc.subcounty,
        }))
      }
      triggerClassName={SELECT_CLASS}
      hints={{
        region: FIELD_HINTS.region,
        district: FIELD_HINTS.district,
        subcounty: FIELD_HINTS.subcounty,
      }}
      errors={{
        region: errorFor("region"),
        district: errorFor("district"),
        subcounty: errorFor("subcounty"),
      }}
    />
  );

  const villageParishFields = (
    <>
      <TextField
        id="parish"
        tip={FIELD_HINTS.parish}
        label="Parish"
        optional
        value={values.parish}
        onChange={(v) => setField("parish", v)}
        placeholder="Parish name"
      />
      <TextField
        id="village"
        tip={FIELD_HINTS.village}
        label="Village"
        optional
        value={values.village}
        onChange={(v) => setField("village", v)}
        placeholder="Village name"
      />
    </>
  );

  // Asked of both audiences: required for staff, optional and plainly worded for
  // a community reporter (who is usually the "Community" source themselves).
  const facilitySelected = /health facility/i.test(values.sourceOfAlert);
  const sourceField = (
    <Field
      htmlFor="sourceOfAlert"
      label={strings.sourceLabel}
      required={required("sourceOfAlert")}
      optional={!required("sourceOfAlert")}
      error={errorFor("sourceOfAlert")}
      labelAside={<FieldHint text={FIELD_HINTS.sourceOfAlert} />}
    >
      {(control) => (
        <MultiSelect
          {...control}
          options={sourceOptions.map((source) => ({
            value: source,
            label: source,
          }))}
          values={
            values.sourceOfAlert
              ? values.sourceOfAlert
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean)
              : []
          }
          onChange={(vals) => setField("sourceOfAlert", vals.join(", "))}
          placeholder={strings.sourcePlaceholder}
          searchPlaceholder="Search sources…"
          className="min-h-9"
        />
      )}
    </Field>
  );

  // Shown once "Health facility" is a chosen source: pick the facility from the
  // national Master Facility List (same picker as the risk assessment). Optional.
  const facilityField = facilitySelected ? (
    <div className="col-span-full space-y-1.5">
      <FacilityPicker
        label="Health facility"
        optional
        value={values.facility}
        onChange={(name) => setField("facility", name)}
        defaultDistrict={values.district}
        placeholder="Search for the health facility…"
      />
    </div>
  ) : null;

  // Optional for both audiences. A blank public answer falls back to
  // PUBLIC_DEFAULTS.channelOfReporting, since the web form knows its own medium.
  const channelField = (
    <Field
      htmlFor="channelOfReporting"
      label={strings.channelLabel}
      optional
      labelAside={<FieldHint text={FIELD_HINTS.channelOfReporting} />}
    >
      {(control) => (
        <Select
          value={values.channelOfReporting}
          onValueChange={(v) => setField("channelOfReporting", v)}
        >
          <SelectTrigger {...control} className={SELECT_CLASS}>
            <SelectValue placeholder={strings.channelPlaceholder} />
          </SelectTrigger>
          <SelectContent>
            {channelOptions.map((channel) => (
              <SelectItem key={channel} value={channel}>
                {channel}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </Field>
  );

  const statusOptions = alertEntryStatus.map((status) => ({
    value: status.name,
    label: status.name,
  }));
  // The person's condition — Alive / Dead / Unknown. It was labelled "Signal
  // Status", which read like a workflow state (pending, verified…).
  const statusField = (
    <>
      <Field
        htmlFor="status"
        label={isPublic ? "Is the person alive?" : "Patient status"}
        required={required("status")}
        optional={!required("status")}
        error={errorFor("status")}
        labelAside={<FieldHint text={FIELD_HINTS.status} />}
      >
        {(control) => (
          <Select
            value={values.status}
            onValueChange={(status) =>
              setValues((prev) => ({
                ...prev,
                status,
                traumaDeath: status === "Dead" ? prev.traumaDeath : "",
              }))
            }
          >
            <SelectTrigger {...control} className={SELECT_CLASS}>
              <SelectValue placeholder="Alive, dead or unknown" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>
      {values.status === "Dead" && (
        <FieldGroup
          legend="Was the death due to trauma?"
          optional
          hint="Trauma means a physical injury. Leave unanswered if you do not know."
        >
          <ChoiceGroup
            name={`traumaDeath${uid}`}
            value={values.traumaDeath}
            onValueChange={(v) => setField("traumaDeath", v as AlertFormValues["traumaDeath"])}
            onClear={() => setField("traumaDeath", "")}
            options={[
              { value: "yes", label: "Yes" },
              { value: "no", label: "No" },
            ]}
          />
        </FieldGroup>
      )}
    </>
  );

  // Staff intake only — EBS triage question 1 is a desk decision, so the public
  // form does not ask it. Public reports post alertReportedBefore: "No".
  const reportedBeforeField = (
    <FieldGroup
      legend="Reported before?"
      optional
      legendAside={<FieldHint text={FIELD_HINTS.alertReportedBefore} />}
    >
      <ChoiceGroup
        name={`reportedBefore${uid}`}
        value={values.alertReportedBefore}
        onValueChange={(v) =>
          setField("alertReportedBefore", v as AlertFormValues["alertReportedBefore"])
        }
        onClear={() => setField("alertReportedBefore", "")}
        options={[
          { value: "yes", label: "Yes" },
          { value: "no", label: "No" },
        ]}
      />
    </FieldGroup>
  );

  // Patient identity is optional on BOTH forms — see PUBLIC_REQUIRED_FIELDS for
  // why: a signal is an event, often with no one patient to name, and the call
  // centre is told no more than a community reporter.
  const patientFields = (
    <>
      <TextField
        id="caseName"
        tip={FIELD_HINTS.caseName}
        label={isPublic ? "Name of the person affected" : "Patient name"}
        optional
        value={values.caseName}
        onChange={(v) => setField("caseName", v)}
        placeholder="Full name, if known"
        autoComplete="off"
      />
      <TextField
        id="caseAge"
        tip={FIELD_HINTS.caseAge}
        label={isPublic ? "Their age" : "Patient age"}
        optional
        type="number"
        inputMode="numeric"
        min="0"
        max="150"
        value={values.caseAge}
        onChange={(v) => setField("caseAge", v)}
        placeholder="Years"
      />
      <TextField
        id="numberAffected"
        tip={FIELD_HINTS.numberAffected}
        label="Number affected"
        optional
        type="number"
        inputMode="numeric"
        min="0"
        max="1000000"
        value={values.numberAffected}
        onChange={(v) => setField("numberAffected", v)}
        placeholder="e.g. 3"
        note="People or animals. An estimate is fine."
      />
      <FieldGroup
        legend={isPublic ? "Their sex" : "Patient sex"}
        optional
        legendAside={<FieldHint text={FIELD_HINTS.caseSex} />}
      >
        <ChoiceGroup
          name={`caseSex${uid}`}
          value={values.caseSex}
          onValueChange={(v) => setField("caseSex", v)}
          onClear={() => setField("caseSex", "")}
          options={[
            { value: "Male", label: "Male" },
            { value: "Female", label: "Female" },
          ]}
        />
      </FieldGroup>
      {/* Staff intake asks for this up in Basic information; on the public form
          it belongs with the person it describes. */}
      {isPublic && statusField}
      <TextField
        id="caseOccupation"
        tip={FIELD_HINTS.caseOccupation}
        label={isPublic ? "Their occupation" : "Occupation"}
        optional
        value={values.caseOccupation}
        onChange={(v) => setField("caseOccupation", v)}
        placeholder="e.g. farmer, trader, health worker"
        autoComplete="off"
        maxLength={255}
      />
      <FieldGroup
        legend={isPublic ? "Have they travelled recently?" : "History of travel"}
        optional
        legendAside={<FieldHint text={FIELD_HINTS.historyOfTravel} />}
      >
        <ChoiceGroup
          name={`historyOfTravel${uid}`}
          value={values.historyOfTravel}
          onValueChange={(v) =>
            setField("historyOfTravel", v as AlertFormValues["historyOfTravel"])
          }
          onClear={() => setField("historyOfTravel", "")}
          options={[
            { value: "yes", label: "Yes" },
            { value: "no", label: "No" },
          ]}
        />
      </FieldGroup>
      {/* Straight after the question in the DOM, so a keyboard or screen-reader
          user reaches it next; full width, as travel is told as a sentence. */}
      {values.historyOfTravel === "yes" && (
        <Field
          htmlFor="travelDetails"
          label="Travel details"
          optional
          className="col-span-full"
          hint="Where they went, when, and how long they stayed."
        >
          <Textarea
            value={values.travelDetails}
            onChange={(e) => setField("travelDetails", e.target.value)}
            rows={2}
            placeholder="e.g. Kasese to Goma, DRC, 2–9 December; came back by bus"
            className="min-h-16"
          />
        </Field>
      )}
      <TextField
        id="nextOfKinName"
        tip={FIELD_HINTS.nextOfKinName}
        label="Next of kin name"
        optional
        value={values.nextOfKinName}
        onChange={(v) => setField("nextOfKinName", v)}
        placeholder="Full name"
        autoComplete="off"
      />
      <TextField
        id="nextOfKinPhone"
        tip={FIELD_HINTS.nextOfKinPhone}
        label="Next of kin phone"
        optional
        value={values.nextOfKinPhone}
        onChange={(v) => setField("nextOfKinPhone", v)}
        placeholder="e.g. 0701 234567"
        type="tel"
        inputMode="tel"
        autoComplete="off"
      />
    </>
  );

  const descriptionField = (
    <Field
      htmlFor="caseDescription"
      label={strings.descriptionLabel}
      required={required("caseDescription")}
      error={errorFor("caseDescription")}
      labelAside={<FieldHint text={FIELD_HINTS.caseDescription} />}
      hint={
        isPublic
          ? "Say what the signs are, when they started, and the age and sex of anyone affected."
          : "Include the suspected condition, signs and symptoms, date of onset, and the age and sex of those affected."
      }
    >
      <Textarea
        value={values.caseDescription}
        onChange={(e) => setField("caseDescription", e.target.value)}
        required
        rows={4}
        placeholder={strings.descriptionPlaceholder}
        className="min-h-28"
      />
    </Field>
  );

  const problems = showErrors
    ? missing.map((field) => ({
        message: MISSING_MESSAGE[audience][field] ?? `${field} is required.`,
        fieldId:
          field === "region" || field === "district" || field === "subcounty"
            ? `${locationPrefix}-${field}`
            : field,
      }))
    : [];

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      <RequiredLegend />
      {isPublic ? (
        <>
          <FormSection icon={UserIcon} title="Your details" description="So the district team can call you back about this report.">
            <div className={`${GRID} sm:grid-cols-2`}>
              {reporterNameField}
              {reporterPhoneField}
            </div>
          </FormSection>

          <FormSection icon={MapPinIcon} title="Where it is happening" divided>
            <div className={`${GRID} sm:grid-cols-2 lg:grid-cols-3`}>
              {locationSelect}
              {villageParishFields}
            </div>
          </FormSection>

          {/* What are you reporting? One section, three blocks, in the order a
              reporter can answer them: the short pickers, then whoever is
              affected, then the free-text description — the big textarea closes
              the section. The person affected is not a separate question, so
              it is a sub-block, not a section of its own. */}
          <FormSection icon={AlertTriangleIcon} title="What you are reporting" divided>
            <div className={`${GRID} sm:grid-cols-2`}>
              {sourceField}
              {channelField}
              {facilityField}
            </div>

            <div className="space-y-3 border-t border-border pt-3">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">The person affected.</span>{" "}
                Only fill these in if you know them — you can send the report without them.
              </p>
              <div className={`${GRID} sm:grid-cols-2 lg:grid-cols-4`}>
                {patientFields}
              </div>
            </div>

            {descriptionField}
          </FormSection>
        </>
      ) : (
        <>
          <FormSection icon={CalendarIcon} title="Basic information">
            <div className={`${GRID} items-start sm:grid-cols-2 lg:grid-cols-5`}>
              <TextField
                id="date"
                tip={FIELD_HINTS.date}
                label="Date detected"
                required={required("date")}
                error={errorFor("date")}
                type="date"
                max={getLocalDateString()}
                value={values.date}
                onChange={(v) => setField("date", v)}
              />
              <TextField
                id="time"
                tip={FIELD_HINTS.time}
                label="Time detected"
                required={required("time")}
                error={errorFor("time")}
                type="time"
                value={values.time}
                onChange={(v) => setField("time", v)}
              />
              {statusField}
              <TextField
                id="callTaker"
                tip={FIELD_HINTS.callTaker}
                label="Call taker"
                optional
                value={values.callTaker}
                onChange={(v) => setField("callTaker", v)}
                placeholder="Your name"
              />
              {reportedBeforeField}
            </div>
          </FormSection>

          <FormSection
            icon={UserIcon}
            title="Person reporting the signal"
            description="Whoever is reporting this signal — the community member, VHT or health worker on the line. Not you: your name goes in Call taker above."
            divided
          >
            <div className={`${GRID} sm:grid-cols-2 xl:grid-cols-4`}>
              {reporterNameField}
              {reporterPhoneField}
              {sourceField}
              {channelField}
              {facilityField}
            </div>
          </FormSection>

          <FormSection icon={MapPinIcon} title="Signal location" divided>
            <div className={`${GRID} sm:grid-cols-2 lg:grid-cols-5`}>
              {locationSelect}
              {villageParishFields}
            </div>
          </FormSection>

          <FormSection
            icon={HeartPulse}
            title="Person affected"
            description="All optional — a signal is an event, and often no single patient can be named yet."
            divided
          >
            <div className={`${GRID} sm:grid-cols-2 lg:grid-cols-3`}>
              {patientFields}
            </div>
          </FormSection>

          <FormSection icon={FileText} title="What happened" divided>
            {descriptionField}
          </FormSection>
        </>
      )}

      {!isPublic && canMarkConfidential && (
        <div className="space-y-2.5 rounded-lg border border-foreground/15 bg-muted px-3 py-2.5">
          <div className="flex items-start gap-2.5">
            <Checkbox
              id={`alert-confidential${uid}`}
              checked={values.confidential}
              onCheckedChange={(checked) => setField("confidential", checked === true)}
              className="mt-0.5"
              aria-describedby={`alert-confidential-hint${uid}`}
            />
            <div className="min-w-0 space-y-0.5">
              <Label
                htmlFor={`alert-confidential${uid}`}
                className="flex cursor-pointer items-center gap-1.5"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden />
                Mark confidential
              </Label>
              <p id={`alert-confidential-hint${uid}`} className="text-xs text-muted-foreground">
                {values.confidential && values.confidentialPeopleOnly
                  ? "Only the people you choose below will see this signal."
                  : `Only ${districtAccounts(values.district)} will see this signal.`}{" "}
                National and regional accounts see a locked row that still counts in every
                total. You can change this or remove the mark later.
              </p>
            </div>
          </div>
          {values.confidential && (
            <div className="pl-6">
              <ConfidentialPeoplePicker
                district={values.district}
                peopleOnly={values.confidentialPeopleOnly}
                onPeopleOnlyChange={(on) => setField("confidentialPeopleOnly", on)}
                selected={new Set(values.confidentialViewerIds)}
                onSelectedChange={(next) => setField("confidentialViewerIds", [...next])}
                disabled={isSubmitting}
              />
            </div>
          )}
        </div>
      )}

      {/* Beside the submit button, where the person is looking when it fails. */}
      <FormErrorSummary problems={problems} title="Fill in these fields to send the report" />

      {submitStatus.type === "success" && (
        <div role="status">
          <Alert className="surface-success">
            <CheckCircle2 className="h-4 w-4 text-success" aria-hidden />
            <AlertDescription className="font-medium text-foreground">
              {submitStatus.message}
            </AlertDescription>
          </Alert>
          {successExtra}
        </div>
      )}
      {submitStatus.type === "error" && problems.length === 0 && (
        <Alert role="alert" className="surface-danger">
          <AlertCircle className="h-4 w-4 text-destructive" aria-hidden />
          <AlertDescription className="font-medium text-destructive">
            {submitStatus.message}
          </AlertDescription>
        </Alert>
      )}

      {renderActions(isSubmitting)}
    </form>
  );
}
