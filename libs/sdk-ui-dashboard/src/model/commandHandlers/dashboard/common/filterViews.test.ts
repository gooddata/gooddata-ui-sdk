// (C) 2024-2026 GoodData Corporation

// @vitest-environment node

import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
    type FilterContextItem,
    type IDashboard,
    type IDashboardAttributeFilter,
    type IDashboardFilterView,
    type IDashboardParameter,
    type IFilterContext,
    type ITempFilterContext,
    type MeasureValueFilterCondition,
    type ObjRef,
    exportOverrideFilterContextIdentifier,
    idRef,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import {
    applyDefaultFilterView,
    changeFilterContextSelection,
    findTabDefaultFilterView,
} from "./filterViews.js";

const NO_RESTRICTED_FILTERS: ReadonlySet<string> = new Set();

const buildFilterContext = (filters: FilterContextItem[]): IFilterContext => ({
    ref: { identifier: "1c07035a-d48c-48f9-97ac-ca6a146a1b17", type: "filterContext" },
    identifier: "1c07035a-d48c-48f9-97ac-ca6a146a1b17",
    uri: "https://internal-testing.staging.stg11.panther.intgdc.com/api/v1/entities/workspaces/130ee9a3d69b4508aed431773a660706/filterContexts/1c07035a-d48c-48f9-97ac-ca6a146a1b17",
    title: "filterContext",
    description: "",
    filters,
});

const dashboardRef = idRef("dashboard-1", "analyticalDashboard");
const topNParameter: IDashboardParameter = {
    ref: idRef("topN", "parameter"),
    parameterType: "NUMBER",
    mode: "active",
};

function buildDashboard(dashboard: Partial<IDashboard>): IDashboard {
    return {
        type: "IDashboard",
        ref: dashboardRef,
        identifier: "dashboard-1",
        uri: "/dashboard-1",
        title: "Dashboard",
        description: "",
        created: "",
        updated: "",
        shareStatus: "private",
        isLocked: false,
        isUnderStrictControl: true,
        ...dashboard,
    } as IDashboard;
}

function buildFilterView(filterView: Partial<IDashboardFilterView>): IDashboardFilterView {
    return {
        ref: idRef("filter-view-1", "filterView"),
        name: "Default view",
        dashboard: dashboardRef,
        user: idRef("user-1", "user"),
        filterContext: {
            title: "",
            description: "",
            filters: [],
        },
        isDefault: true,
        ...filterView,
    };
}

