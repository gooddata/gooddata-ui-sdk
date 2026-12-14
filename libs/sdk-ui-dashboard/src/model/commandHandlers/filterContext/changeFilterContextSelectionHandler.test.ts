// (C) 2023-2026 GoodData Corporation

// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

import { ReferenceMd } from "@gooddata/reference-workspace";
import {
    type DashboardAttributeFilterSelectionMode,
    type FilterContextItem,
    type IAttributeElementsByRef,
    type IDashboard,
    type IDashboardAbsoluteGranularityDateFilter,
    type IDashboardAttributeFilter,
    type IDashboardAttributeFilterConfig,
    type IDashboardDateFilter,
    type IDashboardMeasureValueFilter,
    type IDateRangeParameterMetadataObject,
    type ObjRef,
    dashboardAttributeFilterItemFilterElementsBy,
    dashboardAttributeFilterItemLocalIdentifier,
    idRef,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    newAbsoluteGranularityDateFilter,
    newAllTimeDashboardDateFilter,
    newDashboardParameterizedDateFilter,
    newParameterizedDateFilter,
    newPositiveAttributeFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { createDefaultFilterContext } from "../../../_staging/dashboard/defaultFilterContext.js";
import { defaultDateFilterConfig } from "../../../_staging/dateFilterConfig/defaultConfig.js";
import {
    EmptyDashboardIdentifier,
    EmptyDashboardWithReferences,
} from "../../../tests/Dashboard.test.helpers.js";
import { initializeDashboard } from "../../commands/dashboard.js";
import {
    addAttributeFilter,
    addTextAttributeFilter,
    changeFilterContextSelection,
    changeFilterContextSelectionByParams,
    removeAttributeFilter,
} from "../../commands/filters.js";
import { type DashboardTester, preloadedTesterFactory } from "../../DashboardTester.js";
import { catalogActions } from "../../store/catalog/index.js";
import { selectRestrictedDashboardFilterLocalIdentifiers } from "../../store/filtering/dashboardFilterSelectors.js";
import {
    selectFilterContextAttributeFilterByDisplayForm,
    selectFilterContextAttributeFilterItemByDisplayForm,
    selectFilterContextAttributeFilterItemByLocalId,
    selectFilterContextAttributeFilters,
    selectFilterContextDateFilter,
    selectFilterContextDateFilterOfAnyType,
    selectFilterContextDateFiltersWithDimensionOfAnyType,
    selectFilterContextFilters,
    selectFilterContextMeasureValueFilters,
} from "../../store/tabs/filterContext/filterContextSelectors.js";
import { tabsActions } from "../../store/tabs/index.js";
import { unavailableObjectsActions } from "../../store/unavailableObjects/index.js";
import { type PrivateDashboardContext } from "../../types/commonTypes.js";
import { EmptyDashboardLayout } from "../dashboard/common/dashboardInitialize.js";

describe("change filter context selection handler", () => {
    const FILTER_ELEMENTS = ["element1", "element2", "element3"];
    const FIRST_ELEMENT = [FILTER_ELEMENTS[0]];

    const dashboardWithDefaults: IDashboard = {
        ...EmptyDashboardWithReferences.dashboard,
        ref: idRef(EmptyDashboardIdentifier),
        identifier: EmptyDashboardIdentifier,
        layout: EmptyDashboardLayout,
        filterContext: createDefaultFilterContext(
            defaultDateFilterConfig,
            true,
        ) as IDashboard["filterContext"],
    };

    const customizationFnsWithPreload: PrivateDashboardContext = {
        preloadedDashboard: dashboardWithDefaults,
    };

    const addFilter = async (
        Tester: DashboardTester,
        displayForm: ObjRef,
        selection: DashboardAttributeFilterSelectionMode = "single",
    ) => {
        await Tester.dispatchAndWaitFor(
            addAttributeFilter(displayForm, 0, undefined, selection),
            "GDC.DASH/CMD.FILTER_CONTEXT.ATTRIBUTE_FILTER.ADD",
        );
    };

    const changeFilterSelection = async (
        Tester: DashboardTester,
        filterSelection: {
            displayForm: ObjRef;
            negativeSelection: boolean;
            elements: string[];
            selectionMode?: DashboardAttributeFilterSelectionMode;
        },
    ) => {
        await Tester.dispatchAndWaitFor(
            changeFilterContextSelection([
                {
                    attributeFilter: {
                        displayForm: filterSelection.displayForm,
                        negativeSelection: filterSelection.negativeSelection,
                        attributeElements: {
                            uris: filterSelection.elements,
                        },
                        selectionMode: filterSelection.selectionMode,
                    },
                },
            ]),
            "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
        );
    };

    const getFilters = (Tester: DashboardTester) => {
        const filters = selectFilterContextAttributeFilters(Tester.state());
        const elements = filters.map(
            (filter) => filter.attributeFilter.attributeElements as IAttributeElementsByRef,
        );
        return {
            filters,
            elements,
        };
    };

    describe("absolute date filter with granularity", () => {
        const commonGranularityDateFilterItem: IDashboardAbsoluteGranularityDateFilter = {
            dashboardAbsoluteGranularityDateFilter: {
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
            },
        };
        const granularityDateFilterItemWithDataSet: IDashboardAbsoluteGranularityDateFilter = {
            dashboardAbsoluteGranularityDateFilter: {
                ...commonGranularityDateFilterItem.dashboardAbsoluteGranularityDateFilter,
                dataSet: idRef("closed", "dataSet"),
            },
        };
        const granularityExecutionFilter = newAbsoluteGranularityDateFilter(
            idRef("closed", "dataSet"),
            "GDC.time.month",
            "2026-01",
            "2026-03",
        );

        describe("with a single date filter", () => {
            let Tester: DashboardTester;
            beforeEach(async () => {
                await preloadedTesterFactory(
                    (tester) => {
                        Tester = tester;
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: customizationFnsWithPreload,
                        initCommand: initializeDashboard({
                            settings: { enableAbsoluteDateFilterGranularity: true },
                        }),
                    },
                );
            });

            it("should apply the filter for a date dataset as a filter context item without changing the common date filter", async () => {
                const dateFilterBefore = selectFilterContextDateFilterOfAnyType(Tester.state());

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [granularityDateFilterItemWithDataSet],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toEqual(dateFilterBefore);
            });

            it.each([
                ["a filter context item", commonGranularityDateFilterItem],
                ["an execution filter", granularityExecutionFilter],
            ])("should set the common date filter from %s", async (_desc, filter) => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({ filters: [filter] }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toEqual(
                    commonGranularityDateFilterItem,
                );
                expect(selectFilterContextDateFilter(Tester.state())).toBeUndefined();
            });

            it("should replace the common date filter of the new type by a relative one", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({ filters: [commonGranularityDateFilterItem] }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [newRelativeDashboardDateFilter("GDC.time.year", -1, -1)],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFilter(Tester.state())?.dateFilter).toMatchObject({
                    type: "relative",
                    granularity: "GDC.time.year",
                    from: -1,
                    to: -1,
                });
                expect(
                    selectFilterContextFilters(Tester.state()).filter(
                        isDashboardAbsoluteGranularityDateFilter,
                    ),
                ).toEqual([]);
            });
        });

        describe("with the absolute date filter granularity off", () => {
            let Tester: DashboardTester;
            beforeEach(async () => {
                await preloadedTesterFactory(
                    (tester) => {
                        Tester = tester;
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: customizationFnsWithPreload,
                    },
                );
            });

            it("should skip the common date filter and apply the other filters", async () => {
                const dateFilterBefore = selectFilterContextDateFilterOfAnyType(Tester.state());
                const displayForm = ReferenceMd.Product.Name.attribute.displayForm;
                await addFilter(Tester, displayForm);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            commonGranularityDateFilterItem,
                            {
                                attributeFilter: {
                                    displayForm,
                                    negativeSelection: false,
                                    attributeElements: { uris: ["explorer"] },
                                },
                            },
                        ],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toEqual(dateFilterBefore);
                expect(getFilters(Tester).elements).toEqual([{ uris: ["explorer"] }]);
            });

            it("should restore the common date filter on reset", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [commonGranularityDateFilterItem],
                        restorePerTabOriginals: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toEqual(
                    commonGranularityDateFilterItem,
                );
            });
        });

        describe("with multiple date filters", () => {
            let Tester: DashboardTester;
            beforeEach(async () => {
                await preloadedTesterFactory(
                    (tester) => {
                        Tester = tester;
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: customizationFnsWithPreload,
                        customCapabilities: { supportsMultipleDateFilters: true },
                        initCommand: initializeDashboard({
                            settings: { enableAbsoluteDateFilterGranularity: true },
                        }),
                    },
                );
            });

            it.each([
                ["a filter context item", granularityDateFilterItemWithDataSet],
                ["an execution filter", granularityExecutionFilter],
            ])("should set the date filter for a date dataset from %s", async (_desc, filter) => {
                Tester.dispatch(
                    tabsActions.addDateFilter({ index: -1, dateDataset: idRef("closed", "dataSet") }),
                );

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [newRelativeDashboardDateFilter("GDC.time.year", -1, -1), filter],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFiltersWithDimensionOfAnyType(Tester.state())).toEqual([
                    granularityDateFilterItemWithDataSet,
                ]);
                expect(selectFilterContextDateFilter(Tester.state())?.dateFilter).toMatchObject({
                    type: "relative",
                    granularity: "GDC.time.year",
                });
            });
        });

        describe("with multiple date filters and the absolute date filter granularity off", () => {
            let Tester: DashboardTester;
            const dataSet = idRef("closed", "dataSet");
            beforeEach(async () => {
                await preloadedTesterFactory(
                    (tester) => {
                        Tester = tester;
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: customizationFnsWithPreload,
                        customCapabilities: { supportsMultipleDateFilters: true },
                    },
                );
                Tester.dispatch(tabsActions.addDateFilter({ index: -1, dateDataset: dataSet }));
            });

            it("should skip the date filter for a date dataset and apply the other filters", async () => {
                const dateFiltersBefore = selectFilterContextDateFiltersWithDimensionOfAnyType(
                    Tester.state(),
                );

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            newRelativeDashboardDateFilter("GDC.time.year", -1, -1),
                            granularityDateFilterItemWithDataSet,
                        ],
                        resetOthers: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFiltersWithDimensionOfAnyType(Tester.state())).toEqual(
                    dateFiltersBefore,
                );
                expect(selectFilterContextDateFilter(Tester.state())?.dateFilter).toMatchObject({
                    type: "relative",
                    granularity: "GDC.time.year",
                });
            });

            it("should restore the date filter for a date dataset on reset", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [granularityDateFilterItemWithDataSet],
                        restorePerTabOriginals: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFiltersWithDimensionOfAnyType(Tester.state())).toEqual([
                    granularityDateFilterItemWithDataSet,
                ]);
            });
        });
    });

    describe("period", () => {
        const parameter = idRef("period", "parameter");
        const closed = ReferenceMd.DateDatasets.Closed.ref;
        const commonPeriod = newDashboardParameterizedDateFilter(parameter, {
            localIdentifier: "common_date",
        });
        const closedPreset = (localIdentifier: string): IDashboardDateFilter => ({
            dateFilter: {
                type: "relative",
                granularity: "GDC.time.year",
                from: -1,
                to: -1,
                dataSet: closed,
                localIdentifier,
            },
        });
        const closedPeriod = (localIdentifier?: string) =>
            newDashboardParameterizedDateFilter(parameter, { dataSet: closed, localIdentifier });
        const dashboardWith = (filters: FilterContextItem[]): PrivateDashboardContext => ({
            preloadedDashboard: {
                ...dashboardWithDefaults,
                filterContext: dashboardWithDefaults.filterContext
                    ? { ...dashboardWithDefaults.filterContext, filters }
                    : undefined,
            },
        });

        let Tester: DashboardTester;
        const load = async (filters: FilterContextItem[]) => {
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                EmptyDashboardIdentifier,
                {
                    customizationFns: dashboardWith(filters),
                    customCapabilities: { supportsMultipleDateFilters: true },
                },
            );
        };

        it("should apply a period to the common date filter with its local identifier", async () => {
            await load([newRelativeDashboardDateFilter("GDC.time.year", -1, -1, undefined, "common_date")]);

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [newDashboardParameterizedDateFilter(parameter)],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toEqual(commonPeriod);
        });

        it("should apply a period to the date filter of a date dataset with its local identifier", async () => {
            await load([closedPreset("closed_date")]);

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({ filters: [closedPeriod()] }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(selectFilterContextFilters(Tester.state())).toContainEqual(closedPeriod("closed_date"));
        });

        it.each([
            ["a period", closedPeriod("source_date"), closedPeriod("target_date")],
            ["a preset", closedPreset("source_date"), closedPreset("target_date")],
        ])(
            "should keep the local identifier of the date filter of a date dataset given %s with another one",
            async (_desc, filter, expected) => {
                await load([closedPreset("target_date")]);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({ filters: [filter] }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextFilters(Tester.state())).toEqual([expected]);
            },
        );

        it("should keep the local identifier of the common date filter given a period with another one", async () => {
            await load([newRelativeDashboardDateFilter("GDC.time.year", -1, -1, undefined, "target_common")]);

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        newDashboardParameterizedDateFilter(parameter, { localIdentifier: "source_common" }),
                    ],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(selectFilterContextFilters(Tester.state())).toEqual([
                newDashboardParameterizedDateFilter(parameter, { localIdentifier: "target_common" }),
            ]);
        });

        it("should keep the saved local identifier of the common date filter given a period on all time", async () => {
            const saved = newRelativeDashboardDateFilter("GDC.time.year", -1, -1, undefined, "target_common");
            await load([saved]);
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({ filters: [], resetOthers: true }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );
            expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toBeUndefined();

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        newDashboardParameterizedDateFilter(parameter, { localIdentifier: "source_common" }),
                    ],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );
            expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toEqual(
                newDashboardParameterizedDateFilter(parameter, { localIdentifier: "target_common" }),
            );

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [saved],
                    matchByLocalIdentifier: true,
                    restorePerTabOriginals: true,
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );
            expect(selectFilterContextDateFilterOfAnyType(Tester.state())).toEqual(saved);
        });

        it("should keep the date dataset ref of the date filter given a period with an untyped one", async () => {
            await load([closedPreset("closed_date")]);

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        newParameterizedDateFilter(
                            idRef(ReferenceMd.DateDatasets.Closed.identifier),
                            parameter,
                        ),
                    ],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(selectFilterContextFilters(Tester.state())).toEqual([closedPeriod("closed_date")]);
        });

        it("should apply a period given as an execution filter", async () => {
            await load([closedPreset("closed_date")]);

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [newParameterizedDateFilter(closed, parameter)],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(selectFilterContextFilters(Tester.state())).toContainEqual(closedPeriod("closed_date"));
        });

        it("should reset a period of a date dataset left out of the command", async () => {
            await load([closedPeriod("closed_date")]);

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({ filters: [], resetOthers: true }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(selectFilterContextFilters(Tester.state())).toContainEqual(
                newAllTimeDashboardDateFilter(closed, "closed_date"),
            );
        });

        it("should restore the default periods after the user chose presets", async () => {
            await load([commonPeriod, closedPeriod("closed_date")]);
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        newRelativeDashboardDateFilter("GDC.time.year", -1, -1, undefined, "common_date"),
                        closedPreset("closed_date"),
                    ],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );
            expect(selectFilterContextFilters(Tester.state())).toContainEqual(closedPreset("closed_date"));

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [commonPeriod, closedPeriod("closed_date")],
                    matchByLocalIdentifier: true,
                    restorePerTabOriginals: true,
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(selectFilterContextFilters(Tester.state())).toEqual([
                commonPeriod,
                closedPeriod("closed_date"),
            ]);
        });

        describe("with the periods of the workspace loaded", () => {
            const loadedPeriod: IDateRangeParameterMetadataObject = {
                type: "parameter",
                id: "period",
                uri: "/parameters/period",
                ref: parameter,
                title: "Period",
                description: "",
                production: true,
                deprecated: false,
                unlisted: false,
                definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.year" } },
            };
            const deletedParameter = idRef("deleted_period", "parameter");
            const commonPreset = newRelativeDashboardDateFilter(
                "GDC.time.year",
                -1,
                -1,
                undefined,
                "common_date",
            );

            const setLoadedPeriods = (dateRangeParameters: IDateRangeParameterMetadataObject[]) =>
                Tester.dispatch(
                    catalogActions.setCatalogParameters({
                        status: "gated-off",
                        parameters: [],
                        dateRangeParametersStatus: "loaded",
                        dateRangeParameters,
                    }),
                );

            it("should apply a loaded period", async () => {
                await load([commonPreset, closedPreset("closed_date")]);
                setLoadedPeriods([loadedPeriod]);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({ filters: [commonPeriod, closedPeriod()] }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    commonPeriod,
                    closedPeriod("closed_date"),
                ]);
            });

            it("should ignore a period that is not loaded and apply the rest of the command", async () => {
                const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
                await load([commonPreset, closedPreset("closed_date")]);
                setLoadedPeriods([loadedPeriod]);
                const deletedCommonPeriod = newDashboardParameterizedDateFilter(deletedParameter);
                const deletedClosedPeriod = newParameterizedDateFilter(closed, deletedParameter);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [deletedCommonPeriod, deletedClosedPeriod, commonPeriod],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    commonPeriod,
                    closedPreset("closed_date"),
                ]);
                expect(warn).toHaveBeenCalledTimes(2);
                expect(warn).toHaveBeenCalledWith(
                    "changeFilterContextSelection: ignoring a date filter set to a period that is not available.",
                    deletedCommonPeriod,
                );
            });

            it("should keep a date filter whose period is not loaded when it resets the others", async () => {
                vi.spyOn(console, "warn").mockImplementation(() => {});
                await load([commonPreset, closedPreset("closed_date")]);
                setLoadedPeriods([loadedPeriod]);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [newDashboardParameterizedDateFilter(deletedParameter), closedPeriod()],
                        resetOthers: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );
                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    commonPreset,
                    closedPeriod("closed_date"),
                ]);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [commonPeriod, newParameterizedDateFilter(closed, deletedParameter)],
                        resetOthers: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );
                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    commonPeriod,
                    closedPeriod("closed_date"),
                ]);
            });

            it("should keep a date filter whose period is not loaded when its date dataset ref has no type", async () => {
                vi.spyOn(console, "warn").mockImplementation(() => {});
                await load([commonPreset, closedPreset("closed_date")]);
                setLoadedPeriods([loadedPeriod]);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            commonPreset,
                            newParameterizedDateFilter(
                                idRef(ReferenceMd.DateDatasets.Closed.identifier),
                                deletedParameter,
                            ),
                        ],
                        resetOthers: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    commonPreset,
                    closedPreset("closed_date"),
                ]);
            });

            it("should restore a period the dashboard stores although it is not loaded", async () => {
                const storedCommonPeriod = newDashboardParameterizedDateFilter(deletedParameter, {
                    localIdentifier: "common_date",
                });
                const storedClosedPeriod = newDashboardParameterizedDateFilter(deletedParameter, {
                    dataSet: closed,
                    localIdentifier: "closed_date",
                });
                await load([storedCommonPeriod, storedClosedPeriod]);
                setLoadedPeriods([loadedPeriod]);
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [commonPreset, closedPreset("closed_date")],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );
                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    commonPreset,
                    closedPreset("closed_date"),
                ]);

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [storedCommonPeriod, storedClosedPeriod],
                        matchByLocalIdentifier: true,
                        restorePerTabOriginals: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    storedCommonPeriod,
                    storedClosedPeriod,
                ]);
            });

            it("should apply a period the dashboard has applied although it is not loaded", async () => {
                await load([commonPreset, closedPreset("closed_date")]);
                setLoadedPeriods([loadedPeriod]);
                const appliedCommonPeriod = newDashboardParameterizedDateFilter(deletedParameter, {
                    localIdentifier: "common_date",
                });
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [appliedCommonPeriod],
                        applyUnavailablePeriods: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [newParameterizedDateFilter(closed, deletedParameter)],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextFilters(Tester.state())).toEqual([
                    appliedCommonPeriod,
                    newDashboardParameterizedDateFilter(deletedParameter, {
                        dataSet: closed,
                        localIdentifier: "closed_date",
                    }),
                ]);
            });
        });
    });

    describe("single select filter", () => {
        const DASHBOARD_FILTER_DISPLAY_FORM = {
            identifier: "f_owner.region_id",
        };

        let Tester: DashboardTester;
        beforeEach(async () => {
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                EmptyDashboardIdentifier,
                {
                    customizationFns: customizationFnsWithPreload,
                },
            );
        });

        const removeFilter = async () => {
            const filters = selectFilterContextAttributeFilters(Tester.state());
            await Tester.dispatchAndWaitFor(
                removeAttributeFilter(filters[0].attributeFilter.localIdentifier!),
                "GDC.DASH/CMD.FILTER_CONTEXT.ATTRIBUTE_FILTER.REMOVE",
            );
        };

        it("should cast positive multi select filter into single select", async () => {
            await addFilter(Tester, DASHBOARD_FILTER_DISPLAY_FORM, "single");
            await changeFilterSelection(Tester, {
                displayForm: DASHBOARD_FILTER_DISPLAY_FORM,
                negativeSelection: false,
                elements: FILTER_ELEMENTS,
            });

            const { filters, elements } = getFilters(Tester);

            expect(elements[0].uris).toEqual(FIRST_ELEMENT);
            expect(filters[0].attributeFilter.negativeSelection).toEqual(false);
            expect(filters[0].attributeFilter.selectionMode).toEqual("single");

            await removeFilter();
        });

        it("should cast negative multi select filter into single select", async () => {
            await addFilter(Tester, DASHBOARD_FILTER_DISPLAY_FORM, "single");
            await changeFilterSelection(Tester, {
                displayForm: DASHBOARD_FILTER_DISPLAY_FORM,
                negativeSelection: true,
                elements: FILTER_ELEMENTS,
            });

            const { filters, elements } = getFilters(Tester);

            expect(elements[0].uris).toEqual([]);
            expect(filters[0].attributeFilter.negativeSelection).toEqual(false);
            expect(filters[0].attributeFilter.selectionMode).toEqual("single");

            await removeFilter();
        });

        it("should cast multi select filter with one value into single select", async () => {
            await addFilter(Tester, DASHBOARD_FILTER_DISPLAY_FORM, "single");
            await changeFilterSelection(Tester, {
                displayForm: DASHBOARD_FILTER_DISPLAY_FORM,
                negativeSelection: false,
                elements: FIRST_ELEMENT,
            });

            const { filters, elements } = getFilters(Tester);

            expect(elements[0].uris).toEqual(FIRST_ELEMENT);
            expect(filters[0].attributeFilter.negativeSelection).toEqual(false);
            expect(filters[0].attributeFilter.selectionMode).toEqual("single");

            await removeFilter();
        });

        it("should cast single select filter into multi select", async () => {
            await addFilter(Tester, DASHBOARD_FILTER_DISPLAY_FORM, "multi");
            await changeFilterSelection(Tester, {
                displayForm: DASHBOARD_FILTER_DISPLAY_FORM,
                negativeSelection: false,
                elements: FIRST_ELEMENT,
                selectionMode: "single",
            });

            const { filters, elements } = getFilters(Tester);

            expect(elements[0].uris).toEqual(FIRST_ELEMENT);
            expect(filters[0].attributeFilter.negativeSelection).toEqual(false);
            expect(filters[0].attributeFilter.selectionMode).toEqual("multi");

            await removeFilter();
        });
    });

    describe("apply selection from another attribute display form", () => {
        const DASHBOARD_FILTER_DISPLAY_FORM = {
            identifier: "f_owner.region_id",
        };
        const FILTER_COMMAND_DISPLAY_FORM = {
            identifier: "f_owner.region_id.regionhyperlink",
        };

        describe("backend supportsElementUris", () => {
            let Tester: DashboardTester;
            beforeEach(async () => {
                await preloadedTesterFactory(
                    async (tester) => {
                        Tester = tester;
                        await addFilter(Tester, DASHBOARD_FILTER_DISPLAY_FORM);
                        await changeFilterSelection(Tester, {
                            displayForm: DASHBOARD_FILTER_DISPLAY_FORM,
                            negativeSelection: false,
                            elements: FIRST_ELEMENT,
                        });
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: customizationFnsWithPreload,
                    },
                );
            });

            it("should apply elements from command correctly", async () => {
                await changeFilterSelection(Tester, {
                    displayForm: FILTER_COMMAND_DISPLAY_FORM,
                    negativeSelection: false,
                    elements: [FILTER_ELEMENTS[1]],
                });
                const { elements } = getFilters(Tester);
                expect(elements[0].uris).toEqual([FILTER_ELEMENTS[1]]);
            });
        });
    });

    describe("match by localIdentifier", () => {
        const SHARED_DISPLAY_FORM = {
            identifier: "f_owner.region_id",
        };
        const FIRST_FILTER_LOCAL_ID = "first_filter_with_shared_df";
        const SECOND_FILTER_LOCAL_ID = "second_filter_with_shared_df";

        const sharedDisplayFormFilter = (localIdentifier: string): IDashboardAttributeFilter => ({
            attributeFilter: {
                displayForm: SHARED_DISPLAY_FORM,
                attributeElements: { uris: [] },
                negativeSelection: true,
                localIdentifier,
                selectionMode: "multi",
            },
        });

        const filterSelection = (localIdentifier: string, elements: string[]): IDashboardAttributeFilter => ({
            attributeFilter: {
                displayForm: SHARED_DISPLAY_FORM,
                attributeElements: { uris: elements },
                negativeSelection: false,
                localIdentifier,
                selectionMode: "multi",
            },
        });

        const defaultFilterContext = createDefaultFilterContext(defaultDateFilterConfig, true);
        const dashboardWithSharedDisplayFormFilters: IDashboard = {
            ...EmptyDashboardWithReferences.dashboard,
            ref: idRef(EmptyDashboardIdentifier),
            identifier: EmptyDashboardIdentifier,
            layout: EmptyDashboardLayout,
            filterContext: {
                ...defaultFilterContext,
                filters: [
                    ...defaultFilterContext.filters,
                    sharedDisplayFormFilter(FIRST_FILTER_LOCAL_ID),
                    sharedDisplayFormFilter(SECOND_FILTER_LOCAL_ID),
                ],
            } as IDashboard["filterContext"],
        };

        const getFilterByLocalId = (Tester: DashboardTester, localIdentifier: string) => {
            const filters = selectFilterContextAttributeFilters(Tester.state());
            return filters.find((filter) => filter.attributeFilter.localIdentifier === localIdentifier)!;
        };

        const sharedDisplayFormCustomizationFns: PrivateDashboardContext = {
            preloadedDashboard: dashboardWithSharedDisplayFormFilters,
        };

        let Tester: DashboardTester;
        beforeEach(async () => {
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                EmptyDashboardIdentifier,
                {
                    customizationFns: sharedDisplayFormCustomizationFns,
                },
            );
        });

        it("should update the filter addressed by localIdentifier when the option is enabled", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [filterSelection(SECOND_FILTER_LOCAL_ID, FIRST_ELEMENT)],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect(second.attributeFilter.negativeSelection).toEqual(false);
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([]);
            expect(first.attributeFilter.negativeSelection).toEqual(true);
        });

        it("should apply both same display form filters from one payload when the option is enabled", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                        filterSelection(SECOND_FILTER_LOCAL_ID, [FILTER_ELEMENTS[1]]),
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([
                FILTER_ELEMENTS[1],
            ]);
        });

        it("should fall back to display form matching for a localIdentifier that is not present", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [filterSelection("unknown_local_id", FIRST_ELEMENT)],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([]);
        });

        it("should not let a stale payload entry override an exact localIdentifier match", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                        filterSelection("stale_local_id", [FILTER_ELEMENTS[2]]),
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            // the exact match keeps its selection; the stale entry falls back to the next
            // unclaimed filter with the same display form instead of overriding the exact match
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([
                FILTER_ELEMENTS[2],
            ]);
        });

        it("should ignore a localIdentifier match whose display form differs", async () => {
            const OTHER_DISPLAY_FORM = {
                identifier: "f_owner.region_id.regionhyperlink",
            };
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        {
                            attributeFilter: {
                                displayForm: OTHER_DISPLAY_FORM,
                                attributeElements: { uris: FIRST_ELEMENT },
                                negativeSelection: false,
                                localIdentifier: SECOND_FILTER_LOCAL_ID,
                                selectionMode: "multi",
                            },
                        },
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            // element values are not transferable across display forms, so the localIdentifier owner
            // must stay untouched and the entry resolves through display form matching instead
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([]);
            expect(second.attributeFilter.negativeSelection).toEqual(true);
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
        });

        it("should map each stale payload entry to its own fallback target", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        filterSelection("stale_local_id_1", [FILTER_ELEMENTS[1]]),
                        filterSelection("stale_local_id_2", [FILTER_ELEMENTS[2]]),
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            // fallback matching is one-to-one: two stale entries must not update the same filter
            // (entries are processed in reverse payload order)
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([
                FILTER_ELEMENTS[2],
            ]);
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([
                FILTER_ELEMENTS[1],
            ]);
        });

        it("should not let an entry with a foreign display form overwrite an exact match via its localIdentifier", async () => {
            const OTHER_DISPLAY_FORM = {
                identifier: "f_owner.region_id.regionhyperlink",
            };
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                        {
                            attributeFilter: {
                                displayForm: OTHER_DISPLAY_FORM,
                                attributeElements: { uris: [FILTER_ELEMENTS[2]] },
                                negativeSelection: false,
                                localIdentifier: FIRST_FILTER_LOCAL_ID,
                                selectionMode: "multi",
                            },
                        },
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);

            // the compatible entry wins; the same-localIdentifier entry carrying another display
            // form must not replace its selection with foreign display form elements
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
        });

        it("should drop a stale entry when every filter with its display form is exactly addressed", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        filterSelection("stale_local_id", [FILTER_ELEMENTS[2]]),
                        filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                        filterSelection(SECOND_FILTER_LOCAL_ID, [FILTER_ELEMENTS[1]]),
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            // with both display form filters exactly addressed the stale entry has no free target;
            // the attribute-matching fallback must not resolve it back onto a claimed filter
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([
                FILTER_ELEMENTS[1],
            ]);
        });

        it("should remap a taken attribute-matching fallback onto the next free filter", async () => {
            const OTHER_DISPLAY_FORM = {
                identifier: "f_owner.region_id.regionhyperlink",
            };
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        {
                            attributeFilter: {
                                displayForm: OTHER_DISPLAY_FORM,
                                attributeElements: { uris: [FILTER_ELEMENTS[2]] },
                                negativeSelection: false,
                                localIdentifier: "stale_local_id",
                                selectionMode: "multi",
                            },
                        },
                        filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            // the stale entry resolves through attribute matching to the claimed first filter;
            // it must remap onto the free second filter instead of overriding or being dropped
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([
                FILTER_ELEMENTS[2],
            ]);
        });

        it("should migrate a stale text entry onto the next free filter with its display form", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: SHARED_DISPLAY_FORM,
                                values: ["migrated"],
                                negativeSelection: false,
                                localIdentifier: "stale_text_local_id",
                            },
                        },
                        filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const migrated = selectFilterContextAttributeFilterItemByLocalId(SECOND_FILTER_LOCAL_ID)(
                Tester.state(),
            );

            // the exactly addressed first filter keeps its selection; the stale text entry
            // migrates onto the free second filter instead of being dropped
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect(migrated && isDashboardArbitraryAttributeFilter(migrated)).toBe(true);
            expect(
                migrated && isDashboardArbitraryAttributeFilter(migrated)
                    ? migrated.arbitraryAttributeFilter.values
                    : undefined,
            ).toEqual(["migrated"]);
        });

        it("should not let a stale list entry consume an exactly addressed text filter", async () => {
            const TEXT_DISPLAY_FORM = ReferenceMd.Product.Name.attribute.displayForm;
            await Tester.dispatchAndWaitFor(
                addTextAttributeFilter(
                    {
                        arbitraryAttributeFilter: {
                            displayForm: TEXT_DISPLAY_FORM,
                            values: ["original"],
                            negativeSelection: false,
                        },
                    },
                    0,
                ),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );
            const addedTextFilter = selectFilterContextAttributeFilterItemByDisplayForm(TEXT_DISPLAY_FORM)(
                Tester.state(),
            );
            const textFilterLocalId = dashboardAttributeFilterItemLocalIdentifier(addedTextFilter!)!;

            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        {
                            arbitraryAttributeFilter: {
                                displayForm: TEXT_DISPLAY_FORM,
                                values: ["kept"],
                                negativeSelection: false,
                                localIdentifier: textFilterLocalId,
                            },
                        },
                        {
                            attributeFilter: {
                                displayForm: TEXT_DISPLAY_FORM,
                                attributeElements: { uris: [FILTER_ELEMENTS[2]] },
                                negativeSelection: false,
                                localIdentifier: "stale_list_local_id",
                                selectionMode: "multi",
                            },
                        },
                    ],
                    matchByLocalIdentifier: true,
                }),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            // the stale list entry must not consume the text filter via the list→text migration;
            // the exact text entry keeps the filter's type and applies its values
            const textFilter = selectFilterContextAttributeFilterItemByLocalId(textFilterLocalId)(
                Tester.state(),
            );
            expect(textFilter && isDashboardArbitraryAttributeFilter(textFilter)).toBe(true);
            expect(
                textFilter && isDashboardArbitraryAttributeFilter(textFilter)
                    ? textFilter.arbitraryAttributeFilter.values
                    : undefined,
            ).toEqual(["kept"]);
        });

        describe("with two text filters on one display form", () => {
            const FIRST_TEXT_LOCAL_ID = "first_text_filter";
            const SECOND_TEXT_LOCAL_ID = "second_text_filter";
            const textFiltersCustomizationFns: PrivateDashboardContext = {
                preloadedDashboard: {
                    ...EmptyDashboardWithReferences.dashboard,
                    ref: idRef(EmptyDashboardIdentifier),
                    identifier: EmptyDashboardIdentifier,
                    layout: EmptyDashboardLayout,
                    filterContext: {
                        ...defaultFilterContext,
                        filters: [
                            ...defaultFilterContext.filters,
                            {
                                arbitraryAttributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    values: ["first"],
                                    negativeSelection: false,
                                    localIdentifier: FIRST_TEXT_LOCAL_ID,
                                },
                            },
                            {
                                arbitraryAttributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    values: ["second"],
                                    negativeSelection: false,
                                    localIdentifier: SECOND_TEXT_LOCAL_ID,
                                },
                            },
                        ],
                    } as IDashboard["filterContext"],
                },
            };

            let TextTester: DashboardTester;
            beforeEach(async () => {
                await preloadedTesterFactory(
                    (tester) => {
                        TextTester = tester;
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: textFiltersCustomizationFns,
                    },
                );
            });

            it("should migrate a stale list entry onto the free text filter when the first is exactly addressed", async () => {
                await TextTester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            filterSelection("stale_local_id", [FILTER_ELEMENTS[2]]),
                            {
                                arbitraryAttributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    values: ["kept"],
                                    negativeSelection: false,
                                    localIdentifier: FIRST_TEXT_LOCAL_ID,
                                },
                            },
                        ],
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
                );

                // the exactly addressed text filter keeps its values; the stale list entry
                // migrates onto the free second text filter instead of being dropped
                const first = selectFilterContextAttributeFilterItemByLocalId(FIRST_TEXT_LOCAL_ID)(
                    TextTester.state(),
                );
                expect(first && isDashboardArbitraryAttributeFilter(first)).toBe(true);
                expect(
                    first && isDashboardArbitraryAttributeFilter(first)
                        ? first.arbitraryAttributeFilter.values
                        : undefined,
                ).toEqual(["kept"]);

                const second = selectFilterContextAttributeFilterItemByLocalId(SECOND_TEXT_LOCAL_ID)(
                    TextTester.state(),
                );
                expect(second && isDashboardAttributeFilter(second)).toBe(true);
                expect(
                    second && isDashboardAttributeFilter(second)
                        ? (second.attributeFilter.attributeElements as IAttributeElementsByRef).uris
                        : undefined,
                ).toEqual([FILTER_ELEMENTS[2]]);
            });

            it("should not substitute a text filter restricted through its parent for a stale entry", async () => {
                const RESTRICTED_LABEL = idRef("restricted_label", "displayForm");
                const RESTRICTED_PARENT_LOCAL_ID = "restricted_parent";
                TextTester.dispatch(
                    unavailableObjectsActions.setUnavailableObjects([
                        { ref: RESTRICTED_LABEL, type: "displayForm", reason: "forbidden" },
                    ]),
                );
                TextTester.dispatch(
                    tabsActions.addAttributeFilter({
                        displayForm: RESTRICTED_LABEL,
                        index: 0,
                        initialSelection: { uris: FIRST_ELEMENT },
                        localIdentifier: RESTRICTED_PARENT_LOCAL_ID,
                    }),
                );
                TextTester.dispatch(
                    tabsActions.setAttributeFilterParents({
                        filterLocalId: SECOND_TEXT_LOCAL_ID,
                        parentFilters: [
                            { filterLocalIdentifier: RESTRICTED_PARENT_LOCAL_ID, over: { attributes: [] } },
                        ],
                    }),
                );

                await TextTester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            {
                                arbitraryAttributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    values: ["kept"],
                                    negativeSelection: false,
                                    localIdentifier: FIRST_TEXT_LOCAL_ID,
                                },
                            },
                            {
                                arbitraryAttributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    values: ["stale"],
                                    negativeSelection: false,
                                    localIdentifier: "stale_local_id",
                                },
                            },
                        ],
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
                );

                const second = selectFilterContextAttributeFilterItemByLocalId(SECOND_TEXT_LOCAL_ID)(
                    TextTester.state(),
                );
                expect(
                    second && isDashboardArbitraryAttributeFilter(second)
                        ? second.arbitraryAttributeFilter.values
                        : undefined,
                ).toEqual(["second"]);
            });
        });

        it("should keep the exact match when the payload gives the display form as a URI ref", async () => {
            const SHARED_DISPLAY_FORM_URI = {
                uri: "https://automation.dev-latest.stg11.panther.intgdc.com/api/v1/entities/workspaces/referenceworkspace/labels/f_owner.region_id",
            };
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        {
                            attributeFilter: {
                                displayForm: SHARED_DISPLAY_FORM_URI,
                                attributeElements: { uris: FIRST_ELEMENT },
                                negativeSelection: false,
                                localIdentifier: SECOND_FILTER_LOCAL_ID,
                                selectionMode: "multi",
                            },
                        },
                    ],
                    matchByLocalIdentifier: true,
                }),
                // the URI ref forces an async display form resolution, so the test must wait for
                // the completion event and not only for the command
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            // the URI ref and the identifier ref point to the same display form, so the exact
            // localIdentifier match must hold and the first filter must stay untouched
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([]);
        });

        describe("with mixed ref forms between the fallback candidates", () => {
            const SHARED_DISPLAY_FORM_URI = {
                uri: "https://automation.dev-latest.stg11.panther.intgdc.com/api/v1/entities/workspaces/referenceworkspace/labels/f_owner.region_id",
            };
            const mixedRefsCustomizationFns: PrivateDashboardContext = {
                preloadedDashboard: {
                    ...EmptyDashboardWithReferences.dashboard,
                    ref: idRef(EmptyDashboardIdentifier),
                    identifier: EmptyDashboardIdentifier,
                    layout: EmptyDashboardLayout,
                    filterContext: {
                        ...defaultFilterContext,
                        filters: [
                            ...defaultFilterContext.filters,
                            sharedDisplayFormFilter(FIRST_FILTER_LOCAL_ID),
                            {
                                attributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM_URI,
                                    attributeElements: { uris: [] },
                                    negativeSelection: true,
                                    localIdentifier: SECOND_FILTER_LOCAL_ID,
                                    selectionMode: "multi",
                                },
                            },
                        ],
                    } as IDashboard["filterContext"],
                },
            };

            let MixedRefsTester: DashboardTester;
            beforeEach(async () => {
                await preloadedTesterFactory(
                    (tester) => {
                        MixedRefsTester = tester;
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: mixedRefsCustomizationFns,
                    },
                );
            });

            it("should substitute a free filter that gives the display form as a URI ref", async () => {
                await MixedRefsTester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            filterSelection("stale_local_id", [FILTER_ELEMENTS[2]]),
                            filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                        ],
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                const first = getFilterByLocalId(MixedRefsTester, FIRST_FILTER_LOCAL_ID);
                const second = getFilterByLocalId(MixedRefsTester, SECOND_FILTER_LOCAL_ID);

                // the identifier ref and the URI ref point to the same display form, so the free
                // second filter is a valid substitute for the stale entry
                expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                    FIRST_ELEMENT,
                );
                expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([
                    FILTER_ELEMENTS[2],
                ]);
            });
        });

        describe("with a single-selection filter between the fallback candidates", () => {
            const SINGLE_FILTER_LOCAL_ID = "single_selection_filter";
            const TEXT_FILTER_LOCAL_ID = "text_filter";
            const mixedKindsCustomizationFns: PrivateDashboardContext = {
                preloadedDashboard: {
                    ...EmptyDashboardWithReferences.dashboard,
                    ref: idRef(EmptyDashboardIdentifier),
                    identifier: EmptyDashboardIdentifier,
                    layout: EmptyDashboardLayout,
                    filterContext: {
                        ...defaultFilterContext,
                        filters: [
                            ...defaultFilterContext.filters,
                            sharedDisplayFormFilter(FIRST_FILTER_LOCAL_ID),
                            {
                                attributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    attributeElements: { uris: [] },
                                    negativeSelection: false,
                                    localIdentifier: SINGLE_FILTER_LOCAL_ID,
                                    selectionMode: "single",
                                },
                            },
                            {
                                arbitraryAttributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    values: ["original"],
                                    negativeSelection: false,
                                    localIdentifier: TEXT_FILTER_LOCAL_ID,
                                },
                            },
                        ],
                    } as IDashboard["filterContext"],
                },
            };

            let MixedTester: DashboardTester;
            beforeEach(async () => {
                await preloadedTesterFactory(
                    (tester) => {
                        MixedTester = tester;
                    },
                    EmptyDashboardIdentifier,
                    {
                        customizationFns: mixedKindsCustomizationFns,
                    },
                );
            });

            it("should skip a substitute that cannot accept the entry", async () => {
                await MixedTester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            {
                                arbitraryAttributeFilter: {
                                    displayForm: SHARED_DISPLAY_FORM,
                                    values: ["migrated"],
                                    negativeSelection: false,
                                    localIdentifier: "stale_text_local_id",
                                },
                            },
                            filterSelection(FIRST_FILTER_LOCAL_ID, FIRST_ELEMENT),
                        ],
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
                );

                // the single-selection filter cannot accept a text entry; the stale text entry
                // must continue past it and land on the compatible text filter
                const textFilter = selectFilterContextAttributeFilterItemByLocalId(TEXT_FILTER_LOCAL_ID)(
                    MixedTester.state(),
                );
                expect(textFilter && isDashboardArbitraryAttributeFilter(textFilter)).toBe(true);
                expect(
                    textFilter && isDashboardArbitraryAttributeFilter(textFilter)
                        ? textFilter.arbitraryAttributeFilter.values
                        : undefined,
                ).toEqual(["migrated"]);

                const single = getFilterByLocalId(MixedTester, SINGLE_FILTER_LOCAL_ID);
                expect((single.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                    [],
                );
            });
        });

        it("should keep matching by display form when the option is not enabled", async () => {
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelection([filterSelection(SECOND_FILTER_LOCAL_ID, FIRST_ELEMENT)]),
                "GDC.DASH/CMD.FILTER_CONTEXT.CHANGE_SELECTION",
            );

            const first = getFilterByLocalId(Tester, FIRST_FILTER_LOCAL_ID);
            const second = getFilterByLocalId(Tester, SECOND_FILTER_LOCAL_ID);

            expect((first.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual(
                FIRST_ELEMENT,
            );
            expect((second.attributeFilter.attributeElements as IAttributeElementsByRef).uris).toEqual([]);
        });
    });

    describe("restricted attribute filter", () => {
        const RESTRICTED_LABEL = idRef("restricted_label", "displayForm");
        const RESTRICTED_LOCAL_ID = "restricted_filter";
        const RESTRICTED_TEXT_LABEL = idRef("restricted_text_label", "displayForm");
        const RESTRICTED_TEXT_LOCAL_ID = "restricted_text_filter";

        const restrictedFilter = (elements: string[]): IDashboardAttributeFilter => ({
            attributeFilter: {
                displayForm: RESTRICTED_LABEL,
                attributeElements: { uris: elements },
                negativeSelection: false,
                localIdentifier: RESTRICTED_LOCAL_ID,
            },
        });

        // Mirrors the state after a load with the label restricted: the filter is kept, its label is
        // not resolved, and resolving it would fail.
        let Tester: DashboardTester;
        beforeEach(async () => {
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                EmptyDashboardIdentifier,
                {
                    customizationFns: customizationFnsWithPreload,
                },
            );
            Tester.dispatch(
                unavailableObjectsActions.setUnavailableObjects([
                    { ref: RESTRICTED_LABEL, type: "displayForm", reason: "forbidden" },
                    { ref: RESTRICTED_TEXT_LABEL, type: "displayForm", reason: "forbidden" },
                ]),
            );
            Tester.dispatch(
                tabsActions.addAttributeFilter({
                    displayForm: RESTRICTED_LABEL,
                    index: 0,
                    initialSelection: { uris: FIRST_ELEMENT },
                    localIdentifier: RESTRICTED_LOCAL_ID,
                }),
            );
            Tester.dispatch(
                tabsActions.addTextAttributeFilter({
                    filter: {
                        arbitraryAttributeFilter: {
                            displayForm: RESTRICTED_TEXT_LABEL,
                            values: ["stored"],
                            negativeSelection: false,
                            localIdentifier: RESTRICTED_TEXT_LOCAL_ID,
                        },
                    },
                    index: 1,
                }),
            );
        });

        const getRestrictedFilterElements = () =>
            (
                selectFilterContextAttributeFilterItemByLocalId(RESTRICTED_LOCAL_ID)(
                    Tester.state(),
                ) as IDashboardAttributeFilter
            ).attributeFilter.attributeElements;

        const getRestrictedTextFilterValues = () => {
            const filter = selectFilterContextAttributeFilterItemByLocalId(RESTRICTED_TEXT_LOCAL_ID)(
                Tester.state(),
            );
            return filter && isDashboardArbitraryAttributeFilter(filter)
                ? filter.arbitraryAttributeFilter.values
                : undefined;
        };

        it.each([
            ["a payload entry for it", false],
            ["resetOthers", true],
        ])(
            "should apply the other filters and keep the restricted selections with %s",
            async (_, resetOthers) => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [
                            ...(resetOthers ? [] : [restrictedFilter(FILTER_ELEMENTS)]),
                            newRelativeDashboardDateFilter("GDC.time.date", -6, 0),
                        ],
                        resetOthers,
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(selectFilterContextDateFilter(Tester.state())?.dateFilter).toMatchObject({
                    type: "relative",
                    from: -6,
                    to: 0,
                });
                expect(getRestrictedFilterElements()).toEqual({ uris: FIRST_ELEMENT });
                expect(getRestrictedTextFilterValues()).toEqual(["stored"]);
            },
        );

        it("should keep the selection of a child of a restricted parent matched by its display form", async () => {
            const childLabel = ReferenceMd.Product.Name.attribute.displayForm;
            await Tester.dispatchAndWaitFor(
                addAttributeFilter(childLabel, 2, undefined, "multi"),
                "GDC.DASH/EVT.FILTER_CONTEXT.ATTRIBUTE_FILTER.ADDED",
            );
            const getChild = () => {
                const child = selectFilterContextAttributeFilterByDisplayForm(childLabel)(Tester.state());
                if (!child?.attributeFilter.localIdentifier) {
                    throw new Error("The child filter was not added.");
                }
                return child;
            };
            const childLocalId = dashboardAttributeFilterItemLocalIdentifier(getChild()) ?? "";
            Tester.dispatch(
                tabsActions.setAttributeFilterParents({
                    filterLocalId: childLocalId,
                    parentFilters: [{ filterLocalIdentifier: RESTRICTED_LOCAL_ID, over: { attributes: [] } }],
                }),
            );
            const storedElements = getChild().attributeFilter.attributeElements;

            // an entry without a local identifier, as a drill or an embedding host sends it
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        newPositiveAttributeFilter(childLabel, { uris: FILTER_ELEMENTS }),
                        newRelativeDashboardDateFilter("GDC.time.date", -6, 0),
                    ],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(getChild().attributeFilter.attributeElements).toEqual(storedElements);
            expect(selectFilterContextDateFilter(Tester.state())?.dateFilter).toMatchObject({ from: -6 });
        });

        it("should apply a readable entry whose foreign local identifier names a restricted filter", async () => {
            const readableLabel = ReferenceMd.Product.Name.attribute.displayForm;
            await Tester.dispatchAndWaitFor(
                addAttributeFilter(readableLabel, 2, undefined, "multi"),
                "GDC.DASH/EVT.FILTER_CONTEXT.ATTRIBUTE_FILTER.ADDED",
            );

            // without matchByLocalIdentifier, the entry's local identifier comes from another context
            await Tester.dispatchAndWaitFor(
                changeFilterContextSelectionByParams({
                    filters: [
                        {
                            attributeFilter: {
                                displayForm: readableLabel,
                                attributeElements: { uris: FILTER_ELEMENTS },
                                negativeSelection: false,
                                localIdentifier: RESTRICTED_LOCAL_ID,
                            },
                        },
                    ],
                }),
                "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
            );

            expect(
                selectFilterContextAttributeFilterByDisplayForm(readableLabel)(Tester.state())
                    ?.attributeFilter.attributeElements,
            ).toEqual({ uris: FILTER_ELEMENTS });
            expect(getRestrictedFilterElements()).toEqual({ uris: FIRST_ELEMENT });
        });
    });

    // Two filters share a readable label. The first is restricted through its parent, so the user sees
    // only the second one, which receives the entries that match by display form.
    describe("with a readable twin of a filter restricted through its parent", () => {
        const PARENT_LABEL = ReferenceMd.Department.Default.attribute.displayForm;
        const SHARED_LABEL = ReferenceMd.Product.Name.attribute.displayForm;
        const PARENT_LOCAL_ID = "restricted_parent";
        const CHILD_LOCAL_ID = "restricted_child";
        const TWIN_LOCAL_ID = "readable_twin";
        const childParents = [{ filterLocalIdentifier: PARENT_LOCAL_ID, over: { attributes: [] } }];
        const defaultFilterContext = createDefaultFilterContext(defaultDateFilterConfig, true);

        let Tester: DashboardTester;
        const preload = async (
            twins: FilterContextItem[],
            attributeFilterConfigs: IDashboardAttributeFilterConfig[] = [],
        ) => {
            const customizationFns: PrivateDashboardContext = {
                preloadedDashboard: {
                    ...dashboardWithDefaults,
                    attributeFilterConfigs,
                    filterContext: {
                        ...defaultFilterContext,
                        ref: idRef("twins", "filterContext"),
                        uri: "twins",
                        identifier: "twins",
                        filters: [
                            ...defaultFilterContext.filters,
                            {
                                attributeFilter: {
                                    displayForm: PARENT_LABEL,
                                    attributeElements: { uris: FIRST_ELEMENT },
                                    negativeSelection: false,
                                    localIdentifier: PARENT_LOCAL_ID,
                                },
                            },
                            ...twins,
                        ],
                    },
                },
            };
            await preloadedTesterFactory(
                (tester) => {
                    Tester = tester;
                },
                EmptyDashboardIdentifier,
                { customizationFns },
            );
            Tester.dispatch(
                unavailableObjectsActions.setUnavailableObjects([
                    { ref: PARENT_LABEL, type: "displayForm", reason: "forbidden" },
                ]),
            );
        };

        const getItem = (localId: string) => {
            const item = selectFilterContextAttributeFilterItemByLocalId(localId)(Tester.state());
            if (!item) {
                throw new Error(`The filter ${localId} is missing.`);
            }
            return item;
        };

        const listFilter = (
            localIdentifier: string,
            uris: string[],
            parents?: typeof childParents,
            displayForm = SHARED_LABEL,
        ) => ({
            attributeFilter: {
                displayForm,
                attributeElements: { uris },
                negativeSelection: false,
                localIdentifier,
                filterElementsBy: parents,
            },
        });
        const getElements = (localId: string) => {
            const item = getItem(localId);
            return isDashboardAttributeFilter(item) ? item.attributeFilter.attributeElements : undefined;
        };

        describe("as list filters", () => {
            beforeEach(async () => {
                await preload([
                    listFilter(CHILD_LOCAL_ID, FIRST_ELEMENT, childParents),
                    listFilter(TWIN_LOCAL_ID, FIRST_ELEMENT),
                ]);
            });

            it.each([false, true])(
                "should apply a stale entry to the readable twin (matchByLocalIdentifier: %s)",
                async (matchByLocalIdentifier) => {
                    await Tester.dispatchAndWaitFor(
                        changeFilterContextSelectionByParams({
                            filters: [listFilter("stale_local_id", FILTER_ELEMENTS)],
                            matchByLocalIdentifier,
                        }),
                        "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                    );

                    expect(getElements(TWIN_LOCAL_ID)).toEqual({ uris: FILTER_ELEMENTS });
                    expect(getElements(CHILD_LOCAL_ID)).toEqual({ uris: FIRST_ELEMENT });
                },
            );

            it("should drop an entry that addresses the restricted filter exactly", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [listFilter(CHILD_LOCAL_ID, FILTER_ELEMENTS)],
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(getElements(CHILD_LOCAL_ID)).toEqual({ uris: FIRST_ELEMENT });
                expect(getElements(TWIN_LOCAL_ID)).toEqual({ uris: FIRST_ELEMENT });
            });
        });

        describe("as text filters", () => {
            const textFilter = (
                localIdentifier: string,
                values: string[],
                parents?: typeof childParents,
            ) => ({
                arbitraryAttributeFilter: {
                    displayForm: SHARED_LABEL,
                    values,
                    negativeSelection: false,
                    localIdentifier,
                    filterElementsBy: parents,
                },
            });
            const getTextValues = (localId: string) => {
                const item = getItem(localId);
                return isDashboardArbitraryAttributeFilter(item)
                    ? item.arbitraryAttributeFilter.values
                    : undefined;
            };

            beforeEach(async () => {
                await preload([
                    textFilter(CHILD_LOCAL_ID, ["stored"], childParents),
                    textFilter(TWIN_LOCAL_ID, ["stored"]),
                ]);
            });

            it.each([
                ["a stale local identifier", "stale_local_id", true],
                ["a foreign local identifier naming the restricted filter", CHILD_LOCAL_ID, false],
            ])(
                "should apply an entry with %s to the readable twin",
                async (_, localId, matchByLocalIdentifier) => {
                    await Tester.dispatchAndWaitFor(
                        changeFilterContextSelectionByParams({
                            filters: [textFilter(localId, ["new"])],
                            matchByLocalIdentifier,
                        }),
                        "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                    );

                    expect(getTextValues(TWIN_LOCAL_ID)).toEqual(["new"]);
                    expect(getTextValues(CHILD_LOCAL_ID)).toEqual(["stored"]);
                },
            );

            it("should drop an entry that addresses the restricted filter exactly", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [textFilter(CHILD_LOCAL_ID, ["new"])],
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(getTextValues(CHILD_LOCAL_ID)).toEqual(["stored"]);
                expect(getTextValues(TWIN_LOCAL_ID)).toEqual(["stored"]);
            });

            // The entry's parent names the restricted filter here. It must not become the twin's parent,
            // which would restrict the twin.
            const expectTwinKeepsItsOwnParents = () => {
                expect(dashboardAttributeFilterItemFilterElementsBy(getItem(TWIN_LOCAL_ID))).toBeUndefined();
                expect(
                    selectRestrictedDashboardFilterLocalIdentifiers(Tester.state()).has(TWIN_LOCAL_ID),
                ).toBe(false);
            };

            it("should keep the readable twin's own parents when a text entry replaces it", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [textFilter("stale_local_id", ["new"], childParents)],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(getTextValues(TWIN_LOCAL_ID)).toEqual(["new"]);
                expectTwinKeepsItsOwnParents();
            });

            it("should keep the readable twin's own parents when a list entry replaces it", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [listFilter("stale_local_id", FILTER_ELEMENTS, childParents)],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(getElements(TWIN_LOCAL_ID)).toEqual({ uris: FILTER_ELEMENTS });
                expectTwinKeepsItsOwnParents();
            });
        });

        // the readable filter uses another attribute and shows the restricted filter's label instead
        describe("as a list filter shown through the label of the restricted one", () => {
            const OTHER_LABEL = ReferenceMd.Region.Default.attribute.displayForm;

            beforeEach(async () => {
                await preload(
                    [
                        listFilter(CHILD_LOCAL_ID, FIRST_ELEMENT, childParents),
                        listFilter(TWIN_LOCAL_ID, FIRST_ELEMENT, undefined, OTHER_LABEL),
                    ],
                    [{ localIdentifier: TWIN_LOCAL_ID, displayAsLabel: SHARED_LABEL }],
                );
            });

            it("should apply a stale entry to the readable filter", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [listFilter("stale_local_id", FILTER_ELEMENTS)],
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(getElements(TWIN_LOCAL_ID)).toEqual({ uris: FILTER_ELEMENTS });
                expect(getElements(CHILD_LOCAL_ID)).toEqual({ uris: FIRST_ELEMENT });
            });
        });

        describe("as measure value filters", () => {
            const METRIC = idRef("metric", "measure");
            const measureValueFilter = (
                localIdentifier: string,
                value: number,
                restricted = false,
            ): IDashboardMeasureValueFilter => ({
                dashboardMeasureValueFilter: {
                    measure: METRIC,
                    localIdentifier,
                    conditions: [{ comparison: { operator: "GREATER_THAN", value } }],
                    dimensionality: restricted ? [PARENT_LABEL] : undefined,
                },
            });
            const getConditions = (localId: string) =>
                selectFilterContextMeasureValueFilters(Tester.state()).find(
                    (filter) => filter.dashboardMeasureValueFilter.localIdentifier === localId,
                )?.dashboardMeasureValueFilter.conditions;

            beforeEach(async () => {
                await preload([
                    measureValueFilter(CHILD_LOCAL_ID, 1, true),
                    measureValueFilter(TWIN_LOCAL_ID, 1),
                ]);
            });

            it.each([
                ["a stale local identifier", "stale_local_id", true],
                ["a foreign local identifier naming the restricted filter", CHILD_LOCAL_ID, false],
            ])(
                "should apply an entry with %s to the readable twin",
                async (_, localId, matchByLocalIdentifier) => {
                    await Tester.dispatchAndWaitFor(
                        changeFilterContextSelectionByParams({
                            filters: [measureValueFilter(localId, 2)],
                            matchByLocalIdentifier,
                        }),
                        "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                    );

                    expect(getConditions(TWIN_LOCAL_ID)).toEqual(
                        measureValueFilter(TWIN_LOCAL_ID, 2).dashboardMeasureValueFilter.conditions,
                    );
                    expect(getConditions(CHILD_LOCAL_ID)).toEqual(
                        measureValueFilter(CHILD_LOCAL_ID, 1).dashboardMeasureValueFilter.conditions,
                    );
                },
            );

            it("should drop an entry that addresses the restricted filter exactly", async () => {
                await Tester.dispatchAndWaitFor(
                    changeFilterContextSelectionByParams({
                        filters: [measureValueFilter(CHILD_LOCAL_ID, 2)],
                        matchByLocalIdentifier: true,
                    }),
                    "GDC.DASH/EVT.FILTER_CONTEXT.CHANGED",
                );

                expect(getConditions(CHILD_LOCAL_ID)).toEqual(
                    measureValueFilter(CHILD_LOCAL_ID, 1).dashboardMeasureValueFilter.conditions,
                );
                expect(getConditions(TWIN_LOCAL_ID)).toEqual(
                    measureValueFilter(TWIN_LOCAL_ID, 1).dashboardMeasureValueFilter.conditions,
                );
            });
        });
    });
});
