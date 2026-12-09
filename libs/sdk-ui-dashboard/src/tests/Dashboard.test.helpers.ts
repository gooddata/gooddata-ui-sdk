// (C) 2021-2026 GoodData Corporation

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import { type IDashboardWithReferences } from "@gooddata/sdk-backend-spi";
import { idRef } from "@gooddata/sdk-model";

import { EmptyDashboardLayout } from "../model/commandHandlers/dashboard/common/dashboardInitialize.js";
import { type PrivateDashboardContext } from "../model/types/commonTypes.js";

//
// Basic constants and building blocks used in tests
//

export const TestCorrelation = "testCorrelationId";
export const TestStash = "testStash";
export const BeforeTestCorrelation = "beforeTestId";

/**
 * Empty dashboard. No filter context, empty layout.
 */
export const EmptyDashboardIdentifier = "emptyDashboard";
export const EmptyDashboardWithReferences = ReferenceRecordings.Recordings.metadata?.dashboards?.[
    "dash_emptyDashboard"
].obj as IDashboardWithReferences;

export const EmptyDashboardWithLayout: PrivateDashboardContext = {
    preloadedDashboard: {
        ...EmptyDashboardWithReferences.dashboard,
        ref: idRef(EmptyDashboardIdentifier),
        // Without a layout the initialization prints an error to stderr, which fails CI.
        layout: EmptyDashboardLayout,
    },
};
