// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IInsight, type IInsightWidget, idRef } from "@gooddata/sdk-model";

import { useDashboardSelector } from "../../../../model/react/DashboardStoreProvider.js";
import { selectIsReadOnly } from "../../../../model/store/config/configSelectors.js";
import {
    selectAlertNotificationChannelsCount,
    selectNotificationChannelsCount,
} from "../../../../model/store/notificationChannels/notificationChannelsSelectors.js";
import { selectCanManageWorkspace } from "../../../../model/store/permissions/permissionsSelectors.js";

import { useAlertingAndScheduling } from "./useAlertingAndScheduling.js";

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: vi.fn<() => unknown>(),
}));

const WIDGET: IInsightWidget = {
    type: "insight",
    ref: idRef("widget-1"),
    uri: "/widget-1",
    identifier: "widget-1",
    localIdentifier: "widget-1",
    title: "Revenue",
    description: "",
    insight: idRef("insight-1"),
    drills: [],
    ignoreDashboardFilters: [],
};

const HEADLINE: IInsight = {
    insight: {
        identifier: "insight-1",
        uri: "/insight-1",
        ref: idRef("insight-1"),
        title: "Revenue",
        visualizationUrl: "local:headline",
        buckets: [],
        filters: [],
        sorts: [],
        properties: {},
    },
};

function withDestinations(counts: { all: number; alerts: number }) {
    vi.mocked(useDashboardSelector).mockImplementation((selector: unknown) => {
        if (selector === selectNotificationChannelsCount) return counts.all;
        if (selector === selectAlertNotificationChannelsCount) return counts.alerts;
        if (selector === selectCanManageWorkspace) return false;
        if (selector === selectIsReadOnly) return false;
        throw new Error("unexpected selector");
    });
}

describe("useAlertingAndScheduling destinations", () => {
    it("hides the widget's alert item but keeps scheduling when all destinations are S3", () => {
        withDestinations({ all: 1, alerts: 0 });

        const { result } = renderHook(() => useAlertingAndScheduling({ widget: WIDGET, insight: HEADLINE }));

        expect(result.current.isAlertingVisible).toBe(false);
        expect(result.current.scheduleExportDisabled).toBe(false);
    });

    it("shows the widget's alert item when alerts have a destination", () => {
        withDestinations({ all: 2, alerts: 1 });

        const { result } = renderHook(() => useAlertingAndScheduling({ widget: WIDGET, insight: HEADLINE }));

        expect(result.current.isAlertingVisible).toBe(true);
        expect(result.current.alertingDisabled).toBe(false);
    });
});
