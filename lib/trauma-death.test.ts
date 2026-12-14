/**
 * The trauma question's helpers and the 6767/eCHIS/POE verify payload.
 *
 *   node --experimental-strip-types lib/trauma-death.test.ts
 *
 * WHY: the feed verify payload builder turns every field into a string with
 * `String(x || "") || undefined`, which would drop a "No" (false) and send
 * true as "true". The answer must reach the server as a boolean, a "No"
 * included, and an unanswered question must never read as "No".
 */
import { registerHooks } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve as resolvePath } from "node:path";

const projectRoot = resolvePath(dirname(fileURLToPath(import.meta.url)), "..");
registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith("@/")) {
			const target = resolvePath(projectRoot, specifier.slice(2));
			return { url: pathToFileURL(`${target}.ts`).href, shortCircuit: true };
		}
		if (specifier.startsWith(".") && !specifier.endsWith(".ts")) {
			return nextResolve(`${specifier}.ts`, context);
		}
		return nextResolve(specifier, context);
	},
});

const { traumaAnswerOf, traumaDeathPayload, traumaDeathLabel, statusWithTrauma } = await import("./trauma-death.ts");
const { buildEidsrVerifyPayload } = await import("./eidsr-verify-payload.ts");

let passed = 0;
function check(name: string, actual: unknown, expected: unknown): void {
	if (actual !== expected) {
		console.error(`FAIL: ${name}\n  expected: ${String(expected)}\n  actual:   ${String(actual)}`);
		process.exit(1);
	}
	passed += 1;
}

// Prefill from the stored value.
check("stored true prefills yes", traumaAnswerOf(true), "yes");
check("stored false prefills no", traumaAnswerOf(false), "no");
check("stored null prefills unanswered", traumaAnswerOf(null), "");
check("absent prefills unanswered", traumaAnswerOf(undefined), "");

// What goes to the server beside the status.
check("dead + yes sends true", traumaDeathPayload("Dead", "yes"), true);
check("dead + no sends false", traumaDeathPayload("Dead", "no"), false);
check("dead + unanswered sends null", traumaDeathPayload("Dead", ""), null);
check("alive sends null whatever was picked", traumaDeathPayload("Alive", "yes"), null);

// How reports and downloads say it.
check("label: trauma", traumaDeathLabel("Dead", true), "Yes");
check("label: non-trauma", traumaDeathLabel("Dead", false), "No");
check("label: unanswered is Not recorded, never No", traumaDeathLabel("Dead", null), "Not recorded");
check("label: status case does not matter", traumaDeathLabel(" dead ", true), "Yes");
check("label: blank for the living", traumaDeathLabel("Alive", true), "");
check("prose: trauma", statusWithTrauma("Dead", true), "Dead (trauma death)");
check("prose: non-trauma", statusWithTrauma("Dead", false), "Dead (non-trauma death)");
check("prose: unanswered keeps the status", statusWithTrauma("Dead", null), "Dead");
check("prose: alive untouched", statusWithTrauma("Alive", true), "Alive");

// The feed verify payload (6767 / eCHIS / POE).
const no = buildEidsrVerifyPayload({ status: "Dead", isTraumaDeath: false });
check("a No survives the feed payload as false", no.isTraumaDeath, false);
check("…and serialises as false", JSON.parse(JSON.stringify(no)).isTraumaDeath, false);
check("a Yes is sent as a boolean", buildEidsrVerifyPayload({ status: "Dead", isTraumaDeath: true }).isTraumaDeath, true);
const unknown = buildEidsrVerifyPayload({ status: "Dead", isTraumaDeath: null });
check("not known is sent as null, so a stored answer is cleared", JSON.parse(JSON.stringify(unknown)).isTraumaDeath, null);
const noStatus = buildEidsrVerifyPayload({ status: "", isTraumaDeath: true });
check("no status sent, no trauma sent", "isTraumaDeath" in JSON.parse(JSON.stringify(noStatus)), false);

console.log(`ok — ${passed} assertions passed`);
