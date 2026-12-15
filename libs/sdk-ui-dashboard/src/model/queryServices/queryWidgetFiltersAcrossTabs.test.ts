// (C) 2026 GoodData Corporation

// @vitest-environment node

import { type EffectMiddleware, runSaga } from "redux-saga";
import { type Effect } from "redux-saga/effects";
import { describe, expect, it } from "vitest";

import {
    type IFilter,
    type IInsightDefinition,
    type IInsightWidget,
    type IVisualizationSwitcherWidget,
    type ObjRef,
    filterObjRef,
    idRef,
    isAllTimeDateFilter,
    newInsightDefinition,
    newPositiveAttributeFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import { selectSupportsMultipleDateFilters } from "../store/backendCapabilities/backendCapabilitiesSelectors.js";
import { selectAllFiltersForWidgetByRefAcrossTabs } from "../store/tabs/layout/layoutSelectors.js";
import { type DashboardState } from "../store/types.js";
import { type DashboardContext } from "../types/commonTypes.js";

import { queryWithInsightAcrossTabs } from "./queryWidgetFilters.js";

const ctx = { workspace: "workspace" } as unknown as DashboardContext;
const dateDataSet = idRef("date", "dataSet");
const regionName = idRef("label.region.name", "displayForm");

const widget: IInsightWidget = {
    type: "insight",
    insight: idRef("insight", "insight"),
    ref: idRef("widget"),
    uri: "/widget",
    identifier: "widget",
    localIdentifier: "widget",
    title: "Widget",
    description: "",
    dateDataSet,
    ignoreDashboardFilters: [{ type: "attributeFilterReference", displayForm: regionName }],
    drills: [],
};

const switcher: IVisualizationSwitcherWidget = {
    type: "visualizationSwitcher",
    ref: idRef("switcher"),
    uri: "/switcher",
    identifier: "switcher",
    title: "Switcher",
    description: "",
    ignoreDashboardFilters: [],
    drills: [],
    visualizations: [widget],
};

const insight: IInsightDefinition = newInsightDefinition("local:table");
const regionFilter = newPositiveAttributeFilter(idRef("label.region", "displayForm"), ["West"], "region");
const productFilter = newPositiveAttributeFilter(idRef("label.product", "displayForm"), ["Shoes"], "product");
const lastMonth = newRelativeDateFilter(dateDataSet, "GDC.time.month", -1, -1, "common-date");

// two tabs with the widget on the second one; the tabs and their display-as labels are read from the state
function dashboardState(
    displayAsLabelsByTab: Record<string, Record<string, ObjRef>>,
    secondTabWidget: IInsightWidget | IVisualizationSwitcherWidget,
): DashboardState {
    return {
        tabs: {
            tabs: ["tab-1", "tab-2"].map((tabId) => ({
                localIdentifier: tabId,
                layout: {
                    layout: {
                        type: "IDashboardLayout",
                        sections: [
                            {
                                type: "IDashboardLayoutSection",
                                items:
                                    tabId === "tab-2"
                                        ? [
                                              {
                                                  type: "IDashboardLayoutItem",
                                                  size: { xl: { gridWidth: 12 } },
                                                  widget: secondTabWidget,
                                              },
                                          ]
                                        : [],
                            },
                        ],
                    },
                },
                attributeFilterConfigs: {
                    attributeFilterConfigs: Object.entries(displayAsLabelsByTab[tabId] ?? {}).map(
                        ([localIdentifier, displayAsLabel]) => ({ localIdentifier, displayAsLabel }),
                    ),
                },
            })),
            activeTabLocalIdentifier: "tab-1",
        },
    } as unknown as DashboardState;
}

function query(
    tabFilters: [IFilter[], IFilter[]],
    displayAsLabelsByTab: Record<string, Record<string, ObjRef>>,
    secondTabWidget: IInsightWidget | IVisualizationSwitcherWidget = widget,
): Promise<IFilter[]> {
    const state = dashboardState(displayAsLabelsByTab, secondTabWidget);
    const stubs = new Map<unknown, unknown>([
        [selectAllFiltersForWidgetByRefAcrossTabs(widget.ref), tabFilters],
        [selectSupportsMultipleDateFilters, true],
    ]);
    const dashboardStore: EffectMiddleware = (next) => (effect: Effect) =>
        next(
            effect?.type === "SELECT" && stubs.has(effect.payload.selector)
                ? {
                      ...effect,
                      payload: {
                          ...effect.payload,
                          selector: () => stubs.get(effect.payload.selector),
                      },
                  }
                : effect,
        );
    return runSaga(
        { getState: () => state, effectMiddlewares: [dashboardStore] },
        queryWithInsightAcrossTabs,
        ctx,
        widget,
        insight,
    ).toPromise();
}

describe("queryWithInsightAcrossTabs", () => {
    const displayAsLabelsByTab = {
        "tab-1": { product: regionName },
        "tab-2": { region: regionName },
    };

    it("resolves the filters the widget ignores by the display-as labels of the widget's tab", async () => {
        const filters = await query([[lastMonth], [regionFilter, productFilter]], displayAsLabelsByTab);

        expect(filters).toEqual([lastMonth, productFilter]);
    });

    it("resolves them by the widget's tab for a widget inside a visualization switcher", async () => {
        const filters = await query(
            [[lastMonth], [regionFilter, productFilter]],
            displayAsLabelsByTab,
            switcher,
        );

        expect(filters).toEqual([lastMonth, productFilter]);
    });

    it("keeps every filter of a tab that has no display-as labels", async () => {
        const filters = await query([[lastMonth], [regionFilter, productFilter]], {
            "tab-1": { region: regionName },
        });

        expect(filters).toEqual([lastMonth, regionFilter, productFilter]);
    });

    it("filters the widget's date dataset by all time when its tab has no date filter, without changing the selected filters", async () => {
        const selectedCommonDateFilters = Object.freeze<IFilter[]>([]);

        const filters = await query([selectedCommonDateFilters as IFilter[], [productFilter]], {});

        expect(filters).toHaveLength(2);
        expect(isAllTimeDateFilter(filters[0])).toBe(true);
        expect(filterObjRef(filters[0])).toEqual(dateDataSet);
        expect(filters[1]).toEqual(productFilter);
        expect(selectedCommonDateFilters).toHaveLength(0);
    });
});
