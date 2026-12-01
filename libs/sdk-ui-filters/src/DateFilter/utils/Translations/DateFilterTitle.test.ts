// (C) 2019-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type DateFilterGranularity,
    type DatePeriodGranularity,
    type WeekStart,
    idRef,
} from "@gooddata/sdk-model";
import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES, getIntl } from "@gooddata/sdk-ui";

import {
    DEFAULT_DATE_FORMAT,
    DEFAULT_DATE_FORMAT_WITH_TIME,
    TIME_FORMAT_WITH_SECONDS_WITH_SEPARATOR,
} from "../../constants/Platform.js";
import {
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiPeriodPreset,
    type IUiRelativeDateFilterForm,
} from "../../interfaces/index.js";
import {
    absoluteFormFilter,
    absoluteFormFilterOneDay,
    absoluteFormFilterWithSecondsInOneDay,
    absoluteFormFilterWithSecondsOnlyChangeInOneDay,
    absoluteFormFilterWithSecondsWithinMoreDays,
    absoluteFormFilterWithTime,
    absoluteFormFilterWithTimeInOneDay,
    absoluteFormFilterWithTimeWithinMoreDays,
    absoluteFormFilterWithWholeDaySeconds,
    absolutePresetFilter,
    allTimeFilter,
    relativePresetFilter,
} from "../Translations.test.helpers.js";

import { getDateFilterRepresentation, getDateFilterTitleUsingTranslator } from "./DateFilterTitle.js";
import { type IDateAndMessageTranslator } from "./Translators.js";

const DEFAULT_DATE_FORMAT_WITH_SECONDS = DEFAULT_DATE_FORMAT + TIME_FORMAT_WITH_SECONDS_WITH_SEPARATOR;

const serializingTranslator: IDateAndMessageTranslator = {
    formatDate: (id, options) => `${id}__${JSON.stringify(options)}`,
    formatMessage: (id: any, values: any) => `${id.id}__${JSON.stringify(values)}` as any,
    locale: "en-US",
};

