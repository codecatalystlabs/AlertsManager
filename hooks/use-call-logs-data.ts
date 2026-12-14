import { altCode } from "@/lib/alt-code";
import { useState, useCallback, useMemo, useRef } from 'react';
import useSWR from 'swr';
import type { ColumnFiltersState } from '@tanstack/react-table';
import { AuthService } from '@/lib/auth';
import { exportAlertsToCsv, exportAlertsToExcel } from '@/lib/alert-export';
import {
    CALL_LOGS_CONFIG,
    CALL_LOGS_INITIAL_FILTERS,
    type CallLogsFilterState,
} from '@/constants/call-logs';
import {
    fetchAlertDiscardLevels,
    fetchAlertOrigins,
    fetchAlertsPage,
    fetchAlertsStats,
    type AlertDiscardLevelCounts,
    type AlertOriginCounts,
    type AlertsListParams,
} from '@/lib/fetch-alerts';
import { columnFiltersToAlertParams } from '@/lib/alert-column-filters';
import { STAGE_DISCARDED, STAGE_PROCESSED, stageLabel } from '@/lib/pipeline';
import { sourceFilterValues } from '@/lib/source-of-alert';
import { isSignalOrigin, signalOriginLabel } from '@/lib/signal-origin';
import { discardLevelLabel, isDiscardLevel } from '@/lib/discard-level';
import { useInvalidateAlerts } from '@/hooks/use-invalidate-alerts';
import { describePicks, toListParam } from '@/lib/location-filter';

/** Server-side sort selection for the call-logs list. */
export interface CallLogsSort {
    /** Sort column key understood by the API; "" = server default (newest first). */
    by: string;
    order: 'asc' | 'desc';
}

/**
 * The register opens with signals MOVED IN FROM A FEED on top, most recently
 * moved first, then the usual newest-signal-first order.
 *
 * A forwarded signal keeps the feed's own event date, which is routinely months
 * old, so plain `date DESC` buries a signal the moment somebody moves it — the
 * one action whose entire purpose is to put it in front of a triage officer.
 * Sorting any column from the table header replaces this, as it should.
 */
export const CALL_LOGS_DEFAULT_SORT: CallLogsSort = {
    by: 'forwarded_first',
    order: 'desc',
};

