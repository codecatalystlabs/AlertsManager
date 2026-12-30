"use client";

import { PoesgoAlertsView } from "@/components/poe-alerts/poesgo-alerts-view";

/**
 * POE Signals: the alerts port health officers raise in poesGo. The older
 * traveller-declaration feed no longer has a page here; a link that still
 * carries ?source=poesgo lands in the same place.
 */
export default function PoeAlertsPage() {
	return <PoesgoAlertsView />;
}
