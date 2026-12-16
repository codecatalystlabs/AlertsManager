"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useCurrentUser } from "@/hooks/use-current-user";
import { can, PERM } from "@/lib/access";
import { useFacilities, useFacilityFacets, useInvalidateFacilities } from "@/hooks/use-facilities";
import { createFacility, deleteFacility, updateFacility, type Facility, type FacilityInput } from "@/lib/facilities";

const PAGE_SIZE = 25;

/** The empty form — a new facility starts active and otherwise blank. */
const EMPTY_FORM: FacilityInput = {
	uid: "",
	name: "",
	shortName: "",
	subCounty: "",
	district: "",
	region: "",
	level: "",
	ownership: "",
	status: "",
	reporting: "",
	active: true,
};

/** Facility register filters, form lifecycle and mutations. */
export function useFacilitiesManagement() {
	const { toast } = useToast();
	const user = useCurrentUser();
	const isAdmin = can(user, PERM.facilitiesManage);
	const invalidate = useInvalidateFacilities();

	const [search, setSearch] = useState("");
	const [debouncedSearch, setDebouncedSearch] = useState("");
	const [district, setDistrict] = useState("all");
	const [region, setRegion] = useState("all");
	const [subcounty, setSubcounty] = useState("all");
	const [level, setLevel] = useState("all");
	const [ownership, setOwnership] = useState("all");
	const [status, setStatus] = useState("all");
	const [page, setPage] = useState(0);

	// Debounced so typing a facility name is one request per pause, not one per
	// keystroke against an 8,700-row LIKE.
	useEffect(() => {
		const id = setTimeout(() => setDebouncedSearch(search.trim()), 300);
		return () => clearTimeout(id);
	}, [search]);

	// Any filter change invalidates the current page number — staying on page 12
	// of a result set that now has 2 pages shows an empty table.
	useEffect(() => {
		setPage(0);
	}, [debouncedSearch, district, region, subcounty, level, ownership, status]);

	// Region -> district is a strict hierarchy, so changing the region clears the
	// district outright rather than waiting for the facets to come back. Without
	// this the bar could sit on Region "Ankole" + District "Bukwo District" —
	// offerable, and matching nothing, because Bukwo is in Bugisu.
	const changeRegion = useCallback((value: string) => {
		setRegion(value);
		setDistrict("all");
		setSubcounty("all");
	}, []);
	// Same one level down: a division belongs to exactly one district.
	const changeDistrict = useCallback((value: string) => {
		setDistrict(value);
		setSubcounty("all");
	}, []);


	const query = useMemo(
		() => ({
			search: debouncedSearch,
			district,
			region,
			subcounty,
			level,
			ownership,
			status,
			limit: PAGE_SIZE,
			offset: page * PAGE_SIZE,
		}),
		[debouncedSearch, district, region, subcounty, level, ownership, status, page]
	);

	const { facilities, total, loading, validating, error, refetch } =
		useFacilities(query);
	// Facets take the SAME scope as the rows, so each dropdown only offers what
	// is still reachable — the cascade.
	const { facets } = useFacilityFacets(query);
	// The non-hierarchical filters can also strand: pick level "NRH", then a
	// district with no national referral hospital, and the bar shows a filter
	// that cannot match. Once the new facets arrive, drop any selection they no
	// longer contain. Guarded on `facets` being loaded so the first render — when
	// every list is still empty — does not wipe the user's filters.
	useEffect(() => {
		if (!facets) return;
		const drop = (
			value: string,
			available: string[],
			reset: (v: string) => void
		) => {
			if (value !== "all" && !available.includes(value)) reset("all");
		};
		drop(region, facets.regions, setRegion);
		drop(district, facets.districts, setDistrict);
		drop(subcounty, facets.subCounties, setSubcounty);
		drop(level, facets.levels, setLevel);
		drop(ownership, facets.ownerships, setOwnership);
		drop(status, facets.statuses, setStatus);
	}, [facets, region, district, subcounty, level, ownership, status]);

	const [formOpen, setFormOpen] = useState(false);
	const [editing, setEditing] = useState<Facility | null>(null);
	const [form, setForm] = useState<FacilityInput>(EMPTY_FORM);
	const [saving, setSaving] = useState(false);
	const [formError, setFormError] = useState<string | null>(null);
	const [deleting, setDeleting] = useState<Facility | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);
	const [deleteError, setDeleteError] = useState<string | null>(null);

	useEffect(() => setDeleteError(null), [deleting?.id]);

	const openCreate = useCallback(() => {
		setEditing(null);
		setForm(EMPTY_FORM);
		setFormError(null);
		setFormOpen(true);
	}, []);

	const openEdit = useCallback((facility: Facility) => {
		setEditing(facility);
		setForm({
			uid: facility.uid,
			name: facility.name,
			shortName: facility.shortName,
			subCounty: facility.subCounty,
			district: facility.district,
			region: facility.region,
			level: facility.level,
			ownership: facility.ownership,
			status: facility.status,
			reporting: facility.reporting,
			active: facility.active,
		});
		setFormError(null);
		setFormOpen(true);
	}, []);

	const handleSave = useCallback(async () => {
		setSaving(true);
		setFormError(null);
		try {
			if (editing) {
				await updateFacility(editing.id, form);
				toast({ title: `${form.name ?? editing.name} updated` });
			} else {
				await createFacility(form);
				toast({ title: `${form.name} added to the facility list` });
			}
			invalidate();
			void refetch();
			setFormOpen(false);
		} catch (err) {
			setFormError(err instanceof Error ? err.message : "Could not save the facility.");
		} finally {
			setSaving(false);
		}
	}, [editing, form, invalidate, refetch, toast]);

	/** Retire/restore — the non-destructive path, offered before deletion. */
	const toggleActive = useCallback(
		async (facility: Facility) => {
			try {
				await updateFacility(facility.id, { active: !facility.active });
				toast({
					title: facility.active
						? `${facility.name} retired`
						: `${facility.name} restored`,
					description: facility.active
						? "It stays on existing alerts but no longer appears in the pickers."
						: undefined,
				});
				invalidate();
				void refetch();
			} catch (err) {
				toast({
					title: "Could not update the facility",
					description: err instanceof Error ? err.message : undefined,
					variant: "destructive",
				});
			}
		},
		[invalidate, refetch, toast]
	);

	const handleDelete = useCallback(async () => {
		if (!deleting || isDeleting) return;
		setIsDeleting(true);
		setDeleteError(null);
		try {
			await deleteFacility(deleting.id);
			toast({ title: `${deleting.name} deleted` });
			invalidate();
			void refetch();
			setDeleting(null);
		} catch (err) {
			// The API refuses (409) when alerts name this facility. Surface that
			// verbatim and point at retiring rather than silently forcing.
			const message = err instanceof Error ? err.message : "Could not delete the facility. Please try again.";
			setDeleteError(message);
			toast({
				title: "Could not delete the facility",
				description: message,
				variant: "destructive",
			});
		} finally {
			setIsDeleting(false);
		}
	}, [deleting, isDeleting, invalidate, refetch, toast]);

	const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
	const showingFrom = total === 0 ? 0 : page * PAGE_SIZE + 1;
	const showingTo = Math.min(total, (page + 1) * PAGE_SIZE);

	const set = (patch: Partial<FacilityInput>) =>
		setForm((prev) => ({ ...prev, ...patch }));

	return {
		isAdmin, search, setSearch, district, region, subcounty, setSubcounty, level, setLevel, ownership,
		setOwnership, status, setStatus, page, setPage, changeRegion, changeDistrict, facilities, total, loading,
		validating, error, facets, formOpen, setFormOpen, editing, form, saving, formError, deleting,
		setDeleting, isDeleting, deleteError, openCreate, openEdit, handleSave, toggleActive, handleDelete,
		pageCount, showingFrom, showingTo, set,
	};
}
