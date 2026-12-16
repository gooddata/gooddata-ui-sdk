// (C) 2025-2026 GoodData Corporation

import { differenceBy } from "lodash-es";

import {
    type DashboardAttributeFilterSelectionType,
    DashboardParameterModeValues,
    type FilterContextItem,
    type IAbsoluteDateFilter,
    type IAbsoluteGranularityDateFilter,
    type IAutomationMetadataObject,
    type IAutomationVisibleFilter,
    type IDashboardExportParameter,
    type IDashboardParameter,
    type IDateRangeParameterMetadataObject,
    type IFilter,
    type IFilterableWidget,
    type IInsight,
    type IRelativeDateFilter,
    type IScalarParameterMetadataObject,
    areObjRefsEqual,
    dashboardFilterLocalIdentifier,
    filterContextItemsToDashboardFiltersByWidget,
    filterLocalIdentifier,
    idRef,
    isAbsoluteDateFilter,
    isAbsoluteGranularityDateFilter,
    isAllDashboardMeasureValueFilter,
    isAllValuesAttributeFilter,
    isAllValuesDashboardAttributeFilter,
    isAttributeFilter,
    isAttributeFilterWithSelection,
    isDashboardAttributeFilter,
    isDashboardCommonDateFilterOfAnyType,
    isDateFilterOfAnyType,
    isExportDefinitionVisualizationObjectRequestPayload,
    isInsightWidget,
    isLocalIdRef,
    isNegativeAttributeFilter,
    isParameterizedDateFilter,
    isPositiveAttributeFilter,
    isRelativeDateFilter,
    isSingleSelectionFilter,
} from "@gooddata/sdk-model";
import { _omit } from "@gooddata/util";

import {
    decodeParameterWireValue,
    getAutomationAlertFilters,
    getAutomationAlertParameters,
    getAutomationDashboardFilters,
    getAutomationDashboardFiltersByTab,
    getAutomationExportParametersByTab,
    getAutomationVisualizationFilters,
} from "../../../../../_staging/automation/index.js";
import {
    COMMON_DATE_FILTER_FALLBACK_LOCAL_IDENTIFIER,
    ensureCommonDateFilterLocalIdentifier,
} from "../../../../../_staging/dashboard/commonDateFilters.js";
import { automationPeriodParameterRefs } from "../../../../../_staging/dashboard/parameterizedDateFilters.js";
import { type ExtendedDashboardWidget } from "../../../../../model/types/layoutTypes.js";
import { isFilterTypeCompatibleWithSelectionType } from "../../../../../model/utils/attributeFilterSelectionTypeCompatibility.js";
import { type IDashboardFilter } from "../../../../../types.js";
import { useAutomationsContext } from "../../../contexts/AutomationsContext.js";
import { isNoopAllTimeDateFilterFixed } from "../../filters/index.js";
import { hasStaleAlertParameters } from "../automationParameters.js";
import { areFiltersEqual, isFilterIgnoredByWidget, isFilterMatch } from "../utils.js";

/**
 * Drops the date data set from the execution filter that stands for the dashboard's common date
 * filter, which is recognised by having none. Both sides of every comparison below pass through
 * this, so a saved filter and the dashboard's own filter are read the same way.
 */
export function sanitizeCommonDateFilter(
    filter: IDashboardFilter,
    commonDateFilterId?: string,
): IDashboardFilter {
    // Sanitize common date filters by removing date dataSet
    if (!isDateFilterOfAnyType(filter) || filterLocalIdentifier(filter) !== commonDateFilterId) {
        return filter;
    }
    if (isRelativeDateFilter(filter)) {
        return _omit(filter, "relativeDateFilter.dataSet") as IRelativeDateFilter;
    }
    if (isAbsoluteGranularityDateFilter(filter)) {
        return _omit(filter, "absoluteGranularityDateFilter.dataSet") as IAbsoluteGranularityDateFilter;
    }
    if (isAbsoluteDateFilter(filter)) {
        return _omit(filter, "absoluteDateFilter.dataSet") as IAbsoluteDateFilter;
    }
    if (isParameterizedDateFilter(filter)) {
        // Converted without a widget, the common date filter gets an empty data set ref, which
        // equals no ref, not even itself, so both sides of the comparison drop it.
        return _omit(filter, "parameterizedDateFilter.dataSet");
    }
    return filter;
}

// Without a widget the common date filter has no data set, and a period refuses to convert without one;
// this stand-in lets it convert, and sanitizeCommonDateFilter drops it again before any comparison.
const STAND_IN_FOR_NO_WIDGET: Partial<IFilterableWidget> = {
    dateDataSet: idRef("standInCommonDateDataSet", "dataSet"),
};

export function filtersToCompare(
    items: FilterContextItem[],
    widget?: ExtendedDashboardWidget,
): IDashboardFilter[] {
    return filterContextItemsToDashboardFiltersByWidget(
        items,
        (widget as IFilterableWidget | undefined) ?? STAND_IN_FOR_NO_WIDGET,
    );
}

// an alert stores the common date filter on the widget's data set, which the dashboard side drops
function sanitizeSavedCommonDateFilter(filter: IFilter, commonDateFilterId?: string): IFilter {
    return isDateFilterOfAnyType(filter) ? sanitizeCommonDateFilter(filter, commonDateFilterId) : filter;
}

function shouldSkipValidation(
    automationToEdit: IAutomationMetadataObject | undefined,
    widget: ExtendedDashboardWidget | undefined,
    savedDashboardFilters: FilterContextItem[] | undefined,
    savedDashboardFiltersByTab: Record<string, FilterContextItem[]> | undefined,
    emptyListIsUnfiltered: boolean,
): boolean {
    if (!automationToEdit) {
        return true;
    }
    // Handle case, when dashboard scheduled export filters are not saved (undefined === always use latest dashboard filters in the scheduled export)
    // An empty list means an unfiltered export. Neither has a stored filter to validate.
    // Also do not validate widgets that are not insight widgets
    if (widget) {
        return !isInsightWidget(widget);
    }
    const { visibleFilters, visibleFiltersByTab } = automationToEdit.metadata ?? {};
    // with the multiple attachments flag off, an empty list is validated as before
    const hasNoVisibleFilters = emptyListIsUnfiltered && !visibleFilters && !visibleFiltersByTab;
    return (
        isStoredWithoutFilters(savedDashboardFilters, hasNoVisibleFilters) &&
        Object.values(savedDashboardFiltersByTab ?? {}).every((filters) =>
            isStoredWithoutFilters(filters, hasNoVisibleFilters),
        )
    );
}

