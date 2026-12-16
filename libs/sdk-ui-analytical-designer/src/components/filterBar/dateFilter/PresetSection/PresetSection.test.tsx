// (C) 2022-2026 GoodData Corporation

import { useState } from "react";

import { fireEvent, render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IDateRangeParameterPeriod, idRef } from "@gooddata/sdk-model";
import {
    type DateFilterOption,
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiPeriodPreset,
    type IUiRelativeDateFilterForm,
} from "@gooddata/sdk-ui-filters";

import { type Granularity } from "../../../../models/granularity.js";
import {
    dateDataset1,
    dateDataset3,
    dateDatasetRefsWithGranularities,
} from "../../../../tests/DateDatasetWithGranularities.test.helpers.js";
import { withIntl } from "../../../../utils/with_intl.js";
import { buildPeriodDateFilterOption } from "../dateFilterOptionFactory.js";
import {
    ALL_TIME_FILTER_OPTION,
    RELATIVE_PERIOD_FILTER_OPTION,
    STATIC_PERIOD_FILTER_OPTION,
} from "../defaultFilterOptions.js";
import { RELATIVE_DATE_FILTER_PRESETS } from "../presets.js";

import { type IPresetsSectionProps, PresetsSection } from "./PresetsSection.js";

const defaultProps: IPresetsSectionProps = {
    dateDataset: dateDataset3,
    dateDatasetRefsWithGranularities: dateDatasetRefsWithGranularities,
    relativeDateFilterPresets: RELATIVE_DATE_FILTER_PRESETS,
    periodPresets: [],
    dateFormat: "MM/dd/yyyy",
    filter: {
        filterOption: ALL_TIME_FILTER_OPTION,
        excludeCurrentPeriod: false,
    },
    onChange: vi.fn(),
    isTimeForAbsoluteRangeEnabled: false,
    submitForm: vi.fn(),
    activeCalendars: undefined,
};

const renderPresetSection = (customProps: Partial<IPresetsSectionProps> = {}) => {
    const LocalizedPresetsSection = withIntl(PresetsSection);
    return render(<LocalizedPresetsSection {...defaultProps} {...customProps} />);
};

const buildSelectedFilter = (filterOption: DateFilterOption, excludeCurrentPeriod = false) => ({
    filterOption,
    excludeCurrentPeriod,
});

const changeEvent = (value: string) => ({
    target: {
        value,
    },
});

const getStringToday = () => {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const date = String(now.getDate()).padStart(2, "0");
    const year = now.getFullYear();
    return `${month}/${date}/${year}`;
};