describe("getDateFilterTitleUsingTranslator", () => {
    it("should return the correct translation for allTime filter", () => {
        const expected = "filters.allTime.title__undefined";
        const actual = getDateFilterTitleUsingTranslator(
            allTimeFilter,
            serializingTranslator,
            "short",
            DEFAULT_DATE_FORMAT,
        );
        expect(actual).toEqual(expected);
    });

    it("should return the correct translation for allTime filter with excluded empty values", () => {
        const expected = "filters.allTime.exceptEmptyValues.title__undefined";
        const actual = getDateFilterTitleUsingTranslator(
            { ...allTimeFilter, emptyValueHandling: "exclude" },
            serializingTranslator,
            "short",
            DEFAULT_DATE_FORMAT,
        );
        expect(actual).toEqual(expected);
    });

    it("should return the base allTime translation for allTime filter with included empty values", () => {
        const expected = "filters.allTime.title__undefined";
        const actual = getDateFilterTitleUsingTranslator(
            { ...allTimeFilter, emptyValueHandling: "include" },
            serializingTranslator,
            "short",
            DEFAULT_DATE_FORMAT,
        );
        expect(actual).toEqual(expected);
    });

    describe("with disabled time", () => {
        it("should return the correct translation for absolute form filter", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilter,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual("01/01/2019 – 02/01/2019");
        });

        it("should return the correct translation for absolute form filter for one day", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterOneDay,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual("01/01/2019");
        });
    });

    describe("with enabled time", () => {
        it("should return the correct translation for absolute form filter", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterWithTime,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_TIME,
            );
            expect(actual).toEqual("01/01/2019, 01:00 – 02/01/2019, 16:55");
        });

        it("should return the correct translation for absolute form filter for one day", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterWithTimeInOneDay,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_TIME,
            );
            expect(actual).toEqual("01/01/2019");
        });

        it("should include seconds in the title for an absolute form filter within one day", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterWithSecondsInOneDay,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_SECONDS,
            );
            expect(actual).toEqual("01/01/2019, 22:11:00 – 22:31:05");
        });

        it("should include time when only seconds differ from a whole-day range", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterWithSecondsOnlyChangeInOneDay,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_SECONDS,
            );
            expect(actual).toEqual("01/01/2019, 00:00:30 – 23:59:40");
        });

        it("should hide time for a whole-day range at second precision", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterWithWholeDaySeconds,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_SECONDS,
            );
            expect(actual).toEqual("01/01/2019");
        });

        it("should include seconds in the title for an absolute form filter across more days", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterWithSecondsWithinMoreDays,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_SECONDS,
            );
            expect(actual).toEqual("01/01/2019, 22:11:00 – 01/04/2019, 22:31:05");
        });

        it("should return the correct translation for absolute form filter for more days with default time", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilterWithTimeWithinMoreDays,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_TIME,
            );
            expect(actual).toEqual("01/01/2019 – 01/04/2019");
        });

        it("should return the correct translation for absolute form filter for more days with no time within from/to", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormFilter,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT_WITH_TIME,
            );
            expect(actual).toEqual("01/01/2019 – 02/01/2019");
        });
    });

    it("should return the correct translation for absolute preset filter", () => {
        const expected = "foo";
        const actual = getDateFilterTitleUsingTranslator(
            absolutePresetFilter,
            serializingTranslator,
            "short",
            DEFAULT_DATE_FORMAT,
        );
        expect(actual).toEqual(expected);
    });

    type RelativeFilterTestData = [number, number, DateFilterGranularity, string, any];
    it.each([
        // days
        [0, 0, "GDC.time.date", "filters.thisDay.title", undefined],
        [-1, -1, "GDC.time.date", "filters.lastDay.title", undefined],
        [1, 1, "GDC.time.date", "filters.nextDay.title", undefined],
        [-6, 0, "GDC.time.date", "filters.lastNDays", { n: 7 }],
        [0, 6, "GDC.time.date", "filters.nextNDays", { n: 7 }],
        [-6, -2, "GDC.time.date", "filters.interval.days.past", { from: 6, to: 2 }],
        [-6, -6, "GDC.time.date", "filters.interval.days.past.sameValue", { value: 6 }],
        [2, 6, "GDC.time.date", "filters.interval.days.future", { from: 2, to: 6 }],
        [6, 6, "GDC.time.date", "filters.interval.days.future.sameValue", { value: 6 }],
        [-5, 5, "GDC.time.date", "filters.interval.days.mixed", { from: 5, to: 5 }],
        // weeks
        [0, 0, "GDC.time.week_us", "filters.thisWeek.title", undefined],
        [-1, -1, "GDC.time.week_us", "filters.lastWeek.title", undefined],
        [1, 1, "GDC.time.week_us", "filters.nextWeek.title", undefined],
        [-6, 0, "GDC.time.week_us", "filters.lastNWeeks", { n: 7 }],
        [0, 6, "GDC.time.week_us", "filters.nextNWeeks", { n: 7 }],
        [-6, -2, "GDC.time.week_us", "filters.interval.weeks.past", { from: 6, to: 2 }],
        [-6, -6, "GDC.time.week_us", "filters.interval.weeks.past.sameValue", { value: 6 }],
        [2, 6, "GDC.time.week_us", "filters.interval.weeks.future", { from: 2, to: 6 }],
        [6, 6, "GDC.time.week_us", "filters.interval.weeks.future.sameValue", { value: 6 }],
        [-5, 5, "GDC.time.week_us", "filters.interval.weeks.mixed", { from: 5, to: 5 }],
        // months
        [0, 0, "GDC.time.month", "filters.thisMonth.title", undefined],
        [-1, -1, "GDC.time.month", "filters.lastMonth.title", undefined],
        [1, 1, "GDC.time.month", "filters.nextMonth.title", undefined],
        [-6, 0, "GDC.time.month", "filters.lastNMonths", { n: 7 }],
        [0, 6, "GDC.time.month", "filters.nextNMonths", { n: 7 }],
        [-6, -2, "GDC.time.month", "filters.interval.months.past", { from: 6, to: 2 }],
        [-6, -6, "GDC.time.month", "filters.interval.months.past.sameValue", { value: 6 }],
        [2, 6, "GDC.time.month", "filters.interval.months.future", { from: 2, to: 6 }],
        [6, 6, "GDC.time.month", "filters.interval.months.future.sameValue", { value: 6 }],
        [-5, 5, "GDC.time.month", "filters.interval.months.mixed", { from: 5, to: 5 }],
        // quarters
        [0, 0, "GDC.time.quarter", "filters.thisQuarter.title", undefined],
        [-1, -1, "GDC.time.quarter", "filters.lastQuarter.title", undefined],
        [1, 1, "GDC.time.quarter", "filters.nextQuarter.title", undefined],
        [-6, 0, "GDC.time.quarter", "filters.lastNQuarters", { n: 7 }],
        [0, 6, "GDC.time.quarter", "filters.nextNQuarters", { n: 7 }],
        [-6, -2, "GDC.time.quarter", "filters.interval.quarters.past", { from: 6, to: 2 }],
        [-6, -6, "GDC.time.quarter", "filters.interval.quarters.past.sameValue", { value: 6 }],
        [2, 6, "GDC.time.quarter", "filters.interval.quarters.future", { from: 2, to: 6 }],
        [6, 6, "GDC.time.quarter", "filters.interval.quarters.future.sameValue", { value: 6 }],
        [-5, 5, "GDC.time.quarter", "filters.interval.quarters.mixed", { from: 5, to: 5 }],
        // years
        [0, 0, "GDC.time.year", "filters.thisYear.title", undefined],
        [-1, -1, "GDC.time.year", "filters.lastYear.title", undefined],
        [1, 1, "GDC.time.year", "filters.nextYear.title", undefined],
        [-6, 0, "GDC.time.year", "filters.lastNYears", { n: 7 }],
        [0, 6, "GDC.time.year", "filters.nextNYears", { n: 7 }],
        [-6, -2, "GDC.time.year", "filters.interval.years.past", { from: 6, to: 2 }],
        [2, 6, "GDC.time.year", "filters.interval.years.future", { from: 2, to: 6 }],
        [-5, 5, "GDC.time.year", "filters.interval.years.mixed", { from: 5, to: 5 }],
    ] as RelativeFilterTestData[])(
        "should return the correct translation for relative form filter (from: %i, to: %i, granularity: %s)",
        (
            from: number,
            to: number,
            granularity: DateFilterGranularity,
            expectedId: string,
            expectedValues: any,
        ) => {
            const filter: IUiRelativeDateFilterForm = {
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                granularity,
                from,
                to,
                name: "",
                visible: true,
            };

            const expected = `${expectedId}__${JSON.stringify(expectedValues)}`;
            const actual = getDateFilterTitleUsingTranslator(
                filter,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual(expected);
        },
    );

    it("should return the correct translation for relative preset filter with name", () => {
        const expected = "foo";
        const actual = getDateFilterTitleUsingTranslator(
            relativePresetFilter,
            serializingTranslator,
            "short",
            DEFAULT_DATE_FORMAT,
        );
        expect(actual).toEqual(expected);
    });

    it("should return the correct translation for relative preset filter with included empty values", () => {
        const expected = `filters.emptyValues.label__${JSON.stringify({ title: "foo" })}`;
        const actual = getDateFilterTitleUsingTranslator(
            { ...relativePresetFilter, emptyValueHandling: "include" },
            serializingTranslator,
            "short",
            DEFAULT_DATE_FORMAT,
        );
        expect(actual).toEqual(expected);
    });

    it("should return the correct translation for relative preset filter with empty name", () => {
        const filter = { ...relativePresetFilter, name: "" };
        const expectedId = "filters.interval.days.mixed";
        const expectedValues = { from: 5, to: 5 };
        const expected = `${expectedId}__${JSON.stringify(expectedValues)}`;
        const actual = getDateFilterTitleUsingTranslator(
            filter,
            serializingTranslator,
            "short",
            DEFAULT_DATE_FORMAT,
        );
        expect(actual).toEqual(expected);
    });

    describe("static period (absolute form) with a quarter granularity", () => {
        const absoluteFormQuarterFilter = {
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm" as const,
            from: "2026-04-01",
            to: "2026-04-01",
            granularity: "GDC.time.quarter" as const,
            name: "",
            visible: true,
        };

        it("should render the quarter label in English by default", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormQuarterFilter,
                serializingTranslator,
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual("Q2 2026");
        });

        it("should render a localized quarter label for a non-English locale", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormQuarterFilter,
                { ...serializingTranslator, locale: "fr-FR" },
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual("2ème trim. 2026");
        });

        it("should fall back to the English quarter label for an unsupported locale", () => {
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormQuarterFilter,
                { ...serializingTranslator, locale: "xx-XX" },
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual("Q2 2026");
        });

        it("should fall back to the English quarter label when the translator omits locale", () => {
            const { locale: _locale, ...translatorWithoutLocale } = serializingTranslator;
            const actual = getDateFilterTitleUsingTranslator(
                absoluteFormQuarterFilter,
                translatorWithoutLocale,
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual("Q2 2026");
        });
    });

    describe("static period (absolute form) with a week granularity", () => {
        it("should render a week range as its days", () => {
            const actual = getDateFilterRepresentation(
                {
                    localIdentifier: "ABSOLUTE_FORM",
                    type: "absoluteForm" as const,
                    from: "2026-04-05",
                    to: "2026-04-11",
                    granularity: "GDC.time.week_us" as const,
                    name: "",
                    visible: true,
                },
                "en-US",
                DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual("04/05/2026 – 04/11/2026");
        });
    });

    describe("relative form with a fiscal month granularity", () => {
        it.each([
            [0, 0, "This period"],
            [-1, -1, "Last period"],
            [1, 1, "Next period"],
            [-11, 0, "Last 12 periods"],
            [0, 2, "Next 3 periods"],
            [-6, -2, "From 6 to 2 periods ago"],
            [-6, -6, "6 periods ago"],
            [2, 6, "From 2 to 6 periods ahead"],
            [6, 6, "6 periods ahead"],
            [-5, 5, "From 5 periods ago to 5 periods ahead"],
        ] as const)(
            "should word fiscal months as periods in both label modes (from: %i, to: %i)",
            (from, to, expected) => {
                const filter: IUiRelativeDateFilterForm = {
                    localIdentifier: "RELATIVE_FORM",
                    type: "relativeForm",
                    granularity: "GDC.time.fiscal_month",
                    from,
                    to,
                    name: "",
                    visible: true,
                };
                for (const labelMode of ["short", "full"] as const) {
                    const actual = getDateFilterRepresentation(
                        filter,
                        "en-US",
                        DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
                        labelMode,
                        DEFAULT_DATE_FORMAT,
                    );
                    expect(actual).toEqual(expected);
                }
            },
        );

        it.each(["short", "full"] as const)(
            "should word this fiscal month to date as period to date in %s label mode",
            (labelMode) => {
                const actual = getDateFilterRepresentation(
                    {
                        localIdentifier: "THIS_FISCAL_MONTH_TO_DATE",
                        type: "relativePreset",
                        granularity: "GDC.time.fiscal_month",
                        from: 0,
                        to: 0,
                        boundedFilter: { granularity: "GDC.time.date", to: 0 },
                        name: "",
                        visible: true,
                    },
                    "en-US",
                    DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
                    labelMode,
                    DEFAULT_DATE_FORMAT,
                );
                expect(actual).toEqual("This period to date (PTD)");
            },
        );
    });
});