describe("filterViews", () => {
    describe("applyDefaultFilterView", () => {
        it("keeps the stored values of restricted filters and applies the readable ones", () => {
            const restrictedLabel = idRef("restricted_label", "displayForm");
            const listFilter = (
                localIdentifier: string,
                label: string,
                uris: string[],
                parent?: string,
            ): FilterContextItem => ({
                attributeFilter: {
                    displayForm: idRef(label, "displayForm"),
                    attributeElements: { uris },
                    negativeSelection: false,
                    localIdentifier,
                    filterElementsBy: parent
                        ? [{ filterLocalIdentifier: parent, over: { attributes: [] } }]
                        : undefined,
                },
            });
            const measureValueFilter = (localIdentifier: string, value: number): FilterContextItem => ({
                dashboardMeasureValueFilter: {
                    measure: idRef("metric", "measure"),
                    localIdentifier,
                    conditions: [{ comparison: { operator: "GREATER_THAN", value } }],
                    dimensionality: localIdentifier === "restricted_mvf" ? [restrictedLabel] : undefined,
                },
            });
            const stored = [
                listFilter("parent", "restricted_label", ["stored"]),
                listFilter("child", "child_label", ["stored"], "parent"),
                listFilter("readable", "readable_label", ["stored"]),
                measureValueFilter("restricted_mvf", 1),
                measureValueFilter("readable_mvf", 1),
            ];
            const dashboard = buildDashboard({ filterContext: buildFilterContext(stored) });
            const filterView = buildFilterView({
                filterContext: {
                    title: "",
                    description: "",
                    filters: [
                        listFilter("parent", "restricted_label", ["view"]),
                        listFilter("child", "child_label", ["view"], "parent"),
                        listFilter("readable", "readable_label", ["view"]),
                        measureValueFilter("restricted_mvf", 2),
                        measureValueFilter("readable_mvf", 2),
                    ],
                },
            });

            const updated = applyDefaultFilterView(dashboard, [filterView], undefined, [
                { ref: restrictedLabel, type: "displayForm", reason: "forbidden" },
            ]);

            expect(updated.filterContext?.filters).toEqual([
                stored[0],
                stored[1],
                listFilter("readable", "readable_label", ["view"]),
                stored[3],
                measureValueFilter("readable_mvf", 2),
            ]);
        });

        it("applies default filter view parameter values to matching tab parameters", () => {
            const dashboard = buildDashboard({
                tabs: [
                    {
                        localIdentifier: "tab-A",
                        title: "Tab A",
                        filterContext: buildFilterContext([]),
                        parameters: [topNParameter],
                    },
                ],
            });
            const filterView = buildFilterView({
                tabLocalIdentifier: "tab-A",
                parameters: [{ ...topNParameter, value: 99 }],
            });

            const updated = applyDefaultFilterView(dashboard, [filterView], undefined, []);

            expect(updated.tabs?.[0]?.parameters).toEqual([{ ...topNParameter, value: 99 }]);
        });

        it("clears parameter value when the default filter view captures the workspace default", () => {
            const dashboard = buildDashboard({
                tabs: [
                    {
                        localIdentifier: "tab-A",
                        title: "Tab A",
                        filterContext: buildFilterContext([]),
                        parameters: [{ ...topNParameter, value: 25 }],
                    },
                ],
            });
            const filterView = buildFilterView({
                tabLocalIdentifier: "tab-A",
                parameters: [topNParameter],
            });

            const updated = applyDefaultFilterView(dashboard, [filterView], undefined, []);

            expect(updated.tabs?.[0]?.parameters).toEqual([topNParameter]);
        });

        it("does not materialize legacy root parameters for tabbed dashboards", () => {
            const dashboard = buildDashboard({
                parameters: [topNParameter],
                tabs: [
                    {
                        localIdentifier: "tab-A",
                        title: "Tab A",
                        filterContext: buildFilterContext([]),
                    },
                    {
                        localIdentifier: "tab-B",
                        title: "Tab B",
                        filterContext: buildFilterContext([]),
                    },
                ],
            });
            const filterView = buildFilterView({
                parameters: [{ ...topNParameter, value: 99 }],
            });

            const updated = applyDefaultFilterView(dashboard, [filterView], undefined, []);

            expect(updated.tabs?.[0]?.parameters).toBeUndefined();
            expect(updated.tabs?.[1]?.parameters).toBeUndefined();
        });

        describe("when filters persist across tabs", () => {
            const regionFilter = (localIdentifier: string, uris: string[]): FilterContextItem => ({
                attributeFilter: {
                    displayForm: idRef("region", "displayForm"),
                    attributeElements: { uris },
                    negativeSelection: false,
                    localIdentifier,
                },
            });
            const productFilter = (localIdentifier: string, uris: string[]): FilterContextItem => ({
                attributeFilter: {
                    displayForm: idRef("product", "displayForm"),
                    attributeElements: { uris },
                    negativeSelection: false,
                    localIdentifier,
                },
            });
            const commonDate = (from: number, localIdentifier?: string): FilterContextItem => ({
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.month",
                    from,
                    to: 0,
                    ...(localIdentifier ? { localIdentifier } : {}),
                },
            });
            const buildTabbedDashboard = () =>
                buildDashboard({
                    tabs: [
                        {
                            localIdentifier: "tab-A",
                            title: "Tab A",
                            filterContext: buildFilterContext([regionFilter("a_region", ["stored-a"])]),
                            parameters: [topNParameter],
                        },
                        {
                            localIdentifier: "tab-B",
                            title: "Tab B",
                            filterContext: buildFilterContext([
                                commonDate(-3, "b_date"),
                                regionFilter("b_region", ["stored-b"]),
                                productFilter("b_product", ["stored-b"]),
                            ]),
                            parameters: [topNParameter],
                        },
                    ],
                });
            const tabFilters = (dashboard: IDashboard, index: number) =>
                (dashboard.tabs?.[index]?.filterContext as IFilterContext | undefined)?.filters;

            it("initializes every tab from the default view of the active tab", () => {
                const dashboard = buildTabbedDashboard();
                const viewA = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: {
                        title: "",
                        description: "",
                        filters: [commonDate(-6), regionFilter("a_region", ["view-a"])],
                    },
                    parameters: [{ ...topNParameter, value: 7 }],
                });
                const viewB = buildFilterView({
                    ref: idRef("filter-view-2", "filterView"),
                    tabLocalIdentifier: "tab-B",
                    filterContext: {
                        title: "",
                        description: "",
                        filters: [productFilter("b_product", ["view-b"])],
                    },
                });

                const updated = applyDefaultFilterView(dashboard, [viewA, viewB], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-A",
                });

                expect(tabFilters(updated, 0)).toEqual([
                    commonDate(-6),
                    regionFilter("a_region", ["view-a"]),
                ]);
                // the view of tab B waits for its first visit; its own product filter keeps the stored value
                expect(tabFilters(updated, 1)).toEqual([
                    commonDate(-6, "b_date"),
                    regionFilter("b_region", ["view-a"]),
                    productFilter("b_product", ["stored-b"]),
                ]);
                expect(updated.tabs?.[1]?.parameters).toEqual([{ ...topNParameter, value: 7 }]);
            });

            it("writes the common date filter of the new type to every tab, keeping their local identifiers", () => {
                const dashboard = buildTabbedDashboard();
                const granularityDate = (localIdentifier?: string): FilterContextItem => ({
                    dashboardAbsoluteGranularityDateFilter: {
                        granularity: "GDC.time.quarter",
                        from: "2026-1",
                        to: "2026-2",
                        ...(localIdentifier ? { localIdentifier } : {}),
                    },
                });
                const viewA = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: {
                        title: "",
                        description: "",
                        filters: [granularityDate("view_date"), regionFilter("a_region", ["view-a"])],
                    },
                });

                const updated = applyDefaultFilterView(dashboard, [viewA], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-A",
                });

                expect(tabFilters(updated, 0)).toEqual([
                    granularityDate("view_date"),
                    regionFilter("a_region", ["view-a"]),
                ]);
                expect(tabFilters(updated, 1)?.[0]).toEqual(granularityDate("b_date"));
            });

            it("writes a period of a date dataset filter to the same dataset filter of another tab", () => {
                const closed = idRef("closed", "dataSet");
                const closedPreset = (localIdentifier: string): FilterContextItem => ({
                    dateFilter: {
                        type: "relative",
                        granularity: "GDC.time.year",
                        from: -1,
                        to: -1,
                        dataSet: closed,
                        localIdentifier,
                    },
                });
                const period = (localIdentifier: string) =>
                    newDashboardParameterizedDateFilter(idRef("fy26", "parameter"), {
                        dataSet: closed,
                        localIdentifier,
                    });
                const dashboard = buildDashboard({
                    tabs: [
                        {
                            localIdentifier: "tab-A",
                            title: "Tab A",
                            filterContext: buildFilterContext([closedPreset("a_closed")]),
                        },
                        {
                            localIdentifier: "tab-B",
                            title: "Tab B",
                            filterContext: buildFilterContext([closedPreset("b_closed")]),
                        },
                    ],
                });
                const viewA = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: { title: "", description: "", filters: [period("a_closed")] },
                });

                const updated = applyDefaultFilterView(dashboard, [viewA], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-A",
                });

                expect(tabFilters(updated, 0)).toEqual([period("a_closed")]);
                expect(tabFilters(updated, 1)).toEqual([period("b_closed")]);
            });

            it("writes the common date filter of the old type over the new type on another tab", () => {
                const granularityDate: FilterContextItem = {
                    dashboardAbsoluteGranularityDateFilter: {
                        granularity: "GDC.time.year",
                        from: "2025",
                        to: "2026",
                        localIdentifier: "b_date",
                    },
                };
                const dashboard = buildDashboard({
                    tabs: [
                        {
                            localIdentifier: "tab-A",
                            title: "Tab A",
                            filterContext: buildFilterContext([regionFilter("a_region", ["stored-a"])]),
                        },
                        {
                            localIdentifier: "tab-B",
                            title: "Tab B",
                            filterContext: buildFilterContext([granularityDate]),
                        },
                    ],
                });
                const viewA = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: { title: "", description: "", filters: [commonDate(-6)] },
                });

                const updated = applyDefaultFilterView(dashboard, [viewA], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-A",
                });

                expect(tabFilters(updated, 1)).toEqual([commonDate(-6, "b_date")]);
            });

            it("adds the common date filter of the new type without a local identifier to a tab that is All", () => {
                const granularityDate = (localIdentifier?: string): FilterContextItem => ({
                    dashboardAbsoluteGranularityDateFilter: {
                        granularity: "GDC.time.month",
                        from: "2026-01",
                        ...(localIdentifier ? { localIdentifier } : {}),
                    },
                });
                const dashboard = buildTabbedDashboard();
                const viewB = buildFilterView({
                    tabLocalIdentifier: "tab-B",
                    filterContext: { title: "", description: "", filters: [granularityDate("view_date")] },
                });

                const updated = applyDefaultFilterView(dashboard, [viewB], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-B",
                });

                expect(tabFilters(updated, 1)?.[0]).toEqual(granularityDate("b_date"));
                expect(tabFilters(updated, 0)?.[0]).toEqual(granularityDate());
            });

            it("uses the default view of the tab the dashboard opens on", () => {
                const dashboard = buildTabbedDashboard();
                const viewB = buildFilterView({
                    tabLocalIdentifier: "tab-B",
                    filterContext: {
                        title: "",
                        description: "",
                        filters: [regionFilter("b_region", ["view-b"])],
                    },
                });

                const updated = applyDefaultFilterView(dashboard, [viewB], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-B",
                });

                // the view has no common date, so it is all time on every tab
                expect(tabFilters(updated, 1)).toEqual([
                    regionFilter("b_region", ["view-b"]),
                    {
                        attributeFilter: {
                            ...(productFilter("b_product", []) as IDashboardAttributeFilter).attributeFilter,
                            negativeSelection: true,
                        },
                    },
                ]);
                expect(tabFilters(updated, 0)).toEqual([regionFilter("a_region", ["view-b"])]);
            });

            it("keeps a text-only filter when the default view holds a list selection", () => {
                const allRegion = (localIdentifier: string): FilterContextItem => ({
                    attributeFilter: {
                        displayForm: idRef("region", "displayForm"),
                        attributeElements: { uris: [] },
                        negativeSelection: true,
                        localIdentifier,
                    },
                });
                const dashboard = buildDashboard({
                    tabs: [
                        {
                            localIdentifier: "tab-A",
                            title: "Tab A",
                            filterContext: buildFilterContext([allRegion("a_region")]),
                        },
                        {
                            localIdentifier: "tab-B",
                            title: "Tab B",
                            filterContext: buildFilterContext([allRegion("b_region")]),
                            attributeFilterConfigs: [{ localIdentifier: "b_region", selectionType: "text" }],
                        },
                    ],
                });
                const view = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: {
                        title: "",
                        description: "",
                        filters: [regionFilter("a_region", ["view-a"])],
                    },
                });

                const updated = applyDefaultFilterView(dashboard, [view], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-A",
                });

                expect(tabFilters(updated, 0)).toEqual([regionFilter("a_region", ["view-a"])]);
                expect(tabFilters(updated, 1)).toEqual([allRegion("b_region")]);
            });

            it("leaves every tab unchanged when the active tab has no default view", () => {
                const dashboard = buildTabbedDashboard();
                const viewB = buildFilterView({
                    tabLocalIdentifier: "tab-B",
                    filterContext: {
                        title: "",
                        description: "",
                        filters: [regionFilter("b_region", ["view-b"])],
                    },
                });

                const updated = applyDefaultFilterView(dashboard, [viewB], undefined, [], {
                    persistFiltersAcrossTabs: true,
                    activeTabLocalIdentifier: "tab-A",
                });

                expect(updated).toBe(dashboard);
            });
        });

        describe("default view with an absolute date filter with granularity", () => {
            const regionFilter = (uris: string[]): FilterContextItem => ({
                attributeFilter: {
                    displayForm: idRef("region", "displayForm"),
                    attributeElements: { uris },
                    negativeSelection: false,
                    localIdentifier: "region",
                },
            });
            const granularityDateFilter: FilterContextItem = {
                dashboardAbsoluteGranularityDateFilter: {
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    dataSet: idRef("closed", "dataSet"),
                },
            };
            const commonGranularityDateFilter: FilterContextItem = {
                dashboardAbsoluteGranularityDateFilter: {
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                },
            };
            const viewFilterContext = (filters: FilterContextItem[]) => ({
                title: "",
                description: "",
                filters,
            });
            const closedDateFilter = (localIdentifier: string): FilterContextItem =>
                newAllTimeDashboardDateFilter(idRef("closed", "dataSet"), localIdentifier);

            let warn: MockInstance<typeof console.warn>;
            beforeEach(() => {
                warn = vi.spyOn(console, "warn").mockImplementation(() => {});
            });
            afterEach(() => {
                warn.mockRestore();
            });

            it("applies the view of a tab with the filter for a date dataset by its date dataset", () => {
                const tabbedDashboard = buildDashboard({
                    tabs: [
                        {
                            localIdentifier: "tab-A",
                            title: "Tab A",
                            filterContext: buildFilterContext([
                                closedDateFilter("closed-a"),
                                regionFilter(["stored-a"]),
                            ]),
                        },
                    ],
                });
                const view = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: viewFilterContext([granularityDateFilter, regionFilter(["view"])]),
                });

                const updated = applyDefaultFilterView(tabbedDashboard, [view], undefined, []);

                expect(updated.tabs?.[0].filterContext?.filters).toEqual([
                    {
                        dashboardAbsoluteGranularityDateFilter: {
                            granularity: "GDC.time.month",
                            from: "2026-01",
                            to: "2026-03",
                            dataSet: idRef("closed", "dataSet"),
                            localIdentifier: "closed-a",
                        },
                    },
                    regionFilter(["view"]),
                ]);
                expect(warn).not.toHaveBeenCalled();
            });

            it("finds the default view of a tab with the filter for a date dataset", () => {
                const view = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: viewFilterContext([granularityDateFilter]),
                });

                expect(findTabDefaultFilterView([view], "tab-A", true)).toBe(view);
            });

            it("replaces the filter for a date dataset with the value of the view keeping its identity", () => {
                const dashboard = buildDashboard({
                    filterContext: buildFilterContext([
                        {
                            dashboardAbsoluteGranularityDateFilter: {
                                granularity: "GDC.time.year",
                                from: "2025",
                                dataSet: idRef("closed", "dataSet"),
                                localIdentifier: "closed-a",
                            },
                        },
                    ]),
                });
                const view = buildFilterView({
                    filterContext: viewFilterContext([
                        newRelativeDashboardDateFilter("GDC.time.month", -3, -1, idRef("closed", "dataSet")),
                    ]),
                });

                const updated = applyDefaultFilterView(dashboard, [view], undefined, []);

                expect(updated.filterContext?.filters).toEqual([
                    newRelativeDashboardDateFilter(
                        "GDC.time.month",
                        -3,
                        -1,
                        idRef("closed", "dataSet"),
                        "closed-a",
                    ),
                ]);
            });

            it("resets the filter for a date dataset that the view does not have to All time", () => {
                const dashboard = buildDashboard({
                    filterContext: buildFilterContext([
                        {
                            dashboardAbsoluteGranularityDateFilter: {
                                granularity: "GDC.time.year",
                                from: "2025",
                                dataSet: idRef("closed", "dataSet"),
                                localIdentifier: "closed-a",
                            },
                        },
                    ]),
                });
                const view = buildFilterView({ filterContext: viewFilterContext([]) });

                const updated = applyDefaultFilterView(dashboard, [view], undefined, []);

                expect(updated.filterContext?.filters).toEqual([closedDateFilter("closed-a")]);
            });

            it("applies the view with the common filter", () => {
                const dashboard = buildDashboard({
                    filterContext: buildFilterContext([regionFilter(["stored"])]),
                });
                const view = buildFilterView({
                    filterContext: viewFilterContext([commonGranularityDateFilter, regionFilter(["view"])]),
                });

                const updated = applyDefaultFilterView(dashboard, [view], undefined, []);

                expect(updated.filterContext?.filters).toEqual([
                    commonGranularityDateFilter,
                    regionFilter(["view"]),
                ]);
                expect(warn).not.toHaveBeenCalled();
            });

            it("finds the default view of a tab with the common filter", () => {
                const view = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: viewFilterContext([commonGranularityDateFilter]),
                });

                expect(findTabDefaultFilterView([view], "tab-A", true)).toBe(view);
            });
        });

        describe("default view with a period", () => {
            const parameter = idRef("period", "parameter");
            const dataSet = idRef("closed", "dataSet");
            const presetDate = (localIdentifier: string, dateDataSet?: ObjRef): FilterContextItem => ({
                dateFilter: {
                    type: "relative",
                    granularity: "GDC.time.month",
                    from: -3,
                    to: 0,
                    localIdentifier,
                    ...(dateDataSet ? { dataSet: dateDataSet } : {}),
                },
            });
            const viewWith = (filters: FilterContextItem[]) =>
                buildFilterView({ filterContext: { title: "", description: "", filters } });
            const appliedFilters = (
                dashboardFilters: FilterContextItem[],
                viewFilters: FilterContextItem[],
            ) =>
                applyDefaultFilterView(
                    buildDashboard({ filterContext: buildFilterContext(dashboardFilters) }),
                    [viewWith(viewFilters)],
                    undefined,
                    [],
                ).filterContext?.filters;

            it("applies the period of the common date filter with the local identifier of the dashboard", () => {
                expect(
                    appliedFilters(
                        [presetDate("common")],
                        [newDashboardParameterizedDateFilter(parameter, { localIdentifier: "view" })],
                    ),
                ).toEqual([newDashboardParameterizedDateFilter(parameter, { localIdentifier: "common" })]);
            });

            it("applies the period of the common date filter to a dashboard on all time", () => {
                const period = newDashboardParameterizedDateFilter(parameter, { localIdentifier: "view" });

                expect(appliedFilters([], [period])).toEqual([period]);
            });

            it("replaces the common period with the preset of the view", () => {
                expect(
                    appliedFilters(
                        [newDashboardParameterizedDateFilter(parameter, { localIdentifier: "common" })],
                        [presetDate("view")],
                    ),
                ).toEqual([presetDate("common")]);
            });

            it("applies the period of a date dataset", () => {
                expect(
                    appliedFilters(
                        [presetDate("closed_date", dataSet)],
                        [
                            newDashboardParameterizedDateFilter(parameter, {
                                dataSet,
                                localIdentifier: "view",
                            }),
                        ],
                    ),
                ).toEqual([
                    newDashboardParameterizedDateFilter(parameter, {
                        dataSet,
                        localIdentifier: "closed_date",
                    }),
                ]);
            });

            it("replaces the period of a date dataset with the preset of the view", () => {
                expect(
                    appliedFilters(
                        [
                            newDashboardParameterizedDateFilter(parameter, {
                                dataSet,
                                localIdentifier: "closed_date",
                            }),
                        ],
                        [presetDate("view", dataSet)],
                    ),
                ).toEqual([presetDate("closed_date", dataSet)]);
            });

            it("resets the period of a date dataset missing in the view to all time", () => {
                expect(
                    appliedFilters(
                        [
                            newDashboardParameterizedDateFilter(parameter, {
                                dataSet,
                                localIdentifier: "closed_date",
                            }),
                        ],
                        [],
                    ),
                ).toEqual([newAllTimeDashboardDateFilter(dataSet, "closed_date")]);
            });
        });

        describe("export override filter context", () => {
            const liveFilter: FilterContextItem = {
                attributeFilter: {
                    attributeElements: { uris: ["live-value"] },
                    displayForm: { identifier: "df.category", type: "displayForm" },
                    negativeSelection: false,
                    localIdentifier: "filter-1",
                },
            };
            const viewFilter: FilterContextItem = {
                attributeFilter: {
                    attributeElements: { uris: ["view-value"] },
                    displayForm: { identifier: "df.category", type: "displayForm" },
                    negativeSelection: false,
                    localIdentifier: "filter-1",
                },
            };

            const buildExportOverrideContext = (
                exportId: string,
                filters: FilterContextItem[],
            ): IFilterContext => {
                const identifier = exportOverrideFilterContextIdentifier(exportId);
                return {
                    ref: { identifier },
                    identifier,
                    uri: `uri-${exportId}`,
                    title: `temp-filter-context-${exportId}`,
                    description: "",
                    filters,
                };
            };

            it("does not apply the default view over filters supplied by export metadata", () => {
                const dashboard = buildDashboard({
                    filterContext: buildExportOverrideContext("export-1", [liveFilter]),
                });
                const filterView = buildFilterView({
                    filterContext: { title: "", description: "", filters: [viewFilter] },
                });

                const updated = applyDefaultFilterView(dashboard, [filterView], "export-1", []);

                expect(updated).toBe(dashboard);
            });

            it("does not apply per-tab default views or their parameters over export-supplied filters", () => {
                const overrideContext = buildExportOverrideContext("export-1", [liveFilter]);
                const dashboard = buildDashboard({
                    filterContext: overrideContext,
                    tabs: [
                        {
                            localIdentifier: "tab-A",
                            title: "Tab A",
                            filterContext: overrideContext,
                            parameters: [{ ...topNParameter, value: 25 }],
                        },
                    ],
                });
                const filterView = buildFilterView({
                    tabLocalIdentifier: "tab-A",
                    filterContext: { title: "", description: "", filters: [viewFilter] },
                    parameters: [{ ...topNParameter, value: 99 }],
                });

                const updated = applyDefaultFilterView(dashboard, [filterView], "export-1", []);

                expect(updated).toBe(dashboard);
                expect(updated.tabs?.[0]?.parameters).toEqual([{ ...topNParameter, value: 25 }]);
            });

            it("applies the default view when the filter context belongs to a different export", () => {
                const dashboard = buildDashboard({
                    filterContext: buildExportOverrideContext("another-export", [liveFilter]),
                });
                const filterView = buildFilterView({
                    filterContext: { title: "", description: "", filters: [viewFilter] },
                });

                const updated = applyDefaultFilterView(dashboard, [filterView], "export-1", []);

                expect((updated.filterContext as IFilterContext).filters).toEqual([viewFilter]);
            });

            it("does not apply the default view over a temp filter context", () => {
                const tempFilterContext: ITempFilterContext = {
                    ref: { identifier: "temp-fc" },
                    uri: "/temp-fc",
                    created: "2026-08-20 00:00:00",
                    filters: [liveFilter],
                };
                const dashboard = buildDashboard({ filterContext: tempFilterContext });
                const filterView = buildFilterView({
                    filterContext: { title: "", description: "", filters: [viewFilter] },
                });

                const updated = applyDefaultFilterView(dashboard, [filterView], undefined, []);

                expect(updated).toBe(dashboard);
            });
        });
    });

    describe("changeFilterContextSelection", () => {
        describe("attribute filter", () => {
            it("should reset filter if it is not matched by local identifier", () => {
                const filterContext = buildFilterContext([
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["Content"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "single",
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["Content"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "xxx",
                            selectionMode: "single",
                        },
                    },
                ];

                const updatedFilterContext = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updatedFilterContext).toEqual({
                    filterContext: {
                        ...filterContext,
                        filters: [
                            {
                                attributeFilter: {
                                    attributeElements: { uris: [] },
                                    displayForm: {
                                        identifier: "campaign_channels.category",
                                        type: "displayForm",
                                    },
                                    negativeSelection: true,
                                    localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                                    selectionMode: "single",
                                },
                            },
                        ],
                    },
                    configUpdates: new Map(),
                });
            });

            it.each([
                [
                    "displayForm",
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["A"] },
                            displayForm: { identifier: "xxx", type: "displayForm" as const },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "single" as const,
                        },
                    },
                ],
                [
                    "selectionMode",
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["A"] },
                            displayForm: {
                                identifier: "campaign_channels.category",
                                type: "displayForm" as const,
                            },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "multi" as const,
                        },
                    },
                ],
            ])(
                "should reset filter if it is matched by local identifier but configuration differs (%s)",
                (_prop: string, filterViewFilter: FilterContextItem) => {
                    const filterContext = buildFilterContext([
                        {
                            attributeFilter: {
                                attributeElements: { uris: ["Content"] },
                                displayForm: {
                                    identifier: "campaign_channels.category",
                                    type: "displayForm",
                                },
                                negativeSelection: false,
                                localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                                selectionMode: "single",
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [filterViewFilter];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: [
                                {
                                    attributeFilter: {
                                        attributeElements: { uris: [] },
                                        displayForm: {
                                            identifier: "campaign_channels.category",
                                            type: "displayForm",
                                        },
                                        negativeSelection: true,
                                        localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                                        selectionMode: "single",
                                    },
                                },
                            ],
                        },
                        configUpdates: new Map(),
                    });
                },
            );

            it("should reset attribute filter when title differs between dashboard and view", () => {
                const filterContext = buildFilterContext([
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["Content"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "single",
                            title: "Current Title",
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["A", "B"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "single",
                            title: "Old Title From View",
                        },
                    },
                ];

                const updatedFilterContext = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updatedFilterContext.filterContext.filters).toEqual([
                    {
                        attributeFilter: {
                            attributeElements: { uris: [] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: true,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "single",
                            title: "Current Title",
                        },
                    },
                ]);
            });

            it("should update filter if everything apart from selected elements is the same", () => {
                const filterContext = buildFilterContext([
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["Content"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "single",
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["A", "B"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "single",
                        },
                    },
                ];

                const updatedFilterContext = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updatedFilterContext).toEqual({
                    filterContext: {
                        ...filterContext,
                        filters: filterViewFilters,
                    },
                    configUpdates: new Map(),
                });
            });

            it("should update filter if everything apart from negative flag is the same", () => {
                const filterContext = buildFilterContext([
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["Content"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: true,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "multi",
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["A", "B"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "multi",
                        },
                    },
                ];

                const updatedFilterContext = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updatedFilterContext).toEqual({
                    filterContext: {
                        ...filterContext,
                        filters: filterViewFilters,
                    },
                    configUpdates: new Map(),
                });
            });

            it("should update filter to All if everything apart from negative flag is the same", () => {
                const filterContext = buildFilterContext([
                    {
                        attributeFilter: {
                            attributeElements: { uris: ["Content"] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: false,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "multi",
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        attributeFilter: {
                            attributeElements: { uris: [] },
                            displayForm: { identifier: "campaign_channels.category", type: "displayForm" },
                            negativeSelection: true,
                            localIdentifier: "86e90c9b864e4701affced5e55b36b9c",
                            selectionMode: "multi",
                        },
                    },
                ];

                const updatedFilterContext = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updatedFilterContext).toEqual({
                    filterContext: {
                        ...filterContext,
                        filters: filterViewFilters,
                    },
                    configUpdates: new Map(),
                });
            });
        });

        describe("date filter", () => {
            describe("common date filter", () => {
                it("should leave filter on All if view have it set as All", () => {
                    const filterContext = buildFilterContext([]);

                    const filterViewFilters: FilterContextItem[] = [];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should update filter from All to value in view", () => {
                    const filterContext = buildFilterContext([]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            dateFilter: {
                                granularity: "GDC.time.year",
                                type: "relative",
                                from: -1,
                                to: -1,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should update filter from its value to All from view", () => {
                    const filterContext = buildFilterContext([
                        {
                            dateFilter: {
                                granularity: "GDC.time.year",
                                type: "relative",
                                from: -1,
                                to: -1,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should update filter from its value to filter view", () => {
                    const filterContext = buildFilterContext([
                        {
                            dateFilter: {
                                granularity: "GDC.time.year",
                                type: "relative",
                                from: -1,
                                to: -1,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            dateFilter: {
                                granularity: "GDC.time.date",
                                type: "absolute",
                                from: "2024-08-12",
                                to: "2024-09-13",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                describe("absolute date filter with granularity", () => {
                    const relativeCommonDate = (localIdentifier?: string): FilterContextItem => ({
                        dateFilter: {
                            granularity: "GDC.time.year",
                            type: "relative",
                            from: -1,
                            to: -1,
                            ...(localIdentifier ? { localIdentifier } : {}),
                        },
                    });
                    const granularityCommonDate = (localIdentifier?: string): FilterContextItem => ({
                        dashboardAbsoluteGranularityDateFilter: {
                            granularity: "GDC.time.week",
                            from: "2026-05",
                            to: "2026-08",
                            ...(localIdentifier ? { localIdentifier } : {}),
                        },
                    });

                    const yearCommonDate = (localIdentifier: string): FilterContextItem => ({
                        dashboardAbsoluteGranularityDateFilter: {
                            granularity: "GDC.time.year",
                            from: "2025",
                            localIdentifier,
                        },
                    });

                    it.each([
                        [
                            "the old type by the new type",
                            relativeCommonDate("date"),
                            granularityCommonDate("view"),
                            granularityCommonDate("date"),
                        ],
                        [
                            "the new type by the old type",
                            granularityCommonDate("date"),
                            relativeCommonDate("view"),
                            relativeCommonDate("date"),
                        ],
                        [
                            "the new type by the new type",
                            granularityCommonDate("date"),
                            yearCommonDate("view"),
                            yearCommonDate("date"),
                        ],
                    ])("should replace %s and keep the local identifier", (_desc, stored, view, expected) => {
                        const filterContext = buildFilterContext([stored]);

                        const { filterContext: updated } = changeFilterContextSelection(
                            filterContext,
                            [view],
                            NO_RESTRICTED_FILTERS,
                        );

                        expect(updated.filters).toEqual([expected]);
                    });

                    it("should inject the new type when the stored filter is All", () => {
                        const filterContext = buildFilterContext([]);

                        const { filterContext: updated } = changeFilterContextSelection(
                            filterContext,
                            [granularityCommonDate()],
                            NO_RESTRICTED_FILTERS,
                        );

                        expect(updated.filters).toEqual([granularityCommonDate()]);
                    });

                    it("should remove the new type when the view has All", () => {
                        const filterContext = buildFilterContext([granularityCommonDate("date")]);

                        const { filterContext: updated } = changeFilterContextSelection(
                            filterContext,
                            [],
                            NO_RESTRICTED_FILTERS,
                        );

                        expect(updated.filters).toEqual([]);
                    });

                    it("should keep a restricted new type", () => {
                        const filterContext = buildFilterContext([granularityCommonDate("date")]);

                        const { filterContext: updated } = changeFilterContextSelection(
                            filterContext,
                            [relativeCommonDate("view")],
                            new Set(["date"]),
                        );

                        expect(updated.filters).toEqual([granularityCommonDate("date")]);
                    });
                });
            });

            describe("date filter with data set", () => {
                it("should update the filter if it matches by data set", () => {
                    const filterContext = buildFilterContext([
                        {
                            dateFilter: {
                                dataSet: { identifier: "date", type: "dataSet" },
                                granularity: "GDC.time.year",
                                type: "relative",
                                from: -1,
                                to: -1,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            dateFilter: {
                                dataSet: { identifier: "date", type: "dataSet" },
                                granularity: "GDC.time.date",
                                type: "absolute",
                                from: "2024-08-12",
                                to: "2024-09-13",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should update the filter to All if it matches by data set", () => {
                    const filterContext = buildFilterContext([
                        {
                            dateFilter: {
                                dataSet: { identifier: "date", type: "dataSet" },
                                granularity: "GDC.time.year",
                                type: "relative",
                                from: -1,
                                to: -1,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            dateFilter: {
                                dataSet: { identifier: "date", type: "dataSet" },
                                granularity: "GDC.time.date",
                                type: "relative",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should update the filter from All if it matches by data set", () => {
                    const filterContext = buildFilterContext([
                        {
                            dateFilter: {
                                dataSet: { identifier: "date", type: "dataSet" },
                                granularity: "GDC.time.date",
                                type: "relative",
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            dateFilter: {
                                dataSet: { identifier: "date", type: "dataSet" },
                                granularity: "GDC.time.year",
                                type: "relative",
                                from: -1,
                                to: -1,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should reset filter as is if it does not match by data set", () => {
                    const filterContext = buildFilterContext([
                        {
                            dateFilter: {
                                dataSet: { identifier: "date", type: "dataSet" },
                                granularity: "GDC.time.year",
                                type: "relative",
                                from: -1,
                                to: -1,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            dateFilter: {
                                dataSet: { identifier: "does-not-match", type: "dataSet" },
                                granularity: "GDC.time.date",
                                type: "absolute",
                                from: "2024-08-12",
                                to: "2024-09-13",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: [
                                {
                                    dateFilter: {
                                        dataSet: { identifier: "date", type: "dataSet" },
                                        granularity: "GDC.time.date",
                                        type: "relative",
                                    },
                                },
                            ],
                        },
                        configUpdates: new Map(),
                    });
                });
            });
        });

        describe("text attribute filter (arbitrary, match)", () => {
            const displayFormRef = { identifier: "campaign_channels.category", type: "displayForm" as const };
            const localId = "text-filter-1";

            describe("arbitrary filter", () => {
                it("should restore arbitrary filter selection from view when matched by localIdentifier", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["old"],
                                negativeSelection: false,
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: true,
                                localIdentifier: localId,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should preserve dashboard title when applying arbitrary filter from view", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["old"],
                                negativeSelection: false,
                                localIdentifier: localId,
                                title: "My Filter",
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: true,
                                localIdentifier: localId,
                                title: "My Filter",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: true,
                                localIdentifier: localId,
                                title: "My Filter",
                            },
                        },
                    ]);
                });

                it("should preserve dashboard filterElementsBy, filterElementsByDate, validateElementsBy when applying arbitrary filter from view", () => {
                    const filterElementsBy = [
                        {
                            filterLocalIdentifier: "parent-filter",
                            over: { attributes: [{ identifier: "parent", type: "displayForm" as const }] },
                        },
                    ];
                    const filterElementsByDate = [
                        {
                            filterLocalIdentifier: "date-filter",
                            isCommonDate: false,
                        },
                    ];
                    const validateElementsBy = [idRef("validate", "displayForm")];

                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["old"],
                                negativeSelection: false,
                                localIdentifier: localId,
                                title: "My Filter",
                                filterElementsBy,
                                filterElementsByDate,
                                validateElementsBy,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: true,
                                localIdentifier: localId,
                                title: "My Filter",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: true,
                                localIdentifier: localId,
                                title: "My Filter",
                                filterElementsBy,
                                filterElementsByDate,
                                validateElementsBy,
                            },
                        },
                    ]);
                });

                it("should reset arbitrary filter when title differs", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["old"],
                                negativeSelection: false,
                                localIdentifier: localId,
                                title: "Current Title",
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: true,
                                localIdentifier: localId,
                                title: "Old Saved Title",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: [],
                                negativeSelection: true,
                                localIdentifier: localId,
                                title: "Current Title",
                                filterElementsBy: undefined,
                                filterElementsByDate: undefined,
                                validateElementsBy: undefined,
                            },
                        },
                    ]);
                });

                it("should reset arbitrary filter when not found in view", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["selected"],
                                negativeSelection: false,
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: [],
                                negativeSelection: true,
                                localIdentifier: localId,
                            },
                        },
                    ]);
                });

                it("should reset arbitrary filter when matched by localIdentifier but displayForm differs", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["selected"],
                                negativeSelection: false,
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: { identifier: "other.displayForm", type: "displayForm" },
                                values: ["A", "B"],
                                negativeSelection: false,
                                localIdentifier: localId,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: [],
                                negativeSelection: true,
                                localIdentifier: localId,
                            },
                        },
                    ]);
                });
            });

            describe("match filter", () => {
                it("should restore match filter selection from view when matched by localIdentifier", () => {
                    const filterContext = buildFilterContext([
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "old",
                                caseSensitive: false,
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "new-value",
                                caseSensitive: true,
                                negativeSelection: true,
                                localIdentifier: localId,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext).toEqual({
                        filterContext: {
                            ...filterContext,
                            filters: filterViewFilters,
                        },
                        configUpdates: new Map(),
                    });
                });

                it("should reset match filter when not found in view", () => {
                    const filterContext = buildFilterContext([
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "startsWith",
                                literal: "prefix",
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: [],
                                negativeSelection: true,
                                localIdentifier: localId,
                            },
                        },
                    ]);
                });

                it("should allow to change operator of match filter", () => {
                    const filterContext = buildFilterContext([
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "value",
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "endsWith",
                                literal: "different",
                                localIdentifier: localId,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "endsWith",
                                literal: "different",
                                localIdentifier: localId,
                            },
                        },
                    ]);
                });
            });

            describe("cross-type (arbitrary vs match)", () => {
                it("should apply arbitrary filter from view when dashboard has match filter with same localId", () => {
                    const filterContext = buildFilterContext([
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "value",
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: false,
                                localIdentifier: localId,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: false,
                                localIdentifier: localId,
                            },
                        },
                    ]);
                });

                it("should apply match filter from view when dashboard has arbitrary filter with same localId", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A", "B"],
                                negativeSelection: false,
                                localIdentifier: localId,
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "value",
                                localIdentifier: localId,
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "value",
                                localIdentifier: localId,
                            },
                        },
                    ]);
                });

                it("should preserve dashboard title on cross-type change", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A"],
                                negativeSelection: false,
                                localIdentifier: localId,
                                title: "My Filter",
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "value",
                                localIdentifier: localId,
                                title: "My Filter",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "value",
                                localIdentifier: localId,
                                title: "My Filter",
                            },
                        },
                    ]);
                });

                it("should reset on cross-type change when title differs", () => {
                    const filterContext = buildFilterContext([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: ["A"],
                                negativeSelection: false,
                                localIdentifier: localId,
                                title: "Dashboard Title",
                            },
                        },
                    ]);

                    const filterViewFilters: FilterContextItem[] = [
                        {
                            matchAttributeFilter: {
                                displayForm: displayFormRef,
                                operator: "contains",
                                literal: "value",
                                localIdentifier: localId,
                                title: "View Title",
                            },
                        },
                    ];

                    const updatedFilterContext = changeFilterContextSelection(
                        filterContext,
                        filterViewFilters,
                        NO_RESTRICTED_FILTERS,
                    );
                    expect(updatedFilterContext.filterContext.filters).toEqual([
                        {
                            arbitraryAttributeFilter: {
                                displayForm: displayFormRef,
                                values: [],
                                negativeSelection: true,
                                localIdentifier: localId,
                                title: "Dashboard Title",
                                filterElementsBy: undefined,
                                filterElementsByDate: undefined,
                                validateElementsBy: undefined,
                            },
                        },
                    ]);
                });
            });
        });

        describe("measure value filter", () => {
            const measureRef = idRef("measureId");
            const measureRef2 = idRef("measureId2");
            const conditionGT = (value: number): MeasureValueFilterCondition => ({
                comparison: { operator: "GREATER_THAN", value },
            });

            it("should restore MVF conditions from view when matched by localIdentifier", () => {
                const filterContext = buildFilterContext([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [],
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [conditionGT(100)],
                        },
                    },
                ];

                const updated = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updated.filterContext.filters).toEqual([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [conditionGT(100)],
                        },
                    },
                ]);
            });

            it("should preserve dashboard MVF identity (measure, localIdentifier, title)", () => {
                const filterContext = buildFilterContext([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            title: "Dashboard Title",
                            conditions: [],
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            title: "View Title",
                            conditions: [conditionGT(100)],
                        },
                    },
                ];

                const updated = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updated.filterContext.filters).toEqual([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            title: "Dashboard Title",
                            conditions: [conditionGT(100)],
                        },
                    },
                ]);
            });

            it("should reset MVF conditions when localIdentifier matches but measure ref differs", () => {
                const filterContext = buildFilterContext([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [conditionGT(50)],
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef2,
                            localIdentifier: "mvf1",
                            conditions: [conditionGT(100)],
                        },
                    },
                ];

                const updated = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updated.filterContext.filters).toEqual([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [],
                        },
                    },
                ]);
            });

            it("should reset MVF conditions to empty when not matched by localIdentifier", () => {
                const filterContext = buildFilterContext([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [conditionGT(50)],
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef2,
                            localIdentifier: "mvf2",
                            conditions: [conditionGT(100)],
                        },
                    },
                ];

                const updated = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updated.filterContext.filters).toEqual([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [],
                        },
                    },
                ]);
            });

            it("should clear MVF conditions when view has empty conditions (All)", () => {
                const filterContext = buildFilterContext([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [conditionGT(50)],
                        },
                    },
                ]);

                const filterViewFilters: FilterContextItem[] = [
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [],
                        },
                    },
                ];

                const updated = changeFilterContextSelection(
                    filterContext,
                    filterViewFilters,
                    NO_RESTRICTED_FILTERS,
                );
                expect(updated.filterContext.filters).toEqual([
                    {
                        dashboardMeasureValueFilter: {
                            measure: measureRef,
                            localIdentifier: "mvf1",
                            conditions: [],
                        },
                    },
                ]);
            });
        });
    });
});