describe("PresetSection", () => {
    describe("Subsections visibility", () => {
        it("should not render any subsection when All time is selected", () => {
            const { queryByText, queryByDisplayValue } = renderPresetSection();
            expect(queryByText("Months")).not.toBeInTheDocument(); // relative period tab
            expect(queryByDisplayValue(getStringToday())).not.toBeInTheDocument();
        });

        it("should render static date range section when Static period option is selected", () => {
            const { queryByText, queryByDisplayValue } = renderPresetSection({
                filter: buildSelectedFilter(STATIC_PERIOD_FILTER_OPTION),
            });
            expect(queryByText("Months")).not.toBeInTheDocument(); // relative period tab
            expect(queryByDisplayValue(getStringToday())).toBeInTheDocument();
        });

        it("should render relative date range section when Relative period option is selected", () => {
            const { queryByText, queryByDisplayValue } = renderPresetSection({
                filter: buildSelectedFilter(RELATIVE_PERIOD_FILTER_OPTION),
            });
            expect(queryByText("Months")).toBeInTheDocument(); // relative period tab
            expect(queryByDisplayValue(getStringToday())).not.toBeInTheDocument();
        });

        it("should render exclude current period section when supported preset is selected", () => {
            const { queryByLabelText } = renderPresetSection({
                filter: buildSelectedFilter(RELATIVE_DATE_FILTER_PRESETS["GDC.time.quarter"][0]),
            });
            expect(queryByLabelText("Exclude this quarter")).not.toBeInTheDocument();
        });

        it("should not render exclude current period section when unsupported preset is selected", () => {
            const { queryByLabelText } = renderPresetSection({
                filter: buildSelectedFilter(
                    RELATIVE_DATE_FILTER_PRESETS["GDC.time.quarter"].find(
                        (p) => p.localIdentifier === "LAST_4_QUARTERS",
                    ),
                ),
            });
            expect(queryByLabelText("Exclude this quarter")).toBeInTheDocument();
        });
    });

    describe("All time option", () => {
        it("is offered by default", () => {
            const { getByLabelText, queryByText } = renderPresetSection({
                filter: buildSelectedFilter(STATIC_PERIOD_FILTER_OPTION),
            });
            fireEvent.click(getByLabelText("Period"));

            expect(queryByText("All time")).toBeInTheDocument();
        });
    });

    describe("Invalid presets selection handling", () => {
        it.each([
            ["All time", ALL_TIME_FILTER_OPTION],
            ["Absolute form", STATIC_PERIOD_FILTER_OPTION],
            ["supported relative preset", RELATIVE_DATE_FILTER_PRESETS["GDC.time.month"][0]],
            [
                "supported relative period granularity ",
                {
                    ...RELATIVE_PERIOD_FILTER_OPTION,
                    granularity: "GDC.time.month",
                } as IUiRelativeDateFilterForm,
            ],
        ])(
            "should not call onChange to reset currently selected option when %s is selected",
            (_selectedOption: string, dateFilter: DateFilterOption) => {
                const onChange = vi.fn();
                renderPresetSection({
                    filter: buildSelectedFilter(dateFilter),
                    onChange,
                });
                expect(onChange).not.toBeCalled();
            },
        );

        it("should call onChange with All time preset when unsupported relative preset is selected", () => {
            const onChange = vi.fn();
            renderPresetSection({
                // year presets are not in Date3 mock dataset
                filter: buildSelectedFilter(RELATIVE_DATE_FILTER_PRESETS["GDC.time.year"][0]),
                onChange,
            });

            expect(onChange).toBeCalledWith(
                expect.objectContaining({
                    filterOption: expect.objectContaining({
                        type: "allTime",
                    }),
                }),
            );
        });

        it("should call onChange with default relative form granularity and reset from/to range when one with unsupported granularity is selected", () => {
            const onChange = vi.fn();
            renderPresetSection({
                // year presets are not in Date3 mock dataset
                filter: buildSelectedFilter({
                    localIdentifier: "RELATIVE_FORM",
                    type: "relativeForm",
                    granularity: "GDC.time.year",
                    from: 1,
                    to: -1,
                    name: "",
                    visible: true,
                }),
                onChange,
            });

            expect(onChange).toBeCalledWith(
                expect.objectContaining({
                    filterOption: expect.objectContaining({
                        type: "relativeForm",
                        granularity: "GDC.time.month",
                        from: undefined,
                        to: undefined,
                    }),
                }),
            );
        });
    });

    describe("Valid presets selection handling", () => {
        it("should call onChange when new type of preset is selected", () => {
            const onChange = vi.fn();
            const { getByText } = renderPresetSection({ onChange });

            fireEvent.click(getByText("All time"));
            fireEvent.click(getByText("Static period"));

            expect(onChange).toBeCalledWith(
                expect.objectContaining({
                    filterOption: expect.objectContaining({
                        type: "absoluteForm",
                    }),
                }),
            );
        });

        it("should not call onChange when the same type of preset is selected", () => {
            const onChange = vi.fn();
            const { getByText } = renderPresetSection({
                filter: buildSelectedFilter(STATIC_PERIOD_FILTER_OPTION),
                onChange,
            });

            fireEvent.click(getByText("Static period"));
            fireEvent.click(
                getByText((content, element) => {
                    // testing library hack: select option from dropdown, not dropdown "button" with the same text
                    const isPresetOption = element.className.includes("s-preset-absolute-form");
                    return isPresetOption && content.startsWith("Static period");
                }),
            );

            expect(onChange).not.toBeCalled();
        });

        it("should call onChange when selected static period filter is modified", () => {
            const onChange = vi.fn();
            const { getByLabelText, getByText } = renderPresetSection({
                filter: buildSelectedFilter({
                    ...STATIC_PERIOD_FILTER_OPTION,
                    from: "2021-04-22",
                    to: "2021-04-26",
                }),
                onChange,
            });

            fireEvent.click(getByLabelText("Start date"));
            fireEvent.click(getByText("24"));

            expect(onChange).toBeCalledWith(
                expect.objectContaining({
                    filterOption: expect.objectContaining({
                        type: "absoluteForm",
                        from: "2021-04-24",
                        to: "2021-04-26",
                    }),
                }),
            );
        });

        it("should call onChange when selected relative period filter is modified", () => {
            const onChange = vi.fn();
            const { getByText, getAllByPlaceholderText } = renderPresetSection({
                filter: buildSelectedFilter(RELATIVE_PERIOD_FILTER_OPTION),
                onChange,
            });

            fireEvent.change(getAllByPlaceholderText("Type or select")[0], changeEvent("2"));
            fireEvent.click(getByText("2 months ago"));

            expect(onChange).toBeCalledWith(
                expect.objectContaining({
                    filterOption: expect.objectContaining({
                        type: "relativeForm",
                        from: -2,
                        to: undefined,
                    }),
                }),
            );
        });
    });

    describe("picking a period form again after the other one", () => {
        // Days, so the classic date range picker shows and not the period picker, which Node cannot load.
        const storedDays: DateFilterOption = {
            ...STATIC_PERIOD_FILTER_OPTION,
            from: "2011-01-10",
            to: "2011-02-20",
        } as DateFilterOption;
        const storedMonthsAgo: IUiRelativeDateFilterForm = {
            ...RELATIVE_PERIOD_FILTER_OPTION,
            granularity: "GDC.time.month",
            from: -5,
            to: -2,
        } as IUiRelativeDateFilterForm;

        // Holds the selection the way the date filter does, so every change comes back as the `filter` prop.
        const renderStatefulPresetSection = (filterOption: DateFilterOption) => {
            const onChange = vi.fn();
            function StatefulPresetsSection() {
                const [filter, setFilter] = useState(buildSelectedFilter(filterOption));
                return (
                    <PresetsSection
                        {...defaultProps}
                        dateDataset={dateDataset1}
                        filter={filter}
                        onChange={(newFilter) => {
                            onChange(newFilter);
                            setFilter(newFilter);
                        }}
                    />
                );
            }
            const LocalizedPresetsSection = withIntl(StatefulPresetsSection);
            render(<LocalizedPresetsSection />);
            return onChange;
        };
        const pick = (localIdentifierClass: string) => {
            fireEvent.click(document.querySelector(".s-date-preset-button")!);
            fireEvent.click(document.querySelector(`.s-preset-${localIdentifierClass}`)!);
        };

        it("shows the static period the filter was opened with", () => {
            const onChange = renderStatefulPresetSection(storedDays);

            pick("relative-form");
            pick("absolute-form");

            expect(onChange).toHaveBeenLastCalledWith(buildSelectedFilter(storedDays));
        });

        it("shows the relative period the filter was opened with", () => {
            const onChange = renderStatefulPresetSection(storedMonthsAgo);

            pick("absolute-form");
            pick("relative-form");

            expect(onChange).toHaveBeenLastCalledWith(buildSelectedFilter(storedMonthsAgo));
        });
    });

    describe("onEdit", () => {
        it("is called when the user picks another period", () => {
            const onEdit = vi.fn();
            const { getByText } = renderPresetSection({ onEdit });

            fireEvent.click(getByText("All time"));
            fireEvent.click(getByText("Static period"));

            expect(onEdit).toHaveBeenCalledTimes(1);
        });

        it("is not called when an unsupported period resets itself", () => {
            const onChange = vi.fn();
            const onEdit = vi.fn();
            renderPresetSection({
                // year presets are not in Date3 mock dataset
                filter: buildSelectedFilter(RELATIVE_DATE_FILTER_PRESETS["GDC.time.year"][0]),
                onChange,
                onEdit,
            });

            expect(onChange).toHaveBeenCalled();
            expect(onEdit).not.toHaveBeenCalled();
        });
    });

    describe("Named periods", () => {
        const namedPeriod = (
            id: string,
            name: string,
            period?: IDateRangeParameterPeriod,
        ): IUiPeriodPreset => ({
            type: "periodPreset",
            localIdentifier: `period_${id}`,
            name,
            visible: true,
            parameter: idRef(id, "parameter"),
            period,
        });
        const lastQuarter = namedPeriod("lastQuarter", "Most recent quarter", {
            granularity: "GDC.time.quarter",
            from: "2026-3",
        });
        const sprint = namedPeriod("sprint", "Sprint", {
            granularity: "GDC.time.week",
            from: "2026-10",
            to: "2026-11",
        });
        const fiscalYear = namedPeriod("fiscalYear", "Budget year", {
            granularity: "GDC.time.year",
            from: "2026",
        });
        const shift = namedPeriod("shift", "Shift", { granularity: "GDC.time.hour", from: "2026-03-01 09" });
        // the catalog does not have the period's definition
        const undefinedPeriod = namedPeriod("undefinedPeriod", "No definition");
        const periodPresets = [lastQuarter, sprint, fiscalYear, shift, undefinedPeriod];

        // the row whose title is the name: the title may sit deeper in the row, inside the shortened text
        const option = (name: string) =>
            within(document.querySelector<HTMLElement>(".s-date-presets-list"))
                .queryByText(name)
                ?.closest<HTMLElement>("[role='option']") ?? null;
        const openPeriodSelect = () => fireEvent.click(document.querySelector(".s-date-preset-button"));
        const selectedPeriod = (preset: IUiPeriodPreset) =>
            buildPeriodDateFilterOption(
                { type: "parameterized", parameterRef: preset.parameter },
                preset.name,
                preset.period,
            );

        it("lists the periods of the granularities the date dataset has", () => {
            // Date3 has no year
            renderPresetSection({ periodPresets, dateDataset: dateDataset3 });
            openPeriodSelect();

            expect(option("Most recent quarter")).toBeInTheDocument();
            expect(option("Sprint")).toBeInTheDocument();
            expect(option("Budget year")).not.toBeInTheDocument();
            // shorter than a day, and without a definition
            expect(option("Shift")).not.toBeInTheDocument();
            expect(option("No definition")).not.toBeInTheDocument();
        });

        it("lists a period whose granularity the date dataset has", () => {
            renderPresetSection({ periodPresets, dateDataset: dateDataset1 });
            openPeriodSelect();

            expect(option("Budget year")).toBeInTheDocument();
        });

        it("lists no period when there are none, as with the setting off", () => {
            renderPresetSection({ periodPresets: [] });
            openPeriodSelect();

            expect(document.querySelector("[class*='s-period-preset-']")).toBeNull();
        });

        it.each([
            ["quarter", lastQuarter, "GDC.time.quarter"],
            ["week, named by the week attribute it filters", sprint, "GDC.time.week_us"],
        ])("picks a period of %s", (_case, preset, granularity) => {
            const onChange = vi.fn();
            renderPresetSection({ periodPresets, onChange });
            openPeriodSelect();
            fireEvent.click(option(preset.name));

            expect(onChange).toHaveBeenCalledWith({
                filterOption: ALL_TIME_FILTER_OPTION,
                excludeCurrentPeriod: false,
                period: {
                    config: { type: "parameterized", parameterRef: preset.parameter, granularity },
                    title: preset.name,
                    range: preset.period,
                },
            });
        });

        it("replaces a selected period with another one", () => {
            const onChange = vi.fn();
            renderPresetSection({ periodPresets, filter: selectedPeriod(lastQuarter), onChange });
            openPeriodSelect();
            fireEvent.click(option("Sprint"));

            expect(onChange).toHaveBeenCalledWith(
                expect.objectContaining({
                    period: expect.objectContaining({ title: "Sprint" }),
                }),
            );
        });

        it("shows the selected period on the button and marks it in the list", () => {
            renderPresetSection({ periodPresets, filter: selectedPeriod(lastQuarter) });

            expect(document.querySelector(".s-date-preset-button").textContent).toBe("Most recent quarter");
            openPeriodSelect();
            expect(option("Most recent quarter")).toHaveAttribute("aria-selected", "true");
            expect(option("All time")).toHaveAttribute("aria-selected", "false");
        });

        it("does not change anything when the selected period is picked again", () => {
            const onChange = vi.fn();
            renderPresetSection({ periodPresets, filter: selectedPeriod(lastQuarter), onChange });
            openPeriodSelect();
            fireEvent.click(option("Most recent quarter"));

            expect(onChange).not.toHaveBeenCalled();
        });

        it("opens on the standard calendar tab, where the selected period is listed, when fiscal is the default", () => {
            const fiscalDateDataset = { identifier: "FISCAL", ref: idRef("FISCAL"), title: "Fiscal date" };
            const granularity = (dateType: Granularity) => ({
                ref: idRef(`FISCAL.${dateType}`, "attribute"),
                dfRef: idRef(`FISCAL.${dateType}`, "displayForm"),
                cacheIdentifier: `FISCAL.${dateType}`,
                dateType,
                label: dateType,
            });
            renderPresetSection({
                periodPresets,
                filter: selectedPeriod(lastQuarter),
                dateDataset: fiscalDateDataset,
                dateDatasetRefsWithGranularities: [
                    {
                        ref: idRef("FISCAL", "dataSet"),
                        attributes: [granularity("GDC.time.quarter"), granularity("GDC.time.fiscal_quarter")],
                    },
                ],
                activeCalendars: { default: "FISCAL", standard: true, fiscal: true },
            });
            openPeriodSelect();

            expect(option("Most recent quarter")).toHaveAttribute("aria-selected", "true");
        });

        it("marks nothing when the selected period is not listed", () => {
            // the period was deleted or the setting is off: the button shows its id
            renderPresetSection({
                periodPresets: [],
                filter: buildPeriodDateFilterOption(
                    { type: "parameterized", parameterRef: idRef("deleted", "parameter") },
                    "deleted",
                    undefined,
                ),
            });

            expect(document.querySelector(".s-date-preset-button").textContent).toBe("deleted");
            openPeriodSelect();
            expect(document.querySelector(".s-date-presets-list .is-selected")).toBeNull();
        });
    });

    describe("Exclude current period", () => {
        it("should send preset as is with current period not excluded when checkbox is not clicked", () => {
            const onChange = vi.fn();
            const { getByText } = renderPresetSection({ onChange });

            fireEvent.click(getByText("All time"));
            fireEvent.click(getByText("Last 4 quarters"));

            expect(onChange).toBeCalledWith({
                filterOption: expect.objectContaining({
                    type: "relativePreset",
                    from: -3,
                    to: 0,
                }),
                excludeCurrentPeriod: false,
            });
        });

        it("should send preset with current period excluded when checkbox is clicked", () => {
            const onChange = vi.fn();
            const { queryByLabelText } = renderPresetSection({
                filter: buildSelectedFilter(
                    RELATIVE_DATE_FILTER_PRESETS["GDC.time.quarter"].find(
                        (p) => p.localIdentifier === "LAST_4_QUARTERS",
                    ),
                ),
                onChange,
            });

            fireEvent.click(queryByLabelText("Exclude this quarter"));

            expect(onChange).toBeCalledWith({
                filterOption: expect.objectContaining({
                    type: "relativePreset",
                    from: -3,
                    to: 0,
                }),
                excludeCurrentPeriod: true,
            });
        });
    });

    describe("Granularity tabs keyboard navigation", () => {
        const tabs = () =>
            within(document.querySelector("[role=tablist]") as HTMLElement).getAllByRole("tab");
        const press = (code: string) => fireEvent.keyDown(document.activeElement!, { code });

        const renderRelativePeriod = (onChange = vi.fn()) => {
            renderPresetSection({
                filter: buildSelectedFilter({
                    ...RELATIVE_PERIOD_FILTER_OPTION,
                    granularity: "GDC.time.month",
                } as IUiRelativeDateFilterForm),
                onChange,
            });
            const selectedTab = tabs().find((tab) => tab.getAttribute("aria-selected") === "true")!;
            selectedTab.focus();
            return selectedTab;
        };

        it("moves the focus to the first tab on Home and to the last one on End", () => {
            const selectedTab = renderRelativePeriod();
            const allTabs = tabs();
            expect(allTabs.length).toBeGreaterThan(2);
            expect(allTabs[0]).not.toBe(selectedTab);

            press("Home");
            expect(document.activeElement).toBe(allTabs[0]);

            press("End");
            expect(document.activeElement).toBe(allTabs[allTabs.length - 1]);
        });

        it("moves the focus to the next and previous tab on the arrow keys", () => {
            const selectedTab = renderRelativePeriod();
            const allTabs = tabs();
            const selectedIndex = allTabs.indexOf(selectedTab);

            press("ArrowRight");
            expect(document.activeElement).toBe(allTabs[selectedIndex + 1]);

            press("ArrowLeft");
            expect(document.activeElement).toBe(selectedTab);
        });

        it("keeps the selected tab when only the focus moves", () => {
            const onChange = vi.fn();
            const selectedTab = renderRelativePeriod(onChange);

            press("Home");
            press("End");

            expect(selectedTab).toHaveAttribute("aria-selected", "true");
            expect(onChange).not.toHaveBeenCalled();
        });
    });

    // The period picker of the shared date filter loads lazily and cannot load in this package's tests, so the
    // static period is rendered here without the setting only. Its tabs are covered by getAbsoluteGranularities.
    describe("Static period of whole weeks, months, quarters and years", () => {
        const tabs = () => document.querySelector(".s-absolute-filter-form-granularity-tabs");
        const wholeMonths: IUiAbsoluteGranularityDateFilterForm = {
            localIdentifier: STATIC_PERIOD_FILTER_OPTION.localIdentifier,
            type: "absoluteGranularityForm",
            name: "",
            visible: true,
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
        };

        it("is not offered without the setting", () => {
            renderPresetSection({ filter: buildSelectedFilter(STATIC_PERIOD_FILTER_OPTION) });

            expect(tabs()).not.toBeInTheDocument();
        });

        it("names whole months of a filter that already has them a static period and keeps them", () => {
            const onChange = vi.fn();
            const { getByLabelText } = renderPresetSection({
                filter: buildSelectedFilter(wholeMonths),
                dateDataset: dateDataset1,
                onChange,
            });

            expect(getByLabelText("Period")).toHaveTextContent("Static period");
            expect(tabs()).not.toBeInTheDocument();
            expect(onChange).not.toHaveBeenCalled();
        });

        it("keeps whole months when the static period is picked again", () => {
            const onChange = vi.fn();
            const { getByLabelText } = renderPresetSection({
                filter: buildSelectedFilter(wholeMonths),
                dateDataset: dateDataset1,
                onChange,
            });

            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(document.querySelector(".s-preset-absolute-form")!);

            expect(onChange).not.toHaveBeenCalled();
        });

        it("replaces whole months when another period is picked", () => {
            const onChange = vi.fn();
            const { getByLabelText } = renderPresetSection({
                filter: buildSelectedFilter(wholeMonths),
                dateDataset: dateDataset1,
                onChange,
            });

            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(document.querySelector(".s-preset-all-time")!);

            expect(onChange).toHaveBeenCalledWith({
                filterOption: ALL_TIME_FILTER_OPTION,
                excludeCurrentPeriod: false,
            });
        });
    });

    describe("Static period picked from another period", () => {
        const pickStaticPeriod = (customProps: Partial<IPresetsSectionProps>) => {
            const onChange = vi.fn();
            const { getByLabelText } = renderPresetSection({
                dateDataset: dateDataset1,
                onChange,
                ...customProps,
            });

            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(document.querySelector(".s-preset-absolute-form")!);

            return onChange;
        };

        it("starts empty when the tabs of whole periods are shown", () => {
            const onChange = pickStaticPeriod({ isAbsoluteGranularityEnabled: true });

            expect(onChange).toHaveBeenCalledWith({
                filterOption: {
                    localIdentifier: STATIC_PERIOD_FILTER_OPTION.localIdentifier,
                    type: "absoluteForm",
                    name: STATIC_PERIOD_FILTER_OPTION.name,
                    visible: STATIC_PERIOD_FILTER_OPTION.visible,
                },
                excludeCurrentPeriod: false,
            });
        });

        it("keeps the default range when the date dataset offers no tab of whole periods", () => {
            const onChange = pickStaticPeriod({
                isAbsoluteGranularityEnabled: true,
                dateDatasetRefsWithGranularities: [],
            });

            expect(onChange).toHaveBeenCalledWith({
                filterOption: STATIC_PERIOD_FILTER_OPTION,
                excludeCurrentPeriod: false,
            });
        });

        it("keeps the default range without the setting", () => {
            const onChange = pickStaticPeriod({});

            expect(onChange).toHaveBeenCalledWith({
                filterOption: STATIC_PERIOD_FILTER_OPTION,
                excludeCurrentPeriod: false,
            });
        });
    });
});
