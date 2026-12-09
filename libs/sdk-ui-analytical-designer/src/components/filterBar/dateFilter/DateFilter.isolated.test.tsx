// (C) 2022-2026 GoodData Corporation

import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IDateRangeParameterPeriod, idRef, uriRef } from "@gooddata/sdk-model";
import { type OverTimeComparisonType, OverTimeComparisonTypes } from "@gooddata/sdk-ui";
import { type IUiPeriodPreset } from "@gooddata/sdk-ui-filters";

import { type IAttributeFilter } from "../../../store/filter_bar/filter_bar_types.js";
import { type IAppState } from "../../../store/types.js";
import {
    dateBucketItemRefs,
    decoratedClosedDateDatasetRef,
    decoratedDateDatasetsRef,
    setupAppStateWithDateDatasets,
} from "../../../tests/constants.test.helpers.js";
import {
    dateDataset1,
    dateDataset2,
    dateDataset3,
    dateDatasetRefsWithGranularities,
} from "../../../tests/DateDatasetWithGranularities.test.helpers.js";
import { getIntlOptions, withIntl } from "../../../utils/with_intl.js";
import { withRedux } from "../../../utils/with_redux.js";

import { DateFilter } from "./DateFilter.js";
import {
    type IDateFilterOption,
    buildPeriodDateFilterOption,
    buildPeriodDateFilterOptionFromPreset,
} from "./dateFilterOptionFactory.js";
import { ALL_TIME_FILTER_OPTION, STATIC_PERIOD_FILTER_OPTION } from "./defaultFilterOptions.js";
import { RELATIVE_DATE_FILTER_PRESETS, findSupportedRelativePresets } from "./presets.js";
import { type IDateFilterProps, type IDateFilterStateProps } from "./types.js";

const { selectDateFilterPropsMock, improvedMetricDateFilterMock } = vi.hoisted(() => ({
    selectDateFilterPropsMock: vi.fn(),
    improvedMetricDateFilterMock: vi.fn(() => false),
}));

vi.mock("../../../selectors/feature_flag_selector.js", async (importOriginal) => {
    const actual = await importOriginal<typeof import("../../../selectors/feature_flag_selector.js")>();
    return {
        ...actual,
        enableImprovedMetricDateFilter: () => improvedMetricDateFilterMock(),
    };
});

// the additional date filter rows render the attribute filter, which loads elements
vi.mock("../../AttributeFilter/AttributeFilter", () => {
    return {
        AttributeFilter: vi.fn(() => <div className="s-filter-button" />),
    };
});

// DateFilter reads its state props from the store; the tests drive those props directly, so the
// (memoised) selector is stubbed and only the own props are passed to the rendered component.
vi.mock("./selectors.js", async (importOriginal) => {
    const actual = await importOriginal<typeof import("./selectors.js")>();
    return {
        ...actual,
        selectDateFilterProps: selectDateFilterPropsMock,
    };
});

function splitProps({
    filterLocalIdentifier,
    onApply,
    onClose,
    className,
    isDragged,
    isAutoOpen,
    ...stateProps
}: IDateFilterProps & IDateFilterStateProps) {
    const ownProps: IDateFilterProps = {
        filterLocalIdentifier,
        onApply,
        onClose,
        className,
        isDragged,
        isAutoOpen,
    };
    return { ownProps, stateProps };
}

const defaultProps: IDateFilterProps & IDateFilterStateProps = {
    filterLocalIdentifier: "f1",
    filter: {
        filterOption: ALL_TIME_FILTER_OPTION,
        excludeCurrentPeriod: false,
    },
    relativeDateFilterPresets: RELATIVE_DATE_FILTER_PRESETS,
    periodPresets: [],
    dateDataset: dateDataset1,
    dateDatasets: {
        items: [dateDataset1, dateDataset2, dateDataset3],
        unavailable: 0,
    },
    dateDatasetRefsWithGranularities: dateDatasetRefsWithGranularities,
    isDateDatasetDisabled: false,
    dateFormat: "MM/dd/yyyy",
    timeComparisonType: OverTimeComparisonTypes.NOTHING,
    timeComparisonMeasures: ["m1", "m2"],
    supportedTimeComparisonTypes: [
        OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
        OverTimeComparisonTypes.PREVIOUS_PERIOD,
    ],
    isWeekFiltersEnabled: true,
    timeComparisonCompatibleMeasures: [
        {
            localIdentifier: "m1",
            title: "Measure A",
            sequenceNumber: 1,
        },
        {
            localIdentifier: "m2",
            title: "Measure B",
            sequenceNumber: 2,
        },
    ],
    isUsedByInsight: true,
    dateBucketItemDateDatasetRefs: [idRef("d1")],
    isDateDatasetsDropdownLoaded: true,
    areGenericDateAttributeElementsSupported: true,
    additionalDateAttributeFilters: [],
    additionalDateFilterLabels: [],
    migratedAdditionalFilters: [],
    onApply: vi.fn(),
    onClose: vi.fn(),
    isTimeForAbsoluteRangeEnabled: false,
    isSecondsGranularityEnabled: false,
    formatLocale: undefined,
    enableUnavailableItemsVisibility: false,
    activeCalendars: undefined,
    isFirstDateFilter: true,
};

const periodFilter: IDateFilterOption = {
    filterOption: ALL_TIME_FILTER_OPTION,
    excludeCurrentPeriod: false,
    period: {
        config: { type: "parameterized", parameterRef: idRef("lastQuarter", "parameter") },
        title: "Most recent quarter",
    },
};

const namedPeriod = (id: string, name: string, period?: IDateRangeParameterPeriod): IUiPeriodPreset => ({
    type: "periodPreset",
    localIdentifier: `period_${id}`,
    name,
    visible: true,
    parameter: idRef(id, "parameter"),
    period,
});
const lastQuarterPreset = namedPeriod("lastQuarter", "Most recent quarter", {
    granularity: "GDC.time.quarter",
    from: "2026-3",
});
const sprintPreset = namedPeriod("sprint", "Sprint", {
    granularity: "GDC.time.week",
    from: "2026-10",
    to: "2026-11",
});
const lastMonthPreset = namedPeriod("lastMonth", "Closed month", {
    granularity: "GDC.time.month",
    from: "2026-10",
});
// stored filters on periods the catalog has, as the selector builds them
const lastQuarterFilter = buildPeriodDateFilterOption(
    {
        type: "parameterized",
        parameterRef: idRef("lastQuarter", "parameter"),
        granularity: "GDC.time.quarter",
    },
    "Most recent quarter",
    lastQuarterPreset.period,
);
const sprintFilter = buildPeriodDateFilterOption(
    { type: "parameterized", parameterRef: idRef("sprint", "parameter"), granularity: "GDC.time.week_us" },
    "Sprint",
    sprintPreset.period,
);

const isApplyDisabled = () =>
    document.querySelector(".s-date-filter-apply").getAttribute("aria-disabled") === "true";

