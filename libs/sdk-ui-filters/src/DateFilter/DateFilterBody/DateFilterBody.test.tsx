// (C) 2019-2026 GoodData Corporation

import { useState } from "react";

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import {
    type IAllTimeDateFilterOption,
    type IDateRangeParameterPeriod,
    type IRelativeDateFilterPresetOfGranularity,
    idRef,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";
import { withIntlForTest } from "@gooddata/sdk-ui";

import { switchAbsoluteFormTab } from "../AbsoluteDateFilterForm/conversions.js";
import { DEFAULT_DATE_FORMAT } from "../constants/Platform.js";
import {
    DateFilterButtonLocalized,
    type IDateFilterButtonLocalizedProps,
} from "../DateFilterButtonLocalized/DateFilterButtonLocalized.js";
import {
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiPeriodPreset,
    type IUiRelativeDateFilterForm,
} from "../interfaces/index.js";
import { matchDateFilterToDateFilterOption } from "../utils/DateFilterOptionMapping.js";
import { validateFilterOption } from "../validation/OptionValidation.js";

import { DateFilterBody, type IDateFilterBodyProps } from "./DateFilterBody.js";
import { RelativePresetFilterItems } from "./RelativePresetFilterItems.js";

describe("ExtendedDateFilterBody", () => {
    const allTime: IAllTimeDateFilterOption = {
        type: "allTime",
        localIdentifier: "ALL_TIME",
        name: "",
        visible: true,
    };

    const createDateFilterButton = (props?: Partial<IDateFilterButtonLocalizedProps>) => {
        const defaultProps: IDateFilterButtonLocalizedProps = {
            isMobile: false,
            dateFilterOption: allTime,
            dateFormat: DEFAULT_DATE_FORMAT,
        };
        return <DateFilterButtonLocalized {...defaultProps} {...props} />;
    };

    const last7Days = {
        from: -6,
        to: 0,
        granularity: "GDC.time.date",
        localIdentifier: "LAST_7_DAYS",
        type: "relativePreset",
        visible: true,
        name: "",
    } satisfies IDateFilterBodyProps["selectedFilterOption"];

    const renderDateFilterBody = (props?: Partial<IDateFilterBodyProps>) => {
        const mockProps: IDateFilterBodyProps = {
            filterOptions: {},
            dateFilterButton: createDateFilterButton(),
            dateFormat: DEFAULT_DATE_FORMAT,
            selectedFilterOption: allTime,
            onSelectedFilterOptionChange: vi.fn(),

            excludeCurrentPeriod: false,
            hideDisabledExclude: false,
            isExcludeCurrentPeriodEnabled: false,
            onExcludeCurrentPeriodChange: vi.fn(),

            availableGranularities: [],
            isEditMode: false,
            isMobile: false,
            isTimeForAbsoluteRangeEnabled: true,

            onApplyClick: vi.fn(),
            onCancelClick: vi.fn(),
            closeDropdown: vi.fn(),
        } as unknown as IDateFilterBodyProps;
        const Wrapped = withIntlForTest(DateFilterBody);
        return render(<Wrapped {...mockProps} {...props} />);
    };

    /**
     * Unlike `renderDateFilterBody`, wires `onSelectedFilterOptionChange` back into real state so a
     * granularity-tab click actually re-renders `AbsoluteDateFilterForm` with the new `selectedFilterOption` -
     * needed to exercise `PeriodRangePicker`'s `key={selectedGranularity}` remount.
     */
    const renderStatefulDateFilterBody = (
        props: Partial<IDateFilterBodyProps> & {
            selectedFilterOption: IDateFilterBodyProps["selectedFilterOption"];
        },
    ) => {
        function StatefulDateFilterBody(overrides: Partial<IDateFilterBodyProps>) {
            const [selectedFilterOption, setSelectedFilterOption] = useState(props.selectedFilterOption);
            const mockProps: IDateFilterBodyProps = {
                filterOptions: {},
                dateFilterButton: createDateFilterButton(),
                dateFormat: DEFAULT_DATE_FORMAT,
                onSelectedFilterOptionChange: setSelectedFilterOption,

                excludeCurrentPeriod: false,
                hideDisabledExclude: false,
                isExcludeCurrentPeriodEnabled: false,
                onExcludeCurrentPeriodChange: vi.fn(),

                availableGranularities: [],
                isEditMode: false,
                isMobile: false,
                isTimeForAbsoluteRangeEnabled: true,

                onApplyClick: vi.fn(),
                onCancelClick: vi.fn(),
                closeDropdown: vi.fn(),
            } as unknown as IDateFilterBodyProps;
            return (
                <DateFilterBody
                    {...mockProps}
                    {...props}
                    {...overrides}
                    selectedFilterOption={selectedFilterOption}
                />
            );
        }
        const Wrapped = withIntlForTest(StatefulDateFilterBody);
        const result = render(<Wrapped />);
        return {
            ...result,
            rerenderWith: (overrides: Partial<IDateFilterBodyProps>) =>
                result.rerender(<Wrapped {...overrides} />),
        };
    };

    it("should render the Exclude checkbox when enabled", () => {
        renderDateFilterBody({ selectedFilterOption: last7Days, isExcludeCurrentPeriodEnabled: true });
        expect(screen.getByRole("checkbox", { name: /Exclude/ })).not.toBeDisabled();
    });

    it("should render the Exclude checkbox as disabled when isExcludeCurrentPeriodEnabled=false", () => {
        renderDateFilterBody({ selectedFilterOption: last7Days, isExcludeCurrentPeriodEnabled: false });
        expect(screen.getByRole("checkbox", { name: /Exclude/ })).toBeDisabled();
    });

    it("should not render the Exclude checkbox when hideDisabledExclude=true and isExcludeCurrentPeriodEnabled=false", () => {
        renderDateFilterBody({
            selectedFilterOption: last7Days,
            hideDisabledExclude: true,
            isExcludeCurrentPeriodEnabled: false,
        });
        expect(screen.queryByRole("checkbox", { name: /Exclude/ })).toBeNull();
    });

    it("should not render the Exclude checkbox on mobile when it is disabled (backwards compatible)", () => {
        renderDateFilterBody({
            selectedFilterOption: last7Days,
            isMobile: true,
            isExcludeCurrentPeriodEnabled: false,
        });
        expect(screen.queryByRole("checkbox", { name: /Exclude/ })).toBeNull();
    });

    it("should display edit mode message in edit mode", () => {
        renderDateFilterBody({ isEditMode: true });
        expect(screen.queryByText("Set default date filter for viewers:")).toBeInTheDocument();
    });

    it("should not display edit mode message in normal mode", () => {
        renderDateFilterBody({ isEditMode: false });
        expect(screen.queryByText("Set default date filter for viewers:")).not.toBeInTheDocument();
    });

    it("should name the custom period buttons group and the actions group", () => {
        const absoluteForm: IUiAbsoluteDateFilterForm = {
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
        };
        renderDateFilterBody({ filterOptions: { absoluteForm, allTime }, selectedFilterOption: allTime });

        const customPeriodGroup = screen.getByRole("group", { name: "Custom period type" });
        expect(customPeriodGroup).toContainElement(screen.getByRole("button", { name: /Static period/i }));

        const actionsGroup = screen.getByRole("group", { name: "Date filter actions" });
        expect(actionsGroup).toContainElement(screen.getByRole("button", { name: "Apply" }));
        expect(actionsGroup).toContainElement(screen.getByRole("button", { name: "Cancel" }));
    });

    describe("absolute form granularities", () => {
        const absoluteForm: IUiAbsoluteDateFilterForm = {
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
            availableGranularities: [
                "GDC.time.date",
                "GDC.time.week_us",
                "GDC.time.month",
                "GDC.time.quarter",
                "GDC.time.year",
            ],
        };

        it("should not render granularity tabs when isAbsoluteDateFilterGranularityEnabled is not set", () => {
            renderDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: absoluteForm,
            });

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            expect(document.querySelector(".s-absolute-filter-form-granularity-tabs")).toBeNull();
        });

        it("should not reset granularity or clear from/to when isAbsoluteDateFilterGranularityEnabled is not set, even if availableGranularities lacks the implied granularity", () => {
            const formWithoutDateGranularity: IUiAbsoluteDateFilterForm = {
                ...absoluteForm,
                availableGranularities: ["GDC.time.month", "GDC.time.quarter"],
                from: "2026-03-01",
                to: "2026-03-31",
            };
            const onSelectedFilterOptionChange = vi.fn();

            renderDateFilterBody({
                filterOptions: { absoluteForm: formWithoutDateGranularity },
                selectedFilterOption: formWithoutDateGranularity,
                onSelectedFilterOptionChange,
            });

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            expect(onSelectedFilterOptionChange).not.toHaveBeenCalledWith(
                expect.objectContaining({
                    from: undefined,
                    to: undefined,
                }),
            );
        });

        it("should keep the name and visibility of stored whole periods when days are entered while isAbsoluteDateFilterGranularityEnabled is not set", () => {
            const storedMonths: IUiAbsoluteGranularityDateFilterForm = {
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "Custom range",
                visible: true,
                granularity: "GDC.time.month",
                from: "2026-02",
                to: "2026-04",
            };
            const onSelectedFilterOptionChange = vi.fn();

            renderDateFilterBody({
                filterOptions: { absoluteForm: { ...absoluteForm, name: "Custom range" } },
                selectedFilterOption: storedMonths,
                onSelectedFilterOptionChange,
                isTimeForAbsoluteRangeEnabled: false,
            });

            fireEvent.click(screen.getByRole("button", { name: /Custom range/i }));
            const [fromInput, toInput] = Array.from(
                document.querySelectorAll(".s-date-range-picker-input-field"),
            );
            fireEvent.change(fromInput, { target: { value: "03/02/2026" } });
            fireEvent.blur(fromInput);
            fireEvent.change(toInput, { target: { value: "03/20/2026" } });
            fireEvent.blur(toInput);

            expect(onSelectedFilterOptionChange).toHaveBeenLastCalledWith({
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteForm",
                name: "Custom range",
                visible: true,
                from: "2026-03-02",
                to: "2026-03-20",
            });
        });

        it("should still offer Month/Quarter/Year even when the fiscal tab is the default (fiscal calendar active)", () => {
            renderDateFilterBody({
                filterOptions: {
                    absoluteForm,
                    relativePreset: {
                        "GDC.time.fiscal_year": [
                            {
                                from: 0,
                                to: 0,
                                granularity: "GDC.time.fiscal_year",
                                localIdentifier: "THIS_FISCAL_YEAR",
                                type: "relativePreset",
                                name: "",
                                visible: true,
                            },
                        ],
                        "GDC.time.year": [
                            {
                                from: 0,
                                to: 0,
                                granularity: "GDC.time.year",
                                localIdentifier: "THIS_YEAR",
                                type: "relativePreset",
                                name: "",
                                visible: true,
                            },
                        ],
                    },
                },
                selectedFilterOption: absoluteForm,
                isAbsoluteDateFilterGranularityEnabled: true,
                activeCalendars: { standard: true, fiscal: true, default: "FISCAL" },
            } as Partial<IDateFilterBodyProps>);

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            expect(document.querySelector(".s-granularity-month")).not.toBeNull();
            expect(document.querySelector(".s-granularity-quarter")).not.toBeNull();
            expect(document.querySelector(".s-granularity-year")).not.toBeNull();
        });

        it("should reset days to the empty option of the first available granularity when reopening after Day was hidden", () => {
            const staleSelection: IUiAbsoluteDateFilterForm = {
                ...absoluteForm,
                availableGranularities: ["GDC.time.week_us", "GDC.time.year"],
                from: "2026-03-01",
                to: "2026-03-31",
            };
            const onSelectedFilterOptionChange = vi.fn();

            renderDateFilterBody({
                filterOptions: { absoluteForm: staleSelection },
                selectedFilterOption: staleSelection,
                onSelectedFilterOptionChange,
                isAbsoluteDateFilterGranularityEnabled: true,
            } as Partial<IDateFilterBodyProps>);

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            expect(onSelectedFilterOptionChange).toHaveBeenCalledWith({
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "",
                visible: true,
                granularity: "GDC.time.week",
            });
        });

        it("should keep stored whole periods when reopening after their granularity was hidden", () => {
            const storedMonths: IUiAbsoluteGranularityDateFilterForm = {
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "",
                visible: true,
                granularity: "GDC.time.month",
                from: "2026-03",
                to: "2026-05",
            };
            const onSelectedFilterOptionChange = vi.fn();

            renderDateFilterBody({
                filterOptions: {
                    absoluteForm: {
                        ...absoluteForm,
                        availableGranularities: ["GDC.time.date", "GDC.time.year"],
                    },
                },
                selectedFilterOption: storedMonths,
                onSelectedFilterOptionChange,
                isAbsoluteDateFilterGranularityEnabled: true,
            } as Partial<IDateFilterBodyProps>);

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            expect(onSelectedFilterOptionChange).not.toHaveBeenCalled();
        });

        it("should report whole months picked on the Month tab, keeping the name and visibility", async () => {
            const emptyMonths: IUiAbsoluteGranularityDateFilterForm = {
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "Custom range",
                visible: true,
                granularity: "GDC.time.month",
                emptyValueHandling: "exclude",
            };
            const onSelectedFilterOptionChange = vi.fn();

            renderDateFilterBody({
                filterOptions: { absoluteForm: { ...absoluteForm, name: "Custom range" } },
                selectedFilterOption: emptyMonths,
                onSelectedFilterOptionChange,
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            fireEvent.click(screen.getByRole("button", { name: /Custom range/i }));

            const [startInput, endInput] = await waitFor(() => {
                const elements = document.querySelectorAll<HTMLInputElement>(".rc-picker input[date-range]");
                expect(elements).toHaveLength(2);
                return Array.from(elements);
            });
            fireEvent.focus(startInput);
            fireEvent.change(startInput, { target: { value: "3/2026" } });
            fireEvent.keyDown(startInput, { key: "Tab", code: "Tab" });
            fireEvent.blur(startInput);
            fireEvent.focus(endInput);
            fireEvent.change(endInput, { target: { value: "6/2026" } });
            fireEvent.keyDown(endInput, { key: "Enter", code: "Enter" });

            await waitFor(() => {
                expect(onSelectedFilterOptionChange).toHaveBeenLastCalledWith({
                    ...emptyMonths,
                    from: "2026-03",
                    to: "2026-06",
                });
            });
        });

        it("keeps the time of the days and saves a changed one on the Days tab", async () => {
            const onSelectedFilterOptionChange = vi.fn();
            renderDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: { ...absoluteForm, from: "2026-03-01 09:15", to: "2026-03-31 17:30" },
                onSelectedFilterOptionChange,
                isAbsoluteDateFilterGranularityEnabled: true,
            });
            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            const endTime = await screen.findByLabelText("End time");
            expect(screen.getByLabelText("Start time")).toHaveValue("09:15");
            fireEvent.change(endTime, { target: { value: "18:00" } });
            fireEvent.blur(endTime);

            expect(onSelectedFilterOptionChange).toHaveBeenLastCalledWith(
                expect.objectContaining({
                    type: "absoluteForm",
                    from: "2026-03-01 09:15",
                    to: "2026-03-31 18:00",
                }),
            );
        });

        it("should switch to the empty option of the clicked granularity tab, keeping the identity and empty value handling", () => {
            const days: IUiAbsoluteDateFilterForm = {
                ...absoluteForm,
                from: "2026-03-01",
                to: "2026-03-31",
                emptyValueHandling: "include",
            };
            const onSelectedFilterOptionChange = vi.fn();

            renderDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: days,
                onSelectedFilterOptionChange,
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));
            fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-month")!);

            expect(onSelectedFilterOptionChange).toHaveBeenLastCalledWith({
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "",
                visible: true,
                granularity: "GDC.time.month",
                emptyValueHandling: "include",
            });
        });

        it("shows the range a granularity tab had again when the user goes back to it", async () => {
            const storedMonths: IUiAbsoluteGranularityDateFilterForm = {
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "",
                visible: true,
                granularity: "GDC.time.month",
                from: "2026-03",
                to: "2026-05",
            };
            const getFields = () =>
                Array.from(document.querySelectorAll<HTMLInputElement>(".rc-picker input[date-range]"));
            const expectFieldValues = (values: string[]) =>
                waitFor(() => expect(getFields().map((input) => input.value)).toEqual(values));

            renderStatefulDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: storedMonths,
                isAbsoluteDateFilterGranularityEnabled: true,
            });
            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-year")!);
            await expectFieldValues(["", ""]);
            const [startYear, endYear] = getFields();
            fireEvent.focus(startYear);
            fireEvent.change(startYear, { target: { value: "2025" } });
            fireEvent.blur(startYear);
            fireEvent.focus(endYear);
            fireEvent.change(endYear, { target: { value: "2026" } });
            fireEvent.blur(endYear);

            fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-month")!);
            await expectFieldValues(["3/2026", "5/2026"]);

            fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-year")!);
            await expectFieldValues(["2025", "2026"]);
        });

        describe("a field emptied before the tab is left", () => {
            const storedQuarters: IUiAbsoluteGranularityDateFilterForm = {
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "",
                visible: true,
                granularity: "GDC.time.quarter",
                from: "2026-3",
                to: "2026-3",
            };
            const getFields = () =>
                Array.from(document.querySelectorAll<HTMLInputElement>(".rc-picker input"));
            const expectFieldValues = (values: string[]) =>
                waitFor(() => expect(getFields().map((input) => input.value)).toEqual(values));
            const switchTab = (granularity: string) =>
                fireEvent.click(document.querySelector<HTMLElement>(`.s-granularity-${granularity}`)!);

            it("shows the value the tab had, as only Apply changes the range", async () => {
                renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm },
                    selectedFilterOption: storedQuarters,
                    isAbsoluteDateFilterGranularityEnabled: true,
                });
                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));
                await expectFieldValues(["Q3/2026", "Q3/2026"]);

                const [start] = getFields();
                fireEvent.focus(start);
                fireEvent.change(start, { target: { value: "" } });
                fireEvent.change(start, { target: { value: "Q2" } });
                switchTab("year");
                await expectFieldValues(["", ""]);
                switchTab("quarter");

                await expectFieldValues(["Q3/2026", "Q3/2026"]);
            });

            it("keeps a side empty that the tab never had", async () => {
                renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm },
                    selectedFilterOption: storedQuarters,
                    isAbsoluteDateFilterGranularityEnabled: true,
                });
                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));
                switchTab("year");
                await expectFieldValues(["", ""]);
                const [startYear] = getFields();
                fireEvent.focus(startYear);
                fireEvent.change(startYear, { target: { value: "2025" } });
                fireEvent.blur(startYear);

                switchTab("quarter");
                await expectFieldValues(["Q3/2026", "Q3/2026"]);
                switchTab("year");

                await expectFieldValues(["2025", ""]);
            });
        });

        it("shows the days again when the user goes back to the Days tab", async () => {
            const storedDays: IUiAbsoluteDateFilterForm = {
                ...absoluteForm,
                from: "2026-03-01 00:00",
                to: "2026-03-31 23:59",
            };
            const expectFieldValues = (values: string[]) =>
                waitFor(() =>
                    expect(
                        Array.from(
                            document.querySelectorAll<HTMLInputElement>(".rc-picker input[date-range]"),
                        ).map((input) => input.value),
                    ).toEqual(values),
                );

            renderStatefulDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: storedDays,
                isAbsoluteDateFilterGranularityEnabled: true,
            });
            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));
            await expectFieldValues(["03/01/2026", "03/31/2026"]);

            fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-month")!);
            await expectFieldValues(["", ""]);

            fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-day")!);
            await expectFieldValues(["03/01/2026", "03/31/2026"]);
        });

        describe("a static period opened from a filter without a static range", () => {
            const absoluteFormWithRange: IUiAbsoluteDateFilterForm = {
                ...absoluteForm,
                from: "2026-03-01",
                to: "2026-03-31",
            };
            const getDayFieldValues = () =>
                Array.from(document.querySelectorAll<HTMLInputElement>(".rc-picker input[date-range]")).map(
                    (input) => input.value,
                );
            const expectDayFieldValues = (values: string[]) =>
                waitFor(() => expect(getDayFieldValues()).toEqual(values));

            it("selects empty days instead of the range of the absolute form option", async () => {
                const onSelectedFilterOptionChange = vi.fn();
                renderDateFilterBody({
                    filterOptions: { absoluteForm: absoluteFormWithRange, allTime },
                    selectedFilterOption: allTime,
                    onSelectedFilterOptionChange,
                    isAbsoluteDateFilterGranularityEnabled: true,
                });

                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

                expect(onSelectedFilterOptionChange).toHaveBeenLastCalledWith({
                    localIdentifier: "ABSOLUTE_FORM",
                    type: "absoluteForm",
                    name: "",
                    visible: true,
                });
                await expectDayFieldValues(["", ""]);
            });

            it("keeps Apply disabled until the days are entered", async () => {
                renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm: absoluteFormWithRange, allTime },
                    selectedFilterOption: allTime,
                    isAbsoluteDateFilterGranularityEnabled: true,
                });

                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

                await expectDayFieldValues(["", ""]);
                expect(screen.getByRole("button", { name: "Apply" })).toHaveAttribute(
                    "aria-disabled",
                    "true",
                );
            });

            it("keeps the days empty when the user goes back to the Days tab", async () => {
                renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm: absoluteFormWithRange, allTime },
                    selectedFilterOption: allTime,
                    isAbsoluteDateFilterGranularityEnabled: true,
                });
                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));
                await expectDayFieldValues(["", ""]);

                fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-month")!);
                await expectDayFieldValues(["", ""]);
                fireEvent.click(document.querySelector<HTMLElement>(".s-granularity-day")!);

                await expectDayFieldValues(["", ""]);
            });

            it.each([
                ["the granularity tabs are not shown", true],
                ["isAbsoluteDateFilterGranularityEnabled is not set", false],
            ])(
                "selects the range of the absolute form option in the day picker when %s",
                (_case, isAbsoluteDateFilterGranularityEnabled) => {
                    const withoutTabs: IUiAbsoluteDateFilterForm = {
                        ...absoluteFormWithRange,
                        availableGranularities: isAbsoluteDateFilterGranularityEnabled
                            ? []
                            : absoluteForm.availableGranularities,
                    };
                    const onSelectedFilterOptionChange = vi.fn();
                    renderDateFilterBody({
                        filterOptions: { absoluteForm: withoutTabs, allTime },
                        selectedFilterOption: allTime,
                        onSelectedFilterOptionChange,
                        isAbsoluteDateFilterGranularityEnabled,
                    });

                    fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

                    expect(onSelectedFilterOptionChange).toHaveBeenLastCalledWith(withoutTabs);
                    expect(
                        Array.from(
                            document.querySelectorAll<HTMLInputElement>(
                                ".s-date-range-picker-input-field:not(.s-date-range-picker-input-time *)",
                            ),
                        ).map((input) => input.value),
                    ).toEqual(["03/01/2026", "03/31/2026"]);
                },
            );
        });

        it.each([
            [true, "false"],
            [false, "true"],
        ])(
            "should set Apply aria-disabled for selected whole periods with isAbsoluteDateFilterGranularityEnabled=%s to %s",
            (isAbsoluteDateFilterGranularityEnabled, disabled) => {
                const storedMonths: IUiAbsoluteGranularityDateFilterForm = {
                    localIdentifier: "ABSOLUTE_FORM",
                    type: "absoluteGranularityForm",
                    name: "",
                    visible: true,
                    granularity: "GDC.time.month",
                    from: "2026-03",
                    to: "2026-05",
                };

                renderDateFilterBody({
                    filterOptions: { absoluteForm, allTime },
                    selectedFilterOption: storedMonths,
                    isAbsoluteDateFilterGranularityEnabled,
                });

                expect(screen.getByRole("button", { name: "Apply" })).toHaveAttribute(
                    "aria-disabled",
                    disabled,
                );
            },
        );

        describe("opening a period form again after the other one", () => {
            const relativeForm: IUiRelativeDateFilterForm = {
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                name: "",
                visible: true,
                granularity: "GDC.time.month",
            };
            const goBack = () =>
                fireEvent.click(screen.getByRole("button", { name: "Back to the parent menu" }));
            const openForm = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

            it("shows the static period the filter had, not the default one", async () => {
                const storedMonths: IUiAbsoluteGranularityDateFilterForm = {
                    localIdentifier: "ABSOLUTE_FORM",
                    type: "absoluteGranularityForm",
                    name: "",
                    visible: true,
                    granularity: "GDC.time.month",
                    from: "2011-01",
                    to: "2011-03",
                };
                const expectFieldValues = (values: string[]) =>
                    waitFor(() =>
                        expect(
                            Array.from(document.querySelectorAll<HTMLInputElement>(".rc-picker input")).map(
                                (input) => input.value,
                            ),
                        ).toEqual(values),
                    );
                renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm, relativeForm },
                    selectedFilterOption: storedMonths,
                    availableGranularities: ["GDC.time.date", "GDC.time.month", "GDC.time.year"],
                    isAbsoluteDateFilterGranularityEnabled: true,
                });

                openForm(/Static period/i);
                await expectFieldValues(["1/2011", "3/2011"]);
                goBack();
                openForm(/Relative period/i);
                goBack();
                openForm(/Static period/i);

                await expectFieldValues(["1/2011", "3/2011"]);
                expect(document.querySelector(".s-granularity-month")).toHaveClass("is-active");
            });

            it("shows the relative period the filter had, not the default one", () => {
                const getFieldValues = () =>
                    screen
                        .getAllByPlaceholderText("Type or select")
                        .map((input) => (input as HTMLInputElement).value);
                renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm, relativeForm },
                    selectedFilterOption: { ...relativeForm, from: -5, to: -2 },
                    availableGranularities: ["GDC.time.date", "GDC.time.month", "GDC.time.year"],
                });

                openForm(/Relative period/i);
                expect(getFieldValues()).toEqual(["5 months ago", "2 months ago"]);
                goBack();
                openForm(/Static period/i);
                goBack();
                openForm(/Relative period/i);

                expect(getFieldValues()).toEqual(["5 months ago", "2 months ago"]);
            });
        });

        it("does not navigate back to the option list when ArrowLeft is pressed inside a PeriodRangePicker field", async () => {
            renderDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: absoluteForm,
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            // PeriodRangePicker is lazy-loaded (see PeriodRangePicker.tsx), so its <input>s mount asynchronously.
            const input = await waitFor(() => {
                const element = document.querySelector<HTMLInputElement>(".rc-picker input[date-range]");
                expect(element).toBeInTheDocument();
                return element as HTMLInputElement;
            });
            input.focus();

            const notPrevented = fireEvent.keyDown(input, { key: "ArrowLeft", code: "ArrowLeft" });

            // dispatchEvent returns false only if some listener called preventDefault() - this proves no
            // ancestor (DateFilterBody's own "back" handler included) swallowed the native caret-move action.
            expect(notPrevented).toBe(true);
            // still inside the form, not back at the top-level option list.
            expect(document.querySelector(".s-period-range-picker")).toBeInTheDocument();
        });

        describe("PeriodRangePicker validity gates the real Apply button", () => {
            const filledAbsoluteForm: IUiAbsoluteDateFilterForm = {
                ...absoluteForm,
                from: "2026-03-01",
                to: "2026-03-10",
            };

            it("disables Apply while a field is garbled, and blocks the click while disabled", async () => {
                const onApplyClick = vi.fn();
                renderDateFilterBody({
                    filterOptions: { absoluteForm: filledAbsoluteForm },
                    selectedFilterOption: filledAbsoluteForm,
                    isAbsoluteDateFilterGranularityEnabled: true,
                    onApplyClick,
                });

                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

                const startInput = await waitFor(() => {
                    const element = document.querySelector<HTMLInputElement>(".rc-picker input[date-range]");
                    expect(element).toBeInTheDocument();
                    return element as HTMLInputElement;
                });

                const applyButton = document.querySelector(".s-date-filter-apply")!;
                expect(applyButton).toHaveAttribute("aria-disabled", "false");

                fireEvent.focus(startInput);
                fireEvent.change(startInput, { target: { value: "garbage" } });

                expect(applyButton).toHaveAttribute("aria-disabled", "true");

                fireEvent.click(applyButton);
                expect(onApplyClick).not.toHaveBeenCalled();
            });

            it("resets validity once the picker remounts on a granularity-tab switch, even while a field was garbled", async () => {
                renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm: filledAbsoluteForm },
                    selectedFilterOption: filledAbsoluteForm,
                    isAbsoluteDateFilterGranularityEnabled: true,
                });

                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

                const startInput = await waitFor(() => {
                    const element = document.querySelector<HTMLInputElement>(".rc-picker input[date-range]");
                    expect(element).toBeInTheDocument();
                    return element as HTMLInputElement;
                });

                const applyButton = document.querySelector(".s-date-filter-apply")!;
                fireEvent.focus(startInput);
                fireEvent.change(startInput, { target: { value: "garbage" } });
                expect(applyButton).toHaveAttribute("aria-disabled", "true");

                // Switching granularity remounts PeriodRangePicker (key={selectedGranularity} in
                // AbsoluteDateFilterForm.tsx), unmounting the garbled instance - its cleanup effect must reset
                // validity rather than leaving Apply permanently disabled by a now-gone picker's last report.
                const monthTab = document.querySelector<HTMLElement>(".s-granularity-month")!;
                fireEvent.click(monthTab);

                // The new granularity starts with a cleared, blank range (handleGranularityChange resets
                // from/to on a real switch) - correctly invalid on its own terms, so Apply stays disabled for
                // that reason, not because of the old, already-unmounted picker's stale report.
                await waitFor(() => {
                    const newStartInput = document.querySelector<HTMLInputElement>(
                        ".rc-picker input[date-range]",
                    );
                    expect(newStartInput).toBeInTheDocument();
                    expect(newStartInput!.value).toBe("");
                });
                expect(applyButton).toHaveAttribute("aria-disabled", "true");

                // Typing a complete, valid range into the freshly mounted picker proves it - not a stale
                // leftover "false" - is what's now driving validity, and that it reports correctly on its own.
                const [newStartInput, newEndInput] = Array.from(
                    document.querySelectorAll<HTMLInputElement>(".rc-picker input[date-range]"),
                );
                fireEvent.focus(newStartInput);
                fireEvent.change(newStartInput, { target: { value: "3/2026" } });
                fireEvent.keyDown(newStartInput, { key: "Tab", code: "Tab" });
                fireEvent.blur(newStartInput);
                fireEvent.focus(newEndInput);
                fireEvent.change(newEndInput, { target: { value: "6/2026" } });
                fireEvent.keyDown(newEndInput, { key: "Enter", code: "Enter" });

                await waitFor(() => {
                    expect(applyButton).toHaveAttribute("aria-disabled", "false");
                });
            });
        });

        describe("week list", () => {
            const weekForm: IUiAbsoluteGranularityDateFilterForm = {
                localIdentifier: "ABSOLUTE_FORM",
                type: "absoluteGranularityForm",
                name: "",
                visible: true,
                granularity: "GDC.time.week",
            };
            const storedWeekForm: IUiAbsoluteGranularityDateFilterForm = {
                ...weekForm,
                from: "2026-15",
                to: "2026-16",
            };

            const openWeekList = (
                props: Partial<IDateFilterBodyProps> & {
                    selectedFilterOption: IUiAbsoluteGranularityDateFilterForm;
                },
            ) => {
                const result = renderStatefulDateFilterBody({
                    filterOptions: { absoluteForm },
                    isAbsoluteDateFilterGranularityEnabled: true,
                    ...props,
                });
                fireEvent.click(screen.getByRole("button", { name: /Static period/i }));
                return result;
            };

            const getSelectedWeeks = () =>
                screen.queryAllByRole("option", { selected: true }).map((option) => option.textContent);

            it("renders the weeks by the week start instead of the period picker, with the stored weeks selected", () => {
                openWeekList({ selectedFilterOption: storedWeekForm, weekStart: "Monday" });

                expect(document.querySelector(".s-period-range-picker")).toBeNull();
                expect(
                    screen.getAllByRole("option", { selected: true }).map((option) => option.textContent),
                ).toEqual(["Apr 6 – Apr 12", "Apr 13 – Apr 19"]);
            });

            it("lists the weeks by a changed week start and keeps the stored weeks selected", () => {
                const { rerenderWith } = openWeekList({
                    selectedFilterOption: storedWeekForm,
                    weekStart: "Sunday",
                });
                expect(getSelectedWeeks()).toEqual(["Apr 5 – Apr 11", "Apr 12 – Apr 18"]);

                rerenderWith({ weekStart: "Monday" });

                expect(getSelectedWeeks()).toEqual(["Apr 6 – Apr 12", "Apr 13 – Apr 19"]);
            });

            it("keeps Apply disabled until a week is selected", () => {
                openWeekList({ selectedFilterOption: weekForm });

                const applyButton = document.querySelector(".s-date-filter-apply")!;
                expect(applyButton).toHaveAttribute("aria-disabled", "true");

                fireEvent.click(screen.getAllByRole("option")[0]);

                expect(applyButton).toHaveAttribute("aria-disabled", "false");
            });

            it("selects the typed week on Enter without applying the filter", () => {
                const onApplyClick = vi.fn();
                openWeekList({ selectedFilterOption: weekForm, onApplyClick });

                const search = screen.getByRole("combobox");
                fireEvent.change(search, { target: { value: "04/15/2026" } });
                fireEvent.keyDown(search, { key: "Enter", code: "Enter" });

                expect(screen.getByRole("option", { selected: true })).toHaveTextContent("Apr 12 – Apr 18");
                expect(onApplyClick).not.toHaveBeenCalled();
            });

            it("does not navigate back to the option list when ArrowLeft is pressed in the jump field", () => {
                openWeekList({ selectedFilterOption: weekForm });

                const notPrevented = fireEvent.keyDown(screen.getByRole("combobox"), {
                    key: "ArrowLeft",
                    code: "ArrowLeft",
                });

                expect(notPrevented).toBe(true);
                expect(document.querySelector(".s-week-range-list")).toBeInTheDocument();
            });
        });

        it("moves focus between granularity tabs with ArrowLeft/ArrowRight without navigating back to the option list", () => {
            renderDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: absoluteForm,
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            // Tabs render in canonical coarse-to-fine order: year, quarter, month, week, day.
            const monthTab = document.querySelector<HTMLElement>(".s-granularity-month");
            expect(monthTab).toBeInTheDocument();
            monthTab!.focus();

            fireEvent.keyDown(monthTab!, { key: "ArrowRight", code: "ArrowRight" });
            expect(document.activeElement).toHaveClass("s-granularity-week");
            expect(document.querySelector(".s-absolute-filter-form-granularity-tabs")).toBeInTheDocument();

            fireEvent.keyDown(document.activeElement as HTMLElement, {
                key: "ArrowLeft",
                code: "ArrowLeft",
            });
            expect(document.activeElement).toHaveClass("s-granularity-month");
            expect(document.querySelector(".s-absolute-filter-form-granularity-tabs")).toBeInTheDocument();
        });

        it("moves focus to the first and last granularity tab with Home/End without navigating back to the option list", () => {
            renderDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: switchAbsoluteFormTab(absoluteForm, "GDC.time.month"),
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));

            // Month is selected, so it is the one focusable tab of the roving tabindex, and neither the first
            // tab (year) nor the last one (day).
            const monthTab = document.querySelector<HTMLElement>(".s-granularity-month");
            expect(monthTab).toHaveAttribute("tabindex", "0");
            monthTab!.focus();

            fireEvent.keyDown(monthTab!, { key: "End", code: "End" });
            expect(document.activeElement).toHaveClass("s-granularity-day");
            expect(document.querySelector(".s-absolute-filter-form-granularity-tabs")).toBeInTheDocument();

            monthTab!.focus();
            fireEvent.keyDown(monthTab!, { key: "Home", code: "Home" });
            expect(document.activeElement).toHaveClass("s-granularity-year");
            expect(document.querySelector(".s-absolute-filter-form-granularity-tabs")).toBeInTheDocument();
        });
    });

    describe("relative form", () => {
        const relativeForm: IUiRelativeDateFilterForm = {
            localIdentifier: "RELATIVE_FORM",
            type: "relativeForm",
            name: "",
            visible: true,
            granularity: "GDC.time.date",
        };

        it("does not let ArrowLeft/ArrowRight/Home/End in a DynamicSelect field reach the granularity-tabs handler", () => {
            renderDateFilterBody({
                filterOptions: { relativeForm },
                selectedFilterOption: relativeForm,
                availableGranularities: ["GDC.time.date", "GDC.time.month", "GDC.time.quarter"],
            });

            fireEvent.click(screen.getByRole("button", { name: /Relative period/i }));

            const fromInput = document.querySelector<HTMLInputElement>(".s-relative-range-input")!;
            expect(fromInput).toBeInTheDocument();
            fromInput.focus();

            for (const key of ["ArrowLeft", "ArrowRight", "Home", "End"]) {
                const notPrevented = fireEvent.keyDown(fromInput, { key, code: key });
                // dispatchEvent returns false only if some listener called preventDefault() - proves the
                // granularity-tabs handler (which would otherwise move focus away to a tab) never saw the event.
                expect(notPrevented).toBe(true);
            }

            // focus never left the input - the outer roving-tabindex handler did not steal it.
            expect(document.activeElement).toBe(fromInput);
        });

        // Mirrors the absolute form's own ArrowLeft/ArrowRight and Home/End cases above - both forms are
        // wired to the same keydown-handler-building hook, so the same behavior must hold for both.
        it("moves focus between granularity tabs with ArrowLeft/ArrowRight without navigating back to the option list", () => {
            renderDateFilterBody({
                filterOptions: { relativeForm },
                selectedFilterOption: relativeForm,
                availableGranularities: ["GDC.time.date", "GDC.time.month", "GDC.time.quarter"],
            });

            fireEvent.click(screen.getByRole("button", { name: /Relative period/i }));

            // Tabs render in canonical coarse-to-fine order: quarter, month, day.
            const monthTab = document.querySelector<HTMLElement>(".s-granularity-month");
            expect(monthTab).toBeInTheDocument();
            monthTab!.focus();

            fireEvent.keyDown(monthTab!, { key: "ArrowRight", code: "ArrowRight" });
            expect(document.activeElement).toHaveClass("s-granularity-day");
            expect(document.querySelector(".s-relative-filter-form-granularity-tabs")).toBeInTheDocument();

            fireEvent.keyDown(document.activeElement as HTMLElement, {
                key: "ArrowLeft",
                code: "ArrowLeft",
            });
            expect(document.activeElement).toHaveClass("s-granularity-month");
            expect(document.querySelector(".s-relative-filter-form-granularity-tabs")).toBeInTheDocument();
        });

        it("moves focus to the first and last granularity tab with Home/End without navigating back to the option list", () => {
            renderDateFilterBody({
                filterOptions: { relativeForm },
                selectedFilterOption: { ...relativeForm, granularity: "GDC.time.month" },
                availableGranularities: ["GDC.time.date", "GDC.time.month", "GDC.time.quarter"],
            });

            fireEvent.click(screen.getByRole("button", { name: /Relative period/i }));

            // Tabs render quarter, month, day. Month is selected, so it is neither the first nor the last tab.
            const monthTab = document.querySelector<HTMLElement>(".s-granularity-month");
            expect(monthTab).toHaveAttribute("tabindex", "0");
            monthTab!.focus();

            fireEvent.keyDown(monthTab!, { key: "End", code: "End" });
            expect(document.activeElement).toHaveClass("s-granularity-day");
            expect(document.querySelector(".s-relative-filter-form-granularity-tabs")).toBeInTheDocument();

            monthTab!.focus();
            fireEvent.keyDown(monthTab!, { key: "Home", code: "Home" });
            expect(document.activeElement).toHaveClass("s-granularity-quarter");
            expect(document.querySelector(".s-relative-filter-form-granularity-tabs")).toBeInTheDocument();
        });
    });

    describe("Escape in a period form", () => {
        const absoluteForm: IUiAbsoluteDateFilterForm = {
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
        };
        const relativeForm: IUiRelativeDateFilterForm = {
            localIdentifier: "RELATIVE_FORM",
            type: "relativeForm",
            name: "",
            visible: true,
            granularity: "GDC.time.date",
        };

        it("steps back from the static period form to the option list instead of closing the filter", () => {
            const closeDropdown = vi.fn();
            renderDateFilterBody({
                filterOptions: { absoluteForm },
                selectedFilterOption: absoluteForm,
                closeDropdown,
            });

            fireEvent.click(screen.getByRole("button", { name: /Static period/i }));
            const notPrevented = fireEvent.keyDown(screen.getByRole("dialog", { name: /Static period/i }), {
                key: "Escape",
                code: "Escape",
            });

            expect(notPrevented).toBe(false);
            expect(closeDropdown).not.toHaveBeenCalled();
            expect(screen.getByRole("button", { name: /Static period/i })).toBeInTheDocument();
        });

        it("steps back from a relative period granularity tab instead of closing the filter", () => {
            const closeDropdown = vi.fn();
            renderDateFilterBody({
                filterOptions: { relativeForm },
                selectedFilterOption: relativeForm,
                availableGranularities: ["GDC.time.date", "GDC.time.month"],
                closeDropdown,
            });

            fireEvent.click(screen.getByRole("button", { name: /Relative period/i }));
            const monthTab = screen.getByRole("tab", { name: /month/i });
            monthTab.focus();
            fireEvent.keyDown(monthTab, { key: "Escape", code: "Escape" });

            expect(closeDropdown).not.toHaveBeenCalled();
            expect(
                document.querySelector(".s-relative-filter-form-granularity-tabs"),
            ).not.toBeInTheDocument();
            expect(screen.getByRole("button", { name: /Relative period/i })).toBeInTheDocument();
        });

        it("leaves Escape in the option list to the dropdown, which closes the filter", () => {
            renderDateFilterBody({ filterOptions: { absoluteForm }, selectedFilterOption: absoluteForm });

            const notPrevented = fireEvent.keyDown(screen.getByRole("button", { name: /Static period/i }), {
                key: "Escape",
                code: "Escape",
            });

            expect(notPrevented).toBe(true);
        });
    });

    describe("named periods", () => {
        const namedPeriod = (name: string, period: IDateRangeParameterPeriod): IUiPeriodPreset => ({
            localIdentifier: `period_${name}`,
            type: "periodPreset",
            name,
            visible: true,
            parameter: idRef(name, "parameter"),
            period,
        });
        const thisMonth: IRelativeDateFilterPresetOfGranularity<"GDC.time.month"> = {
            localIdentifier: "THIS_MONTH",
            type: "relativePreset",
            name: "",
            visible: true,
            granularity: "GDC.time.month",
            from: 0,
            to: 0,
        };
        const last13Months = namedPeriod("Last 13 months", {
            granularity: "GDC.time.month",
            from: "2025-08",
            to: "2026-08",
        });
        const budgetPeriod = namedPeriod("Budget period", {
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-06",
        });
        const sprint = namedPeriod("Sprint", {
            granularity: "GDC.time.week",
            from: "2026-10",
            to: "2026-11",
        });
        const shift = namedPeriod("Shift", { granularity: "GDC.time.hour", from: "2026-03-01 09" });
        const filterOptions = {
            allTime,
            relativePreset: { "GDC.time.month": [thisMonth] },
            periodPreset: [last13Months, sprint, shift, budgetPeriod],
        };
        const optionTexts = (groupName: string) =>
            within(screen.getByRole("group", { name: groupName }))
                .getAllByRole("option")
                .map((option) => option.textContent);

        it("lists periods after the presets of their granularity, sorted by title", () => {
            renderDateFilterBody({ filterOptions });

            expect(optionTexts("MONTH")).toEqual(["This month", "Budget period", "Last 13 months"]);
        });

        it("lists a group that has only periods, weeks in the week group", () => {
            renderDateFilterBody({ filterOptions });

            expect(optionTexts("WEEK")).toEqual(["Sprint"]);
        });

        it("does not list periods shorter than a day", () => {
            renderDateFilterBody({ filterOptions });

            expect(screen.queryByText("Shift")).not.toBeInTheDocument();
        });

        const rangeTooltip = () => screen.queryByRole("tooltip", { hidden: true });
        const hoverRangeIcon = (option: HTMLElement) => {
            // mouseenter does not bubble, and the tooltip listens on the wrapper of its anchor
            const anchorWrapper = within(option).getByTestId("period-range-icon").parentElement;
            if (!anchorWrapper) {
                throw new Error("no anchor wrapper");
            }
            fireEvent.mouseEnter(anchorWrapper);
        };

        it("shows the range of a period on hover of its question mark", async () => {
            renderDateFilterBody({ filterOptions });
            const option = screen.getByRole("option", { name: "Last 13 months" });
            expect(rangeTooltip()).not.toBeInTheDocument();

            hoverRangeIcon(option);

            await waitFor(() => expect(rangeTooltip()).toHaveTextContent("August 2025 – August 2026"));
        });

        it("hides a range opened by hover once keyboard focus leaves the period", async () => {
            renderDateFilterBody({ filterOptions });
            const option = screen.getByRole("option", { name: "Last 13 months" });
            hoverRangeIcon(option);
            await waitFor(() => expect(rangeTooltip()).toBeInTheDocument());

            act(() => option.focus());
            act(() => option.blur());

            expect(rangeTooltip()).not.toBeInTheDocument();
        });

        it("shows the range of a period while it has keyboard focus", () => {
            renderDateFilterBody({ filterOptions });
            const option = screen.getByRole("option", { name: "Last 13 months" });

            act(() => option.focus());
            expect(rangeTooltip()).toHaveTextContent("August 2025 – August 2026");

            act(() => option.blur());
            expect(rangeTooltip()).not.toBeInTheDocument();
        });

        it("keeps the range of a period with keyboard focus shown when Enter selects it", () => {
            const onSelectedFilterOptionChange =
                vi.fn<IDateFilterBodyProps["onSelectedFilterOptionChange"]>();
            renderDateFilterBody({ filterOptions, onSelectedFilterOptionChange });
            const option = screen.getByRole("option", { name: "Last 13 months" });
            act(() => option.focus());

            // nothing prevents Enter, so the browser clicks the button
            expect(fireEvent.keyDown(option, { key: "Enter", code: "Enter" })).toBe(true);
            fireEvent.click(option);

            expect(onSelectedFilterOptionChange).toHaveBeenCalledWith(last13Months);
            expect(rangeTooltip()).toHaveTextContent("August 2025 – August 2026");
        });

        it("shows the range of a period after a tap on it, and hides it on a tap elsewhere", () => {
            const onSelectedFilterOptionChange =
                vi.fn<IDateFilterBodyProps["onSelectedFilterOptionChange"]>();
            renderDateFilterBody({ filterOptions, onSelectedFilterOptionChange });
            const option = screen.getByRole("option", { name: "Last 13 months" });

            fireEvent.pointerDown(option, { pointerType: "touch" });
            fireEvent.click(option);
            expect(onSelectedFilterOptionChange).toHaveBeenCalledWith(last13Months);
            expect(rangeTooltip()).toHaveTextContent("August 2025 – August 2026");

            fireEvent.click(document.body);
            expect(rangeTooltip()).not.toBeInTheDocument();
        });

        it("does not show the range of a period on a mouse click", () => {
            renderDateFilterBody({ filterOptions });
            const option = screen.getByRole("option", { name: "Last 13 months" });
            // a mouse click focuses the button without :focus-visible, which happy-dom does not tell apart
            const matches = option.matches.bind(option);
            vi.spyOn(option, "matches").mockImplementation(
                (selector) => selector !== ":focus-visible" && matches(selector),
            );

            fireEvent.pointerDown(option, { pointerType: "mouse" });
            act(() => option.focus());
            expect(rangeTooltip()).not.toBeInTheDocument();

            fireEvent.click(option);
            expect(rangeTooltip()).not.toBeInTheDocument();
        });

        it("keeps the name and the description of a period while its range is shown", () => {
            renderDateFilterBody({ filterOptions });
            const option = screen.getByRole("option", { name: "Last 13 months" });

            act(() => option.focus());

            expect(rangeTooltip()).toBeInTheDocument();
            expect(option).toHaveAccessibleName("Last 13 months");
            expect(option).toHaveAccessibleDescription("August 2025 – August 2026");
        });

        it("describes a period by its range for keyboard and screen reader users", () => {
            renderDateFilterBody({ filterOptions });

            expect(screen.getByRole("option", { name: "Last 13 months" })).toHaveAccessibleDescription(
                "August 2025 – August 2026",
            );
        });

        it("shows no question mark for a period without a range", () => {
            const unbounded = namedPeriod("Unbounded", { granularity: "GDC.time.year" });
            renderDateFilterBody({ filterOptions: { ...filterOptions, periodPreset: [unbounded] } });

            const option = screen.getByRole("option", { name: "Unbounded" });
            expect(within(option).queryByTestId("period-range-icon")).toBeNull();
            expect(option).not.toHaveAttribute("aria-describedby");
        });

        it("cuts a long period title short and shows the whole title on hover", async () => {
            const longTitle = new Array(6).fill("Week long name to show in the option filter").join(" ");
            const longPeriod = namedPeriod(longTitle, {
                granularity: "GDC.time.week",
                from: "2026-10",
                to: "2026-11",
            });
            // the layout a browser gives the row: narrower than its title
            vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
                x: 0,
                y: 0,
                top: 0,
                left: 0,
                right: 200,
                bottom: 20,
                width: 200,
                height: 20,
                toJSON: () => ({}),
            });
            vi.spyOn(Element.prototype, "scrollWidth", "get").mockReturnValue(2000);
            renderDateFilterBody({ filterOptions: { ...filterOptions, periodPreset: [longPeriod] } });

            const option = screen.getByRole("option", { name: longTitle });
            const shownTitle = within(option).getByText(/…/);
            expect(shownTitle.textContent?.length).toBeLessThan(longTitle.length);
            expect(option.querySelector(".gd-list-item-tooltip")).not.toBeNull();

            fireEvent.mouseEnter(shownTitle);

            // the screen reader copy of the title, and the bubble
            await waitFor(() => expect(screen.getAllByText(longTitle)).toHaveLength(2));
        });

        it("selects the period on click", () => {
            const onSelectedFilterOptionChange =
                vi.fn<IDateFilterBodyProps["onSelectedFilterOptionChange"]>();
            renderDateFilterBody({ filterOptions, onSelectedFilterOptionChange });

            fireEvent.click(screen.getByRole("option", { name: "Last 13 months" }));

            expect(onSelectedFilterOptionChange).toHaveBeenCalledWith(last13Months);
        });

        // the option a stored period gets when its parameter is not offered, e.g. it was deleted
        const deletedPeriod = matchDateFilterToDateFilterOption(
            newDashboardParameterizedDateFilter(idRef("deleted_period", "parameter")),
            filterOptions,
        ).dateFilterOption;

        it("sorts periods by the rules of the locale of the application", () => {
            const zebra = namedPeriod("Zebra", { granularity: "GDC.time.month", from: "2026-01" });
            const arla = namedPeriod("Ärla", { granularity: "GDC.time.month", from: "2026-02" });
            render(
                <IntlProvider locale="fi-FI" messages={{}} onError={() => {}}>
                    <RelativePresetFilterItems
                        dateFormat={DEFAULT_DATE_FORMAT}
                        filterOption={{}}
                        periodPreset={[arla, zebra]}
                        selectedFilterOption={allTime}
                        onSelectedFilterOptionChange={vi.fn<
                            IDateFilterBodyProps["onSelectedFilterOptionChange"]
                        >()}
                    />
                </IntlProvider>,
            );

            // Finnish sorts Ä after Z, English next to A
            expect(screen.getAllByRole("option").map((option) => option.textContent)).toEqual([
                "Zebra",
                "Ärla",
            ]);
        });

        it.each([
            ["enables", "an offered period", last13Months, "false"],
            ["disables", "a period that is not offered", deletedPeriod, "true"],
        ])("%s Apply for %s", (_action, _desc, selectedFilterOption, disabled) => {
            renderDateFilterBody({
                filterOptions,
                selectedFilterOption,
                errors: validateFilterOption(selectedFilterOption),
            });

            expect(document.querySelector(".s-date-filter-apply")).toHaveAttribute("aria-disabled", disabled);
        });

        it.each([
            ["enables", "an offered period", last13Months, false],
            ["disables", "a period that is not offered", deletedPeriod, true],
        ])("%s the empty values checkbox for %s", (_action, _desc, selectedFilterOption, disabled) => {
            renderDateFilterBody({ filterOptions, selectedFilterOption, enableEmptyDateValues: true });

            const checkbox = screen.getByTestId("date-filter-empty-values-handling-checkbox");
            expect(checkbox).toHaveProperty("disabled", disabled);
        });

        it("marks the selected period", () => {
            renderDateFilterBody({ filterOptions, selectedFilterOption: sprint });

            expect(screen.getByRole("option", { name: "Sprint" })).toHaveAttribute("aria-selected", "true");
        });
    });

    describe("calculateHeight", () => {
        const resizeWindow = (x: number, y: number) => {
            window.innerWidth = x;
            window.innerHeight = y;
        };

        const getBodyWrapper = () => {
            return document.querySelector(".gd-extended-date-filter-body-wrapper");
        };

        const getBodyScroller = () => {
            const bodyScrollerClass =
                window.innerHeight <= 640
                    ? ".gd-extended-date-filter-body-scrollable-small-screen"
                    : ".gd-extended-date-filter-body-scrollable";
            return document.querySelector(bodyScrollerClass);
        };

        it("should not resize body wrapper and scroller", () => {
            renderDateFilterBody({ isEditMode: false });
            expect(getBodyWrapper()).not.toHaveAttribute("style");
            expect(getBodyScroller()).not.toHaveAttribute("style");
        });

        it("should resize body wrapper and scroller in horizontal mobile layout", () => {
            resizeWindow(896, 414);
            renderDateFilterBody({ isEditMode: false });
            expect(getBodyWrapper()).toHaveStyle("display: block; height: 323px");
            expect(getBodyScroller()).toHaveStyle("min-height: 323px");
        });

        it("should resize body wrapper and scroller in horizontal mobile layout when exclude is hidden", () => {
            resizeWindow(896, 414);
            renderDateFilterBody({ isEditMode: false, hideDisabledExclude: true });
            expect(getBodyWrapper()).toHaveStyle("display: block; height: 353px");
            expect(getBodyScroller()).toHaveStyle("min-height: 353px");
        });
    });
});
