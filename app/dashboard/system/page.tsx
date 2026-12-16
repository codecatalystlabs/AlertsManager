import { redirect } from "next/navigation";

/**
 * System configuration has one page so far; the section's own URL opens it.
 * Access is checked there (lib/access.ts: /dashboard/system is super-admin only).
 */
export default function SystemConfigurationRedirect() {
	redirect("/dashboard/system/api-keys");
}
