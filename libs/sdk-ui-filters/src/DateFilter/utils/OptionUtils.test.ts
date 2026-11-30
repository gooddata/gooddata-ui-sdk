// (C) 2019-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type IAbsoluteDateFilterForm,
    type IAbsoluteDateFilterPreset,
    type IAllTimeDateFilterOption,
    type IDateRangeParameterPeriod,
    type IRelativeDateFilterForm,
    type IRelativeDateFilterPresetOfGranularity,
    idRef,
} from "@gooddata/sdk-model";

import { type IDateFilterOptionsByType, type IUiPeriodPreset } from "../interfaces/index.js";

import {
    filterVisibleDateFilterOptions,
    getDateFilterOptionGranularity,
    getPeriodPresetGroup,
    sanitizePresetIntervals,
} from "./OptionUtils.js";
import {
    absoluteFormFilter,
    absolutePresetFilter,
    relativePresetFilter,
} from "./Translations.test.helpers.js";

describe("optionUtils", () => {
    describe("getDateFilterOptionGranularity", () => {
        it("should return date filter value", () => {
            expect(getDateFilterOptionGranularity(absoluteFormFilter)).toEqual(undefined);
            expect(getDateFilterOptionGranularity(relativePresetFilter)).toEqual("GDC.time.date");
        });

        it("should return the absolute form's selected granularity", () => {
            const absoluteFormWithGranularity = {
                ...absoluteFormFilter,
                granularity: "GDC.time.quarter" as const,
            };
            expect(getDateFilterOptionGranularity(absoluteFormWithGranularity)).toEqual("GDC.time.quarter");
        });

        it("should return undefined for an absolute preset even if a granularity-like field is absent", () => {
            expect(getDateFilterOptionGranularity(absolutePresetFilter)).toEqual(undefined);
        });

        it("should return the preset group of a named period", () => {
            expect(getDateFilterOptionGranularity(namedPeriod({ granularity: "GDC.time.week" }))).toEqual(
                "GDC.time.week_us",
            );
        });
    });

    describe("getPeriodPresetGroup", () => {
        it.each<[IDateRangeParameterPeriod["granularity"], string | undefined]>([
            ["GDC.time.date", "GDC.time.date"],
            ["GDC.time.week", "GDC.time.week_us"],
            ["GDC.time.month", "GDC.time.month"],
            ["GDC.time.quarter", "GDC.time.quarter"],
            ["GDC.time.year", "GDC.time.year"],
            ["GDC.time.hour", undefined],
            ["GDC.time.minute", undefined],
            ["GDC.time.second", undefined],
        ])("lists a %s period in the %s group", (granularity, expected) => {
            expect(getPeriodPresetGroup(namedPeriod({ granularity }))).toEqual(expected);
        });

        it("lists no period whose parameter is not available", () => {
            const periodOfMissingParameter = {
                ...namedPeriod({ granularity: "GDC.time.year" }),
                period: undefined,
            };
            expect(getPeriodPresetGroup(periodOfMissingParameter)).toBeUndefined();
        });
    });
});

function namedPeriod(period: IDateRangeParameterPeriod, visible = true): IUiPeriodPreset {
    return {
        localIdentifier: "period_fy",
        type: "periodPreset",
        name: "FY",
        visible,
        parameter: idRef("fy", "parameter"),
        period,
    };
}

