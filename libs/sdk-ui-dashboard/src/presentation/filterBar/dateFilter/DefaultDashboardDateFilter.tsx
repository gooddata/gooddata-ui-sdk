// (C) 2021-2026 GoodData Corporation

import { type ReactElement, useCallback, useMemo, useState } from "react";

import { useIntl } from "react-intl";

import {
    DashboardDateFilterConfigModeValues,
    type DashboardDateFilterOfAnyType,
    type ICatalogDateDataset,
    type ObjRef,
    areObjRefsEqual,
    dashboardFilterLocalIdentifier,
    dashboardFilterObjRef,
    isDashboardAbsoluteGranularityDateFilter,
    isDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";
import {
    DateFilter,
    type IDateFilterProps,
    type IFilterConfigurationProps,
    getLocalizedIcuDateFormatPattern,
} from "@gooddata/sdk-ui-filters";

import { dateFilterOptionToDashboardDateFilter } from "../../../_staging/dashboard/dashboardFilterConverter.js";
import { matchDateFilterToDateFilterOptionWithPreference } from "../../../_staging/dateFilterConfig/dateFilterOptionMapping.js";
import { periodPresetsForButton } from "../../../_staging/dateFilterConfig/periodPresets.js";
import { useDashboardSelector } from "../../../model/react/DashboardStoreProvider.js";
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
import { useCurrentDateFilterConfig } from "../../dragAndDrop/useCurrentDateFilterConfig.js";
import { getVisibilityIcon } from "../utils.js";

import { DateFilterConfigurationBody } from "./configuration/DateFilterConfigurationBody.js";
import { type IDefaultDashboardDateFilterProps } from "./types.js";

/**
 * Whether the date dimension relevant to the filter exposes the second-level attribute (`GDC.time.second`):
 * a dimension-scoped filter checks its own dataset, a common (dataset-less) filter checks whether any date
 * dimension has seconds enabled.
 */
function relevantDateDimensionHasSeconds(
    dateDatasets: ICatalogDateDataset[],
    dataSetRef: ObjRef | undefined,
): boolean {
    const datasetHasSeconds = (dateDataset: ICatalogDateDataset) =>
        dateDataset.dateAttributes.some((attribute) => attribute.granularity === "GDC.time.second");

    return dataSetRef
        ? dateDatasets.some((ds) => areObjRefsEqual(ds.dataSet.ref, dataSetRef) && datasetHasSeconds(ds))
        : dateDatasets.some(datasetHasSeconds);
}

/**
 * Default implementation of the date filter to use on the dashboard's filter bar.
 *
 * This will use the SDK's DateFilter with the button styled same as we have it today on KD.
 *
 * @alpha
 */
export function DefaultDashboardDateFilter(props: IDefaultDashboardDateFilterProps): ReactElement {
    const {
        filter,
        workingFilter,
        config,
        readonly,
        autoOpen,
        onClose,
        ButtonComponent,
        overlayPositionType,
        tabId,
        customRangeHint,
    } = props;
    const onAnyTypeFilterChanged =
        props.isAbsoluteDateFilterGranularityEnabled === true ? props.onFilterChanged : undefined;
    const onOldTypeFilterChanged =
        props.isAbsoluteDateFilterGranularityEnabled === true ? undefined : props.onFilterChanged;
    const onFilterChanged = useCallback(
        (
            changedFilter: DashboardDateFilterOfAnyType | undefined,
            dateFilterOptionLocalId?: string,
            isWorkingSelectionChange?: boolean,
        ) => {
            if (onAnyTypeFilterChanged) {
                onAnyTypeFilterChanged(changedFilter, dateFilterOptionLocalId, isWorkingSelectionChange);
            } else if (
                !isDashboardAbsoluteGranularityDateFilter(changedFilter) &&
                !isDashboardParameterizedDateFilter(changedFilter)
            ) {
                // the filter offers no whole periods and no periods in this case
                onOldTypeFilterChanged?.(changedFilter, dateFilterOptionLocalId, isWorkingSelectionChange);
            }
        },
        [onAnyTypeFilterChanged, onOldTypeFilterChanged],
    );
    const dataSet = filter ? dashboardFilterObjRef(filter) : undefined;
    const localIdentifier = filter ? dashboardFilterLocalIdentifier(filter) : undefined;
    const intl = useIntl();
    const settings = useDashboardSelector(selectSettings);
    const capabilities = useDashboardSelector(selectBackendCapabilities);
    const locale = useDashboardSelector(selectLocale);
    const isInEditMode = useDashboardSelector(selectIsInEditMode);
    const weekStart = useDashboardSelector(selectWeekStart);
    const isApplyAllAtOnceEnabledAndSet = useDashboardSelector(selectIsApplyFiltersAllAtOnceEnabledAndSet);
    const activeCalendars = useDashboardSelector(selectActiveCalendars);
    // The empty-values feature (the "Empty values" preset and the include/exclude toggle) is shown only when
    // the date filter config marks the option as visible. Hiding it via the config does not strip an
    // already-set emptyValueHandling - that value is still applied to executions.
    const enableEmptyDateValues = config.dateFilterOptions.emptyValues?.visible ?? true;
    const isAbsoluteDateFilterGranularityEnabled =
        !!settings.enableAbsoluteDateFilterGranularity && !!onAnyTypeFilterChanged;

    const allDateDatasets = useDashboardSelector(selectCatalogDateDatasets);
    const dateRangeParameters = useDashboardSelector(selectCatalogDateRangeParameters);
    let defaultDateFilterName: string;
    if (dataSet) {
        const dateDataSetName = allDateDatasets.find((ds) => areObjRefsEqual(ds.dataSet.ref, dataSet))
            ?.dataSet?.title;
        defaultDateFilterName = config.customFilterName ?? dateDataSetName ?? "";
    } else {
        defaultDateFilterName =
            config.customFilterName ?? intl.formatMessage({ id: "dateFilterDropdown.title" });
    }
    const { title, mode } = useCurrentDateFilterConfig(dataSet, defaultDateFilterName, tabId);
    const [lastSelectedOptionId, setLastSelectedOptionId] = useState("");

    const dateFilterOptions = useMemo(() => {
        const { emptyValues, ...rest } = config.dateFilterOptions;
        const periodPreset = rest.periodPreset ?? periodPresetsForButton(dateRangeParameters);
        return {
            ...rest,
            ...(enableEmptyDateValues && emptyValues ? { emptyValues } : {}),
            periodPreset: onAnyTypeFilterChanged
                ? periodPreset
                : periodPreset.map((period) => ({ ...period, visible: false })),
        };
    }, [config.dateFilterOptions, enableEmptyDateValues, dateRangeParameters, onAnyTypeFilterChanged]);

    const { dateFilterOption, excludeCurrentPeriod } = useMemo(
        () =>
            matchDateFilterToDateFilterOptionWithPreference(filter, dateFilterOptions, lastSelectedOptionId),
        [filter, dateFilterOptions, lastSelectedOptionId],
    );
    const { dateFilterOption: workingFilterOption, excludeCurrentPeriod: workingExcludeCurrentPeriod } =
        useMemo(
            () =>
                matchDateFilterToDateFilterOptionWithPreference(
                    workingFilter,
                    dateFilterOptions,
                    lastSelectedOptionId,
                ),
            [workingFilter, dateFilterOptions, lastSelectedOptionId],
        );
    const onApply = useCallback<NonNullable<IDateFilterProps["onApply"]>>(
        (option, exclude) => {
            setLastSelectedOptionId(option.localIdentifier);
            onFilterChanged(
                dateFilterOptionToDashboardDateFilter(option, exclude, dataSet, localIdentifier),
                option.localIdentifier,
            );
        },
        [onFilterChanged, dataSet, localIdentifier],
    );
    const onSelect = useCallback<NonNullable<IDateFilterProps["onSelect"]>>(
        (option, exclude) => {
            setLastSelectedOptionId(option.localIdentifier);
            onFilterChanged(
                dateFilterOptionToDashboardDateFilter(option, exclude, dataSet, localIdentifier),
                option.localIdentifier,
                true,
            );
        },
        [onFilterChanged, dataSet, localIdentifier],
    );
    const dateFormat = settings.formatLocale
        ? getLocalizedIcuDateFormatPattern(settings.formatLocale)
        : settings.responsiveUiDateFormat;

    const visibilityIcon = getVisibilityIcon(
        mode,
        isInEditMode,
        !!capabilities.supportsHiddenAndLockedFiltersOnUI,
        intl,
    );

    // Second-level relative granularities ship in the default config but are surfaced only when the
    // enableSecondGranularities feature flag is on AND the backend supports time granularities; otherwise
    // strip them from the tabs the relative form shows.
    const availableGranularities = useMemo(
        () =>
            settings.enableSecondGranularities && capabilities.supportsTimeGranularities
                ? config.availableGranularities
                : config.availableGranularities.filter((granularity) => granularity !== "GDC.time.second"),
        [
            config.availableGranularities,
            settings.enableSecondGranularities,
            capabilities.supportsTimeGranularities,
        ],
    );

    // Seconds precision in the absolute date filter time field is offered only when the backend supports time
    // granularities, the enableSecondGranularities feature flag is on, the config keeps the second (a dashboard
    // may hide it), and the relevant date dimension exposes the GDC.time.second attribute. This is a stricter,
    // dimension-aware gate than the relative form's seconds tab (which follows availableGranularities); the
    // absolute time field must not appear for a dimension that has no second attribute.
    const isSecondsForAbsoluteRangeEnabled =
        !!capabilities.supportsTimeGranularities &&
        !!settings.enableSecondGranularities &&
        config.availableGranularities.includes("GDC.time.second") &&
        relevantDateDimensionHasSeconds(allDateDatasets, dataSet);

    // The backend filters a time with minutes by the minute and a time with seconds by the second, never by the
    // hour, so the absolute range has time fields only with the minute or with the seconds above, as in
    // Analytical Designer. Whole days need neither.
    const isTimeForAbsoluteRangeEnabled =
        (!!capabilities.supportsTimeGranularities &&
            config.availableGranularities.includes("GDC.time.minute")) ||
        isSecondsForAbsoluteRangeEnabled;

    const isConfigurationEnabled =
        isInEditMode &&
        (!!capabilities.supportsHiddenAndLockedFiltersOnUI || !!capabilities.supportsMultipleDateFilters);

    const FilterConfigurationComponent = useMemo(() => {
        function ElementsSelect(props: IFilterConfigurationProps) {
            return (
                <DateFilterConfigurationBody
                    {...props}
                    intl={intl}
                    dateDataSet={dataSet}
                    defaultDateFilterName={defaultDateFilterName}
                />
            );
        }

        return ElementsSelect;
    }, [intl, dataSet, defaultDateFilterName]);

    return (
        <DateFilter
            excludeCurrentPeriod={excludeCurrentPeriod}
            selectedFilterOption={dateFilterOption}
            workingExcludeCurrentPeriod={
                isApplyAllAtOnceEnabledAndSet ? workingExcludeCurrentPeriod : undefined
            }
            workingSelectedFilterOption={isApplyAllAtOnceEnabledAndSet ? workingFilterOption : undefined}
            dateFilterMode={
                readonly
                    ? DashboardDateFilterConfigModeValues.READONLY
                    : DashboardDateFilterConfigModeValues.ACTIVE
            }
            filterOptions={dateFilterOptions}
            availableGranularities={availableGranularities}
            customFilterName={title}
            onApply={onApply}
            onSelect={isApplyAllAtOnceEnabledAndSet ? onSelect : undefined}
            dateFormat={dateFormat}
            locale={locale}
            isTimeForAbsoluteRangeEnabled={isTimeForAbsoluteRangeEnabled}
            isSecondsForAbsoluteRangeEnabled={isSecondsForAbsoluteRangeEnabled}
            isAbsoluteDateFilterGranularityEnabled={isAbsoluteDateFilterGranularityEnabled}
            isEditMode={isInEditMode}
            openOnInit={autoOpen}
            onClose={onClose}
            weekStart={weekStart}
            customIcon={visibilityIcon}
            showDropDownHeaderMessage={!dataSet}
            FilterConfigurationComponent={isConfigurationEnabled ? FilterConfigurationComponent : undefined}
            withoutApply={isApplyAllAtOnceEnabledAndSet}
            ButtonComponent={ButtonComponent}
            overlayPositionType={overlayPositionType}
            activeCalendars={activeCalendars}
            enableEmptyDateValues={enableEmptyDateValues}
            hideDisabledExclude
            customRangeHint={customRangeHint}
            shouldOverlayRelativeRangeMenu
        />
    );
}
