import { normalizeSourceOfAlert } from "@/lib/source-of-alert";

/** API alert shape used across list/detail/dashboard fetches */
export interface ApiAlert {
	id?: number;
	status: string;
	/** Whether the death was due to trauma; null means not recorded. */
	isTraumaDeath?: boolean | null;
	date: string;
	time: string;
	callTaker?: string;
	cifNo?: string;
	personReporting: string;
	village?: string;
	subCounty?: string;
	contactNumber: string;
	sourceOfAlert: string;
	channelOfReporting?: string;
	alertCaseName: string;
	alertCaseAge: number;
	alertCaseSex: string;
	alertCasePregnantDuration?: number;
	alertCaseVillage?: string;
	alertCaseParish?: string;
	alertCaseSubCounty?: string;
	alertCaseDistrict?: string;
	alertCaseNationality?: string;
	alertCaseOccupation?: string;
	/** "Yes" / "No"; absent = not answered. */
	alertCaseHistoryOfTravel?: string;
	/** Where, when and how long — only ever present with "Yes". */
	alertCaseTravelDetails?: string;
	pointOfContactName?: string;
	pointOfContactRelationship?: string;
	pointOfContactPhone?: string;
	history?: string;
	healthFacilityVisit?: string;
	traditionalHealerVisit?: string;
	symptoms?: string;
	actions?: string;
	/** Minimum dataset item 4: estimated number affected. null = reporter did not know. */
	numberAffected?: number | null;
	/** Triage priority (High/Medium/Low). Absent/null = not yet triaged. */
	priority?: string | null;
	/**
	 * Which Annex I / Annex II signal the report matches (CH1, FH3, CE4…),
	 * named at triage. Absent/null = matched nothing on the list, which the
	 * guidelines treat as a valid signal rather than a gap.
	 */
	signalCode?: string | null;
	/**
	 * Which exit the signal took at the triage gate: "Forwarded to
	 * Verification" | "Logged" | "Discarded". Absent/null = not yet triaged.
	 */
	triageDecision?: string | null;
	/** Why that decision was reached (required when the signal leaves the pipeline). */
	triageReason?: string | null;
	/** The earlier signal this one duplicates, when discarded as a duplicate. */
	triageDuplicateOf?: number | null;
	/** Verification outcome: Confirmed | Discarded | Escalated to Field. */
	verificationOutcome?: string | null;
	/** Comma-joined response actions taken. */
	responseActions?: string | null;
	/** The verifier's description of the decision. Mandatory on every conclusion. */
	verificationNote?: string | null;
	/**
	 * An attempt that did NOT conclude: why the signal could not be verified.
	 * Carries no outcome, so the signal stays in the verification queue.
	 */
	verificationPendingReason?: string | null;
	verificationAttemptedAt?: string | null;
	verificationAttemptedBy?: string | null;
	/** Which level reached the current outcome: "Desk" | "Field". */
	verificationLevel?: string | null;
	/** Why it was discarded, from DISCARD_REASONS. */
	discardReason?: string | null;
	/** The desk → field handover, and what the field team was asked to check. */
	escalatedToFieldAt?: string | null;
	escalatedToFieldBy?: string | null;
	fieldVerificationRequest?: string | null;
	/** The field team's own conclusion, kept apart from the desk's. */
	fieldVerifiedAt?: string | null;
	fieldVerifiedBy?: string | null;
	fieldVerificationNote?: string | null;
	/** Risk assessment (EBS step 4). */
	riskLevel?: string | null;
	riskSevere?: boolean | null;
	riskSpread?: boolean | null;
	riskControl?: boolean | null;
	riskAssessedAt?: string | null;
	riskAssessedBy?: string | null;
	/** Risk-assessment worksheet (§6 matrix axes, three tiers, RRT). */
	riskLikelihood?: string | null;
	riskImpact?: string | null;
	riskHazardNote?: string | null;
	riskExposureNote?: string | null;
	riskContextNote?: string | null;
	riskTeamLead?: string | null;
	riskTeamMembers?: string | null;
	/** "What action have you taken?" — comma-joined; see lib/alert-risk.ts. */
	riskActionTaken?: string | null;
	riskEvacuationFacility?: string | null;
	riskEvacuationFacilityUid?: string | null;
	/** Reporter feedback (EBS step 7). */
	feedbackGivenAt?: string | null;
	feedbackBy?: string | null;
	feedbackChannel?: string | null;
	triagedAt?: string | null;
	triagedBy?: string | null;
	caseVerificationDesk?: string;
	fieldVerification?: string;
	fieldVerificationDecision?: string;
	feedback?: string;
	labSamplesCollected?: string;
	labResult?: string;
	labResultDate?: string | null;
	isHighlighted?: boolean;
	assignedTo?: string;
	alertReportedBefore?: string;
	alertFrom?: string;
	verified?: string;
	comments?: string;
	verificationDate?: string | null;
	verificationTime?: string | null;
	response?: string;
	narrative?: string;
	facilityType?: string;
	facility?: string;
	isVerified?: boolean;
	verifiedBy?: string;
	region?: string;
	caseCode?: string;
	/**
	 * When the signal was moved or logged into Raw Information from a feed
	 * (6767 / eCHIS / PoE). Null for a signal logged directly.
	 */
	forwardedAt?: string | null;
	/**
	 * Confidential: visible only to accounts of its own district (lib/access.ts
	 * seesConfidential). Changed only through POST /alerts/:id/confidential.
	 */
	isConfidential?: boolean;
	confidentialAt?: string | null;
	confidentialBy?: string | null;
	/**
	 * Limited to named people of its district (PUT /alerts/:id/confidential/
	 * access) rather than everyone there with confidential access. On a
	 * placeholder: the viewer is a district colleague left off the list.
	 */
	confidentialPeopleOnly?: boolean;
	/**
	 * The signal lies in a confidential DISTRICT whose list names the viewer
	 * (alertsMIS services/confidential_districts.go): what they open, print or
	 * download is confidential. Never set on a placeholder.
	 */
	confidentialDistrict?: boolean;
	/**
	 * On the reply to a create or an edit: the signal lies in a confidential
	 * district whose list does not name the person who saved it, so they can
	 * no longer open it.
	 */
	hiddenAfterSave?: boolean;
	/**
	 * A locked placeholder: a confidential signal outside the viewer's reach.
	 * It carries only its id, dates, district and pipeline position, keeps its
	 * place in every count, and cannot be opened.
	 */
	restricted?: boolean;
	createdAt?: string;
	updatedAt?: string;
}

