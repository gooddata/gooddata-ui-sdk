// (C) 2021-2026 GoodData Corporation

import { type ComponentType, type ReactNode } from "react";

import {
    type DashboardDateFilterOfAnyType,
    type DateFilterGranularity,
    type IDashboardDateFilter,
} from "@gooddata/sdk-model";
import { type IDateFilterButtonProps, type IDateFilterOptionsByType } from "@gooddata/sdk-ui-filters";
import { type OverlayPositionType } from "@gooddata/sdk-ui-kit";

/**
 * Defines the configuration of the DateFilter component.
 *
 * @public
 */
export interface IDashboardDateFilterConfig {
    /**
     * Granularities available in the Floating range form.
     * @alpha
     */
    availableGranularities: DateFilterGranularity[];

    /**
     * A {@link @gooddata/sdk-ui-filters#IDateFilterOptionsByType} configuration of the Date Filter.
     * @alpha
     */
    dateFilterOptions: IDateFilterOptionsByType;

    /**
     * Specify custom filter name. Defaults to "Date range" (or its localized equivalent).
     */
    customFilterName?: string;
}

/**
 * @public
 */
export interface IDashboardDateFilterProps {
    /**
     * Definition of filter to render.
     */
    filter: IDashboardDateFilter | undefined;

    /**
     * Definition of working filter used to render selected options.
     */
    workingFilter: IDashboardDateFilter | undefined;

    /**
     * When the user interacts with the filter and changes its value, it MUST use this callback to propagate the
     * new filter value.
     *
     * @param filter - new date filter value
     * @param dateFilterOptionLocalId - localId of the {@link @gooddata/sdk-backend-spi#IDateFilterOption} selected
     * @param isWorkingSelectionChange - determines if the change is in working filter state (staged for application but not applied yet)
     */
    onFilterChanged: (
        filter: IDashboardDateFilter | undefined,
        dateFilterOptionLocalId?: string,
        isWorkingSelectionChange?: boolean,
    ) => void;

    /**
     * Callback to be called when the user closes the filter dropdown.
     */
    onClose?: () => void;

    /**
     * Additional DateFilter configuration.
     */
    config: IDashboardDateFilterConfig;

    /**
     * Specify whether the filter should be readonly.
     */
    readonly?: boolean;

    /**
     * Specify whether dragging handle and grab cursor should be displayed on hover
     */
    isDraggable?: boolean;

    /**
     * Specify whether should render filter with open dropdown
     */
    autoOpen?: boolean;

    /**
     * Specify custom button component
     *
     * @alpha
     */
    ButtonComponent?: ComponentType<IDateFilterButtonProps>;

    /**
     * Specifies the overlay position type for the date filter dropdown.
     */
    overlayPositionType?: OverlayPositionType;

    /**
     * Optional tab identifier to read filter context from.
     * When provided, the filter will use configuration from this specific tab.
     * When undefined, uses the active tab (default behavior).
     *
     * @remarks
     * This is primarily used in automation/scheduling contexts where filters from
     * multiple tabs need to be displayed simultaneously.
     *
     * @internal
     */
    tabId?: string;

    /**
     * Custom content rendered at the end of the hint area of the static period (absolute range) form,
     * after the default date/time format hints.
     *
     * @alpha
     */
    customRangeHint?: ReactNode;
}

/**
 * @public
 */
export type CustomDashboardDateFilterComponent = ComponentType<IDashboardDateFilterProps>;

/**
 * Props of a date filter component that renders a date filter of any type, including the absolute date filter
 * with granularity.
 *
 * @alpha
 */
export interface IDashboardDateFilterOfAnyTypeProps extends Omit<
    IDashboardDateFilterProps,
    "filter" | "workingFilter" | "onFilterChanged"
> {
    /**
     * Definition of filter to render.
     */
    filter: DashboardDateFilterOfAnyType | undefined;

    /**
     * Definition of working filter used to render selected options.
     */
    workingFilter: DashboardDateFilterOfAnyType | undefined;

    /**
     * When the user interacts with the filter and changes its value, it MUST use this callback to propagate the
     * new filter value.
     *
     * @param filter - new date filter value
     * @param dateFilterOptionLocalId - localId of the {@link @gooddata/sdk-backend-spi#IDateFilterOption} selected
     * @param isWorkingSelectionChange - determines if the change is in working filter state (staged for application but not applied yet)
     */
    onFilterChanged: (
        filter: DashboardDateFilterOfAnyType | undefined,
        dateFilterOptionLocalId?: string,
        isWorkingSelectionChange?: boolean,
    ) => void;

    /**
     * Specify whether the filter may offer whole periods and propagate the absolute date filter with granularity.
     * Without it, the filter offers days only.
     */
    isAbsoluteDateFilterGranularityEnabled?: boolean;
}

/**
 * @alpha
 */
export type CustomDashboardDateFilterOfAnyTypeComponent = ComponentType<IDashboardDateFilterOfAnyTypeProps>;

/**
 * Props of {@link DefaultDashboardDateFilter}.
 *
 * @alpha
 */
export type IDefaultDashboardDateFilterProps =
    | (IDashboardDateFilterProps & { isAbsoluteDateFilterGranularityEnabled?: false })
    | IDashboardDateFilterOfAnyTypeProps;
