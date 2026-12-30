/**
 * What the poesGo table and the dashboard's point-of-entry section share:
 * the filters, as a URL carries them and as the API takes them.
 *
 *   node --experimental-strip-types lib/poesgo-filters.test.ts
 *
 * WHY: a dashboard bar links to "the alerts it counted", so the link, the
 * table's own URL and the API query must all spell a filter the same way, and a
 * hand-edited URL must never reach the server as something it refuses.
 */
import { registerHooks } from "node:module";

registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith(".") && !specifier.endsWith(".ts")) {
			return nextResolve(`${specifier}.ts`, context);
		}
		return nextResolve(specifier, context);
	},
});

const {
	EMPTY_POESGO_FILTERS,
	countPoesgoFilters,
	describePoesgoFilters,
	poesgoFiltersFromParams,
	poesgoFiltersToParams,
	poesgoStageName,
	poesgoTableHref,
	withPick,
} = await import("./poesgo-filters.ts");

let passed = 0;
function check(name: string, actual: unknown, expected: unknown): void {
	const a = JSON.stringify(actual);
	const e = JSON.stringify(expected);
	if (a !== e) {
		console.error(`FAIL: ${name}\n  expected: ${e}\n  actual:   ${a}`);
		process.exit(1);
	}
	passed += 1;
}

const params = (q: string) => new URLSearchParams(q);

// Nothing set, nothing written.
check("empty filters make an empty query", poesgoFiltersToParams(EMPTY_POESGO_FILTERS).toString(), "");
check("empty filters count as none", countPoesgoFilters(EMPTY_POESGO_FILTERS), 0);
check("the bare table link carries nothing", poesgoTableHref(), "/dashboard/poe-alerts");

// A URL round-trips.
const url = "from_date=2026-12-01&to_date=2026-12-17&region=Bukedi&district=Busia+District%2CTororo+District&poe=UG-BSA&risk=CRITICAL%2CHIGH&status=OPEN&landing=assessed&stage=risk%2Calert";
const parsed = poesgoFiltersFromParams(params(url));
check("dates are read", [parsed.fromDate, parsed.toDate], ["2026-12-01", "2026-12-17"]);
check("lists are split", parsed.districts, ["Busia District", "Tororo District"]);
check("risk is upper case", parsed.risks, ["CRITICAL", "HIGH"]);
check("stages are read", parsed.stages, ["risk", "alert"]);
check("a filter is counted once per control", countPoesgoFilters(parsed), 8);
check("what is read is what is written", poesgoFiltersFromParams(poesgoFiltersToParams(parsed)), parsed);

// The case a person types is not the case the server stores.
const loose = poesgoFiltersFromParams(params("risk=critical&status=open&landing=ASSESSED&stage=RISK"));
check("risk is upper-cased", loose.risks, ["CRITICAL"]);
check("status is upper-cased", loose.statuses, ["OPEN"]);
check("landing is lower-cased", loose.landings, ["assessed"]);
check("stage is lower-cased", loose.stages, ["risk"]);

// A hand-edited URL never reaches the server as something it refuses.
const hostile = poesgoFiltersFromParams(params("from_date=yesterday&to_date=2026-13&stage=bogus,risk&region=all"));
check("an unreadable date is dropped", [hostile.fromDate, hostile.toDate], ["", ""]);
check("an unknown stage is dropped, a known one kept", hostile.stages, ["risk"]);
check("\"all\" is no pick", hostile.regions, []);

// A date range is one filter, however many ends it has.
check("one end of a range counts once", countPoesgoFilters({ ...EMPTY_POESGO_FILTERS, fromDate: "2026-12-01" }), 1);
check("both ends of a range count once", countPoesgoFilters({ ...EMPTY_POESGO_FILTERS, fromDate: "2026-12-01", toDate: "2026-12-17" }), 1);

// Writing into existing params removes a stale pick and keeps the rest.
const into = params("list=overdue&risk=LOW&q=keep");
poesgoFiltersToParams({ ...EMPTY_POESGO_FILTERS, poes: ["UG-BSA"] }, into);
check("a cleared filter leaves the URL", into.get("risk"), null);
check("a set filter is written", into.get("poe"), "UG-BSA");
check("what is not a filter is left alone", [into.get("list"), into.get("q")], ["overdue", "keep"]);

// The link a bar makes: the dashboard's scope, narrowed to the bar's pick.
const scope = { ...EMPTY_POESGO_FILTERS, fromDate: "2026-12-01", toDate: "2026-12-17", regions: ["Bukedi"] };
check(
	"a bar opens the table on its own pick inside the scope",
	poesgoTableHref(withPick(scope, "risks", "CRITICAL")),
	"/dashboard/poe-alerts?from_date=2026-12-01&to_date=2026-12-17&region=Bukedi&risk=CRITICAL"
);
check(
	"a tile opens the table on its list",
	poesgoTableHref(scope, "overdue"),
	"/dashboard/poe-alerts?from_date=2026-12-01&to_date=2026-12-17&region=Bukedi&list=overdue"
);
check("the all list needs no ?list=", poesgoTableHref(scope, "all").includes("list="), false);
check("a pick replaces the list it narrows", withPick({ ...scope, risks: ["HIGH", "LOW"] }, "risks", "CRITICAL").risks, ["CRITICAL"]);

// What the chips say.
const chips = describePoesgoFilters(
	{ ...EMPTY_POESGO_FILTERS, fromDate: "2026-12-15", toDate: "2026-12-15", poes: ["UG-BSA"], risks: ["CRITICAL"], stages: ["risk"] },
	(code) => (code === "UG-BSA" ? "Busia" : code)
);
check("chips name each filter in words", chips.map((c) => `${c.label}: ${c.text}`), [
	"Raised: 2026-12-15",
	"Point of entry: Busia",
	"poesGo risk: Critical",
	"Where it stands: Awaiting risk assessment",
]);
check("a signal with no stage says so", poesgoStageName(""), "Not in the pipeline");
check("a stage with wording uses it", poesgoStageName("risk", "whatever the server says"), "Awaiting risk assessment");
check("an unknown stage keeps the server's own label", poesgoStageName("mystery", "Under review"), "Under review");
check("an unknown stage with no label is not passed off as a known one", poesgoStageName("mystery"), "Not in the pipeline");

console.log(`poesgo-filters: ${passed} checks passed`);
