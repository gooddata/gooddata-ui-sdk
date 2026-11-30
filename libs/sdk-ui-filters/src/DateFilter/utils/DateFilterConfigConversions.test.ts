// (C) 2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { type IDateRangeParameterMetadataObject, idRef } from "@gooddata/sdk-model";

import { convertDateRangeParametersToPeriodPresets } from "./DateFilterConfigConversions.js";

describe("convertDateRangeParametersToPeriodPresets", () => {
    const parameter: IDateRangeParameterMetadataObject = {
        type: "parameter",
        id: "last_13_months",
        uri: "",
        ref: idRef("last_13_months", "parameter"),
        title: "Last 13 months",
        description: "",
        production: true,
        deprecated: false,
        unlisted: false,
        definition: {
            type: "DATE_RANGE",
            defaultValue: { granularity: "GDC.time.month", from: "2025-08", to: "2026-08" },
        },
    };

    it("converts a date range parameter to a visible period titled by the parameter", () => {
        expect(convertDateRangeParametersToPeriodPresets([parameter])).toEqual([
            {
                localIdentifier: "period_last_13_months",
                type: "periodPreset",
                name: "Last 13 months",
                visible: true,
                parameter: idRef("last_13_months", "parameter"),
                period: { granularity: "GDC.time.month", from: "2025-08", to: "2026-08" },
            },
        ]);
    });

    it("names a period without a title by the id of the parameter", () => {
        const [period] = convertDateRangeParametersToPeriodPresets([{ ...parameter, title: "" }]);

        expect(period.name).toBe("last_13_months");
    });
});
