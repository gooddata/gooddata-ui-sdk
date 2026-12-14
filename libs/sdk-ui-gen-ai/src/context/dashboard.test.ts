// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type ICatalogDateDataset,
    type IDashboardDefinition,
    type IInsight,
    idRef,
    newInsightDefinition,
    objRefToString,
    serializeObjRef,
} from "@gooddata/sdk-model";

import {
    buildDashboardContext,
    buildDashboardReferences,
    buildFiltersContext,
    buildWidgetContext,
    buildWidgetsContext,
} from "./dashboard.js";

describe("buildDashboardContext", () => {
    it("should return context with dashboard", () => {
        const dashboard = {
            ref: idRef("dash"),
            title: "Dash",
            widgets: [],
            filters: [],
        } as any;
        const result = buildDashboardContext(dashboard);
        expect(result).toEqual({ view: { dashboard } });
    });

    it("carries the definition and the live filters next to each other", () => {
        const dashboard = { ref: idRef("dash"), widgets: [] };
        const definition = { type: "IDashboard", title: "Saved" } as IDashboardDefinition;
        const liveFilters = { filters: [], tabs: { live: [] } };

        const result = buildDashboardContext(dashboard, definition, liveFilters);

        expect(result.view?.dashboard?.definition).toBe(definition);
        expect(result.view?.dashboard?.liveFilters).toBe(liveFilters);
    });
});

describe("buildDashboardReferences", () => {
    const createInsight = (identifier: string, isDraft: boolean): IInsight => {
        const definition = newInsightDefinition("local:bar", (builder) => builder.title(identifier));
        return {
            ...definition,
            insight: {
                ...definition.insight,
                identifier,
                uri: `/gdc/md/workspace/obj/${identifier}`,
                ref: idRef(identifier, "insight"),
                isDraft,
            },
        };
    };

    it("includes only draft visualizations referenced by widgets and carries date metadata", () => {
        const draft = createInsight("draft", true);
        const saved = createInsight("saved", false);
        const draftRef = idRef("draft", "insight");
        const savedRef = idRef("saved", "insight");
        const dateDataset = {
            dataSet: { ref: idRef("date-dataset", "dataSet") },
            dateAttributes: [],
        } as unknown as ICatalogDateDataset;
        const widgets = [
            buildWidgetContext("Draft", idRef("draft-widget"), "insight", { insightRef: draftRef }),
            buildWidgetContext("Saved", idRef("saved-widget"), "insight", { insightRef: savedRef }),
        ];

        const references = buildDashboardReferences(
            widgets,
            new Map([
                [draftRef, draft],
                [savedRef, saved],
            ]),
            [],
            [dateDataset],
        );

        expect(references?.visualizations).toEqual([draft]);
        expect(references?.datasets).toEqual([dateDataset.dataSet]);
        expect(references?.dateDatasets).toEqual([dateDataset]);
    });

    it("omits references when widgets use only saved visualizations", () => {
        const saved = createInsight("saved", false);
        const savedRef = idRef("saved", "insight");
        const widgets = [
            buildWidgetContext("Saved", idRef("saved-widget"), "insight", { insightRef: savedRef }),
        ];

        expect(buildDashboardReferences(widgets, new Map([[savedRef, saved]]))).toBeUndefined();
    });

    it("includes draft children of visualization switchers", () => {
        const draft = createInsight("draft", true);
        const saved = createInsight("saved", false);
        const draftRef = idRef("draft", "insight");
        const savedRef = idRef("saved", "insight");
        const switcher = buildWidgetContext("Switcher", idRef("switcher-widget"), "visualizationSwitcher", {
            insightRef: savedRef,
            visualizations: [
                buildWidgetContext("Draft", idRef("draft-child"), "insight", { insightRef: draftRef }),
                buildWidgetContext("Saved", idRef("saved-child"), "insight", { insightRef: savedRef }),
            ],
        });

        const references = buildDashboardReferences(
            [switcher],
            new Map([
                [draftRef, draft],
                [savedRef, saved],
            ]),
        );

        expect(references?.visualizations).toEqual([draft]);
    });
});

describe("buildWidgetContext", () => {
    it("should return widget descriptor", () => {
        const result = buildWidgetContext("Title", idRef("w1"), "insight", { resultId: "res1" });
        expect(result).toEqual({
            title: "Title",
            widgetRef: idRef("w1"),
            widgetType: "insight",
            resultId: "res1",
        });
    });
});

