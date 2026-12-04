// (C) 2021-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { ReferenceMd, ReferenceRecordings } from "@gooddata/reference-workspace";
import { decoratedBackend } from "@gooddata/sdk-backend-base";
import { dummyBackend, recordedBackend } from "@gooddata/sdk-backend-mockingbird";
import {
    type IAnalyticalBackend,
    type IElementsQueryFactory,
    type IWorkspaceAttributesService,
} from "@gooddata/sdk-backend-spi";
import {
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type INegativeAttributeFilter,
    type IPositiveAttributeFilter,
    type IRelativeDateFilter,
    attributeDisplayFormRef,
    newAbsoluteDateFilter,
    newAbsoluteGranularityDateFilter,
    newNegativeAttributeFilter,
    newPositiveAttributeFilter,
    uriRef,
} from "@gooddata/sdk-model";

import { resolveFilterValues } from "./filterValuesResolver.js";

describe("resolveFilterValues", () => {
    it("should return resolved absolute date limits", async () => {
        const absoluteDateFilter: IAbsoluteDateFilter = newAbsoluteDateFilter(
            uriRef("gdc/md/dfuri"),
            "2020-01-01",
            "2020-02-01",
        );
        const result = await resolveFilterValues([absoluteDateFilter]);
        expect(result).toMatchSnapshot();
    });

    it.each([
        ["GDC.time.month", "2020-01", "2020-02", "2020-01-01", "2020-02-29"],
        ["GDC.time.quarter", "2020-1", "2020-2", "2020-01-01", "2020-06-30"],
        ["GDC.time.year", "2020", "2021", "2020-01-01", "2021-12-31"],
    ] as const)(
        "should resolve an absolute date filter of %s to its first and last day",
        async (granularity, from, to, firstDay, lastDay) => {
            const filter = newAbsoluteGranularityDateFilter(uriRef("gdc/md/dfuri"), granularity, from, to);

            expect(await resolveFilterValues([filter])).toEqual({
                dateFilters: [{ from: firstDay, to: lastDay }],
                attributeFilters: {},
            });
        },
    );

    it.each([
        ["Sunday", "2025-12-28", "2026-01-10"],
        ["Monday", "2025-12-29", "2026-01-11"],
    ] as const)(
        "should resolve an absolute date filter of weeks that start on %s",
        async (weekStart, firstDay, lastDay) => {
            const filter = newAbsoluteGranularityDateFilter(
                uriRef("gdc/md/dfuri"),
                "GDC.time.week",
                "2026-01",
                "2026-02",
            );

            expect(await resolveFilterValues([filter], undefined, undefined, { weekStart })).toEqual({
                dateFilters: [{ from: firstDay, to: lastDay }],
                attributeFilters: {},
            });
        },
    );

    it.each([
        [{ from: "2020-03" }, { from: "2020-03-01", to: "" }],
        [{ to: "2020-03" }, { from: "", to: "2020-03-31" }],
    ] as const)(
        "should resolve the missing side of an open range %j to an empty string",
        async (range, resolved) => {
            const filter: IAbsoluteGranularityDateFilter = {
                absoluteGranularityDateFilter: {
                    dataSet: uriRef("gdc/md/dfuri"),
                    granularity: "GDC.time.month",
                    ...range,
                },
            };

            expect(await resolveFilterValues([filter])).toEqual({
                dateFilters: [resolved],
                attributeFilters: {},
            });
        },
    );

    it.each([{ from: "2020-13", to: "2020-12" }, { from: "2020-01", to: "2020-13" }, { to: "2020-13" }])(
        "should fail for the period of %j that is not valid",
        async (range) => {
            const filter: IAbsoluteGranularityDateFilter = {
                absoluteGranularityDateFilter: {
                    dataSet: uriRef("gdc/md/dfuri"),
                    granularity: "GDC.time.month",
                    ...range,
                },
            };

            await expect(resolveFilterValues([filter])).rejects.toThrow(
                "period '2020-13' of granularity 'GDC.time.month' cannot be resolved to a day",
            );
        },
    );

    it("should fail for a filter with whole weeks when the week start is missing", async () => {
        const filter = newAbsoluteGranularityDateFilter(
            uriRef("gdc/md/dfuri"),
            "GDC.time.week",
            "2026-01",
            "2026-02",
        );

        await expect(resolveFilterValues([filter])).rejects.toThrow("weekStart needs to be provided");
    });

    it("should keep the resolved days in the order of the date filters", async () => {
        const wholeMonths = newAbsoluteGranularityDateFilter(
            uriRef("gdc/md/closed"),
            "GDC.time.month",
            "2020-01",
            "2020-02",
        );
        const days = newAbsoluteDateFilter(uriRef("gdc/md/created"), "2021-05-01", "2021-05-31");

        expect((await resolveFilterValues([wholeMonths, days])).dateFilters).toEqual([
            { from: "2020-01-01", to: "2020-02-29" },
            { from: "2021-05-01", to: "2021-05-31" },
        ]);
    });

    it("should return resolved attribute filter elements by value", async () => {
        const backend = recordedBackend(ReferenceRecordings.Recordings);
        const workspace = "referenceworkspace";
        const testAttributeRef = attributeDisplayFormRef(ReferenceMd.Product.Name);
        const attributeFilter: IPositiveAttributeFilter = newPositiveAttributeFilter(testAttributeRef, {
            values: ["Educationly"],
        });
        const result = await resolveFilterValues([attributeFilter], backend, workspace);
        expect(result).toMatchSnapshot();
    });

    it("should resolved multiple attribute filters", async () => {
        const backend = recordedBackend(ReferenceRecordings.Recordings);
        const workspace = "referenceworkspace";
        const testAttributeRef = attributeDisplayFormRef(ReferenceMd.Product.Name);
        const testAttributeRef2 = attributeDisplayFormRef(ReferenceMd.Department.Default);
        const attributeFilter1: IPositiveAttributeFilter = newPositiveAttributeFilter(testAttributeRef, {
            values: ["Educationly"],
        });

        const attributeFilter2: IPositiveAttributeFilter = newPositiveAttributeFilter(testAttributeRef2, {
            values: ["Direct Sales"],
        });

        const result = await resolveFilterValues([attributeFilter1, attributeFilter2], backend, workspace);
        expect(result).toMatchSnapshot();
    });

    it("should resolved ALL attribute filter to empty values", async () => {
        const backend = recordedBackend(ReferenceRecordings.Recordings);
        const workspace = "referenceworkspace";
        const testAttributeRef = attributeDisplayFormRef(ReferenceMd.Product.Name);
        const allAttributeFilter: INegativeAttributeFilter = newNegativeAttributeFilter(testAttributeRef, {
            values: [],
        });

        const result = await resolveFilterValues([allAttributeFilter], backend, workspace);
        expect(result).toMatchSnapshot();
    });

    it("should resolve relative date filter", async () => {
        const workspace = "referenceworkspace";
        const dummy: IAnalyticalBackend = dummyBackend();
        const elementsQueryFactory = {
            forFilter: () => ({
                query: () => ({
                    limit: 50,
                    offset: 0,
                    totalCount: 4,
                    items: [
                        { title: "2021-08-01" },
                        { title: "2021-08-02" },
                        { title: "2021-08-03" },
                        { title: "2021-08-04" },
                    ],
                }),
            }),
        } as unknown as IElementsQueryFactory;

        const attributesDecorator = {
            elements: () => elementsQueryFactory,
        } as IWorkspaceAttributesService;

        const dateFilter: IRelativeDateFilter = {
            relativeDateFilter: {
                dataSet: {
                    identifier: "date.created",
                },
                granularity: "GDC.time.date",
                from: -5,
                to: -1,
            },
        };

        const backend = decoratedBackend(dummy, {
            attributes: () => attributesDecorator,
        });

        const result = await resolveFilterValues([dateFilter], backend, workspace);
        expect(result).toMatchSnapshot();
    });

    it("should skip a relative date filter that resolves to no elements instead of throwing", async () => {
        // Regression: an empty result previously crashed on `items[0].title`, which failed the whole
        // drill with a generic "Failed to load URL" error. It must now be skipped gracefully.
        const workspace = "referenceworkspace";
        const dummy: IAnalyticalBackend = dummyBackend();
        const elementsQueryFactory = {
            forFilter: () => ({
                query: () => ({ limit: 50, offset: 0, totalCount: 0, items: [] }),
            }),
        } as unknown as IElementsQueryFactory;

        const attributesDecorator = {
            elements: () => elementsQueryFactory,
        } as IWorkspaceAttributesService;

        const dateFilter: IRelativeDateFilter = {
            relativeDateFilter: {
                dataSet: { identifier: "date.created" },
                granularity: "GDC.time.date",
                from: -5,
                to: -1,
            },
        };

        const backend = decoratedBackend(dummy, {
            attributes: () => attributesDecorator,
        });

        const result = await resolveFilterValues([dateFilter], backend, workspace);
        expect(result).toEqual({ dateFilters: [], attributeFilters: {} });
    });
});