// An empty list is unfiltered. Only a schedule that stores no visible filters (made through the API) has
// nothing to validate: the dialog also saves [] when every chosen filter is All, and it still has to warn on drift.
function isStoredWithoutFilters(filters: unknown[] | undefined, hasNoVisibleFilters: boolean): boolean {
    return !filters || (filters.length === 0 && hasNoVisibleFilters);
}

function hasMatchingPerTabFormat(
    widget: ExtendedDashboardWidget | undefined,
    dashboardFiltersByTab: IAutomationFiltersPerTabData[],
    savedAutomationVisibleFiltersByTab: Record<string, IAutomationVisibleFilter[]> | undefined,
    savedDashboardFiltersByTab: Record<string, FilterContextItem[]> | undefined,
): boolean {
    return (
        !widget &&
        dashboardFiltersByTab.length > 1 &&
        Boolean(savedAutomationVisibleFiltersByTab) &&
        Boolean(savedDashboardFiltersByTab)
    );
}

function hasFormatMismatch(
    widget: ExtendedDashboardWidget | undefined,
    dashboardFiltersByTab: IAutomationFiltersPerTabData[],
    savedAutomationVisibleFiltersByTab: Record<string, IAutomationVisibleFilter[]> | undefined,
    savedDashboardFiltersByTab: Record<string, FilterContextItem[]> | undefined,
): boolean {
    const automationHasPerTabFilters = Boolean(
        savedAutomationVisibleFiltersByTab || savedDashboardFiltersByTab,
    );
    const dashboardHasPerTabFilters = !widget && dashboardFiltersByTab.length > 1;
    return automationHasPerTabFilters !== dashboardHasPerTabFilters;
}

export interface IAutomationValidationResult {
    isValid: boolean;
    hiddenFilterIsMissingInSavedFilters: boolean;
    hiddenFilterHasDifferentValueInSavedFilter: boolean;
    lockedFilterIsMissingInSavedFilters: boolean;
    lockedFilterHasDifferentValueInSavedFilter: boolean;
    ignoredFilterIsAppliedInSavedFilters: boolean;
    removedFilterIsAppliedInSavedFilters: boolean;
    commonDateFilterIsMissingInSavedVisibleFilters: boolean;
    visibleFilterIsMissingInSavedFilters: boolean;
    visibleFiltersAreMissing: boolean;
    incompatibleSelectionTypeIsAppliedInSavedFilters: boolean;
    /**
     * A stored parameter override is stale. A missing workspace parameter (its ref left the
     * catalog) is the shared signal for both flows; export schedules additionally flag a removed
     * tab or a `readonly`/`hidden` parameter whose pinned value drifted from the dashboard.
     */
    parametersAreStale?: boolean;
    /**
     * Filter staleness in isolation — kept separate because `isValid` folds it together with
     * {@link parametersAreStale}, so a filters-only repair can't recover it from `!isValid`.
     */
    filtersAreStale?: boolean;
}

const defaultValidState: IAutomationValidationResult = {
    isValid: true,
    hiddenFilterIsMissingInSavedFilters: false,
    hiddenFilterHasDifferentValueInSavedFilter: false,
    lockedFilterIsMissingInSavedFilters: false,
    lockedFilterHasDifferentValueInSavedFilter: false,
    ignoredFilterIsAppliedInSavedFilters: false,
    removedFilterIsAppliedInSavedFilters: false,
    commonDateFilterIsMissingInSavedVisibleFilters: false,
    visibleFilterIsMissingInSavedFilters: false,
    visibleFiltersAreMissing: false,
    incompatibleSelectionTypeIsAppliedInSavedFilters: false,
    parametersAreStale: false,
};

/**
 * A widget that a widget export of an automation sends, with its insight and the tab it is on.
 */
export interface IAutomationExportWidget {
    widget: ExtendedDashboardWidget;
    insight?: IInsight;
    tabId?: string;
}