describe("buildFiltersContext", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("should keep the computed attribute type in the using identifier", () => {
        const filters = [
            {
                attributeFilter: {
                    displayForm: idRef("ca1", "computedAttribute"),
                    negativeSelection: false,
                    attributeElements: { uris: ["/uri1"] },
                },
            },
        ] as any;
        expect(buildFiltersContext(filters)).toEqual([
            expect.objectContaining({ using: "computed_attribute/ca1" }),
        ]);
    });

    it("should convert attribute filters", () => {
        const filters = [
            {
                attributeFilter: {
                    displayForm: idRef("df1"),
                    negativeSelection: false,
                    attributeElements: { uris: ["/uri1"] },
                    title: "Attr",
                },
            },
        ] as any;
        const result = buildFiltersContext(filters);
        expect(result).toEqual([
            {
                type: "attribute_filter",
                using: "df1",
                state: { include: ["/uri1"] },
                title: "Attr",
            },
        ]);
    });

    it("should convert absolute date filters", () => {
        const filters = [
            {
                dateFilter: {
                    type: "absolute",
                    from: "2023-01-01",
                    to: "2023-01-31",
                    dataSet: idRef("ds1"),
                    localIdentifier: "df1",
                },
            },
        ] as any;

        const result = buildFiltersContext(filters);
        expect(result).toEqual([
            {
                type: "date_filter",
                using: "ds1",
                from: "2023-01-01",
                to: "2023-01-31",
                title: "01/01/2023 – 01/31/2023",
            },
        ]);
    });

    it("should convert relative date filters", () => {
        const filters = [
            {
                dateFilter: {
                    type: "relative",
                    from: 0,
                    to: 0,
                    granularity: "GDC.time.month",
                    localIdentifier: "df2",
                },
            },
        ] as any;
        const result = buildFiltersContext(filters);
        expect(result).toEqual([
            {
                type: "date_filter",
                using: undefined,
                from: 0,
                to: 0,
                granularity: "MONTH",
                title: "This month",
            },
        ]);
    });

    it("should convert absolute date filters with numeric from/to", () => {
        const filters = [
            {
                dateFilter: {
                    type: "absolute",
                    from: 20230101,
                    to: 20230131,
                    dataSet: idRef("ds1"),
                    localIdentifier: "df1",
                },
            },
        ] as any;

        const result = buildFiltersContext(filters);
        expect(result[0]).toMatchObject({
            from: "20230101",
            to: "20230131",
        });
    });

    it("should ignore relative date filters without from/to", () => {
        const filters = [
            {
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.month",
                    localIdentifier: "df2",
                },
            },
        ] as any;

        const result = buildFiltersContext(filters);
        expect(result.length).toBe(0);
    });

    it("should convert relative date filters with string from/to", () => {
        const filters = [
            {
                dateFilter: {
                    type: "relative",
                    from: "-1",
                    to: "0",
                    granularity: "GDC.time.month",
                    localIdentifier: "df2",
                },
            },
        ] as any;
        const result = buildFiltersContext(filters);
        expect(result[0]).toMatchObject({
            from: -1,
            to: 0,
        });
    });

    it("sends an absolute date filter with granularity with its period literals", () => {
        const filters: FilterContextItem[] = [
            {
                dashboardAbsoluteGranularityDateFilter: {
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    dataSet: idRef("ds1"),
                    localIdentifier: "df1",
                },
            },
        ];

        expect(buildFiltersContext(filters)).toEqual([
            {
                type: "date_filter",
                using: "ds1",
                granularity: "MONTH",
                from: "2026-01",
                to: "2026-03",
                title: "January 2026 – March 2026",
            },
        ]);
    });

    it.each([
        ["GDC.time.week", "WEEK", "2026-05", "2026-06"],
        ["GDC.time.quarter", "QUARTER", "2025-4", "2026-1"],
        ["GDC.time.year", "YEAR", "2024", "2024"],
    ] as const)("names the granularity of %s as %s", (granularity, expected, from, to) => {
        const result = buildFiltersContext([
            { dashboardAbsoluteGranularityDateFilter: { granularity, from, to } },
        ]);

        expect(result).toEqual([expect.objectContaining({ granularity: expected, from, to })]);
        // the common date filter has no date data set
        expect(result[0].using).toBeUndefined();
    });

    it.each([
        ["Sunday", "01/25/2026 – 02/07/2026"],
        ["Monday", "01/26/2026 – 02/08/2026"],
    ] as const)("titles whole weeks that start on %s by their days", (weekStart, title) => {
        const result = buildFiltersContext(
            [
                {
                    dashboardAbsoluteGranularityDateFilter: {
                        granularity: "GDC.time.week",
                        from: "2026-05",
                        to: "2026-06",
                    },
                },
            ],
            undefined,
            weekStart,
        );

        expect(result).toEqual([expect.objectContaining({ from: "2026-05", to: "2026-06", title })]);
    });

    it("leaves out a stored absolute date filter with granularity that has no edge", () => {
        const noEdge = {
            dashboardAbsoluteGranularityDateFilter: { granularity: "GDC.time.month" },
        } as unknown as FilterContextItem;

        expect(buildFiltersContext([noEdge])).toEqual([]);
    });

    it.each([
        [{ from: "2026-01" }, "From January 2026"],
        [{ to: "2026-03" }, "To March 2026"],
    ])("keeps an absolute date filter with granularity open on one side: %o", (range, title) => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

        const result = buildFiltersContext([
            { dashboardAbsoluteGranularityDateFilter: { granularity: "GDC.time.month", ...range } },
        ]);

        expect(result).toEqual([
            { type: "date_filter", using: undefined, granularity: "MONTH", ...range, title },
        ]);
        expect(warn).not.toHaveBeenCalled();
    });

    it("does not warn about other filters", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        buildFiltersContext([
            {
                dateFilter: {
                    type: "absolute",
                    granularity: "GDC.time.date",
                    from: "2023-01-01",
                    to: "2023-01-31",
                    dataSet: idRef("ds1"),
                },
            },
        ]);
        expect(warn).not.toHaveBeenCalled();
    });
});

