// (C) 2026 GoodData Corporation

import { fireEvent, render, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type DashboardDateFilterOfAnyType,
    type DateFilterGranularity,
    type IRelativeDateFilterPresetOfGranularity,
    type WeekStart,
    newDashboardParameterizedDateFilter,
    newRelativeDashboardDateFilter,
} from "@gooddata/sdk-model";

import { DateFilter, type IDateFilterProps } from "./DateFilter.js";
import {
    clickAbsoluteFormFilter,
    clickApplyButton,
    clickCancelButton,
    clickDateFilterButton,
    clickExcludeCurrentPeriodCheckBox,
    clickRelativeFormFilter,
    clickStaticFilter,
    createDateFilter,
    defaultDateFilterOptions,
    defaultProps,
    getDateFilterButtonText,
    isDateFilterBodyVisible,
    isRelativeFormVisible,
    openAbsoluteFormFilter,
    openRelativeFormFilter,
} from "./extendedDateFilters.test.helpers.js";
import {
    type DateFilterOption,
    type IDateFilterOptionsByType,
    type IUiAbsoluteDateFilterForm,
    type IUiAbsoluteGranularityDateFilterForm,
} from "./interfaces/index.js";
import { matchDateFilterToDateFilterOption } from "./utils/DateFilterOptionMapping.js";

