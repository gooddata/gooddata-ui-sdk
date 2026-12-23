// (C) 2026 GoodData Corporation

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ReferenceMd } from "@gooddata/reference-workspace";
import { dummyDataView } from "@gooddata/sdk-backend-mockingbird";
import {
    type IAttributeDescriptor,
    type IDashboardParameter,
    type IDateFilter,
    type IDrillToCustomUrl,
    type IDrillToDashboard,
    type IFilter,
    type IWidget,
    idRef,
    insightSetFilters,
    isAbsoluteGranularityDateFilter,
    isDashboardDateFilterOfAnyType,
    isInsightWidget,
    isParameterizedDateFilter,
    measureLocalId,
    newAttribute,
    newDashboardParameterizedDateFilter,
    newDefForItems,
    newMeasure,
    newParameterizedDateFilter,
    newRelativeDashboardDateFilter,
    newRelativeDateFilter,
    objRefToString,
} from "@gooddata/sdk-model";

import {
    SimpleDashboardIdentifier,
    SimpleSortedTableWidgetRef,
} from "../../../tests/SimpleDashboard.test.helpers.js";
import { type IDashboardDrillEvent } from "../../../types.js";
import { drillToCustomUrl, drillToDashboard, keyDriverAnalysis } from "../../commands/drill.js";
import { changeFilterContextSelectionByParams } from "../../commands/filters.js";
import { createDashboardTab, switchDashboardTab } from "../../commands/tabs.js";
import { type DashboardTester, preloadedTesterFactory } from "../../DashboardTester.js";
import {
    type IDashboardDrillToDashboardResolved,
    type IDashboardKeyDriverCombinationItem,
} from "../../events/drill.js";
import { selectCatalogDateAttributes } from "../../store/catalog/catalogSelectors.js";
import { selectExecutableDashboardFilters } from "../../store/filtering/dashboardFilterSelectors.js";
import { insightsActions } from "../../store/insights/index.js";
import { selectInsightByRef } from "../../store/insights/insightsSelectors.js";
import { selectFilterContextFilters } from "../../store/tabs/filterContext/filterContextSelectors.js";
import { tabsActions } from "../../store/tabs/index.js";
import { selectAnalyticalWidgetByRef } from "../../store/tabs/layout/layoutSelectors.js";
import { selectActiveTabLocalIdentifier } from "../../store/tabs/tabsSelectors.js";
import { unavailableObjectsActions } from "../../store/unavailableObjects/index.js";

