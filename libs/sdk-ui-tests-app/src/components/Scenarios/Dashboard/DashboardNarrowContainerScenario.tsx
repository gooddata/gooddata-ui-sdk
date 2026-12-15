// (C) 2026 GoodData Corporation

import { idRef } from "@gooddata/sdk-model";
import { Dashboard } from "@gooddata/sdk-ui-dashboard";
import { Dashboards } from "@gooddata/sdk-ui-tests-reference-workspace/current_tiger";

const dashboardRef = idRef(Dashboards.KDWithTableTranspose);

/**
 * Embeds the dashboard next to a fixed-width side menu, like a host application would do.
 * The dashboard container is narrower than the viewport.
 */
export function DashboardNarrowContainer() {
    return (
        <div style={{ display: "flex", width: "100vw" }}>
            <div style={{ flex: "0 0 300px", width: 300 }} />
            <div className="e2e-narrow-host" style={{ flex: 1, minWidth: 0, overflow: "auto" }}>
                <Dashboard dashboard={dashboardRef} />
            </div>
        </div>
    );
}
