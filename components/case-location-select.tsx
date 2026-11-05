"use client";

import useSWR from "swr";
import { Label } from "@/components/ui/label";
import { FieldHint } from "@/components/field-hint";
import { FieldMessage, RequiredMark } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fetchRegions,
  fetchDistrictUnits,
  fetchDistrictsByRegion,
  fetchSubcountiesByDistrict,
  type AdminUnitOption,
} from "@/lib/fetch-admin-units";

export interface CaseLocationValue {
  /** Region name (stored on the alert as `region`). */
  region: string;
  /** District name (stored as `alertCaseDistrict`). */
  district: string;
  /** Subcounty/division name (stored as `subCounty`/`alertCaseSubCounty`). */
  subcounty: string;
}

export interface CaseLocationSelectProps {
  value: CaseLocationValue;
  onChange: (value: CaseLocationValue) => void;
  disabled?: boolean;
  triggerClassName?: string;
  labelClassName?: string;
  /** Wrapper around each level's label + select; controls the label/field gap. */
  fieldClassName?: string;
  idPrefix?: string;
  /**
   * Drop the Region select and start the cascade at District. Every district is
   * offered up front and the region is DERIVED from the chosen one, so `region`
   * is still populated on the alert (REOC scoping and the map both read it) —
   * the reporter simply isn't asked for it. Used by the public self-report form,
   * where "which region is my district in?" is not a question a community
   * member should have to answer.
   */
  hideRegion?: boolean;
  /** Guidance shown from an info button on each level's label. */
  hints?: { region?: string; district?: string; subcounty?: string };
  /** Per-level validation messages, shown under the select and announced with it. */
  errors?: { region?: string; district?: string; subcounty?: string };
}

/**
 * Cascading Region → District → Division/Subcounty picker. Every option is
 * loaded from the backend admin-units API (no hardcoded lists): regions up
 * front, districts for the chosen region, subcounties for the chosen district.
 * All three are required. The component is fully controlled by `value` (names);
 * the IDs needed to fetch each level are derived from the loaded option lists,
 * so clearing `value` (e.g. on form reset) automatically resets the cascade.
 */