describe("drillToDashboardHandler parameter inheritance", () => {
    const topNRef = idRef("topN", "parameter");
    const topNParameter: IDashboardParameter = {
        ref: topNRef,
        parameterType: "NUMBER",
        mode: "active",
    };

    const selfDrillDefinition: IDrillToDashboard = {
        type: "drillToDashboard",
        transition: "in-place",
        origin: { type: "drillFromMeasure", measure: { localIdentifier: "m1" } },
        target: idRef(SimpleDashboardIdentifier),
    };

    const drillEvent = {
        dataView: {} as never,
        drillContext: { type: "table", element: "cell", intersection: [] },
        drillDefinitions: [],
        widgetRef: SimpleSortedTableWidgetRef,
    } as IDashboardDrillEvent;

    let Tester: DashboardTester;

    function getDateDescriptor(): IAttributeDescriptor {
        const dateAttribute = Tester.select(selectCatalogDateAttributes)[0];
        return {
            attributeHeader: {
                uri: dateAttribute.defaultDisplayForm.uri,
                identifier: dateAttribute.defaultDisplayForm.id,
                ref: dateAttribute.defaultDisplayForm.ref,
                primaryLabel: dateAttribute.defaultDisplayForm.ref,
                localIdentifier: "date",
                name: dateAttribute.attribute.title,
                granularity: dateAttribute.granularity,
                formOf: {
                    ref: dateAttribute.attribute.ref,
                    uri: dateAttribute.attribute.uri,
                    identifier: dateAttribute.attribute.id,
                    name: dateAttribute.attribute.title,
                },
            },
        };
    }

    function createKeyDriveItem(
        descriptor: IAttributeDescriptor,
        localIdentifier: string,
    ): IDashboardKeyDriverCombinationItem {
        return {
            where: "after",
            type: "comparative",
            difference: 1,
            values: [1, 2],
            measure: { measureHeaderItem: { localIdentifier, name: "Metric", format: "#,##0" } },
            range: [
                {
                    type: "attributeScope",
                    descriptor,
                    header: {
                        attributeHeaderItem: { uri: "from", name: "From", normalizedValue: "2025-01-01" },
                    },
                },
                {
                    type: "attributeScope",
                    descriptor,
                    header: {
                        attributeHeaderItem: { uri: "to", name: "To", normalizedValue: "2025-02-01" },
                    },
                },
            ],
        };
    }

    beforeEach(async () => {
        await preloadedTesterFactory((tester) => {
            Tester = tester;
        }, SimpleDashboardIdentifier);
        Tester.dispatch(tabsActions.addParameter({ parameter: topNParameter, workspaceDefault: 5 }));
        Tester.dispatch(tabsActions.setParameterRuntimeValues({ values: [{ ref: topNRef, value: 3 }] }));
    });

    it("resolves mixed custom URL placeholders through the shared registry", async () => {
        Tester.dispatch(
            tabsActions.addMeasureValueFilter({
                measure: idRef("unfiltered-metric", "measure"),
                localIdentifier: "mvf",
                index: -1,
            }),
        );
        const drillDefinition: IDrillToCustomUrl = {
            type: "drillToCustomUrl",
            transition: "new-window",
            origin: selfDrillDefinition.origin,
            target: {
                url: "https://example.com/{workspace_id}/{dashboard_id}/{widget_id}?metric={dash_mvf_condition(unfiltered-metric)}&workspace={workspace_id}",
            },
        };
        const event = await Tester.dispatchAndWaitFor(
            drillToCustomUrl(drillDefinition, drillEvent),
            "GDC.DASH/EVT.DRILL.DRILL_TO_CUSTOM_URL.RESOLVED",
        );
        expect(event.payload.url).toBe(
            `https://example.com/reference-workspace/${SimpleDashboardIdentifier}/${encodeURIComponent(objRefToString(SimpleSortedTableWidgetRef))}?metric=ALL&workspace=reference-workspace`,
        );
    });

    it("rejects a custom URL when a registered placeholder cannot be resolved", async () => {
        const drillDefinition: IDrillToCustomUrl = {
            type: "drillToCustomUrl",
            transition: "new-window",
            origin: selfDrillDefinition.origin,
            target: { url: "https://example.com/?metric={mvf_condition(missing-local-measure)}" },
        };
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
        try {
            const event = await Tester.dispatchAndWaitFor(
                drillToCustomUrl(drillDefinition, drillEvent),
                "GDC.DASH/EVT.COMMAND.FAILED",
            );
            expect(event.payload.reason).toBe("USER_ERROR");
            expect(warnSpy).toHaveBeenCalledExactlyOnceWith(
                expect.stringContaining(
                    "could not resolve parameter(s) {mvf_condition(missing-local-measure)}",
                ),
            );
            expect(Tester.emittedEventsDigest().map(({ type }) => type)).not.toContain(
                "GDC.DASH/EVT.DRILL.DRILL_TO_CUSTOM_URL.RESOLVED",
            );
        } finally {
            warnSpy.mockRestore();
        }
    });

    it("rejects a restricted dashboard before emitting a navigation event", async () => {
        const target = idRef("restricted-target", "analyticalDashboard");
        Tester.dispatch(
            unavailableObjectsActions.setUnavailableObjects([
                { ref: target, type: "analyticalDashboard", reason: "forbidden" },
            ]),
        );
        const event = await Tester.dispatchAndWaitFor(
            drillToDashboard({ ...selfDrillDefinition, target }, drillEvent),
            "GDC.DASH/EVT.COMMAND.FAILED",
        );
        expect(event.payload.reason).toBe("USER_ERROR");
        expect(Tester.emittedEventsDigest().map(({ type }) => type)).not.toContain(
            "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
        );
    });

    it.each([true, false])(
        "omits restricted KDA filters and preserves saved values (raw filters: %s)",
        async (useRawFilters) => {
            const restrictedLabel = idRef("restricted-label", "displayForm");
            const restrictedMetric = idRef("restricted-metric", "measure");
            const readableLabel = idRef("readable-label", "displayForm");
            Tester.dispatch(
                tabsActions.addAttributeFilter({
                    displayForm: readableLabel,
                    localIdentifier: "readable-attribute-filter",
                    index: -1,
                    initialSelection: { values: ["readable-selection"] },
                }),
            );
            Tester.dispatch(
                tabsActions.addAttributeFilter({
                    displayForm: restrictedLabel,
                    localIdentifier: "restricted-attribute-filter",
                    index: -1,
                    initialSelection: { values: ["stored-selection"] },
                }),
            );
            Tester.dispatch(
                tabsActions.addMeasureValueFilter({
                    measure: restrictedMetric,
                    localIdentifier: "restricted-mvf",
                    index: -1,
                }),
            );
            Tester.dispatch(
                unavailableObjectsActions.setUnavailableObjects([
                    { ref: restrictedLabel, type: "displayForm", reason: "forbidden" },
                    { ref: restrictedMetric, type: "measure", reason: "forbidden" },
                ]),
            );

            const savedFilters = Tester.select(selectFilterContextFilters);
            const dateAttribute = Tester.select(selectCatalogDateAttributes)[0];
            const descriptor = getDateDescriptor();
            const keyDriveItem = createKeyDriveItem(descriptor, "m1");
            const event = await Tester.dispatchAndWaitFor(
                keyDriverAnalysis(
                    {
                        type: "keyDriveAnalysis",
                        origin: selfDrillDefinition.origin,
                        transition: "in-place",
                    },
                    {
                        ...drillEvent,
                        dataView: dummyDataView(
                            newDefForItems("reference-workspace", [
                                newAttribute(dateAttribute.defaultDisplayForm.ref, (a) => a.localId("date")),
                                newMeasure("metric", (m) => m.localId("m1")),
                            ]),
                        ),
                        drillContext: {
                            type: "table",
                            element: "cell",
                            intersection: [
                                { header: descriptor },
                                {
                                    header: {
                                        attributeHeader: {
                                            ...descriptor.attributeHeader,
                                            ref: restrictedLabel,
                                            primaryLabel: restrictedLabel,
                                            localIdentifier: "restricted",
                                            formOf: {
                                                ref: idRef("restricted-attribute", "attribute"),
                                                uri: "restricted-attribute",
                                                identifier: "restricted-attribute",
                                                name: "Restricted",
                                            },
                                        },
                                        attributeHeaderItem: { uri: "restricted-value", name: "Value" },
                                    },
                                },
                                { header: keyDriveItem.measure },
                            ],
                        },
                    },
                    useRawFilters ? savedFilters : Tester.select(selectExecutableDashboardFilters),
                    keyDriveItem,
                ),
                "GDC.DASH/EVT.DRILL.KEY_DRIVER_ANALYSIS.RESOLVED",
            );

            expect(event.payload.keyDriveDefinition.filters).toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        attributeFilter: expect.objectContaining({
                            displayForm: readableLabel,
                            attributeElements: { values: ["readable-selection"] },
                        }),
                    }),
                ]),
            );
            expect(event.payload.keyDriveDefinition.filters).not.toEqual(
                expect.arrayContaining([
                    expect.objectContaining({
                        attributeFilter: expect.objectContaining({ displayForm: restrictedLabel }),
                    }),
                ]),
            );
            expect(event.payload.keyDriveDefinition.measureValueFilters).toEqual([]);
            expect(Tester.select(selectFilterContextFilters)).toEqual(savedFilters);
        },
    );

    it("analyses the measure the key driver item was computed from, not the first measure in the definition", async () => {
        const dateAttribute = Tester.select(selectCatalogDateAttributes)[0];
        const descriptor = getDateDescriptor();
        const keyDriveItem = createKeyDriveItem(descriptor, "height");
        const event = await Tester.dispatchAndWaitFor(
            keyDriverAnalysis(
                {
                    type: "keyDriveAnalysis",
                    origin: selfDrillDefinition.origin,
                    transition: "in-place",
                },
                {
                    ...drillEvent,
                    dataView: dummyDataView(
                        newDefForItems("reference-workspace", [
                            newAttribute(dateAttribute.defaultDisplayForm.ref, (a) => a.localId("date")),
                            newMeasure("days", (m) => m.localId("width")),
                            newMeasure("probability", (m) => m.localId("height")),
                        ]),
                    ),
                    drillContext: {
                        type: "mekko",
                        element: "point",
                        intersection: [
                            { header: keyDriveItem.measure },
                            {
                                header: {
                                    measureHeaderItem: {
                                        localIdentifier: "width",
                                        name: "Width",
                                        format: "#,##0",
                                    },
                                },
                            },
                            { header: descriptor },
                        ],
                    },
                },
                [],
                keyDriveItem,
            ),
            "GDC.DASH/EVT.DRILL.KEY_DRIVER_ANALYSIS.RESOLVED",
        );

        expect(measureLocalId(event.payload.keyDriveDefinition.metric)).toBe("height");
        expect(event.payload.keyDriveDefinition.metrics.map(measureLocalId)).toEqual(["width"]);
    });

    it("carries the source tab's active parameter overrides in the resolved payload (drill to self)", async () => {
        const event = await Tester.dispatchAndWaitFor(
            drillToDashboard(selfDrillDefinition, drillEvent),
            "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
        );

        expect(event.payload.parameters).toEqual([{ ref: topNRef, value: 3 }]);
    });

    it("carries a parameter left at its workspace default (F1-2604)", async () => {
        Tester.dispatch(tabsActions.setParameterRuntimeValues({ values: [{ ref: topNRef, value: 5 }] }));

        const event = await Tester.dispatchAndWaitFor(
            drillToDashboard(selfDrillDefinition, drillEvent),
            "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
        );

        expect(event.payload.parameters).toEqual([{ ref: topNRef, value: 5 }]);
    });

    it("reads overrides from the source tab, not the target tab, when the drill switches tabs", async () => {
        const sourceTabId = Tester.select(selectActiveTabLocalIdentifier)!;

        await Tester.dispatchAndWaitFor(createDashboardTab("Tab 2"), "GDC.DASH/EVT.TAB.SWITCHED");
        const targetTabId = Tester.select(selectActiveTabLocalIdentifier)!;
        Tester.dispatch(tabsActions.addParameter({ parameter: topNParameter, workspaceDefault: 5 }));
        Tester.dispatch(tabsActions.setParameterRuntimeValues({ values: [{ ref: topNRef, value: 7 }] }));

        await Tester.dispatchAndWaitFor(switchDashboardTab(sourceTabId), "GDC.DASH/EVT.TAB.SWITCHED");

        const event = await Tester.dispatchAndWaitFor(
            drillToDashboard({ ...selfDrillDefinition, targetTabLocalIdentifier: targetTabId }, drillEvent),
            "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
        );

        expect(event.payload.parameters).toEqual([{ ref: topNRef, value: 3 }]);
    });

    it("marks the tab switch as drill-originated so saved filter state is not restored over the drill", async () => {
        const sourceTabId = Tester.select(selectActiveTabLocalIdentifier)!;

        await Tester.dispatchAndWaitFor(createDashboardTab("Tab 2"), "GDC.DASH/EVT.TAB.SWITCHED");
        const targetTabId = Tester.select(selectActiveTabLocalIdentifier)!;

        await Tester.dispatchAndWaitFor(switchDashboardTab(sourceTabId), "GDC.DASH/EVT.TAB.SWITCHED");

        const tabSwitched = await Tester.dispatchAndWaitFor(
            drillToDashboard({ ...selfDrillDefinition, targetTabLocalIdentifier: targetTabId }, drillEvent),
            "GDC.DASH/EVT.TAB.SWITCHED",
        );

        expect(tabSwitched.payload.newTabId).toEqual(targetTabId);
        expect(tabSwitched.payload.source).toEqual("drillToSelf");
    });

    it("resolves key driver analysis with the common date filter of the new type, dropping it", async () => {
        Tester.dispatch(
            tabsActions.upsertDateFilter({
                type: "absoluteGranularity",
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
            }),
        );
        const dateAttribute = Tester.select(selectCatalogDateAttributes)[0];
        const descriptor = getDateDescriptor();
        const keyDriveItem = createKeyDriveItem(descriptor, "m1");

        const event = await Tester.dispatchAndWaitFor(
            keyDriverAnalysis(
                { type: "keyDriveAnalysis", origin: selfDrillDefinition.origin, transition: "in-place" },
                {
                    ...drillEvent,
                    dataView: dummyDataView(
                        newDefForItems("reference-workspace", [
                            newAttribute(dateAttribute.defaultDisplayForm.ref, (a) => a.localId("date")),
                            newMeasure("metric", (m) => m.localId("m1")),
                        ]),
                    ),
                    drillContext: {
                        type: "table",
                        element: "cell",
                        intersection: [{ header: descriptor }, { header: keyDriveItem.measure }],
                    },
                },
                Tester.select(selectFilterContextFilters),
                keyDriveItem,
            ),
            "GDC.DASH/EVT.DRILL.KEY_DRIVER_ANALYSIS.RESOLVED",
        );

        expect(event.payload.keyDriveDefinition.filters.filter(isDashboardDateFilterOfAnyType)).toEqual([]);
    });

    describe("common date filter of the source dashboard", () => {
        const otherDashboardDrill: IDrillToDashboard = {
            ...selfDrillDefinition,
            target: idRef("other-dashboard", "analyticalDashboard"),
        };

        const resolvedFilters = async () => {
            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(otherDashboardDrill, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );
            return event.payload.filters;
        };

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it("passes the common date filter of the old type to the target", async () => {
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "relative",
                    granularity: "GDC.time.year",
                    from: -1,
                    to: -1,
                }),
            );

            expect(await resolvedFilters()).toContainEqual(
                expect.objectContaining({
                    dateFilter: expect.objectContaining({ type: "relative", from: -1, to: -1 }),
                }),
            );
        });

        it("passes the common date filter of the new type to the target", async () => {
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "absoluteGranularity",
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                }),
            );

            expect(await resolvedFilters()).toContainEqual({
                dashboardAbsoluteGranularityDateFilter: expect.objectContaining({
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                }),
            });
        });

        it("does not pass the common date filter of the new type the drill ignores", async () => {
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "absoluteGranularity",
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    localIdentifier: "common_date",
                }),
            );

            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(
                    { ...otherDashboardDrill, ignoredDashboardFilters: ["common_date"] },
                    drillEvent,
                ),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters.filter(isDashboardDateFilterOfAnyType)).toEqual([]);
        });

        it("passes the common period to the target", async () => {
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "parameterized",
                    parameter: idRef("period", "parameter"),
                    localIdentifier: "common_date",
                }),
            );

            expect(await resolvedFilters()).toContainEqual(
                newDashboardParameterizedDateFilter(idRef("period", "parameter"), {
                    localIdentifier: "common_date",
                }),
            );
        });
    });

    describe("period of a date dataset of the source dashboard", () => {
        const period = newDashboardParameterizedDateFilter(idRef("period", "parameter"), {
            dataSet: ReferenceMd.DateDatasets.Closed.ref,
            localIdentifier: "closed_date",
        });
        const otherDashboardDrill: IDrillToDashboard = {
            ...selfDrillDefinition,
            target: idRef("other-dashboard", "analyticalDashboard"),
        };

        // The recorded backend resolves every widget to one fixed filter; resolve to the given ones instead.
        const resolveWidgetFiltersTo = (resolve: (filters: IFilter[]) => IFilter[]) => {
            const workspace = Tester.ctx.backend.workspace.bind(Tester.ctx.backend);
            vi.spyOn(Tester.ctx.backend, "workspace").mockImplementation((id) => {
                const analyticalWorkspace = workspace(id);
                return {
                    ...analyticalWorkspace,
                    dashboards: () =>
                        Object.assign(analyticalWorkspace.dashboards(), {
                            getResolvedFiltersForWidgetWithMultipleDateFilters: (
                                _widget: IWidget,
                                _commonDateFilters: IDateFilter[],
                                otherFilters: IFilter[],
                            ) => Promise.resolve(resolve(otherFilters)),
                        }),
                };
            });
        };

        beforeEach(async () => {
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                SimpleDashboardIdentifier,
                { customCapabilities: { supportsMultipleDateFilters: true } },
            );
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "parameterized",
                    parameter: idRef("period", "parameter"),
                    dataSet: ReferenceMd.DateDatasets.Closed.ref,
                    localIdentifier: "closed_date",
                }),
            );
        });

        it("passes the period to the drill to the same dashboard", async () => {
            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(selfDrillDefinition, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).toContainEqual(period);
        });

        it("does not pass the period the drill ignores", async () => {
            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(
                    { ...selfDrillDefinition, ignoredDashboardFilters: ["closed_date"] },
                    drillEvent,
                ),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).not.toContainEqual(period);
        });

        it("passes the period the source widget does not ignore to another dashboard", async () => {
            resolveWidgetFiltersTo((filters) => filters);

            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(otherDashboardDrill, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).toContainEqual(period);
        });

        it("passes only the periods the backend resolves for the source widget", async () => {
            resolveWidgetFiltersTo((filters) =>
                filters.filter((filter) => !isParameterizedDateFilter(filter)),
            );

            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(otherDashboardDrill, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).not.toContainEqual(period);
        });
    });

    describe("date filter of the source visualization", () => {
        const closed = ReferenceMd.DateDatasets.Closed.ref;
        const parameter = idRef("period", "parameter");
        // The drill leaves out the dashboard's own filter on the data set, which would replace the visualization's.
        const drillWithVisualizationDateFilter: IDrillToDashboard = {
            ...selfDrillDefinition,
            ignoredDashboardFilters: ["closed_date"],
            includedSourceInsightFiltersObjRefs: [{ type: "dateFilter", dataSet: closed }],
        };

        const setSourceVisualizationFilters = (filters: IFilter[]) => {
            const widget = Tester.select(selectAnalyticalWidgetByRef(SimpleSortedTableWidgetRef));
            const insight = isInsightWidget(widget)
                ? Tester.select(selectInsightByRef(widget.insight))
                : undefined;
            if (!insight) {
                throw new Error("The source widget has no insight.");
            }
            Tester.dispatch(insightsActions.upsertInsight(insightSetFilters(insight, filters)));
        };

        // Applies the drill as the drill to the same dashboard handler and the app's drill to another dashboard do.
        const drillAndApply = async (drill: IDrillToDashboard) => {
            const event: IDashboardDrillToDashboardResolved = await Tester.dispatchAndWaitFor(
                drillToDashboard(drill, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: event.payload.filters,
                    attributeFilterConfigs: event.payload.attributeFilterConfigs,
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );
        };

        beforeEach(async () => {
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                SimpleDashboardIdentifier,
                { customCapabilities: { supportsMultipleDateFilters: true } },
            );
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "relative",
                    granularity: "GDC.time.year",
                    from: -1,
                    to: -1,
                    dataSet: closed,
                    localIdentifier: "closed_date",
                }),
            );
        });

        it.each([
            [
                "a period",
                newParameterizedDateFilter(closed, parameter),
                newDashboardParameterizedDateFilter(parameter, {
                    dataSet: closed,
                    localIdentifier: "closed_date",
                }),
            ],
            [
                "a relative date filter",
                newRelativeDateFilter(closed, "GDC.time.quarter", -2, -1),
                newRelativeDashboardDateFilter("GDC.time.quarter", -2, -1, closed, "closed_date"),
            ],
        ])(
            "sets the dashboard's date filter of the data set to %s of the visualization",
            async (_desc, visualizationFilter, expected) => {
                setSourceVisualizationFilters([visualizationFilter]);

                await drillAndApply(drillWithVisualizationDateFilter);

                expect(Tester.select(selectFilterContextFilters)).toContainEqual(expected);
            },
        );

        it("sets the date filter of the data set on another tab to the visualization's period", async () => {
            const sourceTabId = Tester.select(selectActiveTabLocalIdentifier);
            await Tester.dispatchAndWaitFor(createDashboardTab("Tab 2"), "GDC.DASH/EVT.TAB.SWITCHED");
            const targetTabId = Tester.select(selectActiveTabLocalIdentifier);
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "relative",
                    granularity: "GDC.time.year",
                    from: -1,
                    to: -1,
                    dataSet: closed,
                    localIdentifier: "target_closed_date",
                }),
            );
            if (!sourceTabId) {
                throw new Error("The dashboard has no active tab.");
            }
            await Tester.dispatchAndWaitFor(switchDashboardTab(sourceTabId), "GDC.DASH/EVT.TAB.SWITCHED");
            setSourceVisualizationFilters([newParameterizedDateFilter(closed, parameter)]);

            await drillAndApply({
                ...drillWithVisualizationDateFilter,
                targetTabLocalIdentifier: targetTabId,
            });

            expect(Tester.select(selectActiveTabLocalIdentifier)).toEqual(targetTabId);
            expect(Tester.select(selectFilterContextFilters)).toContainEqual(
                newDashboardParameterizedDateFilter(parameter, {
                    dataSet: closed,
                    localIdentifier: "target_closed_date",
                }),
            );
        });

        it("keeps the dashboard's date filter when the drill leaves out the visualization's period", async () => {
            setSourceVisualizationFilters([newParameterizedDateFilter(closed, parameter)]);

            await drillAndApply({
                ...drillWithVisualizationDateFilter,
                includedSourceInsightFiltersObjRefs: [],
            });

            expect(Tester.select(selectFilterContextFilters)).toContainEqual(
                newRelativeDashboardDateFilter("GDC.time.year", -1, -1, closed, "closed_date"),
            );
        });
    });

    describe("date filter of the new type of a date dataset of the source dashboard", () => {
        const wholeMonths = {
            dashboardAbsoluteGranularityDateFilter: expect.objectContaining({
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
                dataSet: ReferenceMd.DateDatasets.Closed.ref,
                localIdentifier: "closed_date",
            }),
        };
        const otherDashboardDrill: IDrillToDashboard = {
            ...selfDrillDefinition,
            target: idRef("other-dashboard", "analyticalDashboard"),
        };

        // The recorded backend resolves every widget to one fixed filter; resolve to the given ones instead.
        const resolveWidgetFiltersTo = (resolve: (filters: IFilter[]) => IFilter[]) => {
            const workspace = Tester.ctx.backend.workspace.bind(Tester.ctx.backend);
            vi.spyOn(Tester.ctx.backend, "workspace").mockImplementation((id) => {
                const analyticalWorkspace = workspace(id);
                return {
                    ...analyticalWorkspace,
                    dashboards: () =>
                        Object.assign(analyticalWorkspace.dashboards(), {
                            getResolvedFiltersForWidgetWithMultipleDateFilters: (
                                _widget: IWidget,
                                _commonDateFilters: IDateFilter[],
                                otherFilters: IFilter[],
                            ) => Promise.resolve(resolve(otherFilters)),
                        }),
                };
            });
        };

        beforeEach(async () => {
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                SimpleDashboardIdentifier,
                { customCapabilities: { supportsMultipleDateFilters: true } },
            );
            Tester.dispatch(
                tabsActions.upsertDateFilter({
                    type: "absoluteGranularity",
                    granularity: "GDC.time.month",
                    from: "2026-01",
                    to: "2026-03",
                    dataSet: ReferenceMd.DateDatasets.Closed.ref,
                    localIdentifier: "closed_date",
                }),
            );
        });

        afterEach(() => {
            vi.restoreAllMocks();
        });

        it("passes the filter to the drill to the same dashboard", async () => {
            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(selfDrillDefinition, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).toContainEqual(wholeMonths);
        });

        it("does not pass the filter the drill ignores", async () => {
            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(
                    { ...selfDrillDefinition, ignoredDashboardFilters: ["closed_date"] },
                    drillEvent,
                ),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).not.toContainEqual(wholeMonths);
        });

        it("passes the filter the source widget does not ignore to another dashboard", async () => {
            resolveWidgetFiltersTo((filters) => filters);

            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(otherDashboardDrill, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).toContainEqual(wholeMonths);
        });

        it("does not pass the filter the source widget ignores to another dashboard", async () => {
            resolveWidgetFiltersTo((filters) =>
                filters.filter((filter) => !isAbsoluteGranularityDateFilter(filter)),
            );

            const event = await Tester.dispatchAndWaitFor(
                drillToDashboard(otherDashboardDrill, drillEvent),
                "GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED",
            );

            expect(event.payload.filters).not.toContainEqual(wholeMonths);
        });
    });
});
