// (C) 2019-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
    type DateFilterOption,
    type IExtendedDateFilterErrors,
    type IUiAbsoluteDateFilterForm,
    type IUiRelativeDateFilterForm,
} from "../interfaces/index.js";

import { validateFilterOption } from "./OptionValidation.js";

describe("validateFilterOption", () => {
    describe("absoluteForm validation", () => {
        it("should validate semantically correct form", () => {
            const filter: IUiAbsoluteDateFilterForm = {
                from: "2019-01-01",
                to: "2019-01-30",
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteForm",
                name: "",
                visible: true,
            };
            const expected: IExtendedDateFilterErrors = {};
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });

        const emptyFromFilter: IUiAbsoluteDateFilterForm = {
            from: undefined,
            to: "2019-01-30",
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
        };
        it("should not validate semantically incorrect from (with message)", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    invalidStartDate: true,
                },
            };
            const actual = validateFilterOption(emptyFromFilter);
            expect(actual).toEqual(expected);
        });

        it("should not validate semantically incorrect from (with empty message)", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    invalidStartDate: true,
                },
            };
            const actual = validateFilterOption(emptyFromFilter);
            expect(actual).toEqual(expected);
        });

        it("should not validate semantically incorrect from (with invalid message)", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    invalidStartDate: true,
                },
            };
            const actual = validateFilterOption(emptyFromFilter);
            expect(actual).toEqual(expected);
        });

        const emptyToFilter: IUiAbsoluteDateFilterForm = {
            from: "2019-01-30",
            to: undefined,
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
        };

        it("should not validate semantically incorrect to (with message)", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    invalidEndDate: true,
                },
            };
            const actual = validateFilterOption(emptyToFilter);
            expect(actual).toEqual(expected);
        });

        it("should not validate semantically incorrect to (with empty message)", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    invalidEndDate: true,
                },
            };
            const actual = validateFilterOption(emptyToFilter);
            expect(actual).toEqual(expected);
        });

        it("should not validate semantically incorrect to (with invalid message)", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    invalidEndDate: true,
                },
            };
            const actual = validateFilterOption(emptyToFilter);
            expect(actual).toEqual(expected);
        });

        it("should not validate semantically incorrect to and from (with message)", () => {
            const filter: IUiAbsoluteDateFilterForm = {
                from: undefined,
                to: undefined,
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteForm",
                name: "",
                visible: true,
            };
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    invalidStartDate: true,
                    invalidEndDate: true,
                },
            };
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });

        it("should not validate hidden form (without message)", () => {
            const filter: IUiAbsoluteDateFilterForm = {
                from: "2019-01-01",
                to: "2019-01-30",
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteForm",
                name: "",
                visible: false,
            };
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {},
            };
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });

        const startAfterEndFilter: IUiAbsoluteDateFilterForm = {
            from: "2019-01-30",
            to: "2019-01-29",
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
        };

        it("should not validate date starting after end when 'from' is edited", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    startDateAfterEndDate: true,
                },
            };
            const actual = validateFilterOption(startAfterEndFilter);
            expect(actual).toEqual(expected);
        });

        it("should not validate date starting after end when 'to' is edited", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    startDateAfterEndDate: true,
                },
            };
            const actual = validateFilterOption(startAfterEndFilter);
            expect(actual).toEqual(expected);
        });

        const startTimeAfterEndTimeFilter: IUiAbsoluteDateFilterForm = {
            from: "2019-01-30 02:00",
            to: "2019-01-30 01:00",
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
        };

        it("should not validate time starting after end when 'from' is edited", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    startDateAfterEndDate: true,
                },
            };
            const actual = validateFilterOption(startTimeAfterEndTimeFilter);
            expect(actual).toEqual(expected);
        });

        it("should not validate time starting after end when 'to' is edited", () => {
            const expected: IExtendedDateFilterErrors = {
                absoluteForm: {
                    startDateAfterEndDate: true,
                },
            };
            const actual = validateFilterOption(startTimeAfterEndTimeFilter);
            expect(actual).toEqual(expected);
        });

        it.each([
            ["a start time before the end time", "2019-01-30 09:00", "2019-01-30 17:30", false],
            ["the same start and end time", "2019-01-30 09:00", "2019-01-30 09:00:00", false],
            [
                "a start time after the end time, with seconds",
                "2019-01-30 09:00:15",
                "2019-01-30 09:00",
                true,
            ],
            ["unpadded times", "2019-01-30 9:05", "2019-01-30 10:00", false],
            ["a start day before the end day", "2019-01-29 18:00", "2019-01-30 09:00", false],
            ["a day without a time and a time of the same day", "2019-01-30", "2019-01-30 09:00", false],
        ])("compares %s", (_case, from, to, isStartAfterEnd) => {
            const actual = validateFilterOption({ ...startTimeAfterEndTimeFilter, from, to });
            expect(actual).toEqual(isStartAfterEnd ? { absoluteForm: { startDateAfterEndDate: true } } : {});
        });

        it.each([
            ["start", null, "2019-01-30 09:00", { invalidStartDate: true }],
            ["end", "2019-01-30 09:00", null, { invalidEndDate: true }],
            ["start and end", null, null, { invalidStartDate: true, invalidEndDate: true }],
        ])("reports a null %s, which untyped callers can pass, as missing", (_case, from, to, expected) => {
            const nullBounds = {
                ...startTimeAfterEndTimeFilter,
                from,
                to,
            } as unknown as IUiAbsoluteDateFilterForm;

            expect(validateFilterOption(nullBounds)).toEqual({ absoluteForm: expected });
        });
    });

    describe("relativeForm validation", () => {
        it("should validate semantically correct form", () => {
            const filter: IUiRelativeDateFilterForm = {
                from: 5,
                to: 5,
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                granularity: "GDC.time.date",
                name: "",
                visible: true,
            };
            const expected: IExtendedDateFilterErrors = {};
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });

        it("should validate semantically correct form with zeroes", () => {
            const filter: IUiRelativeDateFilterForm = {
                from: 0,
                to: 0,
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                granularity: "GDC.time.date",
                name: "",
                visible: true,
            };
            const expected: IExtendedDateFilterErrors = {};
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });

        it("should not validate form without from specified", () => {
            const filter: IUiRelativeDateFilterForm = {
                to: 5,
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                granularity: "GDC.time.date",
                name: "",
                visible: true,
            };
            const expected: IExtendedDateFilterErrors = {
                relativeForm: {},
            };
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });

        it("should not validate form without to specified", () => {
            const filter: IUiRelativeDateFilterForm = {
                from: 5,
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                granularity: "GDC.time.date",
                name: "",
                visible: true,
            };
            const expected: IExtendedDateFilterErrors = {
                relativeForm: {},
            };
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });

        it("should not validate hidden form (without message)", () => {
            const filter: IUiRelativeDateFilterForm = {
                from: 5,
                to: 5,
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                granularity: "GDC.time.date",
                name: "",
                visible: false,
            };
            const expected: IExtendedDateFilterErrors = {
                relativeForm: {},
            };
            const actual = validateFilterOption(filter);
            expect(actual).toEqual(expected);
        });
    });

    describe("non-form validation", () => {
        it.each([
            [
                "relative preset",
                {
                    from: 5,
                    to: 5,
                    localIdentifier: "RELATIVE_PRESET",
                    type: "relativePreset",
                    granularity: "GDC.time.date",
                    name: "",
                    visible: true,
                },
            ],
            [
                "absolute preset",
                {
                    from: "2019-01-01",
                    to: "2019-01-30",
                    localIdentifier: "ABSOLUTE_PRESET",
                    type: "absoluteForm",
                    visible: true,
                },
            ],
            [
                "all time",
                {
                    localIdentifier: "ALL_TIME",
                    name: "",
                    type: "allTime",
                    visible: true,
                },
            ],
        ])("should validate visible %s filter", (_, filter: any) => {
            const actual = validateFilterOption(filter);
            const expected: IExtendedDateFilterErrors = {};
            expect(actual).toEqual(expected);
        });

        const Scenarios: Array<[string, DateFilterOption]> = [
            [
                "relative preset",
                {
                    from: 5,
                    to: 5,
                    localIdentifier: "RELATIVE_PRESET",
                    type: "relativePreset",
                    granularity: "GDC.time.date",
                    name: "",
                    visible: false,
                },
            ],
            [
                "absolute preset",
                {
                    from: "2019-01-01",
                    to: "2019-01-30",
                    localIdentifier: "ABSOLUTE_PRESET",
                    type: "absoluteForm",
                    name: "",
                    visible: false,
                },
            ],
            [
                "all time",
                {
                    localIdentifier: "ALL_TIME",
                    name: "",
                    type: "allTime",
                    visible: false,
                },
            ],
        ];

        it.each(Scenarios)("should not validate invisible %s filter", (_, filter: DateFilterOption) => {
            const actual = validateFilterOption(filter);
            const expected: IExtendedDateFilterErrors = {
                [filter.type]: {},
            };
            expect(actual).toEqual(expected);
        });
    });
});
