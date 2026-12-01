// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IInsight, type IInsightWidget, idRef } from "@gooddata/sdk-model";

import { VisualizationConfig } from "./VisualizationConfig.js";

const insightRef = idRef("insight-1", "insight");

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: () => new Map([[insightRef, { insight: { ref: insightRef } } as IInsight]]),
}));

vi.mock("../../../../model/react/useIsWidgetRestricted.js", () => ({
    useIsInsightWidgetRestricted: () => () => true,
}));

const widget = { type: "insight", ref: idRef("widget-1"), insight: insightRef } as IInsightWidget;

describe("VisualizationConfig", () => {
    it("offers no configuration for an entry whose data the user may not read", () => {
        const { container } = render(
            <VisualizationConfig widget={widget} onVisualizationDeleted={() => {}} />,
        );

        expect(container).toBeEmptyDOMElement();
    });
});
