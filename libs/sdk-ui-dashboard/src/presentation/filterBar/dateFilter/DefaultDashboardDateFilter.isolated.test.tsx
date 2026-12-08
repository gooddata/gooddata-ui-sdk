// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
    type IDashboardDateFilter,
    type IDateRangeParameterMetadataObject,
    idRef,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";
import {
    type IDateFilterProps,
    type IUiAbsoluteGranularityDateFilterForm,
    type IUiPeriodPreset,
    type IUiRelativeDateFilterForm,
    isUiPeriodPreset,
} from "@gooddata/sdk-ui-filters";

import { selectBackendCapabilities } from "../../../model/store/backendCapabilities/backendCapabilitiesSelectors.js";
import {
    selectCatalogDateDatasets,
    selectCatalogDateRangeParameters,
} from "../../../model/store/catalog/catalogSelectors.js";
import {
    selectActiveCalendars,
    selectIsApplyFiltersAllAtOnceEnabledAndSet,
    selectLocale,
    selectSettings,
    selectWeekStart,
} from "../../../model/store/config/configSelectors.js";
import { selectIsInEditMode } from "../../../model/store/renderMode/renderModeSelectors.js";

import { DefaultDashboardDateFilter } from "./DefaultDashboardDateFilter.js";
import { type IDashboardDateFilterConfig, type IDefaultDashboardDateFilterProps } from "./types.js";

const { capturedDateFilterProps } = vi.hoisted(() => ({
    capturedDateFilterProps: { current: undefined as IDateFilterProps | undefined },
}));
const dateRangeParameters = vi.hoisted((): { current: IDateRangeParameterMetadataObject[] } => ({
    current: [],
}));
const applyAllAtOnce = vi.hoisted(() => ({ current: false }));

vi.mock("@gooddata/sdk-ui-filters", async (importOriginal) => {
    const original = await importOriginal<typeof import("@gooddata/sdk-ui-filters")>();
    return {
        ...original,
        DateFilter: (props: IDateFilterProps) => {
            capturedDateFilterProps.current = props;
            return null;
        },
    };
});

vi.mock("../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => selectorValues().get(selector),
}));

vi.mock("../../dragAndDrop/useCurrentDateFilterConfig.js", () => ({
    useCurrentDateFilterConfig: () => ({ title: "Date", mode: "active" }),
}));

function selectorValues(): Map<unknown, unknown> {
    return new Map<unknown, unknown>([
        [selectSettings, { enableAbsoluteDateFilterGranularity: true }],
        [selectBackendCapabilities, {}],
        [selectLocale, "en-US"],
        [selectIsInEditMode, false],
        [selectWeekStart, "Sunday"],
        [selectIsApplyFiltersAllAtOnceEnabledAndSet, applyAllAtOnce.current],
        [selectActiveCalendars, undefined],
        [selectCatalogDateDatasets, []],
        [selectCatalogDateRangeParameters, dateRangeParameters.current],
    ]);
}

const config: IDashboardDateFilterConfig = {
    availableGranularities: ["GDC.time.month", "GDC.time.year"],
    dateFilterOptions: {
        absoluteForm: {
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteForm",
            name: "",
            visible: true,
        },
        relativeForm: {
            localIdentifier: "RELATIVE_FORM",
            type: "relativeForm",
            name: "",
            visible: true,
        },
    },
};

const monthsOption: IUiAbsoluteGranularityDateFilterForm = {
    localIdentifier: "ABSOLUTE_FORM",
    type: "absoluteGranularityForm",
    name: "",
    visible: true,
    granularity: "GDC.time.month",
    from: "2026-01",
    to: "2026-03",
};

const lastYearOption: IUiRelativeDateFilterForm = {
    localIdentifier: "RELATIVE_FORM",
    type: "relativeForm",
    name: "",
    visible: true,
    granularity: "GDC.time.year",
    from: -1,
    to: -1,
};