// the period row in the open period select, null when it is not listed; the title may sit deeper in
// the row, inside the shortened text
const periodRow = (name: string) => {
    const list = document.querySelector<HTMLElement>(".s-date-presets-list");
    return list ? (within(list).queryByText(name)?.closest<HTMLElement>("[role='option']") ?? null) : null;
};

const changeEvent = (value: string) => ({
    target: {
        value,
    },
});

const renderDateFilter = (customProps: Partial<IDateFilterProps & IDateFilterStateProps> = {}) => {
    const { ownProps, stateProps } = splitProps({ ...defaultProps, ...customProps });
    selectDateFilterPropsMock.mockReturnValue(stateProps);

    const LocalizedPresetsSection = withRedux(withIntl(DateFilter));
    return render(<LocalizedPresetsSection {...ownProps} />);
};

describe("DateFilter", () => {
    describe("Auto-open", () => {
        // the picker renders in an overlay outside the component's container
        const presetSection = () => document.querySelector(".s-preset-section");

        it("should mount with the picker open when the filter was just added", () => {
            renderDateFilter({ isAutoOpen: true });

            expect(presetSection()).toBeInTheDocument();
        });

        it("should keep the picker closed without the auto-open", () => {
            renderDateFilter({ isAutoOpen: false });

            expect(presetSection()).not.toBeInTheDocument();
        });

        it("should report the auto-opened picker closed on cancel and stay closed", () => {
            const onClose = vi.fn();
            const { getByText } = renderDateFilter({ isAutoOpen: true, onClose });

            fireEvent.click(getByText("Cancel"));

            expect(onClose).toHaveBeenCalledTimes(1);
            expect(presetSection()).not.toBeInTheDocument();
        });
    });

    describe("Button title with included empty values", () => {
        const lastFourQuarters: IDateFilterOption = {
            filterOption: RELATIVE_DATE_FILTER_PRESETS["GDC.time.quarter"].find(
                (preset) => preset.localIdentifier === "LAST_4_QUARTERS",
            ),
            excludeCurrentPeriod: false,
        };
        const buttonTitle = () => document.querySelector(".s-global-filter-label-bottom")?.textContent;

        it("should add the empty values to the period with the improved metric date filter", () => {
            improvedMetricDateFilterMock.mockReturnValue(true);
            renderDateFilter({ filter: lastFourQuarters, storedEmptyDateValuesFilter: "include" });

            expect(buttonTitle()).toBe("Last 4 quarters, empty values");
        });

        it("should keep the period title without the improved metric date filter", () => {
            improvedMetricDateFilterMock.mockReturnValue(false);
            renderDateFilter({ filter: lastFourQuarters, storedEmptyDateValuesFilter: "include" });

            expect(buttonTitle()).toBe("Last 4 quarters");
        });
    });

    describe("Exclude period", () => {
        it("should produce expected filter when period is not excluded from the currently selected preset", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText } = renderDateFilter({ onApply });

            fireEvent.click(getByText("All time")); // open filter dropdown by clicking on filter btn
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("Last 4 quarters"));
            fireEvent.click(getByText("Apply"));

            expect(onApply).toBeCalledWith(
                expect.objectContaining({
                    filter: expect.objectContaining({
                        type: "relativePreset",
                        from: -3,
                        to: 0,
                    }),
                    isCurrentPeriodExcluded: false,
                }),
            );
        });

        it("should produce expected filter when period is excluded from the currently selected preset", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText } = renderDateFilter({ onApply });

            fireEvent.click(getByText("All time")); // open filter dropdown by clicking on filter btn
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("Last 4 quarters"));
            fireEvent.click(getByLabelText("Exclude this quarter"));
            fireEvent.click(getByText("Apply"));

            expect(onApply).toBeCalledWith(
                expect.objectContaining({
                    filter: expect.objectContaining({
                        type: "relativePreset",
                        from: -4,
                        to: -1,
                    }),
                    isCurrentPeriodExcluded: true,
                }),
            );
        });
    });

    describe("Relative period", () => {
        it("should produce expected filter when relative period is setup", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText, getAllByPlaceholderText } = renderDateFilter({ onApply });

            fireEvent.click(getByText("All time")); // open filter dropdown by clicking on filter btn
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("Relative period"));
            // start entering value into "to" field otherwise "from" dropdown is not opened in the test
            fireEvent.change(getAllByPlaceholderText("Type or select")[1], changeEvent("2"));
            fireEvent.click(getByText("2 months ago"));
            fireEvent.change(getAllByPlaceholderText("Type or select")[0], changeEvent("16"));
            fireEvent.click(getByText("16 months ago"));
            fireEvent.click(getByText("Apply"));

            expect(onApply).toBeCalledWith(
                expect.objectContaining({
                    filter: expect.objectContaining({
                        type: "relativeForm",
                        from: -16,
                        to: -2,
                    }),
                }),
            );
        });

        it("should produce expected normalized filter when relative period is setup with switched ranges (start after the end)", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText, getAllByPlaceholderText } = renderDateFilter({ onApply });

            fireEvent.click(getByText("All time")); // open filter dropdown by clicking on filter btn
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("Relative period"));
            // start entering value into "to" field otherwise "from" dropdown is not opened in the test
            fireEvent.change(getAllByPlaceholderText("Type or select")[1], changeEvent("16"));
            fireEvent.click(getByText("16 months ago"));
            fireEvent.change(getAllByPlaceholderText("Type or select")[0], changeEvent("2"));
            fireEvent.click(getByText("2 months ago"));
            fireEvent.click(getByText("Apply"));

            expect(onApply).toBeCalledWith(
                expect.objectContaining({
                    filter: expect.objectContaining({
                        type: "relativeForm",
                        from: -16,
                        to: -2,
                    }),
                }),
            );
        });

        it("should accept date format in a given pattern only", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText } = renderDateFilter({
                dateFormat: "d. M. yyyy",
                onApply,
            });

            fireEvent.click(getByText("All time")); // open filter dropdown by clicking on filter btn
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("Static period"));

            const startDate = getByLabelText("Start date");
            fireEvent.change(startDate, changeEvent("2. 1. 2022"));
            fireEvent.blur(startDate);
            const endDate = getByLabelText("End date");
            fireEvent.change(endDate, changeEvent("5. 3. 2022"));
            fireEvent.blur(endDate);

            fireEvent.click(getByText("Apply"));

            expect(onApply).toBeCalledWith(
                expect.objectContaining({
                    filter: expect.objectContaining({
                        type: "absoluteForm",
                        from: "2022-01-02",
                        to: "2022-03-05",
                    }),
                }),
            );
        });

        it("should display error message once date format does not follow the required pattern", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText } = renderDateFilter({
                dateFormat: "d. M. yyyy",
                onApply,
            });

            fireEvent.click(getByText("All time")); // open filter dropdown by clicking on filter btn
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("Static period"));

            const startDate = getByLabelText("Start date");
            fireEvent.change(startDate, changeEvent("2/1/2022"));
            fireEvent.blur(startDate);
            const endDate = getByLabelText("End date");
            fireEvent.change(endDate, changeEvent("5/3/2022"));
            fireEvent.blur(endDate);

            expect(getByText("Error: Invalid start date — use d. M. yyyy format.")).toBeInTheDocument();
        });
    });

    describe("with a period", () => {
        it("words include on the button without the improved metric date filter, since the period keeps it", () => {
            renderDateFilter({ filter: periodFilter, storedEmptyDateValuesFilter: "include" });

            expect(document.querySelector(".s-global-filter-label-bottom").textContent).toBe(
                "Most recent quarter, empty values",
            );
        });

        it("shows the period's title on the button and in the period select", () => {
            const { getByText } = renderDateFilter({ filter: periodFilter });

            fireEvent.click(getByText("Most recent quarter")); // open filter dropdown by clicking on filter btn

            expect(document.querySelector(".s-date-preset-button").textContent).toBe("Most recent quarter");
        });

        const openComparisonTypes = (title: string, filter: IDateFilterOption) => {
            const { getByText } = renderDateFilter({ filter, dateBucketItemDateDatasetRefs: [] });
            fireEvent.click(getByText(title));
            fireEvent.click(document.querySelector(".s-comparison-types-button"));
            return {
                previousPeriod: document.querySelector(".s-compare-types-list .s-previous_period"),
                samePeriodPreviousYear: document.querySelector(
                    ".s-compare-types-list .s-same_period_previous_year",
                ),
            };
        };

        it("offers both comparisons over time with a date range parameter that has both ends", () => {
            const { previousPeriod, samePeriodPreviousYear } = openComparisonTypes("Sprint", sprintFilter);

            expect(previousPeriod).not.toHaveClass("is-disabled");
            expect(samePeriodPreviousYear).not.toHaveClass("is-disabled");
        });

        it("greys out only the previous period with a date range parameter without an end", () => {
            const { previousPeriod, samePeriodPreviousYear } = openComparisonTypes(
                "Most recent quarter",
                lastQuarterFilter,
            );

            expect(previousPeriod).toHaveClass("is-disabled");
            expect(samePeriodPreviousYear).not.toHaveClass("is-disabled");
        });

        it("greys out the comparison over time with a date range parameter the catalog does not have", () => {
            const { previousPeriod, samePeriodPreviousYear } = openComparisonTypes(
                "lastQuarter",
                buildPeriodDateFilterOption(
                    { type: "parameterized", parameterRef: idRef("lastQuarter", "parameter") },
                    "lastQuarter",
                    undefined,
                ),
            );

            expect(previousPeriod).toHaveClass("is-disabled");
            expect(samePeriodPreviousYear).toHaveClass("is-disabled");
            // not the note meant for a filter that is not the first one
            expect(document.querySelector(".s-date-filter-error-message")).toBeNull();
        });

        it.each([OverTimeComparisonTypes.PREVIOUS_PERIOD, OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR])(
            "applies a date range parameter with both ends compared to %s",
            (comparison) => {
                const onApply = vi.fn<IDateFilterProps["onApply"]>();
                const { getByText, getByLabelText } = renderDateFilter({
                    periodPresets: [sprintPreset],
                    dateBucketItemDateDatasetRefs: [],
                    onApply,
                });

                fireEvent.click(getByText("All time"));
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(periodRow("Sprint"));
                fireEvent.click(document.querySelector(".s-comparison-types-button"));
                fireEvent.click(document.querySelector(`.s-compare-types-list .s-${comparison}`));
                fireEvent.click(document.querySelector(".s-date-filter-apply"));

                expect(onApply).toHaveBeenCalledWith(
                    expect.objectContaining({
                        period: sprintFilter.period.config,
                        overTimeComparisonType: comparison,
                    }),
                );
            },
        );

        it("offers the comparison over time once another period replaces it", () => {
            const { getByText, getByLabelText } = renderDateFilter({
                filter: periodFilter,
                dateBucketItemDateDatasetRefs: [],
            });

            fireEvent.click(getByText("Most recent quarter"));
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("Last 4 quarters"));
            fireEvent.click(document.querySelector(".s-comparison-types-button"));

            expect(document.querySelector(".s-compare-types-list .s-previous_period")).not.toHaveClass(
                "is-disabled",
            );
        });

        it("keeps a comparison picked before the period, but blocks Apply and says why", async () => {
            const onApply = vi.fn();
            const lastFourQuarters: IDateFilterOption = {
                filterOption: RELATIVE_DATE_FILTER_PRESETS["GDC.time.quarter"].find(
                    (preset) => preset.localIdentifier === "LAST_4_QUARTERS",
                ),
                excludeCurrentPeriod: false,
            };
            const { getByText, getByLabelText } = renderDateFilter({
                filter: lastFourQuarters,
                timeComparisonType: OverTimeComparisonTypes.PREVIOUS_PERIOD,
                periodPresets: [lastQuarterPreset],
                dateBucketItemDateDatasetRefs: [],
                onApply,
            });

            fireEvent.click(getByText("Last 4 quarters"));
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(periodRow("Most recent quarter"));

            expect(document.querySelector(".s-comparison-types-button")).toHaveClass("s-previous_period");
            expect(isApplyDisabled()).toBe(true);
            fireEvent.mouseEnter(
                document.querySelector(".s-date-filter-apply").closest(".gd-bubble-trigger"),
            );
            await waitFor(() =>
                expect(document.querySelector(".s-date-filter-apply-button-bubble").textContent).toBe(
                    "You can't compare a date range parameter without a start or an end to previous period.",
                ),
            );
        });

        it("keeps the same period previous year picked before a date range parameter without an end", () => {
            const onApply = vi.fn<IDateFilterProps["onApply"]>();
            const lastFourQuarters: IDateFilterOption = {
                filterOption: RELATIVE_DATE_FILTER_PRESETS["GDC.time.quarter"].find(
                    (preset) => preset.localIdentifier === "LAST_4_QUARTERS",
                ),
                excludeCurrentPeriod: false,
            };
            const { getByText, getByLabelText } = renderDateFilter({
                filter: lastFourQuarters,
                timeComparisonType: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                periodPresets: [lastQuarterPreset],
                dateBucketItemDateDatasetRefs: [],
                onApply,
            });

            fireEvent.click(getByText("Last 4 quarters"));
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(periodRow("Most recent quarter"));
            fireEvent.click(document.querySelector(".s-date-filter-apply"));

            expect(onApply).toHaveBeenCalledWith(
                expect.objectContaining({
                    period: lastQuarterFilter.period.config,
                    overTimeComparisonType: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                }),
            );
        });

        it("applies once the comparison is set to nothing", () => {
            const onApply = vi.fn();
            const { getByText } = renderDateFilter({
                filter: periodFilter,
                timeComparisonType: OverTimeComparisonTypes.PREVIOUS_PERIOD,
                dateBucketItemDateDatasetRefs: [],
                onApply,
            });

            fireEvent.click(getByText("Most recent quarter"));
            expect(isApplyDisabled()).toBe(true);
            fireEvent.click(document.querySelector(".s-comparison-types-button"));
            fireEvent.click(document.querySelector(".s-compare-types-list .s-nothing"));
            fireEvent.click(document.querySelector(".s-date-filter-apply"));

            expect(onApply).toHaveBeenCalledWith(
                expect.objectContaining({
                    period: periodFilter.period.config,
                    overTimeComparisonType: OverTimeComparisonTypes.NOTHING,
                }),
            );
        });

        it("is replaced by All time picked in the period select", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText } = renderDateFilter({ filter: periodFilter, onApply });

            fireEvent.click(getByText("Most recent quarter"));
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("All time"));
            fireEvent.click(getByText("Apply"));

            expect(onApply).toHaveBeenCalledTimes(1);
            expect(onApply.mock.calls[0][0].filter).toMatchObject({ type: "allTime" });
            expect(onApply.mock.calls[0][0]).not.toHaveProperty("period");
        });
    });

    describe("picking a period", () => {
        it("applies the period picked in the period select", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText } = renderDateFilter({
                periodPresets: [lastQuarterPreset, sprintPreset],
                onApply,
            });

            fireEvent.click(getByText("All time"));
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(periodRow("Sprint"));

            expect(document.querySelector(".s-date-preset-button").textContent).toBe("Sprint");
            fireEvent.click(getByText("Apply"));
            expect(onApply).toHaveBeenCalledWith(
                expect.objectContaining({
                    filter: ALL_TIME_FILTER_OPTION,
                    period: {
                        type: "parameterized",
                        parameterRef: idRef("sprint", "parameter"),
                        granularity: "GDC.time.week_us",
                    },
                }),
            );
        });

        it("keeps Apply disabled when the selected period is picked again", () => {
            const { getByText, getByLabelText } = renderDateFilter({
                filter: periodFilter,
                periodPresets: [lastQuarterPreset],
            });

            fireEvent.click(getByText("Most recent quarter"));
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(periodRow("Most recent quarter"));

            expect(isApplyDisabled()).toBe(true);
        });

        describe("with a local identifier saved", () => {
            const savedPeriod = buildPeriodDateFilterOption(
                {
                    type: "parameterized",
                    parameterRef: idRef("lastQuarter", "parameter"),
                    granularity: "GDC.time.quarter",
                    localIdentifier: "my_yaml_key",
                },
                "Most recent quarter",
                lastQuarterPreset.period,
            );

            it("keeps Apply disabled when another period is picked and the saved one back", () => {
                const { getByText, getByLabelText } = renderDateFilter({
                    filter: savedPeriod,
                    periodPresets: [lastQuarterPreset, sprintPreset],
                });

                fireEvent.click(getByText("Most recent quarter"));
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(periodRow("Sprint"));
                expect(isApplyDisabled()).toBe(false);
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(periodRow("Most recent quarter"));

                expect(isApplyDisabled()).toBe(true);
            });

            it("applies another period with the saved local identifier", () => {
                const onApply = vi.fn();
                const { getByText, getByLabelText } = renderDateFilter({
                    filter: savedPeriod,
                    periodPresets: [lastQuarterPreset, sprintPreset],
                    onApply,
                });

                fireEvent.click(getByText("Most recent quarter"));
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(periodRow("Sprint"));
                fireEvent.click(getByText("Apply"));

                expect(onApply).toHaveBeenCalledWith(
                    expect.objectContaining({
                        period: {
                            type: "parameterized",
                            parameterRef: idRef("sprint", "parameter"),
                            granularity: "GDC.time.week_us",
                            localIdentifier: "my_yaml_key",
                        },
                    }),
                );
            });

            it("keeps Apply disabled when All time is picked and the saved period back", () => {
                const { getByText, getByLabelText } = renderDateFilter({
                    filter: savedPeriod,
                    periodPresets: [lastQuarterPreset, sprintPreset],
                });

                fireEvent.click(getByText("Most recent quarter"));
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(document.querySelector(".s-preset-all-time"));
                expect(isApplyDisabled()).toBe(false);
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(periodRow("Most recent quarter"));

                expect(isApplyDisabled()).toBe(true);
            });

            it("applies another period picked after All time with the saved local identifier", () => {
                const onApply = vi.fn();
                const { getByText, getByLabelText } = renderDateFilter({
                    filter: savedPeriod,
                    periodPresets: [lastQuarterPreset, sprintPreset],
                    onApply,
                });

                fireEvent.click(getByText("Most recent quarter"));
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(document.querySelector(".s-preset-all-time"));
                fireEvent.click(getByLabelText("Period"));
                fireEvent.click(periodRow("Sprint"));
                fireEvent.click(getByText("Apply"));

                expect(onApply).toHaveBeenCalledWith(
                    expect.objectContaining({
                        period: {
                            type: "parameterized",
                            parameterRef: idRef("sprint", "parameter"),
                            granularity: "GDC.time.week_us",
                            localIdentifier: "my_yaml_key",
                        },
                    }),
                );
            });
        });

        describe("with the setting off", () => {
            const deletedPeriod = buildPeriodDateFilterOption(
                { type: "parameterized", parameterRef: idRef("lastQuarter", "parameter") },
                "lastQuarter",
                undefined,
            );

            it("lists no period and keeps the saved one, titled by its id", () => {
                const { getByText, getByLabelText } = renderDateFilter({
                    filter: deletedPeriod,
                    periodPresets: [],
                });

                fireEvent.click(getByText("lastQuarter"));
                fireEvent.click(getByLabelText("Period"));

                expect(document.querySelector("[class*='s-period-preset-']")).toBeNull();
                expect(document.querySelector(".s-date-preset-button").textContent).toBe("lastQuarter");
                expect(isApplyDisabled()).toBe(true);
            });
        });
    });

    // The setting that offers whole periods is off here, as the period picker cannot load in this package's
    // tests. A filter that already has whole periods works without it.
    describe("with whole periods of a granularity", () => {
        const wholeMonths: IDateFilterOption = {
            filterOption: {
                localIdentifier: STATIC_PERIOD_FILTER_OPTION.localIdentifier,
                type: "absoluteGranularityForm",
                name: "",
                visible: true,
                granularity: "GDC.time.month",
                from: "2026-01",
                to: "2026-03",
            },
            excludeCurrentPeriod: false,
        };
        const title = "January 2026 \u2013 March 2026";

        it("words the range on the button and names it a static period in the period select", () => {
            const { getByText } = renderDateFilter({ filter: wholeMonths });

            fireEvent.click(getByText(title)); // open filter dropdown by clicking on filter btn

            expect(document.querySelector(".s-date-preset-button").textContent).toBe("Static period");
        });

        it("words include on the button without the improved metric date filter, since the filter keeps it", () => {
            renderDateFilter({ filter: wholeMonths, storedEmptyDateValuesFilter: "include" });

            expect(document.querySelector(".s-global-filter-label-bottom").textContent).toBe(
                `${title}, empty values`,
            );
        });

        it("offers the comparison over time", () => {
            const { getByText } = renderDateFilter({ filter: wholeMonths });

            fireEvent.click(getByText(title));

            expect(document.querySelector(".s-comparison-types-button")).toBeInTheDocument();
        });

        it("applies the comparison with the previous period and keeps the whole months", () => {
            const onApply = vi.fn();
            // no date in the buckets, so the comparison can be applied with any date dataset
            const { getByText } = renderDateFilter({
                filter: wholeMonths,
                onApply,
                dateBucketItemDateDatasetRefs: [],
            });

            fireEvent.click(getByText(title));
            fireEvent.click(document.querySelector(".s-comparison-types-button"));
            fireEvent.click(document.querySelector(".s-compare-types-list .s-previous_period"));
            fireEvent.click(getByText("Apply"));

            expect(onApply).toHaveBeenCalledTimes(1);
            expect(onApply.mock.calls[0][0]).toMatchObject({
                filter: wholeMonths.filterOption,
                overTimeComparisonType: OverTimeComparisonTypes.PREVIOUS_PERIOD,
            });
        });

        it("keeps include with the whole months when only the comparison changes, without the improved metric date filter", () => {
            const onApply = vi.fn();
            const { getByText } = renderDateFilter({
                filter: wholeMonths,
                onApply,
                storedEmptyDateValuesFilter: "include",
                timeComparisonType: OverTimeComparisonTypes.PREVIOUS_PERIOD,
                dateBucketItemDateDatasetRefs: [],
            });

            fireEvent.click(getByText(`${title}, empty values`));
            fireEvent.click(document.querySelector(".s-comparison-types-button"));
            fireEvent.click(document.querySelector(".s-compare-types-list .s-same_period_previous_year"));
            fireEvent.click(document.querySelector(".s-date-filter-apply"));

            expect(onApply).toHaveBeenCalledWith(
                expect.objectContaining({
                    filter: wholeMonths.filterOption,
                    emptyDateValuesFilter: "include",
                    overTimeComparisonType: OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                }),
            );
        });

        it("is replaced by All time picked in the period select", () => {
            const onApply = vi.fn();
            const { getByText, getByLabelText } = renderDateFilter({ filter: wholeMonths, onApply });

            fireEvent.click(getByText(title));
            fireEvent.click(getByLabelText("Period"));
            fireEvent.click(getByText("All time"));
            fireEvent.click(getByText("Apply"));

            expect(onApply).toHaveBeenCalledTimes(1);
            expect(onApply.mock.calls[0][0].filter).toMatchObject({ type: "allTime" });
        });
    });

    const customTranslations = { last_7_days: "last 7 days" };

    function initState(state: IAppState) {
        return setupAppStateWithDateDatasets(state);
    }

    const DateFilterWrapper = withRedux(withIntl(DateFilter, getIntlOptions(customTranslations)), initState);

    describe("actions", () => {
        function renderComponent(props: Partial<IDateFilterProps & IDateFilterStateProps> = {}) {
            const filter: IDateFilterOption = {
                filterOption: ALL_TIME_FILTER_OPTION,
                excludeCurrentPeriod: false,
            };

            const supportedOverTimeComparisonTypes: OverTimeComparisonType[] = [
                OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                OverTimeComparisonTypes.PREVIOUS_PERIOD,
            ];

            const defaultProps: IDateFilterProps & IDateFilterStateProps = {
                filterLocalIdentifier: "filterLocalIdentifier",
                filter,
                isFirstDateFilter: true,
                dateDataset: decoratedClosedDateDatasetRef,
                dateDatasets: decoratedDateDatasetsRef,
                dateDatasetRefsWithGranularities: [
                    {
                        ref: uriRef("/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.closed"),
                        attributes: [
                            {
                                ref: uriRef("/gdc/md/679"),
                                dfRef: uriRef("/gdc/md/680"),
                                cacheIdentifier: "closed.day.in.week",
                                dateType: "GDC.time.day_in_week",
                                label: "day_in_week",
                                valuesPreview: "day_in_week_preview",
                                chronologicalGranularity: "GDC.time.date",
                            },
                            {
                                ref: uriRef("/gdc/md/642"),
                                dfRef: uriRef("/gdc/md/643"),
                                cacheIdentifier: "closed.day.in.month",
                                dateType: "GDC.time.day_in_month",
                                label: "day_in_month",
                                valuesPreview: "day_in_month_preview",
                                chronologicalGranularity: "GDC.time.date",
                            },
                        ],
                    },
                    {
                        ref: uriRef("/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.activity"),
                        attributes: [
                            {
                                ref: uriRef("/gdc/md/779"),
                                dfRef: uriRef("/gdc/md/780"),
                                cacheIdentifier: "activity.day.in.week",
                                dateType: "GDC.time.day_in_week",
                                label: "day_in_week",
                                valuesPreview: "day_in_week_preview",
                                chronologicalGranularity: "GDC.time.date",
                            },
                            {
                                ref: uriRef("/gdc/md/742"),
                                dfRef: uriRef("/gdc/md/743"),
                                cacheIdentifier: "activity.day.in.month",
                                dateType: "GDC.time.day_in_month",
                                label: "day_in_month",
                                valuesPreview: "day_in_month_preview",
                                chronologicalGranularity: "GDC.time.date",
                            },
                        ],
                    },
                ],
                dateFormat: "MM/dd/yyyy",
                onApply: () => {},
                onClose: () => {},
                isDateDatasetDisabled: false,
                timeComparisonMeasures: [],
                timeComparisonCompatibleMeasures: [],
                isUsedByInsight: true,
                timeComparisonType: OverTimeComparisonTypes.NOTHING,
                supportedTimeComparisonTypes: supportedOverTimeComparisonTypes,
                isWeekFiltersEnabled: false,
                relativeDateFilterPresets: findSupportedRelativePresets(false),
                periodPresets: [],
                dateBucketItemDateDatasetRefs: [...dateBucketItemRefs],
                isDateDatasetsDropdownLoaded: false,
                areGenericDateAttributeElementsSupported: false,
                additionalDateAttributeFilters: [],
                additionalDateFilterLabels: [],
                migratedAdditionalFilters: [],
                isTimeForAbsoluteRangeEnabled: false,
                isSecondsGranularityEnabled: false,
                formatLocale: undefined,
                enableUnavailableItemsVisibility: false,
                activeCalendars: undefined,
            };
            const { ownProps, stateProps } = splitProps({ ...defaultProps, ...props });
            selectDateFilterPropsMock.mockReturnValue(stateProps);

            return render(<DateFilterWrapper {...ownProps} />);
        }

        function renderOpenedDropdown(props = {}) {
            renderComponent(props);
            fireEvent.click(document.querySelector(".s-filter-button"));
        }

        function selectItemFromDropdownPortal(identifier: string) {
            fireEvent.click(document.querySelector(identifier));
        }

        function openDatePresetsDropdown() {
            fireEvent.click(document.querySelector(".s-date-preset-button"));
        }

        function openDateDatasetDropdown() {
            fireEvent.click(document.querySelector(".s-date-dataset-button"));
        }

        function openComparisonTypesDropdown() {
            fireEvent.click(document.querySelector(".s-comparison-types-button"));
        }

        describe("selecting date dataset", () => {
            it("keeps a period saved with include when only the date dataset changes, without the improved metric date filter", () => {
                // the period's own empty values handling keeps include whether the flag is on or off
                const onApply = vi.fn();
                renderOpenedDropdown({
                    filter: periodFilter,
                    isDateDatasetsDropdownLoaded: true,
                    onApply,
                    storedEmptyDateValuesFilter: "include",
                });

                openDateDatasetDropdown();
                selectItemFromDropdownPortal(".s-week_year__activity_");
                fireEvent.click(document.querySelector(".s-date-filter-apply"));

                expect(onApply).toHaveBeenCalledWith(
                    expect.objectContaining({
                        period: periodFilter.period.config,
                        emptyDateValuesFilter: "include",
                    }),
                );
            });

            it("keeps a period when only the date dataset changes", () => {
                const onApply = vi.fn();
                renderOpenedDropdown({ filter: periodFilter, isDateDatasetsDropdownLoaded: true, onApply });

                openDateDatasetDropdown();
                selectItemFromDropdownPortal(".s-week_year__activity_");
                fireEvent.click(document.querySelector(".s-date-filter-apply"));

                expect(onApply).toHaveBeenCalledWith(
                    expect.objectContaining({ period: periodFilter.period.config }),
                );
            });

            describe("with a period of a known granularity", () => {
                const monthPeriod = buildPeriodDateFilterOption(
                    {
                        type: "parameterized",
                        parameterRef: idRef("lastQuarter", "parameter"),
                        granularity: "GDC.time.month",
                    },
                    "Most recent quarter",
                    { granularity: "GDC.time.month", from: "2026-7", to: "2026-9" },
                );
                const monthAttribute = (id: string) => ({
                    ref: uriRef(`/gdc/md/${id}`),
                    dfRef: uriRef(`/gdc/md/${id}.df`),
                    cacheIdentifier: `${id}.month`,
                    dateType: "GDC.time.month",
                    label: "month",
                });
                const withActivity = (activityAttributes: ReturnType<typeof monthAttribute>[]) => [
                    {
                        ref: uriRef("/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.closed"),
                        attributes: [monthAttribute("closed")],
                    },
                    {
                        ref: uriRef("/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.activity"),
                        attributes: activityAttributes,
                    },
                ];

                it("replaces the period with All time when the new dataset lacks its granularity", () => {
                    const onApply = vi.fn();
                    renderOpenedDropdown({
                        filter: monthPeriod,
                        isDateDatasetsDropdownLoaded: true,
                        dateDatasetRefsWithGranularities: withActivity([]),
                        onApply,
                    });

                    openDateDatasetDropdown();
                    selectItemFromDropdownPortal(".s-week_year__activity_");
                    fireEvent.click(document.querySelector(".s-date-filter-apply"));

                    expect(onApply).toHaveBeenCalledTimes(1);
                    expect(onApply.mock.calls[0][0].period).toBeUndefined();
                    expect(onApply.mock.calls[0][0].filter).toEqual(ALL_TIME_FILTER_OPTION);
                });

                it("stops listing a period the new dataset lacks the granularity of", () => {
                    renderOpenedDropdown({
                        filter: buildPeriodDateFilterOptionFromPreset(lastMonthPreset),
                        periodPresets: [lastMonthPreset],
                        isDateDatasetsDropdownLoaded: true,
                        dateDatasetRefsWithGranularities: withActivity([]),
                    });

                    openDatePresetsDropdown();
                    expect(periodRow("Closed month")).toHaveAttribute("aria-selected", "true");
                    openDateDatasetDropdown();
                    selectItemFromDropdownPortal(".s-week_year__activity_");
                    openDatePresetsDropdown();

                    expect(periodRow("Closed month")).toBeNull();
                    expect(document.querySelector(".s-date-preset-button").textContent).toBe("All time");
                });

                it("keeps listing and applying a week period when the new dataset has weeks", () => {
                    const onApply = vi.fn();
                    const weekAttribute = (id: string) => ({
                        ...monthAttribute(id),
                        cacheIdentifier: `${id}.week`,
                        dateType: "GDC.time.week_us",
                        label: "week",
                    });
                    renderOpenedDropdown({
                        filter: buildPeriodDateFilterOptionFromPreset(sprintPreset),
                        periodPresets: [sprintPreset, lastMonthPreset],
                        isDateDatasetsDropdownLoaded: true,
                        dateDatasetRefsWithGranularities: [
                            {
                                ref: uriRef(
                                    "/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.closed",
                                ),
                                attributes: [monthAttribute("closed"), weekAttribute("closed")],
                            },
                            {
                                ref: uriRef(
                                    "/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.activity",
                                ),
                                attributes: [weekAttribute("activity")],
                            },
                        ],
                        onApply,
                    });

                    openDateDatasetDropdown();
                    selectItemFromDropdownPortal(".s-week_year__activity_");
                    openDatePresetsDropdown();

                    expect(periodRow("Sprint")).toHaveAttribute("aria-selected", "true");
                    expect(periodRow("Closed month")).toBeNull();
                    fireEvent.click(document.querySelector(".s-date-filter-apply"));
                    expect(onApply).toHaveBeenCalledWith(
                        expect.objectContaining({
                            period: {
                                type: "parameterized",
                                parameterRef: idRef("sprint", "parameter"),
                                granularity: "GDC.time.week_us",
                            },
                        }),
                    );
                });

                it("keeps the period when the new dataset has its granularity", () => {
                    const onApply = vi.fn();
                    renderOpenedDropdown({
                        filter: monthPeriod,
                        isDateDatasetsDropdownLoaded: true,
                        dateDatasetRefsWithGranularities: withActivity([monthAttribute("activity")]),
                        onApply,
                    });

                    openDateDatasetDropdown();
                    selectItemFromDropdownPortal(".s-week_year__activity_");
                    fireEvent.click(document.querySelector(".s-date-filter-apply"));

                    expect(onApply).toHaveBeenCalledWith(
                        expect.objectContaining({ period: monthPeriod.period.config }),
                    );
                });
            });

            it("should not close dropdown", () => {
                renderOpenedDropdown({ isDateDatasetsDropdownLoaded: true });

                openDateDatasetDropdown();
                selectItemFromDropdownPortal(".s-week_year__activity_");

                expect(document.querySelector(".s-filter-picker")).toBeInTheDocument();
            });

            describe("with additional date filters", () => {
                const dayInWeekFilter: IAttributeFilter = {
                    type: "attribute",
                    localIdentifier: "additional.dayInWeek",
                    cacheItemIdentifier: "closed.day.in.week",
                    displayFormRef: uriRef("/gdc/md/680"),
                    filterConfig: {
                        isInverted: false,
                        totalElementsCount: 7,
                        selectedElements: [{ title: "Mon", uri: "2", available: true }],
                    },
                };
                const withAdditionalFilters = {
                    isDateDatasetsDropdownLoaded: true,
                    areGenericDateAttributeElementsSupported: true,
                    additionalDateAttributeFilters: [dayInWeekFilter],
                };
                const getRows = () => document.querySelectorAll(".s-adi-additional-date-attribute");
                const getWarningPanel = () =>
                    document.querySelector(
                        ".s-additional-filter-reset-warning, .s-additional-filter-reset-warnings",
                    );

                it("keeps a filter the new dataset has the granularity for, without a warning", () => {
                    renderOpenedDropdown(withAdditionalFilters);
                    expect(getRows()).toHaveLength(1);

                    openDateDatasetDropdown();
                    selectItemFromDropdownPortal(".s-week_year__activity_");

                    expect(getRows()).toHaveLength(1);
                    expect(getWarningPanel()).not.toBeInTheDocument();
                });

                it("removes a filter the new dataset lacks the granularity for and warns about it", () => {
                    renderOpenedDropdown({
                        ...withAdditionalFilters,
                        // Activity without Day of Week: the only date-type match is gone
                        dateDatasetRefsWithGranularities: [
                            {
                                ref: uriRef(
                                    "/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.closed",
                                ),
                                attributes: [
                                    {
                                        ref: uriRef("/gdc/md/679"),
                                        dfRef: uriRef("/gdc/md/680"),
                                        cacheIdentifier: "closed.day.in.week",
                                        dateType: "GDC.time.day_in_week",
                                        label: "day_in_week",
                                        valuesPreview: "day_in_week_preview",
                                        chronologicalGranularity: "GDC.time.date",
                                    },
                                ],
                            },
                            {
                                ref: uriRef(
                                    "/gdc/md/i6k6sk4sznefv1kf0f2ls7jf8tm5ida6/obj/attr.datedataset.activity",
                                ),
                                attributes: [
                                    {
                                        ref: uriRef("/gdc/md/742"),
                                        dfRef: uriRef("/gdc/md/743"),
                                        cacheIdentifier: "activity.day.in.month",
                                        dateType: "GDC.time.day_in_month",
                                        label: "day_in_month",
                                        valuesPreview: "day_in_month_preview",
                                        chronologicalGranularity: "GDC.time.date",
                                    },
                                ],
                            },
                        ],
                    });

                    openDateDatasetDropdown();
                    selectItemFromDropdownPortal(".s-week_year__activity_");

                    expect(getRows()).toHaveLength(0);
                    expect(document.querySelector(".s-additional-filter-reset-warning")).toBeInTheDocument();
                });

                describe("the warning", () => {
                    const dataset = (identifier: string, title: string) => ({
                        identifier,
                        ref: idRef(identifier),
                        title,
                        isAvailable: true,
                    });
                    const granularity = (
                        dataset: string,
                        dateType: "GDC.time.day_in_week" | "GDC.time.day_in_month" | "GDC.time.day_in_year",
                        label: string,
                    ) => ({
                        ref: idRef(`${dataset}.${label}`),
                        dfRef: idRef(`${dataset}.${label}.df`),
                        cacheIdentifier: `${dataset}.${label}`,
                        dateType,
                        label,
                        valuesPreview: `${label}_preview`,
                        chronologicalGranularity: "GDC.time.date" as const,
                    });
                    const selection = (title: string) => ({
                        isInverted: false,
                        totalElementsCount: 7,
                        selectedElements: [{ title, uri: "1", available: true }],
                    });
                    const first = dataset("first", "First");
                    const second = dataset("second", "Second");
                    const third = dataset("third", "Third");
                    // first -> second drops Day of Week; second -> third drops Day of Year
                    const withThreeDatasets = {
                        isDateDatasetsDropdownLoaded: true,
                        areGenericDateAttributeElementsSupported: true,
                        dateDataset: first,
                        dateDatasets: { items: [first, second, third], unavailable: 0 },
                        dateDatasetRefsWithGranularities: [
                            {
                                ref: idRef("first"),
                                attributes: [
                                    granularity("first", "GDC.time.day_in_week", "day_in_week"),
                                    granularity("first", "GDC.time.day_in_month", "day_in_month"),
                                    granularity("first", "GDC.time.day_in_year", "day_in_year"),
                                ],
                            },
                            {
                                ref: idRef("second"),
                                attributes: [
                                    granularity("second", "GDC.time.day_in_month", "day_in_month"),
                                    granularity("second", "GDC.time.day_in_year", "day_in_year"),
                                ],
                            },
                            {
                                ref: idRef("third"),
                                attributes: [
                                    granularity("third", "GDC.time.day_in_week", "day_in_week"),
                                    granularity("third", "GDC.time.day_in_month", "day_in_month"),
                                ],
                            },
                        ],
                        additionalDateAttributeFilters: [
                            {
                                ...dayInWeekFilter,
                                cacheItemIdentifier: "first.day_in_week",
                                displayFormRef: idRef("first.day_in_week.df"),
                            },
                            {
                                type: "attribute" as const,
                                localIdentifier: "additional.dayInMonth",
                                cacheItemIdentifier: "first.day_in_month",
                                displayFormRef: idRef("first.day_in_month.df"),
                                filterConfig: selection("1"),
                            },
                            {
                                type: "attribute" as const,
                                localIdentifier: "additional.dayInYear",
                                cacheItemIdentifier: "first.day_in_year",
                                displayFormRef: idRef("first.day_in_year.df"),
                                filterConfig: selection("100"),
                            },
                        ],
                    };
                    const pickDataset = (className: string) => {
                        openDateDatasetDropdown();
                        selectItemFromDropdownPortal(`.s-date-datasets-list ${className}`);
                    };
                    const removeRow = (label: string) =>
                        fireEvent.click(
                            document.querySelector(
                                `.s-adi-additional-date-attribute-${label} .s-remove-attribute-filter`,
                            ),
                        );

                    it("goes away on removing an additional filter and comes back on another dimension change", () => {
                        renderOpenedDropdown(withThreeDatasets);

                        pickDataset(".s-second");
                        expect(getWarningPanel()).toBeInTheDocument();

                        removeRow("day_in_month");
                        expect(getWarningPanel()).not.toBeInTheDocument();

                        pickDataset(".s-third");
                        expect(getRows()).toHaveLength(0);
                        expect(getWarningPanel()).toBeInTheDocument();
                    });

                    it("goes away on changing the period", () => {
                        renderOpenedDropdown(withThreeDatasets);

                        pickDataset(".s-second");
                        expect(getWarningPanel()).toBeInTheDocument();

                        openDatePresetsDropdown();
                        selectItemFromDropdownPortal(".s-date-presets-list .s-preset-absolute-form");

                        expect(getWarningPanel()).not.toBeInTheDocument();
                    });
                    it("goes away on changing the comparison", () => {
                        renderOpenedDropdown({
                            ...withThreeDatasets,
                            // a period and a dataset the date bucket item uses, so the comparison is offered
                            filter: {
                                filterOption: STATIC_PERIOD_FILTER_OPTION,
                                excludeCurrentPeriod: false,
                            },
                            dateBucketItemDateDatasetRefs: [idRef("second")],
                        });

                        pickDataset(".s-second");
                        expect(getWarningPanel()).toBeInTheDocument();

                        openComparisonTypesDropdown();
                        selectItemFromDropdownPortal(".s-compare-types-list .s-same_period_previous_year");

                        expect(getWarningPanel()).not.toBeInTheDocument();
                    });
                    it("stays when the period resets itself because the new dimension lacks its granularity", () => {
                        const [firstDataset, ...otherDatasets] =
                            withThreeDatasets.dateDatasetRefsWithGranularities;
                        renderOpenedDropdown({
                            ...withThreeDatasets,
                            // only First has a Date granularity, so a relative period by date falls back
                            // to the default one on Second
                            dateDatasetRefsWithGranularities: [
                                {
                                    ...firstDataset,
                                    attributes: [
                                        ...firstDataset.attributes,
                                        {
                                            ref: idRef("first.date"),
                                            dfRef: idRef("first.date.df"),
                                            cacheIdentifier: "first.date",
                                            dateType: "GDC.time.date",
                                            label: "date",
                                            valuesPreview: "date_preview",
                                            chronologicalGranularity: "GDC.time.date",
                                        },
                                    ],
                                },
                                ...otherDatasets,
                            ],
                            filter: {
                                filterOption: {
                                    localIdentifier: "RELATIVE_FORM",
                                    type: "relativeForm",
                                    granularity: "GDC.time.date",
                                    from: -1,
                                    to: 0,
                                    name: "",
                                    visible: true,
                                },
                                excludeCurrentPeriod: false,
                            },
                        });
                        pickDataset(".s-second");

                        expect(getWarningPanel()).toBeInTheDocument();
                    });

                    it("goes away when a later dimension change has every granularity", () => {
                        renderOpenedDropdown(withThreeDatasets);

                        pickDataset(".s-second");
                        expect(
                            document.querySelector(".s-additional-filter-reset-warning"),
                        ).toBeInTheDocument();

                        // back on a dataset with Day of Week: the change is an edit, so the warning is dismissed
                        pickDataset(".s-first");
                        expect(getRows()).toHaveLength(2);
                        expect(
                            document.querySelector(".s-additional-filter-reset-warning"),
                        ).not.toBeInTheDocument();
                    });
                    it("reports only the filters the latest dimension change removes", () => {
                        renderOpenedDropdown(withThreeDatasets);

                        pickDataset(".s-second");
                        pickDataset(".s-third");

                        expect(getRows()).toHaveLength(1);
                        expect(
                            document.querySelector(".s-additional-filter-reset-warning"),
                        ).toBeInTheDocument();
                        expect(
                            document.querySelector(".s-additional-filter-reset-warnings"),
                        ).not.toBeInTheDocument();
                    });

                    it("goes away on adding the empty values filter", () => {
                        renderOpenedDropdown(withThreeDatasets);

                        pickDataset(".s-second");
                        expect(getWarningPanel()).toBeInTheDocument();

                        fireEvent.click(
                            document.querySelector(".s-adi-additional-date-granularities-dropdown-button"),
                        );
                        fireEvent.click(document.querySelector(".s-adi-empty-values-filter-item"));

                        expect(getWarningPanel()).not.toBeInTheDocument();
                    });
                });
            });
        });

        describe("selecting compare apply on measures", () => {
            it("should render OverTimeComparisonApplyOnDropdown when some comparison type is selected from types dropdown", () => {
                renderOpenedDropdown({
                    timeComparisonMeasures: ["m1"],
                });

                openDatePresetsDropdown();
                selectItemFromDropdownPortal(".s-date-presets-list .s-preset-absolute-form");

                openComparisonTypesDropdown();
                selectItemFromDropdownPortal(".s-compare-types-list .s-same_period_previous_year");

                expect(document.querySelector(".s-compare-apply-measures-button")).toBeInTheDocument();
            });

            it("should not render OverTimeComparisonApplyOnDropdown when nothing is selected from types dropdown", () => {
                renderOpenedDropdown({
                    timeComparisonMeasures: ["m1"],
                });

                openComparisonTypesDropdown();
                selectItemFromDropdownPortal(".s-compare-types-list .s-nothing");

                expect(document.querySelector(".s-compare-apply-measures-button")).not.toBeInTheDocument();
            });
        });

        describe("selecting comparison type", () => {
            it("should render OverTimeComparisonTypesDropdown", () => {
                renderOpenedDropdown({
                    timeComparisonMeasures: ["m1"],
                });

                expect(document.querySelector(".s-comparison-types-button")).toBeInTheDocument();
            });

            it("should render amount of given supported comparison types in dropdown including 'Nothing'", () => {
                const supportedTimeComparisonTypes = [
                    OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                    OverTimeComparisonTypes.PREVIOUS_PERIOD,
                ];
                renderOpenedDropdown({
                    supportedTimeComparisonTypes,
                });

                openComparisonTypesDropdown();

                const supportedCompareTypesIncludingNothing = 3;
                expect(document.querySelectorAll(".gd-list-item")).toHaveLength(
                    supportedCompareTypesIncludingNothing,
                );
            });

            describe("no comparison types warning message", () => {
                it("should render warning message when no comparison types are supported", () => {
                    renderOpenedDropdown({
                        supportedTimeComparisonTypes: [],
                    });
                    expect(document.querySelector(".s-date-filter-error-message")).toBeInTheDocument();
                });

                it("should not render warning message when some comparison types are supported", () => {
                    renderOpenedDropdown({
                        supportedTimeComparisonTypes: [OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR],
                    });

                    expect(document.querySelector(".s-date-filter-error-message")).not.toBeInTheDocument();
                });
            });

            it("should disable the comparison types when All time period is picked (default option)", () => {
                const supportedTimeComparisonTypes = [
                    OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR,
                    OverTimeComparisonTypes.PREVIOUS_PERIOD,
                ];
                renderOpenedDropdown({
                    supportedTimeComparisonTypes,
                });

                openComparisonTypesDropdown();

                expect(document.querySelector(".s-previous_period")).toHaveClass("is-disabled");
            });
        });

        describe("cancel", () => {
            it("should close the dropdown", () => {
                renderOpenedDropdown();

                fireEvent.click(document.querySelector(".s-date-filter-cancel"));
                expect(document.querySelector(".s-filter-picker")).not.toBeInTheDocument();
            });

            it("should call onClose when the dropdown is closed", () => {
                const onClose = vi.fn();
                renderOpenedDropdown({ onClose });

                fireEvent.click(document.querySelector(".s-date-filter-cancel"));
                expect(onClose).toBeCalled();
            });

            it("should not call onApply", () => {
                const onApply = vi.fn();
                renderOpenedDropdown({ onApply });

                fireEvent.click(document.querySelector(".s-date-filter-cancel"));
                expect(onApply).not.toHaveBeenCalled();
            });
        });
    });
});