function looksLikeAlertRecord(record: Record<string, unknown>): boolean {
	return (
		record.id !== undefined ||
		record.ID !== undefined ||
		record.personReporting !== undefined ||
		record.person_reporting !== undefined ||
		record.alertCaseName !== undefined ||
		record.alert_case_name !== undefined
	);
}

/** Unwrap only when the payload is a wrapper, not a flat alert row with extra keys. */
function asAlertRecord(raw: unknown): Record<string, unknown> {
	if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
	const body = raw as Record<string, unknown>;

	if (looksLikeAlertRecord(body)) {
		return body;
	}

	const nested = (body.data ?? body.alert ?? body.item) as unknown;
	if (nested && typeof nested === "object" && !Array.isArray(nested)) {
		const nestedRecord = nested as Record<string, unknown>;
		if (looksLikeAlertRecord(nestedRecord)) {
			return nestedRecord;
		}
	}
	return body;
}

/** Normalize API alert payloads (wrapped body, snake_case, mixed types). */
export function normalizeAlertFromApi(raw: unknown): ApiAlert {
	const body = asAlertRecord(raw);
	const str = (value: unknown): string | undefined => {
		if (typeof value === "string") return value;
		if (value == null) return undefined;
		return String(value);
	};
	const num = (value: unknown): number | undefined => {
		if (typeof value === "number") return value;
		if (typeof value === "string" && value.trim() !== "") {
			const parsed = Number(value);
			return Number.isFinite(parsed) ? parsed : undefined;
		}
		return undefined;
	};
	const bool = (value: unknown): boolean | undefined => {
		if (typeof value === "boolean") return value;
		if (typeof value === "string") {
			if (value.toLowerCase() === "true") return true;
			if (value.toLowerCase() === "false") return false;
		}
		return undefined;
	};
	// The risk answers are TRI-state: true, false, or never answered. `bool`
	// collapses the last two to undefined, which would render "not assessed" as
	// an explicit "No" — so unanswered must stay distinguishable as null.
	// MySQL TINYINT(1) can also arrive as 0/1 through some clients.
	const boolOrNull = (value: unknown): boolean | null => {
		if (typeof value === "boolean") return value;
		if (typeof value === "number") return value !== 0;
		const parsed = bool(value);
		return parsed === undefined ? null : parsed;
	};

	return {
		id: num(body.id ?? body.ID),
		status: str(body.status) ?? "Pending",
		isTraumaDeath: boolOrNull(body.isTraumaDeath ?? body.is_trauma_death),
		date: str(body.date) ?? new Date().toISOString(),
		time: str(body.time) ?? new Date().toISOString(),
		callTaker: str(body.callTaker ?? body.call_taker),
		cifNo: str(body.cifNo ?? body.cif_no),
		personReporting: str(body.personReporting ?? body.person_reporting) ?? "",
		village: str(body.village),
		subCounty: str(body.subCounty ?? body.sub_county),
		contactNumber: str(body.contactNumber ?? body.contact_number) ?? "",
		sourceOfAlert: normalizeSourceOfAlert(
			str(body.sourceOfAlert ?? body.source_of_alert)
		),
		channelOfReporting: str(
			body.channelOfReporting ?? body.channel_of_reporting
		),
		alertCaseName: str(body.alertCaseName ?? body.alert_case_name) ?? "",
		alertCaseAge: num(body.alertCaseAge ?? body.alert_case_age) ?? 0,
		alertCaseSex: str(body.alertCaseSex ?? body.alert_case_sex) ?? "",
		alertCasePregnantDuration: num(
			body.alertCasePregnantDuration ?? body.alert_case_pregnant_duration
		),
		alertCaseVillage: str(body.alertCaseVillage ?? body.alert_case_village),
		alertCaseParish: str(body.alertCaseParish ?? body.alert_case_parish),
		alertCaseSubCounty: str(body.alertCaseSubCounty ?? body.alert_case_sub_county),
		alertCaseDistrict: str(body.alertCaseDistrict ?? body.alert_case_district),
		alertCaseNationality: str(
			body.alertCaseNationality ?? body.alert_case_nationality
		),
		alertCaseOccupation: str(
			body.alertCaseOccupation ?? body.alert_case_occupation
		),
		alertCaseHistoryOfTravel: str(
			body.alertCaseHistoryOfTravel ?? body.alert_case_history_of_travel
		),
		alertCaseTravelDetails: str(
			body.alertCaseTravelDetails ?? body.alert_case_travel_details
		),
		pointOfContactName: str(
			body.pointOfContactName ?? body.point_of_contact_name
		),
		pointOfContactRelationship: str(
			body.pointOfContactRelationship ?? body.point_of_contact_relationship
		),
		pointOfContactPhone: str(
			body.pointOfContactPhone ?? body.point_of_contact_phone
		),
		history: str(body.history),
		healthFacilityVisit: str(
			body.healthFacilityVisit ?? body.health_facility_visit
		),
		traditionalHealerVisit: str(
			body.traditionalHealerVisit ?? body.traditional_healer_visit
		),
		symptoms: str(body.symptoms),
		// Triage. NOTE: this normalizer is a strict whitelist — a field absent
		// here never reaches the tables, however faithfully the API returns it.
		numberAffected: num(body.numberAffected ?? body.number_affected) ?? null,
		priority: str(body.priority) ?? null,
		signalCode: str(body.signalCode ?? body.signal_code) ?? null,
		triageDecision: str(body.triageDecision ?? body.triage_decision) ?? null,
		triageReason: str(body.triageReason ?? body.triage_reason) ?? null,
		triageDuplicateOf:
			num(body.triageDuplicateOf ?? body.triage_duplicate_of) ?? null,
		verificationOutcome:
			str(body.verificationOutcome ?? body.verification_outcome) ?? null,
		responseActions: str(body.responseActions ?? body.response_actions) ?? null,
		verificationNote:
			str(body.verificationNote ?? body.verification_note) ?? null,
		verificationPendingReason:
			str(
				body.verificationPendingReason ?? body.verification_pending_reason
			) ?? null,
		verificationAttemptedAt:
			str(body.verificationAttemptedAt ?? body.verification_attempted_at) ??
			null,
		verificationAttemptedBy:
			str(body.verificationAttemptedBy ?? body.verification_attempted_by) ??
			null,
		verificationLevel:
			str(body.verificationLevel ?? body.verification_level) ?? null,
		discardReason: str(body.discardReason ?? body.discard_reason) ?? null,
		escalatedToFieldAt:
			str(body.escalatedToFieldAt ?? body.escalated_to_field_at) ?? null,
		escalatedToFieldBy:
			str(body.escalatedToFieldBy ?? body.escalated_to_field_by) ?? null,
		fieldVerificationRequest:
			str(body.fieldVerificationRequest ?? body.field_verification_request) ??
			null,
		fieldVerifiedAt: str(body.fieldVerifiedAt ?? body.field_verified_at) ?? null,
		fieldVerifiedBy: str(body.fieldVerifiedBy ?? body.field_verified_by) ?? null,
		fieldVerificationNote:
			str(body.fieldVerificationNote ?? body.field_verification_note) ?? null,
		riskLevel: str(body.riskLevel ?? body.risk_level) ?? null,
		riskSevere: boolOrNull(body.riskSevere ?? body.risk_severe),
		riskSpread: boolOrNull(body.riskSpread ?? body.risk_spread),
		riskControl: boolOrNull(body.riskControl ?? body.risk_control),
		riskAssessedAt: str(body.riskAssessedAt ?? body.risk_assessed_at) ?? null,
		riskAssessedBy: str(body.riskAssessedBy ?? body.risk_assessed_by) ?? null,
		riskLikelihood: str(body.riskLikelihood ?? body.risk_likelihood) ?? null,
		riskImpact: str(body.riskImpact ?? body.risk_impact) ?? null,
		riskHazardNote: str(body.riskHazardNote ?? body.risk_hazard_note) ?? null,
		riskExposureNote: str(body.riskExposureNote ?? body.risk_exposure_note) ?? null,
		riskContextNote: str(body.riskContextNote ?? body.risk_context_note) ?? null,
		riskTeamLead: str(body.riskTeamLead ?? body.risk_team_lead) ?? null,
		riskTeamMembers: str(body.riskTeamMembers ?? body.risk_team_members) ?? null,
		riskActionTaken:
			str(body.riskActionTaken ?? body.risk_action_taken) ?? null,
		riskEvacuationFacility:
			str(body.riskEvacuationFacility ?? body.risk_evacuation_facility) ?? null,
		riskEvacuationFacilityUid:
			str(
				body.riskEvacuationFacilityUid ?? body.risk_evacuation_facility_uid
			) ?? null,
		feedbackGivenAt: str(body.feedbackGivenAt ?? body.feedback_given_at) ?? null,
		feedbackBy: str(body.feedbackBy ?? body.feedback_by) ?? null,
		feedbackChannel: str(body.feedbackChannel ?? body.feedback_channel) ?? null,
		triagedAt: str(body.triagedAt ?? body.triaged_at) ?? null,
		triagedBy: str(body.triagedBy ?? body.triaged_by) ?? null,
		caseVerificationDesk: str(
			body.caseVerificationDesk ??
				body.case_verification_desk ??
				body.deskVerificationActions ??
				body.desk_verification_actions
		),
		fieldVerificationDecision: str(
			body.fieldVerificationDecision ??
				body.field_verification_decision ??
				body.fieldVerificationFeedback ??
				body.field_verification_feedback
		),
		fieldVerification: str(
			body.fieldVerification ??
				body.field_verification ??
				body.fieldVerificationFeedback ??
				body.field_verification_feedback
		),
		actions: str(
			body.actions ??
				body.caseVerificationDesk ??
				body.case_verification_desk ??
				body.deskVerificationActions ??
				body.desk_verification_actions
		),
		feedback: str(body.feedback),
		labSamplesCollected: str(
			body.labSamplesCollected ?? body.lab_samples_collected
		),
		labResult: str(body.labResult ?? body.lab_result),
		labResultDate: str(body.labResultDate ?? body.lab_result_date) ?? null,
		isHighlighted: bool(body.isHighlighted ?? body.is_highlighted),
		assignedTo: str(body.assignedTo ?? body.assigned_to),
		alertReportedBefore: str(
			body.alertReportedBefore ?? body.alert_reported_before
		),
		alertFrom: str(body.alertFrom ?? body.alert_from),
		verified: str(body.verified),
		comments: str(body.comments),
		verificationDate:
			str(body.verificationDate ?? body.verification_date) ?? null,
		verificationTime:
			str(body.verificationTime ?? body.verification_time) ?? null,
		response: str(body.response),
		narrative: str(body.narrative),
		facilityType: str(body.facilityType ?? body.facility_type),
		facility: str(body.facility),
		isVerified: bool(body.isVerified ?? body.is_verified),
		verifiedBy: str(body.verifiedBy ?? body.verified_by),
		region: str(body.region),
		caseCode: str(body.caseCode ?? body.case_code),
		forwardedAt: str(body.forwardedAt ?? body.forwarded_at) ?? null,
		isConfidential: bool(body.isConfidential ?? body.is_confidential),
		confidentialAt: str(body.confidentialAt ?? body.confidential_at) ?? null,
		confidentialBy: str(body.confidentialBy ?? body.confidential_by) ?? null,
		confidentialPeopleOnly: bool(body.confidentialPeopleOnly ?? body.confidential_people_only),
		confidentialDistrict: bool(body.confidentialDistrict ?? body.confidential_district),
		hiddenAfterSave: bool(body.hiddenAfterSave ?? body.hidden_after_save),
		restricted: bool(body.restricted),
		createdAt: str(body.createdAt ?? body.created_at),
		updatedAt: str(body.updatedAt ?? body.updated_at),
	};
}

export function normalizeAlertsList(rawItems: unknown[]): ApiAlert[] {
	return rawItems.map((item) => normalizeAlertFromApi(item));
}
