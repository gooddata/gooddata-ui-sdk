// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import {
    type DateRangeParameterGranularity,
    type IDateRangeParameterMetadataObject,
    idRef,
} from "@gooddata/sdk-model";

import { periodPresetsForDateFilter } from "./periodPresets.js";

const period = (
    id: string,
    granularity: DateRangeParameterGranularity,
    title = id,
): IDateRangeParameterMetadataObject => ({
    type: "parameter",
    ref: idRef(id, "parameter"),
    id,
    uri: `/${id}`,
    title,
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    definition: { type: "DATE_RANGE", defaultValue: { granularity } },
});

const visibility = (
    parameters: IDateRangeParameterMetadataObject[],
    hidden: Parameters<typeof periodPresetsForDateFilter>[1],
) => periodPresetsForDateFilter(parameters, hidden).map(({ name, visible }) => [name, visible]);

describe("periodPresetsForDateFilter", () => {
    it("lists the periods of month and week", () => {
        expect(visibility([period("month", "GDC.time.month"), period("week", "GDC.time.week")], [])).toEqual([
            ["month", true],
            ["week", true],
        ]);
    });

    it("hides the periods of a hidden granularity", () => {
        expect(
            visibility(
                [period("month", "GDC.time.month"), period("week", "GDC.time.week")],
                ["GDC.time.week_us"],
            ),
        ).toEqual([
            ["month", true],
            ["week", false],
        ]);
    });

    it("does not list a period shorter than a day", () => {
        expect(visibility([period("hour", "GDC.time.hour")], [])).toEqual([["hour", false]]);
    });

    it("names a period without a title by its id", () => {
        expect(visibility([period("untitled", "GDC.time.month", "")], [])).toEqual([["untitled", true]]);
    });

    it("lists nothing for an empty catalog", () => {
        expect(periodPresetsForDateFilter([], [])).toEqual([]);
    });
});
