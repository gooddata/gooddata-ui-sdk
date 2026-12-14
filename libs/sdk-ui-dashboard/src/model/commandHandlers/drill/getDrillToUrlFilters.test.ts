// (C) 2026 GoodData Corporation

// @vitest-environment node

import { select } from "redux-saga/effects";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
    type IDateRangeParameterMetadataObject,
    type IRelativeDateFilter,
    idRef,
    newParameterizedDateFilter,
    newRelativeDateFilter,
} from "@gooddata/sdk-model";

import { selectCatalogDateRangeParameters } from "../../store/catalog/catalogSelectors.js";
import { type DashboardContext } from "../../types/commonTypes.js";

import { resolveFilterValues } from "./common/filterValuesResolver.js";
import { getDrillToUrlFiltersWithResolvedValues } from "./getDrillToUrlFilters.js";

const ctx = {} as unknown as DashboardContext;

describe("getDrillToUrlFiltersWithResolvedValues", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("fails the drill (re-throws) and logs when value resolution throws", () => {
        // If filter values cannot be resolved, the drill must NOT open — a partially/incorrectly
        // filtered target page could send the user to the wrong place. The error is logged and re-thrown.
        const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
        const dateFilter: IRelativeDateFilter = newRelativeDateFilter(
            idRef("created"),
            "GDC.time.month",
            -1,
            0,
        );

        const gen = getDrillToUrlFiltersWithResolvedValues(ctx, idRef("widget"));
        gen.next(); // -> call(query, queryWidgetFilters)
        gen.next([dateFilter]); // provide effective filters -> select(selectWeekStart)
        gen.next("Monday"); // -> select(enableFilterValuesResolution...)
        gen.next(true); // flag on -> call(resolveFilterValues)

        // Inject a failure at the resolveFilterValues call; it must propagate out of the saga.
        expect(() => gen.throw(new Error("backend rejected the filter"))).toThrow(
            "backend rejected the filter",
        );
        expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it("returns resolved values when resolution succeeds", () => {
        const dateFilter: IRelativeDateFilter = newRelativeDateFilter(
            idRef("created"),
            "GDC.time.month",
            -1,
            0,
        );
        const resolvedFilterValues = { dateFilters: [{ from: "2026-06-01", to: "2026-06-11" }] };

        const gen = getDrillToUrlFiltersWithResolvedValues(ctx, idRef("widget"));
        gen.next();
        gen.next([dateFilter]);
        gen.next("Monday");
        const resolution = gen.next(true);

        // the week start of the workspace decides the days of a week filter
        expect(resolution.value).toMatchObject({
            payload: { args: [[dateFilter], undefined, undefined, { weekStart: "Monday" }] },
        });

        const result = gen.next(resolvedFilterValues);

        expect(result.done).toBe(true);
        expect(result.value).toEqual({ filters: [dateFilter], resolvedFilterValues });
    });

    it("returns filters without resolution when the feature flag is off", () => {
        const dateFilter: IRelativeDateFilter = newRelativeDateFilter(
            idRef("created"),
            "GDC.time.month",
            -1,
            0,
        );

        const gen = getDrillToUrlFiltersWithResolvedValues(ctx, idRef("widget"));
        gen.next();
        gen.next([dateFilter]);
        gen.next("Monday");

        const result = gen.next(false); // flag off

        expect(result.done).toBe(true);
        expect(result.value).toEqual({ filters: [dateFilter] });
    });

    describe("with a period", () => {
        const dataSet = idRef("closed", "dataSet");
        const parameter = idRef("lastMonth", "parameter");
        const period = newParameterizedDateFilter(dataSet, parameter);
        const relative = newRelativeDateFilter(idRef("created"), "GDC.time.month", -1, 0);
        const lastMonth: IDateRangeParameterMetadataObject = {
            type: "parameter",
            id: "lastMonth",
            uri: "/parameters/lastMonth",
            ref: parameter,
            title: "Last month",
            description: "",
            production: true,
            deprecated: false,
            unlisted: false,
            definition: {
                type: "DATE_RANGE",
                defaultValue: { granularity: "GDC.time.month", from: "2026-11", to: "2026-11" },
            },
        };
        const days = { absoluteDateFilter: { dataSet, from: "2026-11-01", to: "2026-11-30" } };

        function stepToFlag(periods: readonly IDateRangeParameterMetadataObject[]) {
            const gen = getDrillToUrlFiltersWithResolvedValues(ctx, idRef("widget"));
            gen.next();
            gen.next([period, relative]); // -> select the periods of the workspace
            gen.next(periods); // -> select(selectWeekStart)
            gen.next("Monday"); // -> select(enableFilterValuesResolution...)
            return gen;
        }

        it("selects the periods of the workspace", () => {
            const gen = getDrillToUrlFiltersWithResolvedValues(ctx, idRef("widget"));
            gen.next();

            expect(gen.next([period, relative]).value).toEqual(select(selectCatalogDateRangeParameters));
        });

        it("passes the days the period covers now, in its place among the date filters", () => {
            const gen = stepToFlag([lastMonth]);

            expect(gen.next(true).value).toMatchObject({
                type: "CALL",
                payload: {
                    fn: resolveFilterValues,
                    args: [[days, relative], ctx.backend, ctx.workspace, { weekStart: "Monday" }],
                },
            });
            const resolvedFilterValues = {
                dateFilters: [
                    { from: "2026-11-01", to: "2026-11-30" },
                    { from: "2026-10-01", to: "2026-11-30" },
                ],
            };
            expect(gen.next(resolvedFilterValues).value).toEqual({
                filters: [days, relative],
                resolvedFilterValues,
            });
        });

        it("passes the days also without the resolution of filter values", () => {
            expect(stepToFlag([lastMonth]).next(false).value).toEqual({ filters: [days, relative] });
        });

        it("keeps the reference to a period open on one side and resolves its range", () => {
            const untilNow: IDateRangeParameterMetadataObject = {
                ...lastMonth,
                definition: {
                    type: "DATE_RANGE",
                    defaultValue: { granularity: "GDC.time.month", to: "2026-11" },
                },
            };
            const gen = stepToFlag([untilNow]);

            expect(gen.next(true).value).toMatchObject({
                payload: {
                    fn: resolveFilterValues,
                    args: [
                        [
                            {
                                absoluteGranularityDateFilter: {
                                    dataSet,
                                    granularity: "GDC.time.month",
                                    to: "2026-11",
                                },
                            },
                            relative,
                        ],
                        ctx.backend,
                        ctx.workspace,
                        { weekStart: "Monday" },
                    ],
                },
            });
            const resolvedFilterValues = {
                dateFilters: [
                    { from: "", to: "2026-11-30" },
                    { from: "2026-10-01", to: "2026-11-30" },
                ],
            };
            expect(gen.next(resolvedFilterValues).value).toEqual({
                filters: [period, relative],
                resolvedFilterValues,
            });
        });

        it("keeps the reference to a period whose days are not known", () => {
            const gen = stepToFlag([]);

            expect(gen.next(true).value).toMatchObject({
                payload: {
                    fn: resolveFilterValues,
                    args: [[period, relative], ctx.backend, ctx.workspace, { weekStart: "Monday" }],
                },
            });
            const resolvedFilterValues = { dateFilters: [{ from: "2026-10-01", to: "2026-11-30" }] };
            expect(gen.next(resolvedFilterValues).value).toEqual({
                filters: [period, relative],
                resolvedFilterValues,
            });
        });
    });
});