describe("buildWidgetsContext", () => {
    it("should convert widgets and identify referenced objects", () => {
        const widgetsMap = new Map([
            [idRef("w1"), { type: "insight", title: "W1", ref: idRef("w1"), insight: idRef("i1") }],
            [idRef("w2"), { type: "richText", title: "W2", ref: idRef("w2"), content: "text" }],
        ]) as any;
        const resultsIdMap = new Map([[serializeObjRef(idRef("w1")), "res1"]]) as any;

        const result = buildWidgetsContext(widgetsMap, resultsIdMap);
        expect(result.widgets).toHaveLength(2);
        expect(result.widgets[0]).toMatchObject({ title: "W1", resultId: "res1" });
        expect(result.widgets[1]).toMatchObject({ title: "W2", content: "text" });
        expect(result.referencedObjects).toEqual([{ type: "WIDGET", ref: idRef("w1"), title: "W1" }]);
    });

    it("takes the visualization type from the insights it was handed", () => {
        const i1 = idRef("i1");
        const widgetsMap = new Map([
            [idRef("w1"), { type: "insight", title: "W1", ref: idRef("w1"), insight: i1 }],
        ]) as any;
        const insightsMap = new Map([[i1, { insight: { visualizationUrl: "local:bar" } }]]) as any;

        const result = buildWidgetsContext(widgetsMap, undefined, undefined, insightsMap);

        expect(result.widgets[0]).toMatchObject({ visualizationUrl: "local:bar" });
    });

    it("should handle visualization switcher and ignore its child insights", () => {
        const w1Ref = idRef("w1");
        const w1ChildRef = idRef("w1c");
        const widgetsMap = new Map([
            [
                w1Ref,
                {
                    type: "visualizationSwitcher",
                    title: "Switcher",
                    ref: w1Ref,
                    visualizations: [
                        { ref: w1ChildRef, insight: idRef("i1"), identifier: "v1", title: "V1" },
                    ],
                },
            ],
            [w1ChildRef, { type: "insight", title: "Child", ref: w1ChildRef, insight: idRef("i1") }],
        ]) as any;

        const result = buildWidgetsContext(widgetsMap);
        expect(result.widgets).toHaveLength(1);
        expect(result.widgets[0].widgetType).toBe("visualizationSwitcher");
        expect(result.referencedObjects).toEqual([{ type: "WIDGET", ref: w1Ref, title: "Switcher" }]);
    });

    it("should use active visualization from visualizationSwitcherActiveVisualizations for switcher", () => {
        const w1Ref = idRef("w1");
        const w1c1Ref = idRef("w1c1");
        const w1c2Ref = idRef("w1c2");
        const widgetsMap = new Map([
            [
                w1Ref,
                {
                    type: "visualizationSwitcher",
                    title: "Switcher",
                    ref: w1Ref,
                    visualizations: [
                        { ref: w1c1Ref, insight: idRef("i1"), identifier: "v1", title: "V1" },
                        { ref: w1c2Ref, insight: idRef("i2"), identifier: "v2", title: "V2" },
                    ],
                },
            ],
        ]) as any;
        const visualizationSwitcherActiveVisualizations = { [objRefToString(w1Ref)]: "v2" };
        const resultsIdMap = new Map([[serializeObjRef(w1c2Ref), "res2"]]) as any;

        const result = buildWidgetsContext(
            widgetsMap,
            resultsIdMap,
            visualizationSwitcherActiveVisualizations,
        );
        expect(result.widgets[0]).toMatchObject({
            title: "Switcher",
            insightRef: idRef("i2"),
            resultId: "res2",
        });
        expect(result.widgets[0].visualizations).toHaveLength(2);
        expect(result.widgets[0].visualizations?.[0]).toMatchObject({ title: "V1", widgetRef: w1c1Ref });
        expect(result.widgets[0].visualizations?.[1]).toMatchObject({ title: "V2", widgetRef: w1c2Ref });
        expect(result.referencedObjects).toEqual([{ type: "WIDGET", ref: w1Ref, title: "Switcher" }]);
    });

    it("should fallback to first visualization for switcher if active identifier is not found", () => {
        const w1Ref = idRef("w1");
        const w1c1Ref = idRef("w1c1");
        const widgetsMap = new Map([
            [
                w1Ref,
                {
                    type: "visualizationSwitcher",
                    title: "Switcher",
                    ref: w1Ref,
                    visualizations: [{ ref: w1c1Ref, insight: idRef("i1"), identifier: "v1", title: "V1" }],
                },
            ],
        ]) as any;
        const visualizationSwitcherActiveVisualizations = { [objRefToString(w1Ref)]: "non-existent" };

        const result = buildWidgetsContext(widgetsMap, undefined, visualizationSwitcherActiveVisualizations);
        expect(result.widgets[0]).toMatchObject({
            insightRef: idRef("i1"),
        });
    });

    it("should include widget filters if provided", () => {
        const w1Ref = idRef("w1");
        const w2Ref = idRef("w2");
        const widgetsMap = new Map([
            [w1Ref, { type: "insight", title: "W1", ref: w1Ref, insight: idRef("i1") }],
            [
                w2Ref,
                {
                    type: "visualizationSwitcher",
                    title: "Switcher",
                    ref: w2Ref,
                    visualizations: [
                        { ref: idRef("w2c"), insight: idRef("i2"), identifier: "v1", title: "V1" },
                    ],
                },
            ],
        ]) as any;

        const filters = [
            {
                type: "attribute_filter",
                using: "df1",
                state: { include: ["/uri1"] },
                title: "Attr",
            },
        ] as any;

        const widgetFilters = new Map([
            [serializeObjRef(w1Ref), filters],
            [serializeObjRef(w2Ref), filters],
            [serializeObjRef(idRef("w2c")), filters],
        ]);

        const result = buildWidgetsContext(widgetsMap, undefined, undefined, undefined, widgetFilters);
        expect(result.widgets[0].filters).toEqual(filters);
        expect(result.widgets[1].filters).toEqual(filters);
        expect(result.widgets[1].visualizations?.[0].filters).toEqual(filters);
    });

    it("should use active visualization title if switcher title is missing", () => {
        const w1Ref = idRef("w1");
        const w1c1Ref = idRef("w1c1");
        const widgetsMap = new Map([
            [
                w1Ref,
                {
                    type: "visualizationSwitcher",
                    title: "",
                    ref: w1Ref,
                    visualizations: [{ ref: w1c1Ref, insight: idRef("i1"), identifier: "v1", title: "V1" }],
                },
            ],
        ]) as any;

        const result = buildWidgetsContext(widgetsMap);
        expect(result.widgets[0].title).toBe("V1");
        expect(result.referencedObjects[0].title).toBe("V1");
    });

    it("should handle multiple switchers independently", () => {
        const w1Ref = idRef("w1");
        const w1c1Ref = idRef("w1c1");
        const w1c2Ref = idRef("w1c2");
        const w2Ref = idRef("w2");
        const w2c1Ref = idRef("w2c1");
        const w2c2Ref = idRef("w2c2");

        const widgetsMap = new Map([
            [
                w1Ref,
                {
                    type: "visualizationSwitcher",
                    title: "Switcher 1",
                    ref: w1Ref,
                    visualizations: [
                        { ref: w1c1Ref, insight: idRef("i11"), identifier: "v11", title: "V11" },
                        { ref: w1c2Ref, insight: idRef("i12"), identifier: "v12", title: "V12" },
                    ],
                },
            ],
            [
                w2Ref,
                {
                    type: "visualizationSwitcher",
                    title: "Switcher 2",
                    ref: w2Ref,
                    visualizations: [
                        { ref: w2c1Ref, insight: idRef("i21"), identifier: "v21", title: "V21" },
                        { ref: w2c2Ref, insight: idRef("i22"), identifier: "v22", title: "V22" },
                    ],
                },
            ],
        ]) as any;

        const visualizationSwitcherActiveVisualizations = {
            [objRefToString(w1Ref)]: "v12",
            [objRefToString(w2Ref)]: "v21",
        };

        const result = buildWidgetsContext(widgetsMap, undefined, visualizationSwitcherActiveVisualizations);
        expect(result.widgets).toHaveLength(2);
        expect(result.widgets.find((w) => w.title === "Switcher 1")).toMatchObject({
            insightRef: idRef("i12"),
        });
        expect(result.widgets.find((w) => w.title === "Switcher 2")).toMatchObject({
            insightRef: idRef("i21"),
        });
    });
});
