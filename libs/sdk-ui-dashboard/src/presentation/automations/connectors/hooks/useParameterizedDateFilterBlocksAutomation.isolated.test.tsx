// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { newInsightWidget } from "@gooddata/sdk-backend-base";
import {
    type FilterContextItem,
    idRef,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

const { filtersByTab } = vi.hoisted(
    (): { filtersByTab: { current: Record<string, FilterContextItem[]> } } => ({
        filtersByTab: { current: {} },
    }),
);

vi.mock("../../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => selectorValues().get(selector),
}));

const { selectFilterContextFilters, selectFiltersByTab } =
    await import("../../../../model/store/tabs/filterContext/filterContextSelectors.js");
const { useParameterizedDateFilterBlocksAutomation } =
    await import("./useParameterizedDateFilterBlocksAutomation.js");

function selectorValues(): Map<unknown, unknown> {
    return new Map<unknown, unknown>([
        [selectFilterContextFilters, filtersByTab.current["active"] ?? []],
        [selectFiltersByTab, filtersByTab.current],
    ]);
}

const parameter = idRef("fy_2026", "parameter");
const lastYear = newRelativeDashboardDateFilter("GDC.time.year", -1, -1, undefined, "common_date");
const commonPeriod = newDashboardParameterizedDateFilter(parameter, { localIdentifier: "common_date" });
const datasetPeriod = newDashboardParameterizedDateFilter(parameter, {
    dataSet: idRef("closed", "dataSet"),
    localIdentifier: "closed_date",
});

function blocksAutomation(
    isDashboardExport: boolean,
    filters: { active: FilterContextItem[]; other: FilterContextItem[] },
    widget?: ReturnType<typeof newInsightWidget>,
) {
    filtersByTab.current = filters;
    return renderHook(() => useParameterizedDateFilterBlocksAutomation(isDashboardExport, widget)).result
        .current;
}

describe("useParameterizedDateFilterBlocksAutomation", () => {
    it.each([false, true])("does not block without a period (dashboard export: %s)", (isDashboardExport) => {
        expect(blocksAutomation(isDashboardExport, { active: [lastYear], other: [lastYear] })).toBe(false);
    });

    it.each([
        ["the common date filter", commonPeriod, false],
        ["the common date filter", commonPeriod, true],
        ["the date filter of a date dataset", datasetPeriod, false],
        ["the date filter of a date dataset", datasetPeriod, true],
    ])(
        "blocks with a period in %s on the active tab (dashboard export: %s)",
        (_, period, isDashboardExport) => {
            expect(blocksAutomation(isDashboardExport, { active: [period], other: [lastYear] })).toBe(true);
        },
    );

    it("blocks a dashboard export with a period on another tab", () => {
        expect(blocksAutomation(true, { active: [lastYear], other: [datasetPeriod] })).toBe(true);
    });

    it("does not block a widget automation with a period on another tab only", () => {
        expect(blocksAutomation(false, { active: [lastYear], other: [datasetPeriod] })).toBe(false);
    });

    describe("for a widget", () => {
        const closed = idRef("closed", "dataSet");
        const insight = idRef("insight", "insight");
        const widgetRef = idRef("widget", "analyticalDashboard");

        it("does not block with a period of a date dataset the widget ignores", () => {
            const widget = newInsightWidget(insight, (w) =>
                w
                    .ref(widgetRef)
                    .dateDataSet(closed)
                    .ignoreDashboardFilters([{ type: "dateFilterReference", dataSet: closed }]),
            );
            expect(blocksAutomation(false, { active: [datasetPeriod], other: [] }, widget)).toBe(false);
        });

        it("does not block with a common period when the widget has no date dataset", () => {
            const widget = newInsightWidget(insight, (w) => w.ref(widgetRef));
            expect(blocksAutomation(false, { active: [commonPeriod], other: [] }, widget)).toBe(false);
        });

        it("blocks with a common period when the widget has a date dataset", () => {
            const widget = newInsightWidget(insight, (w) => w.ref(widgetRef).dateDataSet(closed));
            expect(blocksAutomation(false, { active: [commonPeriod], other: [] }, widget)).toBe(true);
        });
    });
});