export interface AlertLog {
    id: number;
    status: string;
    date: string;
    time: string;
    callTaker: string;
    cifNo: string;
    personReporting: string;
    village: string;
    subCounty: string;
    contactNumber: string;
    sourceOfAlert: string;
    channelOfReporting?: string;
    /** Minimum dataset item 4: estimated number affected. null = reporter did not know. */
    numberAffected?: number | null;
    /** Triage priority (High/Medium/Low). Absent = not yet triaged. */
    priority?: string | null;
    /**
     * Which Annex I / Annex II signal this report matches (CH1, FH3, CE4…),
     * named at triage. Absent = matched nothing on the list, which the
     * guidelines treat as a valid signal rather than a gap.
     */
    signalCode?: string | null;
    /**
     * Which exit the signal took at the triage gate: "Forwarded to
     * Verification" | "Logged" | "Discarded". Absent = not yet triaged.
     */
    triageDecision?: string | null;
    /** Why that decision was reached (required when the signal leaves the pipeline). */
    triageReason?: string | null;
    /** The earlier signal this one duplicates, when discarded as a duplicate. */
    triageDuplicateOf?: number | null;
    triagedAt?: string | null;
    triagedBy?: string | null;
    /** Verification outcome: Confirmed | Discarded | Escalated to Field. */
    verificationOutcome?: string | null;
    /** The verifier's description of the decision. Mandatory on every conclusion. */
    verificationNote?: string | null;
    /** Comma-joined response actions taken. */
    responseActions?: string | null;
    /** Which level reached the outcome: "Desk" | "Field". */
    verificationLevel?: string | null;
    /** Why it was discarded, from DISCARD_REASONS. */
    discardReason?: string | null;
    /** The desk → field handover: when, by whom, and what was asked for. */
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
    /** Risk-assessment worksheet. */
    riskLikelihood?: string | null;
    riskImpact?: string | null;
    riskHazardNote?: string | null;
    riskExposureNote?: string | null;
    riskContextNote?: string | null;
    riskTeamLead?: string | null;
    riskTeamMembers?: string | null;
    /** "What action have you taken?" — the last question on the risk form. */
    riskActionTaken?: string | null;
    riskEvacuationFacility?: string | null;
    riskEvacuationFacilityUid?: string | null;
    /** Reporter feedback (EBS step 7). */
    feedbackGivenAt?: string | null;
    feedbackBy?: string | null;
    feedbackChannel?: string | null;
    alertCaseName: string;
    alertCaseAge: number;
    alertCaseSex: string;
    alertCasePregnantDuration: number;
    alertCaseVillage: string;
    alertCaseParish: string;
    alertCaseSubCounty: string;
    alertCaseDistrict: string;
    alertCaseNationality: string;
    alertCaseOccupation?: string;
    /** Whether a death was due to trauma; null = not recorded. Only set when status is Dead. */
    isTraumaDeath?: boolean | null;
    /** "Yes" / "No"; absent = not answered. */
    alertCaseHistoryOfTravel?: string;
    alertCaseTravelDetails?: string;
    pointOfContactName: string;
    pointOfContactRelationship: string;
    pointOfContactPhone: string;
    history: string;
    healthFacilityVisit: string;
    traditionalHealerVisit: string;
    symptoms: string;
    actions: string;
    caseVerificationDesk: string;
    fieldVerification: string;
    fieldVerificationDecision: string;
    feedback: string;
    labSamplesCollected?: string;
    labResult: string;
    labResultDate: string | null;
    isHighlighted: boolean;
    assignedTo: string;
    alertReportedBefore: string;
    alertFrom: string;
    verified: string;
    comments: string;
    verificationDate: string;
    verificationTime: string;
    response: string;
    narrative: string;
    facilityType: string;
    facility: string;
    isVerified: boolean;
    verifiedBy: string;
    region: string;
    /** When it was moved or logged in from a feed; null if logged directly. */
    forwardedAt?: string | null;
    /** Confidential: visible only inside its own district. */
    isConfidential?: boolean;
    confidentialAt?: string | null;
    confidentialBy?: string | null;
    /** Limited to named people of its district (lib/confidential.ts). */
    confidentialPeopleOnly?: boolean;
    /** In a confidential district whose list names the viewer (lib/confidential.ts). */
    confidentialDistrict?: boolean;
    /** A locked placeholder for a confidential signal the viewer cannot open. */
    restricted?: boolean;
    createdAt: string;
    updatedAt: string;
}

type CallLogsFilters = CallLogsFilterState;

interface CallLogsStats {
    alive: number;
    other: number;
    verified: number;
    pending: number;
}