function renderDateFilter(props: Partial<IDefaultDashboardDateFilterProps>) {
    return render(
        <IntlProvider locale="en-US" messages={{}} onError={() => {}}>
            <DefaultDashboardDateFilter
                {...({
                    filter: undefined,
                    workingFilter: undefined,
                    config,
                    ...props,
                } as IDefaultDashboardDateFilterProps)}
            />
        </IntlProvider>,
    );
}

describe("DefaultDashboardDateFilter", () => {
    beforeEach(() => {
        capturedDateFilterProps.current = undefined;
        dateRangeParameters.current = [];
        applyAllAtOnce.current = false;
    });

    it("notifies when the dropdown closes so a newly added filter is not reopened", () => {
        const onClose = vi.fn();
        renderDateFilter({ onFilterChanged: vi.fn(), autoOpen: true, onClose });

        expect(capturedDateFilterProps.current?.openOnInit).toBe(true);
        capturedDateFilterProps.current?.onClose?.();

        expect(onClose).toHaveBeenCalledOnce();
    });

    describe("with a period", () => {
        const parameter = idRef("fy_2026", "parameter");
        const fiscalYear: IDateRangeParameterMetadataObject = {
            type: "parameter",
            ref: parameter,
            id: "fy_2026",
            uri: "/parameters/fy_2026",
            title: "Fiscal year 2026",
            description: "",
            production: true,
            deprecated: false,
            unlisted: false,
            definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.month" } },
        };
        const selectedPeriod = () => {
            const option = capturedDateFilterProps.current?.selectedFilterOption;
            return isUiPeriodPreset(option) ? option : undefined;
        };

        const fiscalYearOption: IUiPeriodPreset = {
            type: "periodPreset",
            localIdentifier: "period_fy_2026",
            name: "Fiscal year 2026",
            visible: true,
            parameter,
            period: { granularity: "GDC.time.month" },
        };
        const configWithPeriods: IDashboardDateFilterConfig = {
            ...config,
            dateFilterOptions: { ...config.dateFilterOptions, periodPreset: [fiscalYearOption] },
        };

        it("lists the periods of the config and propagates a picked one", () => {
            const onFilterChanged = vi.fn();
            renderDateFilter({
                config: configWithPeriods,
                onFilterChanged,
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            expect(capturedDateFilterProps.current?.filterOptions.periodPreset).toEqual([fiscalYearOption]);
            capturedDateFilterProps.current?.onApply?.(fiscalYearOption, false);

            expect(onFilterChanged).toHaveBeenCalledWith(
                newDashboardParameterizedDateFilter(parameter),
                "period_fy_2026",
                undefined,
            );
        });

        it("selects the applied period of the config while another option is staged", () => {
            applyAllAtOnce.current = true;
            renderDateFilter({
                config: configWithPeriods,
                filter: newDashboardParameterizedDateFilter(parameter, { localIdentifier: "date" }),
                workingFilter: {
                    dateFilter: { type: "relative", granularity: "GDC.time.year", from: -1, to: -1 },
                },
                onFilterChanged: vi.fn(),
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            expect(capturedDateFilterProps.current?.selectedFilterOption).toEqual(fiscalYearOption);
            expect(capturedDateFilterProps.current?.workingSelectedFilterOption).toMatchObject({
                type: "relativeForm",
                granularity: "GDC.time.year",
            });
        });

        it("does not offer the periods of the config to a filter of the old type", () => {
            const onFilterChanged = vi.fn();
            renderDateFilter({ config: configWithPeriods, onFilterChanged });

            expect(capturedDateFilterProps.current?.filterOptions.periodPreset).toEqual([
                { ...fiscalYearOption, visible: false },
            ]);
            capturedDateFilterProps.current?.onApply?.(fiscalYearOption, false);
            expect(onFilterChanged).not.toHaveBeenCalled();
        });

        it("names the selected period by its title when the config lists no periods", () => {
            dateRangeParameters.current = [fiscalYear];
            renderDateFilter({ filter: newDashboardParameterizedDateFilter(parameter) });

            expect(selectedPeriod()).toMatchObject({ name: "Fiscal year 2026", visible: false });
        });

        it("names a period missing from the catalog by its id", () => {
            renderDateFilter({ filter: newDashboardParameterizedDateFilter(parameter) });

            expect(selectedPeriod()).toMatchObject({ name: "fy_2026" });
        });

        it("replaces the period of a date dataset keeping its local identifier", () => {
            const onFilterChanged = vi.fn();
            const dataSet = idRef("closed", "dataSet");
            renderDateFilter({
                filter: newDashboardParameterizedDateFilter(parameter, {
                    dataSet,
                    localIdentifier: "closed_date",
                }),
                onFilterChanged,
            });

            capturedDateFilterProps.current?.onApply?.(lastYearOption, false);

            expect(onFilterChanged).toHaveBeenCalledWith(
                expect.objectContaining({
                    dateFilter: expect.objectContaining({
                        type: "relative",
                        dataSet,
                        localIdentifier: "closed_date",
                    }),
                }),
                "RELATIVE_FORM",
                undefined,
            );
        });
    });

    describe("with whole periods enabled", () => {
        it("offers whole periods and propagates them", () => {
            const onFilterChanged = vi.fn();
            renderDateFilter({ onFilterChanged, isAbsoluteDateFilterGranularityEnabled: true });

            expect(capturedDateFilterProps.current?.isAbsoluteDateFilterGranularityEnabled).toBe(true);
            capturedDateFilterProps.current?.onApply?.(monthsOption, false);

            expect(onFilterChanged).toHaveBeenCalledWith(
                expect.objectContaining({
                    dashboardAbsoluteGranularityDateFilter: expect.objectContaining({
                        granularity: "GDC.time.month",
                        from: "2026-01",
                        to: "2026-03",
                    }),
                }),
                "ABSOLUTE_FORM",
                undefined,
            );
        });

        it("keeps the local identifier of the filter", () => {
            const onFilterChanged = vi.fn();
            renderDateFilter({
                filter: {
                    dashboardAbsoluteGranularityDateFilter: {
                        granularity: "GDC.time.year",
                        from: "2025",
                        localIdentifier: "date",
                    },
                },
                workingFilter: undefined,
                onFilterChanged,
                isAbsoluteDateFilterGranularityEnabled: true,
            });

            capturedDateFilterProps.current?.onApply?.(lastYearOption, false);

            expect(onFilterChanged).toHaveBeenCalledWith(
                expect.objectContaining({
                    dateFilter: expect.objectContaining({ type: "relative", localIdentifier: "date" }),
                }),
                "RELATIVE_FORM",
                undefined,
            );
        });
    });

    describe("without whole periods enabled", () => {
        it("does not offer whole periods", () => {
            renderDateFilter({ onFilterChanged: vi.fn() });

            expect(capturedDateFilterProps.current?.isAbsoluteDateFilterGranularityEnabled).toBe(false);
        });

        it("is not called with whole periods", () => {
            const onFilterChanged = vi.fn();
            renderDateFilter({ onFilterChanged });

            capturedDateFilterProps.current?.onApply?.(monthsOption, false);

            expect(onFilterChanged).not.toHaveBeenCalled();
        });

        it("is called with the old type", () => {
            const onFilterChanged = vi.fn<(filter: IDashboardDateFilter | undefined) => void>();
            renderDateFilter({ onFilterChanged });

            capturedDateFilterProps.current?.onApply?.(lastYearOption, false);

            expect(onFilterChanged).toHaveBeenCalledWith(
                expect.objectContaining({
                    dateFilter: expect.objectContaining({
                        type: "relative",
                        granularity: "GDC.time.year",
                        from: -1,
                        to: -1,
                    }),
                }),
                "RELATIVE_FORM",
                undefined,
            );
        });
    });
});
