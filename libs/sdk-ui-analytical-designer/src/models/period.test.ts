// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IDateRangeParameterMetadataObject, idRef } from "@gooddata/sdk-model";
import { OverTimeComparisonTypes } from "@gooddata/sdk-ui";

import { findPeriod, getPeriodRange, getPeriodTitle, getUncomparablePeriod } from "./period.js";

const lastHoldingMonth: IDateRangeParameterMetadataObject = {
    type: "parameter",
    id: "lastHoldingMonth",
    uri: "/lastHoldingMonth",
    ref: idRef("lastHoldingMonth", "parameter"),
    title: "Last holding month",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
    definition: {
        type: "DATE_RANGE",
        defaultValue: { granularity: "GDC.time.month", from: "2025-08" },
    },
};
const untitledPeriod: IDateRangeParameterMetadataObject = {
    ...lastHoldingMonth,
    id: "untitledPeriod",
    uri: "/untitledPeriod",
    ref: idRef("untitledPeriod", "parameter"),
    title: "",
};
const periods = [lastHoldingMonth, untitledPeriod];
// a scalar parameter is never among the catalog's periods
const topNRef = idRef("topN", "parameter");

describe("findPeriod", () => {
    it("finds a period by a typed and by an untyped ref", () => {
        expect(findPeriod(idRef("lastHoldingMonth", "parameter"), periods)).toBe(lastHoldingMonth);
        expect(findPeriod(idRef("lastHoldingMonth"), periods)).toBe(lastHoldingMonth);
    });

    it("finds nothing for a deleted period, a scalar parameter or a catalog without periods", () => {
        expect(findPeriod(idRef("deleted", "parameter"), periods)).toBeUndefined();
        expect(findPeriod(topNRef, periods)).toBeUndefined();
        expect(findPeriod(lastHoldingMonth.ref, undefined)).toBeUndefined();
    });
});

describe("getPeriodTitle", () => {
    it("returns the title, falling back to the id and then to the ref's identifier", () => {
        expect(getPeriodTitle(lastHoldingMonth.ref, periods)).toBe("Last holding month");
        expect(getPeriodTitle(untitledPeriod.ref, periods)).toBe("untitledPeriod");
        expect(getPeriodTitle(idRef("deleted", "parameter"), periods)).toBe("deleted");
        expect(getPeriodTitle(topNRef, periods)).toBe("topN");
    });
});

describe("getPeriodRange", () => {
    it("returns the range the catalog holds, none for a period it does not have", () => {
        expect(getPeriodRange(lastHoldingMonth.ref, periods)).toBe(lastHoldingMonth.definition.defaultValue);
        expect(getPeriodRange(idRef("deleted", "parameter"), periods)).toBeUndefined();
    });
});

describe("getUncomparablePeriod", () => {
    const { PREVIOUS_PERIOD, SAME_PERIOD_PREVIOUS_YEAR } = OverTimeComparisonTypes;

    it("needs both ends for the previous period", () => {
        expect(
            getUncomparablePeriod(
                { granularity: "GDC.time.month", from: "2025-08", to: "2025-10" },
                PREVIOUS_PERIOD,
            ),
        ).toBeUndefined();
        expect(
            getUncomparablePeriod({ granularity: "GDC.time.month", from: "2025-08" }, PREVIOUS_PERIOD),
        ).toBe("openEndedPeriod");
        expect(getUncomparablePeriod({ granularity: "GDC.time.month", to: "2025-08" }, PREVIOUS_PERIOD)).toBe(
            "openEndedPeriod",
        );
    });

    it("needs no end for the same period previous year", () => {
        expect(
            getUncomparablePeriod(
                { granularity: "GDC.time.month", from: "2025-08" },
                SAME_PERIOD_PREVIOUS_YEAR,
            ),
        ).toBeUndefined();
    });

    it.each([PREVIOUS_PERIOD, SAME_PERIOD_PREVIOUS_YEAR])(
        "allows no %s with a period the catalog does not have",
        (type) => {
            expect(getUncomparablePeriod(undefined, type)).toBe("unavailablePeriod");
        },
    );
});