describe("filterVisibleDateFilterOptions", () => {
    describe("all time filter", () => {
        const visibleAllTime: IAllTimeDateFilterOption = {
            localIdentifier: "ALL_TIME",
            name: "",
            type: "allTime",
            visible: true,
        };

        const hiddenAllTime: IAllTimeDateFilterOption = {
            ...visibleAllTime,
            visible: false,
        };

        it("should preserve visible all time filter", () => {
            const input: IDateFilterOptionsByType = {
                allTime: visibleAllTime,
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(input);
        });

        it("should discard hidden all time filter", () => {
            const input: IDateFilterOptionsByType = {
                allTime: hiddenAllTime,
            };

            const expected = {};

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });
    });

    describe("absolute form", () => {
        const visibleAbsoluteForm: IAbsoluteDateFilterForm = {
            localIdentifier: "ABSOLUTE_FORM",
            name: "",
            type: "absoluteForm",
            visible: true,
        };

        const hiddenAbsoluteForm: IAbsoluteDateFilterForm = {
            ...visibleAbsoluteForm,
            visible: false,
        };

        it("should preserve visible absolute form", () => {
            const input: IDateFilterOptionsByType = {
                absoluteForm: visibleAbsoluteForm,
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(input);
        });

        it("should discard hidden absolute form", () => {
            const input: IDateFilterOptionsByType = {
                absoluteForm: hiddenAbsoluteForm,
            };

            const expected = {};

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });
    });

    describe("relative form", () => {
        const visibleRelativeForm: IRelativeDateFilterForm = {
            localIdentifier: "RELATIVE_FORM",
            name: "",
            type: "relativeForm",
            availableGranularities: ["GDC.time.date"],
            visible: true,
        };

        const hiddenAbsoluteForm: IRelativeDateFilterForm = {
            ...visibleRelativeForm,
            visible: false,
        };

        it("should preserve visible relative form", () => {
            const input: IDateFilterOptionsByType = {
                relativeForm: visibleRelativeForm,
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(input);
        });

        it("should discard hidden relative form", () => {
            const input: IDateFilterOptionsByType = {
                relativeForm: hiddenAbsoluteForm,
            };

            const expected = {};

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });
    });

    describe("absolute preset", () => {
        const visiblePreset: IAbsoluteDateFilterPreset = {
            from: "2019-01-01",
            localIdentifier: "YEAR_2019",
            name: "The year 2019",
            to: "2019-12-31",
            type: "absolutePreset",
            visible: true,
        };

        const hiddenPreset: IAbsoluteDateFilterPreset = {
            ...visiblePreset,
            visible: false,
        };

        it("should preserve visible preset", () => {
            const input: IDateFilterOptionsByType = {
                absolutePreset: [visiblePreset],
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(input);
        });

        it("should discard hidden preset", () => {
            const input: IDateFilterOptionsByType = {
                absolutePreset: [visiblePreset, hiddenPreset],
            };

            const expected: IDateFilterOptionsByType = {
                absolutePreset: [visiblePreset],
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });

        it("should discard the absolute preset section altogether if it has no visible preset", () => {
            const input: IDateFilterOptionsByType = {
                absolutePreset: [hiddenPreset],
            };

            const expected: IDateFilterOptionsByType = {};

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });
    });

    describe("named period", () => {
        const visiblePeriod = namedPeriod({ granularity: "GDC.time.year", from: "2026", to: "2026" });
        const hiddenPeriod = namedPeriod({ granularity: "GDC.time.year", from: "2025", to: "2025" }, false);

        it("should discard hidden periods", () => {
            expect(filterVisibleDateFilterOptions({ periodPreset: [visiblePeriod, hiddenPeriod] })).toEqual({
                periodPreset: [visiblePeriod],
            });
        });

        it("should discard the period section altogether if it has no visible period", () => {
            expect(filterVisibleDateFilterOptions({ periodPreset: [hiddenPeriod] })).toEqual({});
        });

        it("should keep periods when sanitizing preset intervals", () => {
            expect(sanitizePresetIntervals({ periodPreset: [visiblePeriod] })).toEqual({
                periodPreset: [visiblePeriod],
            });
        });
    });

    describe("relative preset", () => {
        const visibleMonthPreset: IRelativeDateFilterPresetOfGranularity<"GDC.time.month"> = {
            from: 0,
            granularity: "GDC.time.month",
            localIdentifier: "THIS_MONTH",
            to: 0,
            type: "relativePreset",
            name: "",
            visible: true,
        };

        const hiddenMonthPreset: IRelativeDateFilterPresetOfGranularity<"GDC.time.month"> = {
            ...visibleMonthPreset,
            visible: false,
        };

        const visibleYearPreset: IRelativeDateFilterPresetOfGranularity<"GDC.time.year"> = {
            from: -1,
            granularity: "GDC.time.year",
            localIdentifier: "LAST_YEAR",
            to: -1,
            type: "relativePreset",
            name: "",
            visible: true,
        };

        it("should preserve visible relative preset", () => {
            const input: IDateFilterOptionsByType = {
                relativePreset: {
                    "GDC.time.month": [visibleMonthPreset],
                },
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(input);
        });

        it("should discard invisible relative preset", () => {
            const input: IDateFilterOptionsByType = {
                relativePreset: {
                    "GDC.time.month": [visibleMonthPreset, hiddenMonthPreset],
                },
            };

            const expected = {
                relativePreset: {
                    "GDC.time.month": [visibleMonthPreset],
                },
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });

        it("should discard a relative preset granularity altogether if it has no visible items", () => {
            const input: IDateFilterOptionsByType = {
                relativePreset: {
                    "GDC.time.month": [hiddenMonthPreset],
                    "GDC.time.year": [visibleYearPreset],
                },
            };

            const expected = {
                relativePreset: {
                    "GDC.time.year": [visibleYearPreset],
                },
            };

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });

        it("should discard the relative preset section altogether if it has no visible preset in any granularity", () => {
            const input: IDateFilterOptionsByType = {
                relativePreset: {
                    "GDC.time.month": [hiddenMonthPreset],
                },
            };

            const expected = {};

            expect(filterVisibleDateFilterOptions(input)).toEqual(expected);
        });
    });
});

describe("sanitizePresetIntervals", () => {
    describe("absolute preset", () => {
        const sanePreset: IAbsoluteDateFilterPreset = {
            from: "2019-01-01",
            localIdentifier: "YEAR_2019",
            name: "The year 2019",
            to: "2019-12-31",
            type: "absolutePreset",
            visible: true,
        };

        const twistedPreset: IAbsoluteDateFilterPreset = {
            ...sanePreset,
            from: sanePreset.to,
            to: sanePreset.from,
        };

        it("should preserve sane preset", () => {
            const input: IDateFilterOptionsByType = {
                absolutePreset: [sanePreset],
            };

            expect(sanitizePresetIntervals(input)).toEqual(input);
        });

        it("should fix twisted preset", () => {
            const input: IDateFilterOptionsByType = {
                absolutePreset: [twistedPreset],
            };

            const expected: IDateFilterOptionsByType = {
                absolutePreset: [sanePreset],
            };

            expect(sanitizePresetIntervals(input)).toEqual(expected);
        });
    });

    describe("relative preset", () => {
        const sanePreset: IRelativeDateFilterPresetOfGranularity<"GDC.time.month"> = {
            from: -10,
            granularity: "GDC.time.month",
            localIdentifier: "THIS_MONTH",
            to: 0,
            type: "relativePreset",
            name: "",
            visible: true,
        };

        const twistedPreset: IRelativeDateFilterPresetOfGranularity<"GDC.time.month"> = {
            ...sanePreset,
            from: sanePreset.to,
            to: sanePreset.from,
        };

        it("should preserve sane preset", () => {
            const input: IDateFilterOptionsByType = {
                relativePreset: {
                    "GDC.time.month": [sanePreset],
                },
            };

            expect(sanitizePresetIntervals(input)).toEqual(input);
        });

        it("should fix twisted preset", () => {
            const input: IDateFilterOptionsByType = {
                relativePreset: {
                    "GDC.time.month": [twistedPreset],
                },
            };

            const expected = {
                relativePreset: {
                    "GDC.time.month": [sanePreset],
                },
            };

            expect(sanitizePresetIntervals(input)).toEqual(expected);
        });
    });
});