export function useValidateExistingAutomationFilters({
    automationToEdit,
    widget,
    insight,
    exportWidgets,
}: {
    automationToEdit?: IAutomationMetadataObject;
    widget?: ExtendedDashboardWidget;
    insight?: IInsight;
    /**
     * The widgets of the dashboard. Without a widget, a scheduled export that stores its filters only in
     * its widget exports is validated against them; without them it is not validated.
     */
    exportWidgets?: IAutomationExportWidget[];
}): IAutomationValidationResult {
    const {
        lockedFilters,
        hiddenFilters,
        availableFilters: dashboardFilters,
        commonDateFilterId,
        automationFiltersByTab: dashboardFiltersByTab,
        attributeFilterSelectionTypeMap: selectionTypeMap,
        attributeFilterSelectionTypeMapByTab: selectionTypeMapByTab,
        parameters: {
            enabled: parametersEnabled,
            catalog: catalogParameters,
            catalogIsLoaded: catalogParametersIsLoaded,
            dateRangeCatalog: catalogDateRangeParameters,
            dateRangeCatalogIsLoaded: catalogDateRangeParametersIsLoaded,
            dashboardParametersByTab,
        },
        tabIds,
        widgetLocalIdToTabIdMap: widgetTabMap,
        features: { enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();

    // A widget export covers exactly the widget's current tab, so its stored overrides must live under
    // that tab; a dashboard export covers every tab. Resolved here so the validator can flag a widget
    // whose stored override was orphaned under its previous tab after a move.
    const widgetTabId = widget?.localIdentifier ? widgetTabMap[widget.localIdentifier] : undefined;

    // Before the catalog loads, every stored ref looks removed — treat loading as not-stale.
    const parametersAreStale =
        parametersEnabled && catalogParametersIsLoaded
            ? validateExistingAutomationParameters({
                  storedParametersByTab: getAutomationExportParametersByTab(automationToEdit),
                  catalog: catalogParameters,
                  dashboardParametersByTab,
                  existingTabIds: new Set(tabIds),
                  widgetTabId,
              }) || validateExistingAutomationAlertParameters(automationToEdit, catalogParameters)
            : false;

    // Same reasoning as above: an unloaded date range catalog makes every saved period look deleted.
    const periodsAreStale = catalogDateRangeParametersIsLoaded
        ? validateExistingAutomationPeriods(automationToEdit, catalogDateRangeParameters)
        : false;

    // An alert that records its common date filter gave it a local identifier when it had none, so the
    // dashboard's common date filter is matched by that one.
    const commonDateFilterIsNamed = !!automationToEdit?.metadata?.commonDateFilter;
    const named = (filters: FilterContextItem[]) =>
        commonDateFilterIsNamed ? ensureCommonDateFilterLocalIdentifier(filters) : filters;

    const filterValidation = resolveFilterValidation({
        automationToEdit,
        widget,
        insight,
        exportWidgets,
        lockedFilters: named(lockedFilters),
        hiddenFilters: named(hiddenFilters),
        dashboardFilters: named(dashboardFilters),
        commonDateFilterId: commonDateFilterIsNamed
            ? (commonDateFilterId ?? COMMON_DATE_FILTER_FALLBACK_LOCAL_IDENTIFIER)
            : commonDateFilterId,
        dashboardFiltersByTab,
        selectionTypeMap,
        selectionTypeMapByTab,
        emptyListIsUnfiltered: enableScheduledExportMultipleAttachments,
    });

    // Parameter staleness is resolved at this single hook boundary and folded into the filter result
    // exactly once; the pure filter validators below never deal with the parameter concept.
    // A deleted period is a property of a saved filter, so it joins the filter side of the fold and
    // the "apply latest filters" repair replaces the filter that reads it.
    return {
        ...filterValidation,
        isValid: filterValidation.isValid && !parametersAreStale && !periodsAreStale,
        parametersAreStale,
        filtersAreStale: !filterValidation.isValid || periodsAreStale,
    };
}

interface IFilterValidationInput {
    automationToEdit?: IAutomationMetadataObject;
    widget?: ExtendedDashboardWidget;
    insight?: IInsight;
    exportWidgets?: IAutomationExportWidget[];
    lockedFilters: FilterContextItem[];
    hiddenFilters: FilterContextItem[];
    dashboardFilters: FilterContextItem[];
    commonDateFilterId?: string;
    dashboardFiltersByTab: IAutomationFiltersPerTabData[];
    selectionTypeMap?: Map<string, DashboardAttributeFilterSelectionType | undefined>;
    selectionTypeMapByTab?: Record<string, Map<string, DashboardAttributeFilterSelectionType | undefined>>;
    /** Whether an empty stored filter list of a schedule without visible filters is left unvalidated (multiple attachments flag). */
    emptyListIsUnfiltered?: boolean;
}

/**
 * Resolves the filter-only validation result (no parameter staleness) for an existing automation.
 * Pure: it takes everything the hook already read from the store, so the early-return branching stays
 * testable and free of React hooks.
 */
function resolveFilterValidation(input: IFilterValidationInput): IAutomationValidationResult {
    const { automationToEdit, widget, exportWidgets } = input;
    // without a dashboard export, the metadata keeps the selection that the widget exports store only in part
    const savedDashboardFilters =
        getAutomationDashboardFilters(automationToEdit) ??
        (widget ? undefined : automationToEdit?.metadata?.selectedFilters);
    const savedDashboardFiltersByTab =
        getAutomationDashboardFiltersByTab(automationToEdit) ??
        (widget ? undefined : automationToEdit?.metadata?.selectedFiltersByTab);

    if (!automationToEdit || widget || !exportWidgets) {
        return resolveSelectionValidation(input, savedDashboardFilters, savedDashboardFiltersByTab);
    }
    const widgetExportsValidation = validateWidgetExportFilters({
        automationToEdit,
        exportWidgets,
        lockedFilters: input.lockedFilters,
        hiddenFilters: input.hiddenFilters,
        dashboardFilters: input.dashboardFilters,
        commonDateFilterId: input.commonDateFilterId,
        dashboardFiltersByTab: input.dashboardFiltersByTab,
        selectionTypeMap: input.selectionTypeMap,
        selectionTypeMapByTab: input.selectionTypeMapByTab,
    });
    if (!savedDashboardFilters && !savedDashboardFiltersByTab) {
        return widgetExportsValidation;
    }
    return mergeValidationResults([
        resolveSelectionValidation(input, savedDashboardFilters, savedDashboardFiltersByTab),
        widgetExportsValidation,
    ]);
}

/**
 * Validates the selection of the automation: the filters of a widget automation, or the dashboard
 * selection of a schedule.
 */
function resolveSelectionValidation(
    {
        automationToEdit,
        widget,
        insight,
        lockedFilters,
        hiddenFilters,
        dashboardFilters,
        commonDateFilterId,
        dashboardFiltersByTab,
        selectionTypeMap,
        selectionTypeMapByTab,
        emptyListIsUnfiltered = false,
    }: IFilterValidationInput,
    savedDashboardFilters: FilterContextItem[] | undefined,
    savedDashboardFiltersByTab: Record<string, FilterContextItem[]> | undefined,
): IAutomationValidationResult {
    const savedAutomationVisibleFilters = automationToEdit?.metadata?.visibleFilters;
    const savedAutomationVisibleFiltersByTab = automationToEdit?.metadata?.visibleFiltersByTab;

    const ignoredFilters = widget ? dashboardFilters.filter((f) => isFilterIgnoredByWidget(f, widget)) : [];

    const { executionFilters: savedScheduleFilters, filterContextItems: savedScheduleFilterContextItems } =
        getAutomationVisualizationFilters(automationToEdit);
    const savedAlertFilters = getAutomationAlertFilters(automationToEdit);

    if (
        shouldSkipValidation(
            automationToEdit,
            widget,
            savedDashboardFilters,
            savedDashboardFiltersByTab,
            emptyListIsUnfiltered,
        )
    ) {
        return defaultValidState;
    }

    // Check for matching format scenario: both automation and dashboard have per-tab structure
    // When both have per-tab structure, validate tab by tab
    if (
        hasMatchingPerTabFormat(
            widget,
            dashboardFiltersByTab,
            savedAutomationVisibleFiltersByTab,
            savedDashboardFiltersByTab,
        )
    ) {
        return validateExistingAutomationFiltersPerTab({
            savedDashboardFiltersByTab: savedDashboardFiltersByTab!,
            savedAutomationVisibleFiltersByTab: savedAutomationVisibleFiltersByTab!,
            dashboardFiltersPerTab: dashboardFiltersByTab,
            commonDateFilterId,
            selectionTypeMapByTab,
        });
    }

    // Handle migration scenarios where formats don't match
    // If there's a format mismatch (automation saved with different structure than current dashboard),
    // mark as invalid - user needs to apply latest filters to migrate to the new structure
    if (
        hasFormatMismatch(
            widget,
            dashboardFiltersByTab,
            savedAutomationVisibleFiltersByTab,
            savedDashboardFiltersByTab,
        )
    ) {
        return {
            ...defaultValidState,
            isValid: false,
            visibleFiltersAreMissing: true,
        };
    }

    const savedDashboardFiltersAsExecutionFilters = filtersToCompare(savedDashboardFilters ?? []).map(
        (filter): IDashboardFilter => sanitizeCommonDateFilter(filter, commonDateFilterId),
    );

    const savedScheduleFiltersAsExecutionFilters =
        savedScheduleFilterContextItems === undefined
            ? undefined
            : filtersToCompare(savedScheduleFilterContextItems).map((filter): IDashboardFilter =>
                  sanitizeCommonDateFilter(filter, commonDateFilterId),
              );

    // without a widget, a widget export leaves out the filters its own widget ignores
    const savedAutomationFilters =
        !widget && savedDashboardFilters
            ? savedDashboardFiltersAsExecutionFilters
            : (savedScheduleFilters ??
              savedScheduleFiltersAsExecutionFilters ??
              savedAlertFilters ??
              savedDashboardFiltersAsExecutionFilters);

    return validateExistingAutomationFilters({
        savedAutomationFilters,
        savedAutomationVisibleFilters,
        hiddenFilters,
        lockedFilters,
        ignoredFilters,
        dashboardFilters,
        widget,
        insight,
        selectionTypeMap,
        commonDateFilterId,
    });
}

/**
 * Validates each widget export that stores at least one filter against its own widget, as a widget
 * automation is validated. An empty list exports the data unfiltered, so there is nothing to validate.
 * An export whose widget is no longer on the dashboard is left out.
 */
function validateWidgetExportFilters({
    automationToEdit,
    exportWidgets,
    lockedFilters,
    hiddenFilters,
    dashboardFilters,
    commonDateFilterId,
    dashboardFiltersByTab,
    selectionTypeMap,
    selectionTypeMapByTab,
}: {
    automationToEdit: IAutomationMetadataObject;
    exportWidgets: IAutomationExportWidget[];
    lockedFilters: FilterContextItem[];
    hiddenFilters: FilterContextItem[];
    dashboardFilters: FilterContextItem[];
    commonDateFilterId?: string;
    dashboardFiltersByTab: IAutomationFiltersPerTabData[];
    selectionTypeMap?: Map<string, DashboardAttributeFilterSelectionType | undefined>;
    selectionTypeMapByTab?: Record<string, Map<string, DashboardAttributeFilterSelectionType | undefined>>;
}): IAutomationValidationResult {
    const { visibleFilters, visibleFiltersByTab } = automationToEdit.metadata ?? {};
    const results = (automationToEdit.exportDefinitions ?? []).flatMap((exportDefinition) => {
        const { requestPayload } = exportDefinition;
        if (
            !isExportDefinitionVisualizationObjectRequestPayload(requestPayload) ||
            isStoredWithoutFilters(requestPayload.content.filters, !visibleFilters && !visibleFiltersByTab)
        ) {
            return [];
        }
        const exportWidget = exportWidgets.find(
            ({ widget }) => widget.identifier === requestPayload.content.widget,
        );
        if (!exportWidget) {
            return [];
        }
        const { widget, insight, tabId } = exportWidget;
        const tab =
            dashboardFiltersByTab.length > 1
                ? dashboardFiltersByTab.find((candidate) => candidate.tabId === tabId)
                : undefined;
        const widgetDashboardFilters = tab?.availableFilters ?? dashboardFilters;
        // the available filters of a tab leave out the hidden ones, which a widget can ignore too
        const ignoredFilters = (tab?.allFilters ?? dashboardFilters).filter((filter) =>
            isFilterIgnoredByWidget(filter, widget),
        );
        const ignoredFilterIds = new Set(ignoredFilters.map(dashboardFilterLocalIdentifier));
        const { executionFilters, filterContextItems } = getAutomationVisualizationFilters({
            ...automationToEdit,
            exportDefinitions: [exportDefinition],
        });
        const savedVisibleFilters = (tabId ? visibleFiltersByTab?.[tabId] : undefined) ?? visibleFilters;
        return [
            validateExistingAutomationFilters({
                savedAutomationFilters:
                    executionFilters ??
                    filtersToCompare(filterContextItems ?? []).map((filter): IDashboardFilter =>
                        sanitizeCommonDateFilter(filter, commonDateFilterId),
                    ),
                // the visible filters cover the whole dashboard, so the export leaves out those its widget ignores
                savedAutomationVisibleFilters: savedVisibleFilters?.filter(
                    ({ localIdentifier }) => !ignoredFilterIds.has(localIdentifier),
                ),
                hiddenFilters: tab?.hiddenFilters ?? hiddenFilters,
                lockedFilters: tab?.lockedFilters ?? lockedFilters,
                ignoredFilters,
                dashboardFilters: widgetDashboardFilters,
                existingFilters: tab?.allFilters,
                widget,
                insight,
                selectionTypeMap: tab ? selectionTypeMapByTab?.[tab.tabId] : selectionTypeMap,
                commonDateFilterId,
            }),
        ];
    });
    return mergeValidationResults(results);
}

//
// Validations
//

/**
 * Flags stale stored parameter overrides for an existing automation: a ref that left the workspace
 * catalog, a tab that no longer exists, or a `readonly`/`hidden` parameter whose pinned value
 * drifted from the current dashboard. `active` parameters are user-owned, so their drift is allowed.
 */
export function validateExistingAutomationParameters({
    storedParametersByTab,
    catalog,
    dashboardParametersByTab,
    existingTabIds,
    widgetTabId,
}: {
    storedParametersByTab: Record<string, IDashboardExportParameter[]> | undefined;
    catalog: IScalarParameterMetadataObject[];
    dashboardParametersByTab: Record<string, IDashboardParameter[]>;
    existingTabIds: Set<string>;
    /**
     * For widget schedules, the widget's current tab. A stored override under any other tab is
     * orphaned (the widget was moved) and flagged stale. Undefined for dashboard schedules and when
     * the tab can't be resolved, where every existing tab is accepted.
     */
    widgetTabId?: string;
}): boolean {
    if (!storedParametersByTab) {
        return false;
    }
    const workspaceById = new Map(catalog.map((parameter) => [parameter.id, parameter]));
    for (const [tabId, storedParameters] of Object.entries(storedParametersByTab)) {
        const tabIsValid = widgetTabId === undefined ? existingTabIds.has(tabId) : tabId === widgetTabId;
        if (!tabIsValid) {
            return true;
        }
        const dashboardById = new Map(
            (dashboardParametersByTab[tabId] ?? []).map((parameter) => [parameter.ref.identifier, parameter]),
        );
        for (const stored of storedParameters) {
            const workspaceParameter = workspaceById.get(stored.id);
            if (!workspaceParameter) {
                return true;
            }
            if ((stored.parameterType ?? "NUMBER") !== workspaceParameter.definition.type) {
                return true;
            }
            const dashboardParameter = dashboardById.get(stored.id);
            const mode = dashboardParameter?.mode ?? DashboardParameterModeValues.ACTIVE;
            const isPinnedByAuthor =
                mode === DashboardParameterModeValues.READONLY ||
                mode === DashboardParameterModeValues.HIDDEN;
            if (!isPinnedByAuthor) {
                continue;
            }
            const currentValue = dashboardParameter?.value ?? workspaceParameter.definition.defaultValue;
            // Normalize BOTH sides through the definition: NUMBER rows compare numerically (a
            // non-canonical stored encoding like "1.50" is not drift) and a type-loose persisted
            // dashboard value (e.g. a STRING pin stored as a JSON number) is not drift either.
            // `undefined` means undecodable — either side undecodable is drift, so two malformed
            // values cannot validate as "still matching".
            const decodedStored = decodeParameterWireValue(workspaceParameter.definition, stored.value);
            const decodedCurrent = decodeParameterWireValue(workspaceParameter.definition, currentValue);
            const valueDrifted =
                decodedStored === undefined ||
                decodedCurrent === undefined ||
                decodedStored !== decodedCurrent;
            if (valueDrifted) {
                return true;
            }
        }
    }
    return false;
}

/**
 * Flags a saved period (a date filter whose range comes from a date range parameter) whose
 * parameter left the workspace catalog. Such a filter can no longer be applied, so its automation's
 * saved filters are stale. Call only with a loaded catalog.
 */
function validateExistingAutomationPeriods(
    automationToEdit: IAutomationMetadataObject | undefined,
    dateRangeCatalog: IDateRangeParameterMetadataObject[],
): boolean {
    return automationPeriodParameterRefs(automationToEdit).some(
        (parameter) => !dateRangeCatalog.some((candidate) => areObjRefsEqual(candidate.ref, parameter)),
    );
}

/**
 * Sibling of {@link validateExistingAutomationParameters} for the alert path.
 */
function validateExistingAutomationAlertParameters(
    automationToEdit: IAutomationMetadataObject | undefined,
    catalog: IScalarParameterMetadataObject[],
): boolean {
    return hasStaleAlertParameters(getAutomationAlertParameters(automationToEdit), catalog);
}

/**
 * Validate existing automation filters against current dashboard filter context and optionally saved widget / insight.
 * Check for inconsistencies, that could lead to unwanted results when editing existing automation.
 *
 * What can happen:
 * - Hidden filter value on the dashboard is different from the saved automation filter value, or it is missing
 * - Locked filter value on the dashboard is different from the saved automation filter value, or it is missing
 * - Some insight filter is missing in the saved automation, or it has different value
 * - Ignored filter is applied in the saved automation
 * - Removed filter is applied in the saved automation
 * - Attribute filter display form has changed
 * - Common non all-time date filter is missing in the saved automation visible filters
 * - Visible filter is missing in the saved automation filters
 */
export function validateExistingAutomationFilters({
    savedAutomationFilters,
    savedAutomationVisibleFilters,
    hiddenFilters,
    lockedFilters,
    ignoredFilters,
    dashboardFilters,
    existingFilters = dashboardFilters,
    widget,
    insight,
    selectionTypeMap,
    commonDateFilterId,
}: {
    savedAutomationFilters: IFilter[];
    savedAutomationVisibleFilters: undefined | IAutomationVisibleFilter[];
    hiddenFilters: FilterContextItem[];
    lockedFilters: FilterContextItem[];
    ignoredFilters: FilterContextItem[];
    dashboardFilters: FilterContextItem[];
    /**
     * Filters the dashboard still has, hidden ones included; a stored filter missing here was removed.
     * Defaults to `dashboardFilters`, which already include the hidden ones without tabs.
     */
    existingFilters?: FilterContextItem[];
    widget?: ExtendedDashboardWidget;
    insight?: IInsight;
    selectionTypeMap?: Map<string, DashboardAttributeFilterSelectionType | undefined>;
    /**
     * Local identifier of the dashboard's common date filter. The saved filters reach this
     * function already sanitized by it, so the dashboard's own filters have to be sanitized the
     * same way before they are compared.
     */
    commonDateFilterId?: string;
}): IAutomationValidationResult {
    const insightFilters = insight?.insight.filters ?? [];

    const { hiddenFilterIsMissingInSavedFilters, hiddenFilterHasDifferentValueInSavedFilter } =
        validateHiddenFilters(
            savedAutomationFilters,
            hiddenFilters,
            ignoredFilters,
            widget,
            commonDateFilterId,
        );

    const { lockedFilterIsMissingInSavedFilters, lockedFilterHasDifferentValueInSavedFilter } =
        validateLockedFilters(
            savedAutomationFilters,
            lockedFilters,
            ignoredFilters,
            widget,
            commonDateFilterId,
        );

    const { ignoredFilterIsAppliedInSavedFilters } = validateIgnoredFilters(
        savedAutomationFilters,
        ignoredFilters,
        widget,
    );

    const { removedFilterIsAppliedInSavedFilters } = validateRemovedFilters(
        savedAutomationFilters,
        existingFilters,
        insightFilters,
        widget,
    );

    const { incompatibleSelectionTypeIsAppliedInSavedFilters } = validateSelectionTypeFilters(
        savedAutomationFilters,
        selectionTypeMap,
    );

    const {
        commonDateFilterIsMissingInSavedVisibleFilters,
        visibleFilterIsMissingInSavedFilters,
        visibleFiltersAreMissing,
    } = validateVisibleFilters(
        savedAutomationFilters,
        savedAutomationVisibleFilters,
        dashboardFilters,
        ignoredFilters,
        hiddenFilters,
    );

    const isValid = [
        hiddenFilterIsMissingInSavedFilters,
        hiddenFilterHasDifferentValueInSavedFilter,
        lockedFilterIsMissingInSavedFilters,
        lockedFilterHasDifferentValueInSavedFilter,
        ignoredFilterIsAppliedInSavedFilters,
        removedFilterIsAppliedInSavedFilters,
        commonDateFilterIsMissingInSavedVisibleFilters,
        visibleFilterIsMissingInSavedFilters,
        visibleFiltersAreMissing,
        incompatibleSelectionTypeIsAppliedInSavedFilters,
    ].every((validationError) => validationError === false);

    return {
        isValid,
        hiddenFilterIsMissingInSavedFilters,
        hiddenFilterHasDifferentValueInSavedFilter,
        lockedFilterIsMissingInSavedFilters,
        lockedFilterHasDifferentValueInSavedFilter,
        ignoredFilterIsAppliedInSavedFilters,
        removedFilterIsAppliedInSavedFilters,
        commonDateFilterIsMissingInSavedVisibleFilters,
        visibleFilterIsMissingInSavedFilters,
        visibleFiltersAreMissing,
        incompatibleSelectionTypeIsAppliedInSavedFilters,
    };
}

export interface IAutomationFiltersPerTabData {
    tabId: string;
    availableFilters: FilterContextItem[];
    hiddenFilters: FilterContextItem[];
    lockedFilters: FilterContextItem[];
    allFilters: FilterContextItem[];
}

/**
 * Validate existing automation filters for dashboards with per-tab filter structure.
 * Validates each tab's filters and aggregates results - if any tab is invalid, the whole automation is invalid.
 */
export function validateExistingAutomationFiltersPerTab({
    savedDashboardFiltersByTab,
    savedAutomationVisibleFiltersByTab,
    dashboardFiltersPerTab,
    commonDateFilterId,
    selectionTypeMapByTab,
}: {
    savedDashboardFiltersByTab: Record<string, FilterContextItem[]>;
    savedAutomationVisibleFiltersByTab: Record<string, IAutomationVisibleFilter[]>;
    dashboardFiltersPerTab: IAutomationFiltersPerTabData[];
    commonDateFilterId?: string;
    selectionTypeMapByTab?: Record<string, Map<string, DashboardAttributeFilterSelectionType | undefined>>;
}): IAutomationValidationResult {
    const tabValidationResults = Object.entries(savedDashboardFiltersByTab).map(([tabId, tabFilters]) => {
        const tabVisibleFilters = savedAutomationVisibleFiltersByTab[tabId] ?? [];
        const tabData = dashboardFiltersPerTab.find((t) => t.tabId === tabId);

        if (!tabData) {
            // Tab no longer exists - mark as invalid
            return {
                ...defaultValidState,
                isValid: false,
                removedFilterIsAppliedInSavedFilters: true,
            };
        }

        const savedTabFiltersAsExecutionFilters = filtersToCompare(tabFilters).map(
            (filter): IDashboardFilter => sanitizeCommonDateFilter(filter, commonDateFilterId),
        );

        // Validate this tab's filters against THIS TAB's dashboard configuration
        return validateExistingAutomationFilters({
            savedAutomationFilters: savedTabFiltersAsExecutionFilters,
            savedAutomationVisibleFilters: tabVisibleFilters,
            hiddenFilters: tabData.hiddenFilters,
            lockedFilters: tabData.lockedFilters,
            ignoredFilters: [],
            dashboardFilters: tabData.availableFilters,
            // The tab's available filters leave the hidden ones out, but an automation stores them.
            existingFilters: tabData.allFilters,
            widget: undefined,
            insight: undefined,
            selectionTypeMap: selectionTypeMapByTab?.[tabId],
            commonDateFilterId,
        });
    });

    // if any tab is invalid, the whole automation is invalid
    return mergeValidationResults(tabValidationResults);
}

/**
 * Combines the validation results of the parts of an automation: it is invalid when any part is.
 */
function mergeValidationResults(results: IAutomationValidationResult[]): IAutomationValidationResult {
    return results.reduce<IAutomationValidationResult>(
        (aggregated, result) => ({
            isValid: aggregated.isValid && result.isValid,
            hiddenFilterIsMissingInSavedFilters:
                aggregated.hiddenFilterIsMissingInSavedFilters || result.hiddenFilterIsMissingInSavedFilters,
            hiddenFilterHasDifferentValueInSavedFilter:
                aggregated.hiddenFilterHasDifferentValueInSavedFilter ||
                result.hiddenFilterHasDifferentValueInSavedFilter,
            lockedFilterIsMissingInSavedFilters:
                aggregated.lockedFilterIsMissingInSavedFilters || result.lockedFilterIsMissingInSavedFilters,
            lockedFilterHasDifferentValueInSavedFilter:
                aggregated.lockedFilterHasDifferentValueInSavedFilter ||
                result.lockedFilterHasDifferentValueInSavedFilter,
            ignoredFilterIsAppliedInSavedFilters:
                aggregated.ignoredFilterIsAppliedInSavedFilters ||
                result.ignoredFilterIsAppliedInSavedFilters,
            removedFilterIsAppliedInSavedFilters:
                aggregated.removedFilterIsAppliedInSavedFilters ||
                result.removedFilterIsAppliedInSavedFilters,
            commonDateFilterIsMissingInSavedVisibleFilters:
                aggregated.commonDateFilterIsMissingInSavedVisibleFilters ||
                result.commonDateFilterIsMissingInSavedVisibleFilters,
            visibleFilterIsMissingInSavedFilters:
                aggregated.visibleFilterIsMissingInSavedFilters ||
                result.visibleFilterIsMissingInSavedFilters,
            visibleFiltersAreMissing: aggregated.visibleFiltersAreMissing || result.visibleFiltersAreMissing,
            incompatibleSelectionTypeIsAppliedInSavedFilters:
                aggregated.incompatibleSelectionTypeIsAppliedInSavedFilters ||
                result.incompatibleSelectionTypeIsAppliedInSavedFilters,
        }),
        defaultValidState,
    );
}

/**
 * Validates saved automation filters against current dashboard filter context hidden filters.
 * If we are editing saved automation, and in the meantime, some hidden filter was added to the original filter context,
 * or its value has changed, it likely means that also execution filters of the automation should be updated with the changes.
 */
function validateHiddenFilters(
    savedAutomationFilters: IFilter[],
    hiddenFilters: FilterContextItem[],
    ignoredFilters: FilterContextItem[],
    widget?: ExtendedDashboardWidget,
    commonDateFilterId?: string,
) {
    let hiddenFilterIsMissingInSavedFilters = false;
    let hiddenFilterHasDifferentValueInSavedFilter = false;

    const hiddenFiltersWithoutIgnored = differenceBy(
        hiddenFilters,
        ignoredFilters,
        dashboardFilterLocalIdentifier,
    );
    const hiddenFiltersAsIFilter = filtersToCompare(hiddenFiltersWithoutIgnored, widget).map(
        (filter): IDashboardFilter => sanitizeCommonDateFilter(filter, commonDateFilterId),
    );

    for (const hiddenFilter of hiddenFiltersAsIFilter) {
        // Noop "all time" date filters should not be saved in automation filters, so we can skip them
        if (isNoopAllTimeDateFilterFixed(hiddenFilter)) {
            continue;
        }
        // Noop "all values" attribute filters are not saved in automation filters, so we can skip them
        if (isAllValuesAttributeFilter(hiddenFilter)) {
            continue;
        }

        const storedHiddenFilter = savedAutomationFilters.find(
            (f) => filterLocalIdentifier(f) === filterLocalIdentifier(hiddenFilter),
        );

        if (storedHiddenFilter && !hiddenFilterHasDifferentValueInSavedFilter) {
            hiddenFilterHasDifferentValueInSavedFilter = !areFiltersEqual(
                sanitizeSavedCommonDateFilter(storedHiddenFilter, commonDateFilterId),
                hiddenFilter,
            );
        }

        if (!storedHiddenFilter && !hiddenFilterIsMissingInSavedFilters) {
            hiddenFilterIsMissingInSavedFilters = true;
        }
    }

    return {
        hiddenFilterIsMissingInSavedFilters,
        hiddenFilterHasDifferentValueInSavedFilter,
    };
}

/**
 * Validates saved automation filters against current dashboard filter context locked filters.
 * If we are editing saved automation, and in the meantime, some locked filter was added to the original filter context,
 * or its value has changed, it likely means that also execution filters of the automation should be updated with the changes.
 */
function validateLockedFilters(
    savedAutomationFilters: IFilter[],
    lockedFilters: FilterContextItem[],
    ignoredFilters: FilterContextItem[],
    widget?: ExtendedDashboardWidget,
    commonDateFilterId?: string,
) {
    let lockedFilterIsMissingInSavedFilters = false;
    let lockedFilterHasDifferentValueInSavedFilter = false;

    const lockedFiltersWithoutIgnored = differenceBy(
        lockedFilters,
        ignoredFilters,
        dashboardFilterLocalIdentifier,
    );
    const lockedFilterAsIFilter = filtersToCompare(lockedFiltersWithoutIgnored, widget).map(
        (filter): IDashboardFilter => sanitizeCommonDateFilter(filter, commonDateFilterId),
    );

    for (const lockedFilter of lockedFilterAsIFilter) {
        // Noop "all time" date filters are not saved in automation filters, so we can skip them
        if (isNoopAllTimeDateFilterFixed(lockedFilter)) {
            continue;
        }
        // Noop "all values" attribute filters are not saved in automation filters, so we can skip them
        if (isAllValuesAttributeFilter(lockedFilter)) {
            continue;
        }

        const storedLockedFilter = savedAutomationFilters.find(
            (f) => filterLocalIdentifier(f) === filterLocalIdentifier(lockedFilter),
        );

        if (storedLockedFilter && !lockedFilterHasDifferentValueInSavedFilter) {
            lockedFilterHasDifferentValueInSavedFilter = !areFiltersEqual(
                sanitizeSavedCommonDateFilter(storedLockedFilter, commonDateFilterId),
                lockedFilter,
            );
        }

        if (!storedLockedFilter && !lockedFilterIsMissingInSavedFilters) {
            lockedFilterIsMissingInSavedFilters = true;
        }
    }

    return {
        lockedFilterIsMissingInSavedFilters,
        lockedFilterHasDifferentValueInSavedFilter,
    };
}

/**
 * Validates saved automation filters against current ignored widget filters.
 * If we are editing saved automation, and in the meantime, some filter started to be ignored by the widget,
 * it likely means that also execution filters of the automation should be updated with the changes.
 */
function validateIgnoredFilters(
    savedAutomationFilters: IFilter[],
    ignoredFilters: FilterContextItem[],
    widget?: ExtendedDashboardWidget,
) {
    let ignoredFilterIsAppliedInSavedFilters = false;

    const ignoredFiltersAsIFilter = filtersToCompare(ignoredFilters, widget);

    for (const ignoredFilter of ignoredFiltersAsIFilter) {
        const storedIgnoredFilter = savedAutomationFilters.find(
            (f) => filterLocalIdentifier(f) === filterLocalIdentifier(ignoredFilter),
        );

        if (storedIgnoredFilter && !ignoredFilterIsAppliedInSavedFilters) {
            ignoredFilterIsAppliedInSavedFilters = true;
        }
    }

    return {
        ignoredFilterIsAppliedInSavedFilters,
    };
}

/**
 * Validates saved automation filters against current available dashboard / insight filters.
 * If we are editing saved automation, and in the meantime, some filter was removed from dashboard / insight,
 * it likely means that also execution filters of the automation should be updated with the changes.
 */
function validateRemovedFilters(
    savedAutomationFilters: IFilter[],
    dashboardFilters: FilterContextItem[],
    insightFilters: IFilter[],
    widget?: ExtendedDashboardWidget,
) {
    let removedFilterIsAppliedInSavedFilters = false;

    const dashboardFiltersAsIFilter = filtersToCompare(dashboardFilters, widget);
    const availableFilters = [...dashboardFiltersAsIFilter, ...insightFilters];

    for (const savedFilter of savedAutomationFilters) {
        const availableFilter = availableFilters.find((filter) => isFilterMatch(filter, savedFilter));

        // Skip ad-hoc "slice filters" ("For" dropdown in alert dialog) - see `getAlertAttribute` or `transformAlertByAttribute` functions that handle that case
        const isSliceAttributeFilter = isSliceFilter(savedFilter);

        if (!availableFilter && !removedFilterIsAppliedInSavedFilters && !isSliceAttributeFilter) {
            removedFilterIsAppliedInSavedFilters = true;
        }
    }

    return {
        removedFilterIsAppliedInSavedFilters,
    };
}

function validateSelectionTypeFilters(
    savedAutomationFilters: IFilter[],
    selectionTypeMap?: Map<string, DashboardAttributeFilterSelectionType | undefined>,
): { incompatibleSelectionTypeIsAppliedInSavedFilters: boolean } {
    let incompatibleSelectionTypeIsAppliedInSavedFilters = false;
    for (const savedFilter of savedAutomationFilters) {
        if (!isAttributeFilter(savedFilter)) {
            continue;
        }

        const localIdentifier = filterLocalIdentifier(savedFilter);
        if (!localIdentifier) {
            continue;
        }

        const filterType = isAttributeFilterWithSelection(savedFilter) ? "list" : "text";
        const configuredSelectionType = selectionTypeMap?.get(localIdentifier);
        const singleSelectionDefault =
            isDashboardAttributeFilter(savedFilter) && isSingleSelectionFilter(savedFilter)
                ? "list"
                : undefined;
        const isIncompatible = !isFilterTypeCompatibleWithSelectionType(
            filterType,
            configuredSelectionType,
            singleSelectionDefault,
        );

        if (isIncompatible) {
            incompatibleSelectionTypeIsAppliedInSavedFilters = true;
        }
    }

    return { incompatibleSelectionTypeIsAppliedInSavedFilters };
}

function validateVisibleFilters(
    savedAutomationFilters: IFilter[],
    savedVisibleFilters: undefined | IAutomationVisibleFilter[],
    dashboardFilters: FilterContextItem[],
    ignoredFilters: FilterContextItem[],
    hiddenFilters: FilterContextItem[],
) {
    let commonDateFilterIsMissingInSavedVisibleFilters = false;
    let visibleFilterIsMissingInSavedFilters = false;
    if (!savedVisibleFilters) {
        return {
            commonDateFilterIsMissingInSavedVisibleFilters,
            visibleFilterIsMissingInSavedFilters,
            visibleFiltersAreMissing: true,
        };
    }
    for (const savedVisibleFilter of savedVisibleFilters) {
        // All-time date filters are not saved in automation visible filters, so we can skip them
        if (savedVisibleFilter.isAllTimeDateFilter) {
            continue;
        }

        const localIdentifier = savedVisibleFilter.localIdentifier;
        const savedFilter = savedAutomationFilters.find((f) => filterLocalIdentifier(f) === localIdentifier);

        if (!savedFilter && !visibleFilterIsMissingInSavedFilters) {
            // Check if the current dashboard filter is "All values" - noop attribute filters
            // are intentionally not saved in execution filters, so a missing match is expected.
            const currentDashboardFilter = dashboardFilters.find(
                (dashboardFilter) => dashboardFilterLocalIdentifier(dashboardFilter) === localIdentifier,
            );
            if (isAllValuesDashboardAttributeFilter(currentDashboardFilter)) {
                continue;
            }
            if (isAllDashboardMeasureValueFilter(currentDashboardFilter)) {
                continue;
            }
            visibleFilterIsMissingInSavedFilters = true;
        }
    }

    // a hidden filter is never among the visible ones an automation stores
    const dashboardFiltersWithoutIgnored = differenceBy(
        dashboardFilters,
        [...ignoredFilters, ...hiddenFilters],
        dashboardFilterLocalIdentifier,
    );
    const nonIgnoredCommonDateFilter = dashboardFiltersWithoutIgnored.find(
        isDashboardCommonDateFilterOfAnyType,
    );

    if (nonIgnoredCommonDateFilter) {
        const localIdentifier = dashboardFilterLocalIdentifier(nonIgnoredCommonDateFilter);
        const savedCommonDateFilter = savedVisibleFilters.find(
            (visibleFilter) => visibleFilter.localIdentifier === localIdentifier,
        );

        if (!savedCommonDateFilter && !commonDateFilterIsMissingInSavedVisibleFilters) {
            commonDateFilterIsMissingInSavedVisibleFilters = true;
        }
    }

    return {
        commonDateFilterIsMissingInSavedVisibleFilters,
        visibleFilterIsMissingInSavedFilters,
        visibleFiltersAreMissing: false,
    };
}

function isSliceFilter(filter: IFilter) {
    if (isPositiveAttributeFilter(filter)) {
        return (
            isLocalIdRef(filter.positiveAttributeFilter.displayForm) &&
            !filter.positiveAttributeFilter.localIdentifier
        );
    }
    if (isNegativeAttributeFilter(filter)) {
        return (
            isLocalIdRef(filter.negativeAttributeFilter.displayForm) &&
            !filter.negativeAttributeFilter.localIdentifier
        );
    }
    return false;
}