describe("DateFilter", () => {
    const weekFilter: IUiAbsoluteDateFilterForm = {
        type: "absoluteForm",
        localIdentifier: "ABSOLUTE_FORM",
        granularity: "GDC.time.week_us",
        from: "2026-04-05",
        to: "2026-04-11",
        name: "",
        visible: true,
    };

    it.each<WeekStart>(["Sunday", "Monday"])(
        "names an absolute week filter by its days on the button under a %s week start",
        (weekStart) => {
            createDateFilter({
                filterOptions: { absoluteForm: weekFilter },
                selectedFilterOption: weekFilter,
                isAbsoluteDateFilterGranularityEnabled: true,
                weekStart,
            });

            expect(getDateFilterButtonText()).toBe("04/05/2026 – 04/11/2026");
        },
    );

    describe("stored whole weeks while the week tab is hidden", () => {
        const absoluteForm = (
            availableGranularities: DateFilterGranularity[],
        ): IUiAbsoluteDateFilterForm => ({
            type: "absoluteForm",
            localIdentifier: "ABSOLUTE_FORM",
            name: "",
            visible: true,
            availableGranularities,
        });
        const storedWeeks: IUiAbsoluteGranularityDateFilterForm = {
            type: "absoluteGranularityForm",
            localIdentifier: "ABSOLUTE_FORM",
            name: "",
            visible: true,
            granularity: "GDC.time.week",
            from: "2026-48",
            to: "2026-48",
        };
        const withoutWeeks = absoluteForm(["GDC.time.date", "GDC.time.month"]);

        it("names them by their days on the button", () => {
            createDateFilter({
                filterOptions: { absoluteForm: withoutWeeks },
                selectedFilterOption: storedWeeks,
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            expect(getDateFilterButtonText()).toBe("11/22/2026 – 11/28/2026");
        });

        it("opens them on the day tab and applies them as days", () => {
            const onApply = vi.fn<(option: DateFilterOption, excludeCurrentPeriod: boolean) => void>();
            createDateFilter({
                filterOptions: { absoluteForm: withoutWeeks },
                selectedFilterOption: storedWeeks,
                isAbsoluteDateFilterGranularityEnabled: true,
                onApply,
            });
            openAbsoluteFormFilter();

            expect(document.querySelector(".s-absolute-filter-form-granularity-tabs")).not.toHaveTextContent(
                "Weeks",
            );
            clickApplyButton();
            expect(onApply).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: "absoluteForm",
                    granularity: "GDC.time.date",
                    from: "2026-11-22",
                    to: "2026-11-28",
                }),
                false,
            );
        });
    });

    it.each([
        ["the default filter title", undefined, "Date range"],
        ["the custom filter name", "Created at", "Created at"],
        ["the default filter title when the custom name is empty", "", "Date range"],
        ["the default filter title when the custom name is blank", "   ", "Date range"],
    ])("names the opened filter dialog by %s", (_case, customFilterName, expectedName) => {
        createDateFilter({ customFilterName });
        clickDateFilterButton();

        const dialog = document.querySelector(".s-extended-date-filters-body");
        expect(dialog).toHaveAttribute("role", "dialog");
        expect(dialog).toHaveAttribute("aria-label", expectedName);
    });

    it("steps back from a period form on Escape, and closes the filter on a second Escape", () => {
        createDateFilter();
        openRelativeFormFilter();
        const fromInput = document.querySelector(".s-relative-range-picker-from input");
        if (!(fromInput instanceof HTMLElement)) {
            throw new Error("the relative period form did not open");
        }

        fireEvent.keyDown(fromInput, { key: "Escape", code: "Escape" });

        expect(isRelativeFormVisible()).toBe(false);
        expect(isDateFilterBodyVisible()).toBe(true);

        const relativeFormButton = document.querySelector("button.s-relative-form-button");
        if (!(relativeFormButton instanceof HTMLElement)) {
            throw new Error("the option list did not come back");
        }
        fireEvent.keyDown(relativeFormButton, { key: "Escape", code: "Escape" });

        expect(isDateFilterBodyVisible()).toBe(false);
    });

    it.each([
        ["static", clickAbsoluteFormFilter, "button.s-absolute-form-button"],
        ["relative", clickRelativeFormFilter, "button.s-relative-form-button"],
    ])(
        "steps back from the %s period form on Cancel and restores the selection it was entered with",
        async (_form, openForm, openerSelector) => {
            const onApply = vi.fn<(option: DateFilterOption, excludeCurrentPeriod: boolean) => void>();
            const onCancel = vi.fn<() => void>();
            createDateFilter({ onApply, onCancel });
            clickDateFilterButton();
            clickStaticFilter("last-7-days");
            clickExcludeCurrentPeriodCheckBox();
            openForm();
            expect(document.querySelector(openerSelector)).toBeNull();

            clickCancelButton();

            expect(isDateFilterBodyVisible()).toBe(true);
            expect(onCancel).not.toHaveBeenCalled();
            await waitFor(() => expect(document.activeElement).toBe(document.querySelector(openerSelector)));

            clickApplyButton();
            expect(onApply).toHaveBeenCalledWith(
                expect.objectContaining({ localIdentifier: "LAST_7_DAYS" }),
                true,
            );
        },
    );

    it("drops Include empty values ticked in a period form on Cancel", () => {
        const onApply = vi.fn<(option: DateFilterOption, excludeCurrentPeriod: boolean) => void>();
        createDateFilter({ onApply, enableEmptyDateValues: true });
        clickDateFilterButton();
        clickStaticFilter("last-7-days");
        clickAbsoluteFormFilter();
        const includeEmptyValues = document.querySelector(
            ".gd-date-filter-empty-values-handling-toggle input",
        );
        if (!(includeEmptyValues instanceof HTMLElement)) {
            throw new Error("the static period form has no Include empty values checkbox");
        }
        fireEvent.click(includeEmptyValues);

        clickCancelButton();
        clickApplyButton();

        expect(onApply).toHaveBeenCalledWith(
            expect.objectContaining({ localIdentifier: "LAST_7_DAYS" }),
            false,
        );
        expect(onApply.mock.lastCall?.[0]).not.toHaveProperty("emptyValueHandling", "include");
    });

    it("discards all changes and closes the filter on Cancel in the option list", () => {
        const onApply = vi.fn<(option: DateFilterOption, excludeCurrentPeriod: boolean) => void>();
        const onCancel = vi.fn<() => void>();
        createDateFilter({ onApply, onCancel });
        clickDateFilterButton();
        clickStaticFilter("last-7-days");

        clickCancelButton();

        expect(isDateFilterBodyVisible()).toBe(false);
        expect(onCancel).toHaveBeenCalledTimes(1);
        expect(onApply).not.toHaveBeenCalled();
    });

    it("closes the filter on Close in a period form when changes apply without Apply", () => {
        createDateFilter({ withoutApply: true });
        openRelativeFormFilter();

        const closeButton = document.querySelector(".s-date-filter-close");
        if (!(closeButton instanceof HTMLElement)) {
            throw new Error("the Close button is missing");
        }
        fireEvent.click(closeButton);

        expect(isDateFilterBodyVisible()).toBe(false);
    });

    describe("button when changes apply without Apply", () => {
        const last30Days: IRelativeDateFilterPresetOfGranularity<"GDC.time.date"> = {
            localIdentifier: "LAST_30_DAYS",
            type: "relativePreset",
            granularity: "GDC.time.date",
            from: -29,
            to: 0,
            name: "",
            visible: true,
        };
        // a date filter config that hides the relative form and "Last 7 days"
        const filterOptions: IDateFilterOptionsByType = {
            allTime: defaultDateFilterOptions.allTime,
            relativeForm: {
                localIdentifier: "RELATIVE_FORM",
                type: "relativeForm",
                granularity: "GDC.time.date",
                name: "",
                visible: false,
            },
            relativePreset: {
                "GDC.time.date": [
                    {
                        localIdentifier: "LAST_7_DAYS",
                        type: "relativePreset",
                        granularity: "GDC.time.date",
                        from: -6,
                        to: 0,
                        name: "",
                        visible: false,
                    },
                    last30Days,
                ],
            },
        };

        const renderStoredFilter = (
            storedFilter: DashboardDateFilterOfAnyType,
            options = filterOptions,
            props: Partial<IDateFilterProps> = {},
        ) => {
            const { dateFilterOption, excludeCurrentPeriod } = matchDateFilterToDateFilterOption(
                storedFilter,
                options,
            );
            createDateFilter({
                filterOptions: options,
                selectedFilterOption: dateFilterOption,
                excludeCurrentPeriod,
                workingSelectedFilterOption: dateFilterOption,
                workingExcludeCurrentPeriod: excludeCurrentPeriod,
                withoutApply: true,
                ...props,
            });
        };

        it.each([
            [
                "a period the filter does not offer",
                newDashboardParameterizedDateFilter("period_id"),
                "period_id",
            ],
            [
                "a relative range the filter does not offer",
                newRelativeDashboardDateFilter("GDC.time.date", -9, 0),
                "Last 10 days",
            ],
            [
                "a hidden preset without the current day",
                newRelativeDashboardDateFilter("GDC.time.date", -7, -1),
                "From 7 to 1 day ago",
            ],
        ])("names %s", (_case, storedFilter, expectedText) => {
            renderStoredFilter(storedFilter);

            expect(getDateFilterButtonText()).toBe(expectedText);
        });

        it("keeps naming a hidden option while the relative form is incomplete", () => {
            renderStoredFilter(newDashboardParameterizedDateFilter("period_id"), defaultDateFilterOptions);
            openRelativeFormFilter();

            expect(getDateFilterButtonText()).toBe("period_id");
        });

        it("names a hidden option when the working selection changes back to it", () => {
            const { dateFilterOption: period } = matchDateFilterToDateFilterOption(
                newDashboardParameterizedDateFilter("period_id"),
                filterOptions,
            );
            const props: IDateFilterProps = {
                ...defaultProps,
                filterOptions,
                selectedFilterOption: period,
                workingSelectedFilterOption: period,
                withoutApply: true,
            };
            const { rerender } = render(<DateFilter {...props} />);
            rerender(<DateFilter {...props} workingSelectedFilterOption={last30Days} />);
            expect(getDateFilterButtonText()).toBe("Last 30 days");

            rerender(<DateFilter {...props} />);

            expect(getDateFilterButtonText()).toBe("period_id");
        });

        it("does not carry the exclusion of a hidden preset over to the picked option", async () => {
            const onSelect = vi.fn<NonNullable<IDateFilterProps["onSelect"]>>();
            renderStoredFilter(newRelativeDashboardDateFilter("GDC.time.date", -7, -1), filterOptions, {
                onSelect,
            });
            clickDateFilterButton();
            clickStaticFilter("last-30-days");

            await waitFor(() =>
                expect(onSelect).toHaveBeenCalledWith(
                    expect.objectContaining({ localIdentifier: "LAST_30_DAYS" }),
                    false,
                ),
            );
        });

        it("keeps the last valid option while the relative form is incomplete", () => {
            createDateFilter({ withoutApply: true });
            openRelativeFormFilter();

            expect(getDateFilterButtonText()).toBe("All time");
        });
    });
});