interface CallLogsPagination {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

interface UseCallLogsDataReturn {
    alerts: AlertLog[];
    /** Signals per origin in the current view, for the "Came in via" chips. */
    originCounts: AlertOriginCounts | null;
    /** Discards per level, for the Discarded Events chips; null off that list. */
    discardLevelCounts: AlertDiscardLevelCounts | null;
    filteredAlerts: AlertLog[];
    stats: CallLogsStats;
    filters: CallLogsFilters;
    sort: CallLogsSort;
    pagination: CallLogsPagination;
    loading: boolean;
    isValidating: boolean;
    error: string | null;
    selectedAlert: AlertLog | null;
    /** Per-column header filters (server-side; scope the whole dataset). */
    columnFilters: ColumnFiltersState;
    /** Increments on clearFilters so the table can reset its own header-filter UI. */
    filtersResetKey: number;
    setColumnFilters: (filters: ColumnFiltersState) => void;
    setFilters: (filters: Partial<CallLogsFilters>) => void;
    setSort: (sort: CallLogsSort) => void;
    setSelectedAlert: (alert: AlertLog | null) => void;
    setPage: (page: number) => void;
    setPageSize: (limit: number) => void;
    refetch: () => Promise<void>;
    deleteAlert: (alertId: number) => Promise<void>;
    exportToExcel: () => Promise<void>;
    exportToCSV: () => void;
    /**
     * "Export All Signals" (offered on the Risk Assessed list): every signal
     * that has been triaged, verified AND risk-assessed, as the full case
     * record (Excel), whether or not feedback has been given.
     */
    exportProcessedToExcel: () => Promise<void>;
    /** Which export is currently running (drives the header's loading state). */
    exporting: ExportKind | null;
    clearFilters: () => void;
}

function toApiParams(
    filters: CallLogsFilters,
    page: number,
    limit: number,
    options: { sort?: CallLogsSort } = {}
): AlertsListParams {
    const params: AlertsListParams = { page, limit };

    // Verified status is a first-class server filter, on the dashboard's
    // definition of "verified" (an outcome recorded, not escalated to the
    // field) — not the is_verified flag, which put 12,834 signals under
    // "Verified" here against the dashboard's 13,353.
    if (filters.verification === 'verified') {
        params.verified = 'yes';
    } else if (filters.verification === 'pending') {
        params.verified = 'no';
    }

    if (filters.regions.length) {
        params.region = toListParam(filters.regions);
    }

    if (filters.districts.length) {
        params.district = toListParam(filters.districts);
    }

    if (filters.divisions.length) {
        params.division = toListParam(filters.divisions);
    }

    // A disease scope carried in from the dashboard (?disease=): the same
    // canonical match the dashboard counted with.
    if (filters.disease && filters.disease !== 'all') {
        params.disease = filters.disease;
    }
    if (filters.fromDate) {
        params.from_date = filters.fromDate;
    }
    if (filters.toDate) {
        params.to_date = filters.toDate;
    }

    // Map every status filter to a SERVER param so it scopes the whole dataset
    // (and the pagination totals/cards), not just the loaded page. "other" =
    // any status that isn't Alive (incl. NULL/blank) → status_not=Alive.
    const statusMap: Record<string, string> = {
        alive: 'Alive',
        dead: 'Dead',
        unknown: 'Unknown',
    };
    if (filters.status === 'other') {
        params.status_not = 'Alive';
    } else if (filters.status && statusMap[filters.status]) {
        params.status = statusMap[filters.status];
    }

    // Source: expand the canonical label to every raw alias it merges, so the
    // server IN-filter also matches legacy stored values (e.g. "Community
    // Member" for "Community"). Mirrors normalizeSourceOfAlert on the client.
    if (filters.source && filters.source !== 'all') {
        params.source = sourceFilterValues(filters.source).join(',');
    }

    // Which door the signal came in through (the "Came in via" chips).
    if (filters.origin && filters.origin !== 'all') {
        params.origin = filters.origin;
    }

    // Which level discarded the signal (the Discarded Events chips). Only on
    // that list: anywhere else a level would silently empty the queue.
    if (filters.stage === STAGE_DISCARDED && isDiscardLevel(filters.discardLevel)) {
        params.discard_level = filters.discardLevel;
    }

    // Only the confidential signals (the Confidential chip). The server
    // ignores it for anyone who cannot see them — they hold placeholders.
    if (filters.confidential === 'yes') {
        params.confidential = 'yes';
    }

    // Free-text search now runs server-side (scans the whole dataset, not just
    // the current page).
    const search = filters.search.trim();
    if (search) {
        params.search = search;
    }

    if (filters.sex && filters.sex !== 'all') {
        params.sex = filters.sex;
    }

    const ageMin = parseInt(filters.ageMin, 10);
    if (!Number.isNaN(ageMin)) {
        params.age_min = ageMin;
    }
    const ageMax = parseInt(filters.ageMax, 10);
    if (!Number.isNaN(ageMax)) {
        params.age_max = ageMax;
    }

    // Triage priority. "untriaged" is a real value the server understands, not
    // the absence of a filter — it is how a focal person finds the queue of
    // signals nobody has assessed yet.
    if (filters.priority && filters.priority !== 'all') {
        params.priority = filters.priority;
    }
    // Triage decision. Same shape, and "untriaged" is likewise a real value:
    // the register has to be able to show what was DISCARDED, or the
    // guideline's "discard and record" quietly becomes "discard".
    if (filters.triageDecision && filters.triageDecision !== 'all') {
        params.triage_decision = filters.triageDecision;
    }
    // Pipeline stage queue. Server-side, and deliberately NOT clearable from the
    // filter bar: it is which gate you are standing at, and the URL owns it.
    if (filters.stage) {
        params.stage = filters.stage;
    }

    if (filters.callTaker.trim()) {
        params.call_taker = filters.callTaker.trim();
    }
    if (filters.assignedTo.trim()) {
        params.assigned_to = filters.assignedTo.trim();
    }
    if (filters.verifiedBy.trim()) {
        params.verified_by = filters.verifiedBy.trim();
    }

    if (options.sort?.by) {
        params.sort_by = options.sort.by;
        params.order = options.sort.order;
    }

    return params;
}

function applyClientFilters(alerts: AlertLog[], filters: CallLogsFilters): AlertLog[] {
    const search = filters.search.trim().toLowerCase();
    const callTaker = filters.callTaker.trim().toLowerCase();
    const assignedTo = filters.assignedTo.trim().toLowerCase();
    const verifiedBy = filters.verifiedBy.trim().toLowerCase();
    const ageMin = parseInt(filters.ageMin, 10);
    const ageMax = parseInt(filters.ageMax, 10);

    return alerts.filter((alert) => {
        // Verification is filtered server-side (params.verified), on a
        // definition the row's is_verified flag does not share; re-filtering
        // here on the flag would drop rows the server matched.
        const matchesVerification = true;

        // Status (including "other" = not Alive) is now fully server-side via the
        // status / status_not params, so it scopes the whole dataset and the
        // pagination totals. Re-filtering here would only risk dropping rows the
        // server already matched (e.g. case differences), so this is a no-op.
        const matchesStatus = true;

        const matchesSource =
            filters.source === 'all' ||
            (alert.sourceOfAlert ?? '').toLowerCase() === filters.source.toLowerCase();

        // Mirrors the server-side search columns so a row the API matched is
        // never wrongly dropped when this page-level filter re-runs.
        const matchesSearch =
            search === '' ||
            (alert.personReporting ?? '').toLowerCase().includes(search) ||
            (alert.alertCaseName ?? '').toLowerCase().includes(search) ||
            (alert.cifNo ?? '').toLowerCase().includes(search) ||
            (alert.contactNumber ?? '').toLowerCase().includes(search) ||
            (alert.alertCaseDistrict ?? '').toLowerCase().includes(search) ||
            (alert.id?.toString() ?? '').includes(search);

        const matchesSex =
            filters.sex === 'all' ||
            (alert.alertCaseSex ?? '').toLowerCase() === filters.sex.toLowerCase();

        const age =
            typeof alert.alertCaseAge === 'number' ? alert.alertCaseAge : NaN;
        const matchesAgeMin =
            Number.isNaN(ageMin) || (!Number.isNaN(age) && age >= ageMin);
        const matchesAgeMax =
            Number.isNaN(ageMax) || (!Number.isNaN(age) && age <= ageMax);

        const matchesCallTaker =
            callTaker === '' ||
            (alert.callTaker ?? '').toLowerCase().includes(callTaker);
        const matchesAssignedTo =
            assignedTo === '' ||
            (alert.assignedTo ?? '').toLowerCase().includes(assignedTo);
        const matchesVerifiedBy =
            verifiedBy === '' ||
            (alert.verifiedBy ?? '').toLowerCase().includes(verifiedBy);

        return (
            matchesVerification &&
            matchesStatus &&
            matchesSource &&
            matchesSearch &&
            matchesSex &&
            matchesAgeMin &&
            matchesAgeMax &&
            matchesCallTaker &&
            matchesAssignedTo &&
            matchesVerifiedBy
        );
    });
}

/**
 * Human-readable tokens describing the active filters, woven into the export
 * filename so a downloaded file says what it contains (e.g.
 * signal_logs_export_Kampala_Central_verified_2026-01-01_to_2026-03-31.csv).
 * Free-text filters (search, staff names) are omitted to keep names clean.
 */
function buildExportFilterTokens(filters: CallLogsFilters): string[] {
    const tokens: string[] = [];
    // The stage FIRST, because it is the widest cut: a file of 525 discards and
    // a file of the whole register are the same download until the name says
    // which. sanitizeToken turns "Awaiting verification" into
    // "Awaiting-verification", so the label can be the human one.
    const stage = stageLabel(filters.stage);
    if (stage) tokens.push(stage);
    // Several picks name themselves up to two, then count ("3 districts"),
    // so a long pick list cannot push the dates off the end of the name.
    for (const [picks, noun] of [
        [filters.regions, 'region'],
        [filters.districts, 'district'],
        [filters.divisions, 'division'],
    ] as const) {
        const label = describePicks(picks, noun, { separator: '+' });
        if (label) tokens.push(label);
    }
    if (filters.status && filters.status !== 'all') tokens.push(filters.status);
    if (filters.verification && filters.verification !== 'all') {
        tokens.push(filters.verification);
    }
    if (filters.source && filters.source !== 'all') tokens.push(filters.source);
    if (filters.disease && filters.disease !== 'all') tokens.push(filters.disease.replace(/,/g, '+'));
    if (isSignalOrigin(filters.origin)) tokens.push(signalOriginLabel(filters.origin));
    if (filters.stage === STAGE_DISCARDED && isDiscardLevel(filters.discardLevel)) {
        tokens.push(discardLevelLabel(filters.discardLevel));
    }
    if (filters.confidential === 'yes') tokens.push('Confidential');
    if (filters.sex && filters.sex !== 'all') tokens.push(filters.sex);
    if (filters.ageMin || filters.ageMax) {
        tokens.push(`age${filters.ageMin || '0'}-${filters.ageMax || 'max'}`);
    }
    return tokens;
}

/** The downloads the header offers; drives its button spinners. */
export type ExportKind = 'csv' | 'excel' | 'processed';

// Walk every page of one query. A single huge `limit` is unreliable because
// the backend caps page size (this is why exports were silently truncated to
// ~9 days). Page through until done.
const EXPORT_PAGE_LIMIT = 500;
const MAX_EXPORT_PAGES = 200; // safety cap → up to 100k rows

async function collectExportRows(
    paramsForPage: (page: number) => AlertsListParams
): Promise<AlertLog[]> {
    const fetchExportPage = (targetPage: number) =>
        fetchAlertsPage(paramsForPage(targetPage));

    const first = await fetchExportPage(1);
    const collected: AlertLog[] = [...(first.data as AlertLog[])];

    const lastPage = Math.min(Math.max(first.totalPages, 1), MAX_EXPORT_PAGES);

    if (lastPage > 1) {
        const rest = await Promise.all(
            Array.from({ length: lastPage - 1 }, (_, index) =>
                fetchExportPage(index + 2)
            )
        );
        for (const pageResult of rest) {
            collected.push(...(pageResult.data as AlertLog[]));
        }
    }

    return collected;
}

async function fetchCallLogsPage(
    filters: CallLogsFilters,
    sort: CallLogsSort,
    page: number,
    limit: number,
    columnFilters: ColumnFiltersState
): Promise<CallLogsPagination & { data: AlertLog[] }> {
    // Every filter (verified status + per-column header filters included) is
    // applied server-side, so a single page request is enough — the returned
    // pagination total already reflects the active filters.
    const result = await fetchAlertsPage({
        ...toApiParams(filters, page, limit, { sort }),
        ...columnFiltersToAlertParams(columnFilters),
    });
    return {
        ...result,
        data: result.data as AlertLog[],
    };
}

export const useCallLogsData = (): UseCallLogsDataReturn => {
    const [filters, setFiltersState] = useState<CallLogsFilters>({
        ...CALL_LOGS_INITIAL_FILTERS,
    });
    const [sort, setSortState] = useState<CallLogsSort>({
        ...CALL_LOGS_DEFAULT_SORT,
    });
    const [selectedAlert, setSelectedAlert] = useState<AlertLog | null>(null);
    const [columnFilters, setColumnFiltersState] = useState<ColumnFiltersState>([]);
    // Bumped on clearFilters so the DataTable resets its own header-filter UI.
    const [filtersResetKey, setFiltersResetKey] = useState(0);
    const [page, setPageState] = useState(1);
    const [limit, setLimitState] = useState<number>(CALL_LOGS_CONFIG.ITEMS_PER_PAGE);
    const [exporting, setExporting] = useState<ExportKind | null>(null);

    const filtersRef = useRef(filters);
    filtersRef.current = filters;
    const sortRef = useRef(sort);
    sortRef.current = sort;
    const columnFiltersRef = useRef(columnFilters);
    columnFiltersRef.current = columnFilters;

    const invalidateAlerts = useInvalidateAlerts();

    // Keep the "alerts" root so alert mutations invalidate this view too.
    const { data, error: swrError, isLoading, isValidating, mutate } = useSWR(
        ['alerts', 'call-logs', filters, sort, page, limit, columnFilters] as const,
        ([, , currentFilters, currentSort, currentPage, currentLimit, currentColumnFilters]) =>
            fetchCallLogsPage(currentFilters, currentSort, currentPage, currentLimit, currentColumnFilters),
        { keepPreviousData: true }
    );

    // Summary cards count the whole filtered dataset (server-side aggregate),
    // not just the current page. Keyed on filters only — page/limit/sort don't
    // change the totals, so paging the table doesn't refetch the stats. Shares
    // the "alerts" root so alert mutations revalidate the cards too.
    const { data: statsData } = useSWR(
        ['alerts', 'call-logs-stats', filters, columnFilters] as const,
        ([, , currentFilters, currentColumnFilters]) =>
            fetchAlertsStats({
                ...toApiParams(currentFilters, 1, 1),
                ...columnFiltersToAlertParams(currentColumnFilters),
            }),
        { keepPreviousData: true }
    );

    // Counts for the "Came in via" chips: the current view with every filter
    // EXCEPT origin (the server ignores it), so each chip keeps its number
    // while another is selected. Keyed without origin for the same reason —
    // switching chips must not refetch the counts.
    const originScope = useMemo(
        () => ({ ...filters, origin: 'all' }),
        [filters]
    );
    const { data: originCounts } = useSWR(
        ['alerts', 'call-logs-origins', originScope, columnFilters] as const,
        ([, , currentFilters, currentColumnFilters]) =>
            fetchAlertOrigins({
                ...toApiParams(currentFilters, 1, 1),
                ...columnFiltersToAlertParams(currentColumnFilters),
            }),
        { keepPreviousData: true }
    );

    // Counts for the Discarded Events level chips, same scheme as the origin
    // chips. Fetched only on that list (a null key skips the request).
    const discardLevelScope = useMemo(
        () => ({ ...filters, discardLevel: 'all' }),
        [filters]
    );
    const { data: discardLevelCounts } = useSWR(
        filters.stage === STAGE_DISCARDED
            ? (['alerts', 'call-logs-discard-levels', discardLevelScope, columnFilters] as const)
            : null,
        ([, , currentFilters, currentColumnFilters]) =>
            fetchAlertDiscardLevels({
                ...toApiParams(currentFilters, 1, 1),
                ...columnFiltersToAlertParams(currentColumnFilters),
            }),
        { keepPreviousData: true }
    );

    const alerts = useMemo(() => (data?.data ?? []) as AlertLog[], [data]);

    const pagination: CallLogsPagination = {
        page: data?.page ?? page,
        limit: data?.limit ?? limit,
        total: data?.total ?? 0,
        totalPages: data?.totalPages ?? 1,
    };

    const error = swrError
        ? swrError instanceof Error
            ? swrError.message
            : 'Failed to fetch signal logs'
        : null;

    // The current view, exactly as the table shows it: tab, filter bar and
    // per-column header filters.
    const loadAlertsForExport = useCallback(async (): Promise<AlertLog[]> => {
        const rows = await collectExportRows((targetPage) => ({
            ...toApiParams(filtersRef.current, targetPage, EXPORT_PAGE_LIMIT, {
                sort: sortRef.current,
            }),
            ...columnFiltersToAlertParams(columnFiltersRef.current),
        }));
        return applyClientFilters(rows, filtersRef.current);
    }, []);

    // Every signal that has been through all three mandatory gates — triaged,
    // verified and risk-assessed — whichever tab the page is standing on. The
    // filter bar's own refinements (date range, geography, status, source,
    // search…) still apply, because they are visible and deliberate; the tab
    // (the stage + verification pair the URL owns) and the per-column header
    // filters do not, because they are the view rather than a selection, and
    // the point of this download is to leave the view behind.
    const processedExportFilters = useCallback(
        (): CallLogsFilters => ({
            ...filtersRef.current,
            stage: STAGE_PROCESSED,
            verification: 'all',
        }),
        []
    );

    const loadProcessedForExport = useCallback(async (): Promise<AlertLog[]> => {
        const filters = processedExportFilters();
        const rows = await collectExportRows((targetPage) =>
            toApiParams(filters, targetPage, EXPORT_PAGE_LIMIT, {
                sort: sortRef.current,
            })
        );
        return applyClientFilters(rows, filters);
    }, [processedExportFilters]);

    const deleteAlert = useCallback(
        async (alertId: number) => {
            const confirmed = confirm(
                `Are you sure you want to delete alert ${altCode(alertId)}? This action cannot be undone.`
            );

            if (!confirmed) return;

            try {
                await AuthService.deleteAlert(alertId);
                await invalidateAlerts();
            } catch (err) {
                console.error('Failed to delete alert:', err);
                throw err;
            }
        },
        [invalidateAlerts]
    );

    const setFilters = useCallback((newFilters: Partial<CallLogsFilters>) => {
        setFiltersState((current) => ({ ...current, ...newFilters }));
        setPageState(1);
    }, []);

    const setColumnFilters = useCallback((next: ColumnFiltersState) => {
        // A column filter re-scopes the whole dataset, so reset to the first page.
        setColumnFiltersState(next);
        setPageState(1);
    }, []);

    const setSort = useCallback((nextSort: CallLogsSort) => {
        setSortState(nextSort);
        setPageState(1);
    }, []);

    // Clear resets the FILTERS, not the view. The stage and verification pair is
    // owned by the register's tabs (and the URL behind them), so wiping them here
    // would leave the Untriaged tab highlighted above a list of everything.
    const clearFilters = useCallback(() => {
        setFiltersState((prev) => ({
            ...CALL_LOGS_INITIAL_FILTERS,
            stage: prev.stage,
            verification: prev.verification,
        }));
        setSortState({ ...CALL_LOGS_DEFAULT_SORT });
        setColumnFiltersState([]);
        setFiltersResetKey((k) => k + 1);
        setPageState(1);
    }, []);

    const setPage = useCallback((nextPage: number) => {
        setPageState(nextPage);
    }, []);

    const setPageSize = useCallback((nextLimit: number) => {
        setLimitState(nextLimit);
        setPageState(1);
    }, []);

    const filteredAlerts = useMemo(
        () => applyClientFilters(alerts, filters),
        [alerts, filters]
    );

    const stats = useMemo(
        (): CallLogsStats => ({
            alive: statsData?.alive ?? 0,
            other: statsData?.other ?? 0,
            verified: statsData?.verified ?? 0,
            pending: statsData?.pending ?? 0,
        }),
        [statsData]
    );

    const exportPrefix = CALL_LOGS_CONFIG.EXPORT_FILENAME_PREFIX;

    const exportToCSV = useCallback(async () => {
        setExporting('csv');
        try {
            const rows = await loadAlertsForExport();
            const exported = exportAlertsToCsv(rows, exportPrefix, {
                range: {
                    from: filtersRef.current.fromDate,
                    to: filtersRef.current.toDate,
                },
                tokens: buildExportFilterTokens(filtersRef.current),
            });
            if (!exported) {
                window.alert(
                    'No records to export. Adjust your filters or refresh the data.'
                );
            }
        } catch (err) {
            console.error('CSV export failed:', err);
            window.alert('Failed to export CSV file. Please try again.');
        } finally {
            setExporting(null);
        }
    }, [loadAlertsForExport, exportPrefix]);

    const exportToExcel = useCallback(async () => {
        setExporting('excel');
        try {
            const rows = await loadAlertsForExport();
            const exported = await exportAlertsToExcel(
                rows,
                exportPrefix,
                'Signal Logs',
                {
                    range: {
                        from: filtersRef.current.fromDate,
                        to: filtersRef.current.toDate,
                    },
                    tokens: buildExportFilterTokens(filtersRef.current),
                }
            );
            if (!exported) {
                window.alert(
                    'No records to export. Adjust your filters or refresh the data.'
                );
            }
        } catch (err) {
            console.error('Excel export failed:', err);
            window.alert('Failed to export Excel file. Please try again.');
        } finally {
            setExporting(null);
        }
    }, [loadAlertsForExport, exportPrefix]);

    const exportProcessedToExcel = useCallback(async () => {
        setExporting('processed');
        try {
            const rows = await loadProcessedForExport();
            // Named by the filter bar only: the stage is the prefix's whole point,
            // so it is not repeated as a token.
            const named = { ...processedExportFilters(), stage: '' };
            const exported = await exportAlertsToExcel(
                rows,
                CALL_LOGS_CONFIG.PROCESSED_EXPORT_FILENAME_PREFIX,
                'Processed Signals',
                {
                    range: { from: named.fromDate, to: named.toDate },
                    tokens: buildExportFilterTokens(named),
                }
            );
            if (!exported) {
                window.alert(
                    'No processed signals to export — nothing matching your filters has been triaged, verified and risk-assessed yet.'
                );
            }
        } catch (err) {
            console.error('Processed-signals export failed:', err);
            window.alert('Failed to export processed signals. Please try again.');
        } finally {
            setExporting(null);
        }
    }, [loadProcessedForExport, processedExportFilters]);

    const refetch = useCallback(async () => {
        await mutate();
    }, [mutate]);

    return {
        alerts,
        originCounts: originCounts ?? null,
        discardLevelCounts:
            filters.stage === STAGE_DISCARDED ? (discardLevelCounts ?? null) : null,
        filteredAlerts,
        stats,
        filters,
        sort,
        pagination,
        loading: isLoading,
        isValidating,
        error,
        selectedAlert,
        columnFilters,
        filtersResetKey,
        setColumnFilters,
        setFilters,
        setSort,
        setSelectedAlert,
        setPage,
        setPageSize,
        refetch,
        deleteAlert,
        exportToExcel,
        exportToCSV,
        exportProcessedToExcel,
        exporting,
        clearFilters,
    };
};
