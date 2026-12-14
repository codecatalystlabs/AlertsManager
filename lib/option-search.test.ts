/**
 * The one matching rule every dropdown uses (lib/option-search.ts).
 *
 *   node --experimental-strip-types lib/option-search.test.ts
 */
const { matchesSearch, normalizeForSearch, commandFilter } = await import("./option-search.ts");

let passed = 0;
function check(name: string, actual: unknown, expected: unknown): void {
	if (actual !== expected) {
		console.error(`FAIL: ${name}\n  expected: ${String(expected)}\n  actual:   ${String(actual)}`);
		process.exit(1);
	}
	passed += 1;
}

check("case does not matter", matchesSearch("Busia", "busia"), true);
check("a partial word counts", matchesSearch("Kampala", "kamp"), true);
check("accents do not matter", matchesSearch("Café Région", "cafe region"), true);
check("words in any order", matchesSearch("Mbale City", "city mbale"), true);
check("every word must appear", matchesSearch("Mbale City", "mbale district"), false);
check("ng finds the Luganda ŋ", matchesSearch("Ŋŋaali", "ngaali"), true);
check("ŋ finds ng", matchesSearch("Nnyange", "nnyaŋe"), true);
check("punctuation is ignored", matchesSearch("CH1 — Unexplained bleeding", "ch1 bleeding"), true);
check("an empty query matches all", matchesSearch("Anything", "   "), true);
check("Arabic script survives", matchesSearch("محمد علي", "علي"), true);
check("Chinese survives", matchesSearch("王小明", "小明"), true);
check("a miss is a miss", matchesSearch("Gulu City", "lira"), false);
check("normalize collapses punctuation", normalizeForSearch("  West-Nile (Arua)  "), "west nile arua");
check("cmdk filter shows a match", commandFilter("Kasese District", "kasese"), 1);
check("cmdk filter hides a miss", commandFilter("Kasese District", "gulu"), 0);
check("cmdk filter searches keywords", commandFilter("ALT123", "kasese", ["Kasese"]), 1);

console.log(`ok — ${passed} assertions passed`);
