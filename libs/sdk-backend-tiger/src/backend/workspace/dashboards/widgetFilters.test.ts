// (C) 2020-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    idRef,
    isUriRef,
    newAllTimeFilter,
    newNegativeAttributeFilter,
    newParameterizedDateFilter,
    newPositiveAttributeFilter,
    newRelativeDateFilter,
    uriRef,
} from "@gooddata/sdk-model";

import { resolveWidgetFilters, resolveWidgetFiltersWithMultipleDateFilters } from "./widgetFilters.js";

const objRefsToIdentifiersMock: Parameters<typeof resolveWidgetFilters>[3] = (refs) =>
    refs.map((ref) => {
        if (isUriRef(ref)) {
            const regex = /\/([^/]+)\/?$/;
            const matches = regex.exec(ref.uri);
            if (!matches) {
                throw new Error(`Unexpected URI: "${ref.uri}"`);
            }
            return matches[1];
        }
        return ref.identifier;
    });

describe("resolveWidgetFilters", () => {
    it("should return all attribute filters if ignoredFilters are empty", () => {
        const filterToKeep = newPositiveAttributeFilter(idRef("to-keep"), ["foo"]);

        const filters = [filterToKeep];

        const actual = resolveWidgetFilters(filters, [], undefined, objRefsToIdentifiersMock);

        expect(actual).toEqual([filterToKeep]);
    });

    it("should remove ignored attribute filters", () => {
        const filterToKeep = newPositiveAttributeFilter(idRef("to-keep"), ["foo"]);

        const filters = [
            newPositiveAttributeFilter(idRef("to-ignore"), ["foo"]),
            filterToKeep,
            newNegativeAttributeFilter(idRef("to-ignore"), ["bar"]),
        ];

        const actual = resolveWidgetFilters(
            filters,
            [{ type: "attributeFilterReference", displayForm: uriRef("/gdc/md/to-ignore") }],
            undefined,
            objRefsToIdentifiersMock,
        );

        expect(actual).toEqual([filterToKeep]);
    });

    it("should remove date filters with different dimension", () => {
        const filterToKeep = newRelativeDateFilter(idRef("dimension"), "GDC.time.date", 1, 1);

        const filters = [
            newRelativeDateFilter(idRef("other1"), "GDC.time.date", 2, 2),
            filterToKeep,
            newRelativeDateFilter(idRef("other2"), "GDC.time.date", 3, 3),
        ];

        const actual = resolveWidgetFilters(
            filters,
            [],
            uriRef("/gdc/md/dimension"),
            objRefsToIdentifiersMock,
        );

        expect(actual).toEqual([filterToKeep]);
    });

    it("should remove all date filters if the last one with the correct dimension is all time", () => {
        const filters = [
            newRelativeDateFilter(idRef("dimension"), "GDC.time.date", 1, 1),
            newAllTimeFilter(idRef("dimension")),
        ];

        const actual = resolveWidgetFilters(
            filters,
            [],
            uriRef("/gdc/md/dimension"),
            objRefsToIdentifiersMock,
        );

        expect(actual).toEqual([]);
    });

    it("should keep the last date filter if the last one with the correct dimension is NOT all time", () => {
        const filterToKeep = newRelativeDateFilter(idRef("dimension"), "GDC.time.date", 1, 1);
        const filters = [newAllTimeFilter(idRef("dimension")), filterToKeep];

        const actual = resolveWidgetFilters(
            filters,
            [],
            uriRef("/gdc/md/dimension"),
            objRefsToIdentifiersMock,
        );

        expect(actual).toEqual([filterToKeep]);
    });
});

describe("resolveWidgetFiltersWithMultipleDateFilters", () => {
    const period = newParameterizedDateFilter(idRef("closed", "dataSet"), idRef("fy_2026", "parameter"));
    const attributeFilter = newPositiveAttributeFilter(idRef("region"), ["west"]);

    it("should keep a period of a date dataset the widget does not ignore", () => {
        const actual = resolveWidgetFiltersWithMultipleDateFilters(
            [],
            [period, attributeFilter],
            [{ type: "dateFilterReference", dataSet: idRef("created", "dataSet") }],
            undefined,
            objRefsToIdentifiersMock,
            [],
        );

        expect(actual).toEqual([period, attributeFilter]);
    });

    it("should remove a period of a date dataset the widget ignores", () => {
        const actual = resolveWidgetFiltersWithMultipleDateFilters(
            [],
            [period, attributeFilter],
            [{ type: "dateFilterReference", dataSet: idRef("closed", "dataSet") }],
            undefined,
            objRefsToIdentifiersMock,
            [],
        );

        expect(actual).toEqual([attributeFilter]);
    });
});