export function CaseLocationSelect({
  value,
  onChange,
  disabled,
  triggerClassName,
  labelClassName,
  fieldClassName = "space-y-1.5",
  idPrefix = "case-location",
  hideRegion = false,
  hints,
  errors,
}: CaseLocationSelectProps) {
  // All three levels are required wherever this picker is used; the mark and
  // aria-required come from here so no caller types "*" into a label.
  const a11y = (level: "region" | "district" | "subcounty") => ({
    "aria-required": true as const,
    "aria-invalid": errors?.[level] ? (true as const) : undefined,
    "aria-describedby": errors?.[level] ? `${idPrefix}-${level}-error` : undefined,
  });
  const levelError = (level: "region" | "district" | "subcounty") =>
    errors?.[level] ? (
      <FieldMessage id={`${idPrefix}-${level}-error`}>{errors[level]}</FieldMessage>
    ) : null;
  const {
    data: regions = [],
    isLoading: regionsLoading,
    error: regionsError,
  } = useSWR("admin-regions", fetchRegions);

  const regionId = regions.find((r) => r.name === value.region)?.id;

  // Region-first (default): only the chosen region's districts are loaded.
  // hideRegion: every district up front, since there is no region to scope by.
  const {
    data: districts = [],
    isLoading: districtsLoading,
    error: districtsError,
  } = useSWR(
    hideRegion
      ? ["admin-districts-all"]
      : regionId
        ? ["admin-districts", regionId]
        : null,
    () =>
      hideRegion
        ? fetchDistrictUnits()
        : fetchDistrictsByRegion(regionId as number),
  );

  const districtId = districts.find((d) => d.name === value.district)?.id;

  const {
    data: subcounties = [],
    isLoading: subcountiesLoading,
    error: subcountiesError,
  } = useSWR(districtId ? ["admin-subcounties", districtId] : null, () =>
    fetchSubcountiesByDistrict(districtId as number),
  );

  const errorMessage = (err: unknown) =>
    err
      ? err instanceof Error
        ? err.message
        : "Failed to load options"
      : null;

  // Keep a pre-existing value selectable even when it isn't in the loaded list
  // (e.g. editing a legacy alert whose district/subcounty predates this API, or
  // whose region isn't set yet so the child lists haven't loaded). This never
  // adds anything in the add flow, where values are always picked from the list.
  const withCurrent = (options: AdminUnitOption[], current: string) => {
    const merged = options.map((o) => ({ key: String(o.id), name: o.name }));
    if (current && !options.some((o) => o.name === current)) {
      merged.unshift({ key: `current:${current}`, name: current });
    }
    return merged;
  };

  /** Region name owning `districtName`, "" when it can't be resolved yet. */
  const regionNameForDistrict = (districtName: string) => {
    const district = districts.find((d) => d.name === districtName);
    if (!district?.regionId) return "";
    return regions.find((r) => r.id === district.regionId)?.name ?? "";
  };

  const regionOptions = withCurrent(regions, value.region);
  const districtOptions = withCurrent(districts, value.district);
  const subcountyOptions = withCurrent(subcounties, value.subcounty);

  return (
    <>
      {/* Region — hidden on the public form, where it is derived instead. */}
      {hideRegion ? null : (
        <div className={fieldClassName}>
          <div className="flex items-center gap-1.5">
            <Label htmlFor={`${idPrefix}-region`} className={labelClassName}>
              Region
              <RequiredMark />
            </Label>
            {hints?.region ? <FieldHint text={hints.region} /> : null}
          </div>
          <Select
            value={value.region || undefined}
            onValueChange={(region) =>
              // Region change invalidates the district and subcounty below it.
              onChange({ region, district: "", subcounty: "" })
            }
            disabled={disabled || regionsLoading}
          >
            <SelectTrigger
              id={`${idPrefix}-region`}
              className={triggerClassName}
              {...a11y("region")}
            >
              <SelectValue
                placeholder={
                  regionsLoading ? "Loading regions…" : "Select region"
                }
              />
            </SelectTrigger>
            <SelectContent>
              {regionOptions.map((region) => (
                <SelectItem key={region.key} value={region.name}>
                  {region.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {levelError("region")}
          {errorMessage(regionsError) ? (
            <p className="text-xs font-medium text-destructive">
              {errorMessage(regionsError)}
            </p>
          ) : null}
        </div>
      )}

      {/* District */}
      <div className={fieldClassName}>
        <div className="flex items-center gap-1.5">
          <Label htmlFor={`${idPrefix}-district`} className={labelClassName}>
            District
            <RequiredMark />
          </Label>
          {hints?.district ? <FieldHint text={hints.district} /> : null}
        </div>
        <Select
          value={value.district || undefined}
          onValueChange={(district) =>
            // District change invalidates the subcounty below it. With the
            // region select hidden, the region is back-filled from the
            // district so the alert still carries one.
            onChange({
              region: hideRegion
                ? regionNameForDistrict(district)
                : value.region,
              district,
              subcounty: "",
            })
          }
          disabled={
            disabled || (!hideRegion && !value.region) || districtsLoading
          }
        >
          <SelectTrigger
            id={`${idPrefix}-district`}
            className={triggerClassName}
            {...a11y("district")}
          >
            <SelectValue
              placeholder={
                !hideRegion && !value.region
                  ? "Select a region first"
                  : districtsLoading
                    ? "Loading districts…"
                    : "Select district"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {districtOptions.map((district) => (
              <SelectItem key={district.key} value={district.name}>
                {district.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {levelError("district")}
        {errorMessage(districtsError) ? (
          <p className="text-xs font-medium text-destructive">
            {errorMessage(districtsError)}
          </p>
        ) : null}
      </div>

      {/* Division / Subcounty */}
      <div className={fieldClassName}>
        <div className="flex items-center gap-1.5">
          <Label htmlFor={`${idPrefix}-subcounty`} className={labelClassName}>
            Division / subcounty
            <RequiredMark />
          </Label>
          {hints?.subcounty ? <FieldHint text={hints.subcounty} /> : null}
        </div>
        <Select
          value={value.subcounty || undefined}
          onValueChange={(subcounty) => onChange({ ...value, subcounty })}
          disabled={disabled || !value.district || subcountiesLoading}
        >
          <SelectTrigger
            id={`${idPrefix}-subcounty`}
            className={triggerClassName}
            {...a11y("subcounty")}
          >
            <SelectValue
              placeholder={
                !value.district
                  ? "Select a district first"
                  : subcountiesLoading
                    ? "Loading divisions…"
                    : "Select division/subcounty"
              }
            />
          </SelectTrigger>
          <SelectContent>
            {subcountyOptions.map((subcounty) => (
              <SelectItem key={subcounty.key} value={subcounty.name}>
                {subcounty.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {levelError("subcounty")}
        {errorMessage(subcountiesError) ? (
          <p className="text-xs font-medium text-destructive">
            {errorMessage(subcountiesError)}
          </p>
        ) : null}
      </div>
    </>
  );
}