describe("getDateFilterRepresentation", () => {
    describe("with disabled time", () => {
        it("should return title with desired format", () => {
            const filter = { ...absoluteFormFilter };
            const expected = "01/01/2019 – 02/01/2019";
            const actual = getDateFilterRepresentation(
                filter,
                "en-US",
                DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
                "short",
                DEFAULT_DATE_FORMAT,
            );
            expect(actual).toEqual(expected);
        });
    });

    describe("with enabled time", () => {
        it("should return title containing time with desired format", () => {
            const filter = { ...absoluteFormFilterWithTime };
            const expected = "01/01/2019, 01:00 – 02/01/2019, 16:55";
            const actual = getDateFilterRepresentation(
                filter,
                "en-US",
                DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
                "short",
                DEFAULT_DATE_FORMAT_WITH_TIME,
            );
            expect(actual).toEqual(expected);
        });
    });
});

describe("absolute form with whole periods", () => {
    const periodsFilter = (
        granularity: DatePeriodGranularity,
        from: string | undefined,
        to: string | undefined,
    ): IUiAbsoluteGranularityDateFilterForm => ({
        localIdentifier: "ABSOLUTE_FORM",
        type: "absoluteGranularityForm",
        granularity,
        from,
        to,
        name: "",
        visible: true,
    });

    it.each<[DatePeriodGranularity, string | undefined, string | undefined, WeekStart, string]>([
        ["GDC.time.week", "2026-10", "2026-12", "Sunday", "03/01/2026 – 03/21/2026"],
        ["GDC.time.week", "2026-10", "2026-12", "Monday", "03/02/2026 – 03/22/2026"],
        ["GDC.time.week", "2026-10", "2026-10", "Sunday", "03/01/2026 – 03/07/2026"],
        ["GDC.time.week", "2026-53", "2027-01", "Sunday", "12/27/2026 – 01/09/2027"],
        ["GDC.time.week", "2026-53", "2027-01", "Monday", "12/28/2026 – 01/10/2027"],
        ["GDC.time.week", "2026-10", undefined, "Sunday", "From 03/01/2026"],
        ["GDC.time.week", "2026-10", undefined, "Monday", "From 03/02/2026"],
        ["GDC.time.week", undefined, "2026-10", "Sunday", "To 03/07/2026"],
        ["GDC.time.week", undefined, "2026-10", "Monday", "To 03/08/2026"],
        ["GDC.time.month", "2026-03", "2026-05", "Sunday", "March 2026 – May 2026"],
        ["GDC.time.month", "2026-03", "2026-03", "Sunday", "March 2026"],
        ["GDC.time.month", "2026-03", undefined, "Sunday", "From March 2026"],
        ["GDC.time.month", undefined, "2026-03", "Sunday", "To March 2026"],
        ["GDC.time.quarter", "2025-4", "2026-1", "Sunday", "Q4 2025 – Q1 2026"],
        ["GDC.time.quarter", "2026-2", "2026-2", "Sunday", "Q2 2026"],
        ["GDC.time.quarter", "2026-2", undefined, "Sunday", "From Q2 2026"],
        ["GDC.time.quarter", undefined, "2026-2", "Sunday", "To Q2 2026"],
        ["GDC.time.year", "2025", "2026", "Sunday", "2025 – 2026"],
        ["GDC.time.year", "2026", "2026", "Sunday", "2026"],
        ["GDC.time.year", "2026", undefined, "Sunday", "From 2026"],
        ["GDC.time.year", undefined, "2026", "Sunday", "To 2026"],
    ])(
        "%s from %s to %s with the week starting on %s is titled %s",
        (granularity, from, to, weekStart, expected) => {
            const actual = getDateFilterRepresentation(
                periodsFilter(granularity, from, to),
                "en-US",
                DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
                "short",
                DEFAULT_DATE_FORMAT,
                weekStart,
            );
            expect(actual).toEqual(expected);
        },
    );

    it.each<DatePeriodGranularity>(["GDC.time.week", "GDC.time.month", "GDC.time.quarter", "GDC.time.year"])(
        "%s without a range has an empty title",
        (granularity) => {
            const actual = getDateFilterRepresentation(
                periodsFilter(granularity, undefined, undefined),
                "en-US",
                DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
                "short",
            );
            expect(actual).toEqual("");
        },
    );

    it("a week that the year does not have is written as it is", () => {
        const actual = getDateFilterRepresentation(
            periodsFilter("GDC.time.week", "2026-52", "2027-53"),
            "en-US",
            DEFAULT_MESSAGES[DEFAULT_LANGUAGE],
            "short",
        );
        expect(actual).toEqual("12/20/2026 – 2027-53");
    });

    it("the title of weeks starts them on Sunday by default", () => {
        const actual = getDateFilterTitleUsingTranslator(
            periodsFilter("GDC.time.week", "2026-10", "2026-10"),
            serializingTranslator,
            "short",
        );
        expect(actual).toEqual("03/01/2026 – 03/07/2026");
    });

    it("the title ignores the option name", () => {
        const actual = getDateFilterTitleUsingTranslator(
            { ...periodsFilter("GDC.time.year", "2026", "2026"), name: "foo" },
            serializingTranslator,
            "short",
        );
        expect(actual).toMatch(/__\{"year":"numeric"\}$/);
    });
});

describe("named periods", () => {
    const intl = getIntl("en-US", DEFAULT_MESSAGES[DEFAULT_LANGUAGE]);
    const last13Months: IUiPeriodPreset = {
        localIdentifier: "period_last_13_months",
        type: "periodPreset",
        name: "Last 13 months",
        visible: true,
        parameter: idRef("last_13_months", "parameter"),
        period: { granularity: "GDC.time.month", from: "2025-08", to: "2026-08" },
    };

    it("is titled by its name, not by its range", () => {
        expect(getDateFilterTitleUsingTranslator(last13Months, intl, "full")).toEqual("Last 13 months");
        expect(
            getDateFilterRepresentation(last13Months, "en-US", DEFAULT_MESSAGES[DEFAULT_LANGUAGE], "short"),
        ).toEqual("Last 13 months");
    });

    it("adds included empty values to the name", () => {
        expect(
            getDateFilterTitleUsingTranslator(
                { ...last13Months, emptyValueHandling: "include" },
                intl,
                "full",
            ),
        ).toEqual("Last 13 months, empty values");
    });
});
