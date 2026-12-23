// (C) 2019-2026 GoodData Corporation

// oxlint-disable no-barrel-files/no-barrel-files

/**
 * This package provides a Dashboard component that enables you to embed dashboards into your application as React components.
 *
 * @remarks
 * The component also allows for customization of the embedded dashboard using plugins.
 * See also `@gooddata/sdk-ui-loaders`.
 *
 * @packageDocumentation
 */

// exported only for api-extractor's sake
export type { DateFilterConfigValidationResult } from "./_staging/dateFilterConfig/validation.js";

// ObjRefMap & factories will be part of the public API.. although in different package
export {
    type IObjRefMapConfig,
    ObjRefMap,
    newDisplayFormMap,
    newMapForObjectWithIdentity,
} from "./_staging/metadata/objRefMap.js";

// TODO remove export after values resolver call from KD is obsolete
export { resolveFilterValues } from "./model/commandHandlers/drill/common/filterValuesResolver.js";

// shared with the drill-to-URL sink of the dashboards runtime
export { isSafeDrillUrl } from "./model/commandHandlers/drill/assertSafeDrillUrl.js";

// exported for hosts that preload the dashboard themselves (KD)
export { getDashboardLoadReferenceTypes } from "./model/commandHandlers/dashboard/initializeDashboardHandler/loadUnavailableReferences.js";

/*
 * The public API of the Dashboard model is exported from here.
 *
 * What is exported:
 *
 * -  hooks do dispatch commands / call selectors
 * -  all selectors & the typing of state with which they work
 * -  all events & their types. Note: event factories are not exported on purpose. outside code should not be
 *    creating events
 * -  all commands, their types & command factories
 */
export type {
    DashboardContext,
    DashboardItem,
    DashboardItemVisualization,
    DashboardItemVisualizationContent,
    ObjectAvailabilityConfig,
    DashboardConfig,
    IDashboardExportSlideConfig,
    IDashboardFocusObject,
    DashboardModelCustomizationFns,
    DashboardTransformFn,
    FiltersInfo,
    ResolvedDashboardConfig,
    ResolvedEntitlements,
    ResolvableFilter,
    ResolvedDateFilterValues,
    IResolvedAttributeFilterValues,
    IResolvedDateFilterValue,
    IResolvedFilterValues,
    WidgetsOverlayFn,
    IDashboardWidgetOverlay,
    PrivateDashboardContext,
    DashboardLayoutExportTransformFn,
    isDashboardItemVisualization,
    isDashboardItemVisualizationContent,
} from "./model/types/commonTypes.js";
export {
    type IInsightEditorWidgetTarget,
    type IInsightEditorInsightTarget,
    type IInsightEditorPlaceholderTarget,
    type IInsightEditorNewTarget,
    type InsightEditorTarget,
} from "./model/types/insightEditorTypes.js";
export {
    type ICustomWidget,
    type ICustomWidgetDefinition,
    type ICustomWidgetBase,
    type ExtendedDashboardItem,
    type ExtendedDashboardWidget,
    type DashboardItemDefinition,
    type StashedDashboardItemsId,
    type ExtendedDashboardLayoutSection,
    type RelativeIndex,
    type ExtendedDashboardItemType,
    type ExtendedDashboardItemTypes,
    type ExtendedDashboardLayoutWidget,
    type FilterableDashboardWidget,
    newCustomWidget,
    newDashboardItem,
    newDashboardSection,
    isCustomWidgetDefinition,
    isCustomWidgetBase,
    isCustomWidget,
    extendedWidgetDebugStr,
    isExtendedDashboardLayoutWidget,
    type IItemWithHeight,
    type IItemWithWidth,
} from "./model/types/layoutTypes.js";
export type {
    IFilterOp,
    IFilterOpReplaceAll,
    IFilterOpUnignoreAttributeFilter,
    IFilterOpIgnoreAttributeFilter,
    IFilterOpIgnoreMeasureValueFilter,
    IFilterOpUnignoreMeasureValueFilter,
    IFilterOpReplaceAttributeIgnores,
    IFilterOpDisableDateFilter,
    IFilterOpEnableDateFilter,
    IFilterOpUnignoreDateFilter,
    IFilterOpIgnoreDateFilter,
    FilterOperations,
    IWidgetFilterOperation,
    IWidgetHeader,
    IWidgetDescription,
} from "./model/types/widgetTypes.js";

export {
    type BrokenAlertType,
    type IBrokenAlertFilterBasicInfo,
    type BrokenAlertDateFilterInfo,
    type BrokenAlertAttributeFilterInfo,
    isBrokenAlertDateFilterInfo,
    isBrokenAlertAttributeFilterInfo,
} from "./model/types/alertTypes.js";

export type {
    ICsvExportConfig,
    IExportConfig,
    IXlsxExportConfig,
    IPdfExportConfig,
} from "./model/types/exportTypes.js";

export type {
    IConnectingAttribute,
    IDashboardAttributeFilterDisplayForms,
    IDashboardAttributeFilterParentItem,
    IParentWithConnectingAttributes,
    IUseAttributeElements,
} from "./model/types/attributeFilterTypes.js";

export {
    type IDashboardDependentDateFilter,
    isDashboardDependentDateFilter,
} from "./model/types/dateFilterTypes.js";

export { DRILL_TO_URL_PLACEHOLDER } from "@gooddata/sdk-model/internal";
export type {
    DashboardAccessibilityLimitation,
    IInaccessibleDashboard,
} from "./model/types/inaccessibleDashboardTypes.js";

export {
    DashboardStoreProvider,
    useDashboardDispatch,
    useDashboardSelector,
    ReactDashboardContext,
} from "./model/react/DashboardStoreProvider.js";
export {
    type IDashboardEventsContext,
    useDashboardEventsContext,
} from "./model/react/DashboardEventsContext.js";
export {
    type CommandProcessingStatus,
    useDashboardCommandProcessing,
} from "./model/react/useDashboardCommandProcessing.js";
export { useDashboardEventDispatch } from "./model/react/useDashboardEventDispatch.js";
export {
    type QueryProcessingStatus,
    type QueryProcessingErrorState,
    type QueryProcessingPendingState,
    type QueryProcessingRejectedState,
    type QueryProcessingRunningState,
    type QueryProcessingState,
    type QueryProcessingSuccessState,
    type UseDashboardQueryProcessingResult,
    useDashboardQueryProcessing,
} from "./model/react/useDashboardQueryProcessing.js";
export { useDashboardUserInteraction } from "./model/react/useDashboardUserInteraction.js";
export { useIsWidgetRestricted } from "./model/react/useIsWidgetRestricted.js";
export {
    type IRestrictedPlaceholderContentProps,
    type IRestrictedPlaceholderProps,
    RestrictedPlaceholderContent,
} from "./presentation/widget/common/RestrictedPlaceholder.js";
export type { IRestrictedFiltersPlaceholderProps } from "./presentation/filterBar/filterBar/RestrictedFiltersPlaceholder.js";
export {
    type UseDashboardAsyncRender,
    useDashboardAsyncRender,
} from "./model/react/useDashboardAsyncRender.js";
export type { IDashboardStoreProviderProps } from "./model/react/types.js";
export { useDispatchDashboardCommand } from "./model/react/useDispatchDashboardCommand.js";
export { useWidgetExecutionsHandler } from "./model/react/useWidgetExecutionsHandler.js";
export { useDashboardScheduledEmails } from "./model/react/useDasboardScheduledEmails/useDashboardScheduledEmails.js";
export { useDashboardAlerts } from "./model/react/useDashboardAlerting/useDashboardAlerts.js";
export { type IUseWidgetSelectionResult, useWidgetSelection } from "./model/react/useWidgetSelection.js";
export { useWidgetFilters } from "./model/react/useWidgetFilters.js";
export { useDashboardAutomations } from "./model/react/useDashboardAutomations/useDashboardAutomations.js";
export { DEFAULT_MAX_AUTOMATIONS } from "./model/react/useDashboardAutomations/constants.js";
export {
    selectAutomationCommonDateFilterId,
    selectAutomationAvailableDashboardFilters,
    selectAutomationDefaultSelectedFilters,
    selectAutomationFiltersByTab,
    selectExecutableDashboardFiltersWithoutCrossFiltering,
    selectDashboardHiddenFilters,
    selectDashboardLockedFilters,
    selectExecutableDashboardFilters,
    selectExecutableDashboardFiltersByTab,
    selectRestrictedDashboardFilterCount,
    selectRestrictedDashboardFilterLocalIdentifiers,
    selectRestrictedDashboardFilterLocalIdentifiersForTab,
} from "./model/store/filtering/dashboardFilterSelectors.js";
export type { IAutomationFiltersTab } from "./model/store/filtering/types.js";

// Re-export from commands
export { type DashboardCommands } from "./model/commands/index.js";
export type {
    DashboardCommandType,
    IDashboardCommand,
    CommandProcessingMeta,
} from "./model/commands/base.js";
export {
    type InitializeDashboard,
    type InitializeDashboardPayload,
    type SaveDashboardAs,
    type SaveDashboardAsPayload,
    type ISaveDashboard,
    type ISaveDashboardPayload,
    type IRenameDashboard,
    type IRenameDashboardPayload,
    type IResetDashboard,
    type IExportDashboardToPdf,
    type IExportDashboardToPdfPayload,
    type IExportDashboardToPptPresentation,
    type IExportDashboardToPdfPresentation,
    type IExportDashboardToExcel,
    type IExportDashboardToExcelPayload,
    type IDeleteDashboard,
    type IChangeSharing,
    type IChangeSharingPayload,
    type ISetDashboardDateFilterConfigMode,
    type ISetDashboardDateFilterConfigModePayload,
    type ISetDashboardDateFilterWithDimensionConfigMode,
    type ISetDashboardDateFilterWithDimensionConfigModePayload,
    type ISetDashboardAttributeFilterConfigMode,
    type ISetDashboardAttributeFilterConfigModePayload,
    type ISetDashboardAttributeFilterSelectionType,
    type ISetDashboardAttributeFilterSelectionTypePayload,
    type ISetDashboardMeasureValueFilterConfigMode,
    type ISetDashboardMeasureValueFilterConfigModePayload,
    type ISetDateFilterConfigTitle,
    type ISetDateFilterConfigTitlePayload,
    type ISetAttributeFilterLimitingItems,
    type ISetAttributeFilterLimitingItemsPayload,
    type ISetDashboardAttributeFilterConfigDisplayAsLabel,
    type ISetDashboardAttributeFilterConfigDisplayAsLabelPayload,
    type IChangeIgnoreExecutionTimestamp,
    type IChangeIgnoreExecutionTimestampPayload,
    type IChangeDashboardDefinition,
    type IChangeDashboardDefinitionPayload,
    type IExportDashboardToPresentationPayload,
    type PdfConfiguration,
    InitialLoadCorrelationId,
    initializeDashboard,
    initializeDashboardWithPersistedDashboard,
    saveDashboardAs,
    saveDashboard,
    renameDashboard,
    resetDashboard,
    changeDashboardDefinition,
    exportDashboardToPdf,
    exportDashboardToExcel,
    exportDashboardToPdfPresentation,
    exportDashboardToPptPresentation,
    deleteDashboard,
    changeSharing,
    setDashboardDateFilterConfigMode,
    setDashboardDateFilterWithDimensionConfigMode,
    setDashboardAttributeFilterConfigMode,
    setDashboardAttributeFilterSelectionType,
    setDashboardMeasureValueFilterConfigMode,
    setDateFilterConfigTitle,
    setAttributeFilterLimitingItems,
    setDashboardAttributeFilterConfigDisplayAsLabel,
    changeIgnoreExecutionTimestamp,
} from "./model/commands/dashboard.js";
export { type ITriggerEvent, type ITriggerEventPayload, triggerEvent } from "./model/commands/events.js";
export {
    type ChangeDateFilterSelection,
    type ChangeDateFilterSelectionOfAnyType,
    type DateFilterOfAnyTypeSelection,
    type IChangeDateFilterSelectionOfAnyTypeOptions,
    type IAddAttributeFilter,
    type AddAttributeFilterPayload,
    type IMoveAttributeFilter,
    type MoveAttributeFilterPayload,
    type IMoveMeasureValueFilter,
    type MoveMeasureValueFilterPayload,
    type IRemoveAttributeFilters,
    type IRemoveAttributeFiltersPayload,
    type IAddDateFilter,
    type IAddMeasureValueFilter,
    type IAddMeasureValueFilterPayload,
    type IAddDateFilterPayload,
    type IRemoveMeasureValueFilter,
    type IRemoveMeasureValueFilters,
    type IRemoveMeasureValueFiltersPayload,
    type IRemoveDateFilters,
    type IRemoveDateFiltersPayload,
    type IMoveDateFilter,
    type MoveDateFilterPayload,
    type IChangeMeasureValueFilterCondition,
    type IChangeMeasureValueFilterConditionPayload,
    type ISetMeasureValueFilterDimensionality,
    type ISetMeasureValueFilterDimensionalityPayload,
    type ChangeAttributeFilterSelection,
    type AttributeFilterSelectionType,
    type ReplaceAttributeFilterItemSelection,
    type ReplaceAttributeFilterItemSelectionPayload,
    type ISetAttributeFilterParents,
    type SetAttributeFilterParentsPayload,
    type ChangeAttributeFilterSelectionPayload,
    type ChangeFilterContextSelection,
    type ChangeFilterContextSelectionPayload,
    type DateFilterSelection,
    type ChangeFilterContextSelectionParams,
    type ISetAttributeFilterDisplayForm,
    type ISetAttributeFilterDisplayFormPayload,
    type ISetAttributeFilterTitle,
    type ISetAttributeFilterTitlePayload,
    type ISetAttributeFilterSelectionMode,
    type ISetAttributeFilterSelectionModePayload,
    type ISetAttributeFilterDependentDateFilters,
    type SetAttributeFilterDependentDateFiltersPayload,
    type ISetMeasureValueFilterTitle,
    type ISetMeasureValueFilterTitlePayload,
    type ISaveFilterView,
    type ISaveFilterViewPayload,
    type IDeleteFilterView,
    type IDeleteFilterViewPayload,
    type IApplyFilterView,
    type IApplyFilterViewPayload,
    type ISetFilterViewAsDefault,
    type ISetFilterViewAsDefaultPayload,
    type IReloadFilterViews,
    type IApplyFilterContextWorkingSelection,
    type IResetFilterContextWorkingSelection,
    changeDateFilterSelection,
    changeDateFilterSelectionOfAnyType,
    clearDateFilterSelection,
    addAttributeFilter,
    addTextAttributeFilter,
    type IAddTextAttributeFilter,
    type IAddTextAttributeFilterPayload,
    moveAttributeFilter,
    removeAttributeFilter,
    removeAttributeFilters,
    addDateFilter,
    addMeasureValueFilter,
    removeMeasureValueFilter,
    removeMeasureValueFilters,
    removeDateFilter,
    removeRestrictedFilters,
    type IRemoveRestrictedFilters,
    moveMeasureValueFilter,
    moveDateFilter,
    changeMeasureValueFilterCondition,
    setMeasureValueFilterDimensionality,
    resetAttributeFilterSelection,
    changeAttributeFilterSelection,
    changeMigratedAttributeFilterSelection,
    changeWorkingAttributeFilterSelection,
    changeWorkingMeasureValueFilterCondition,
    replaceAttributeFilterItemSelection,
    replaceWorkingAttributeFilterItemSelection,
    setAttributeFilterParents,
    changeFilterContextSelection,
    changeFilterContextSelectionByParams,
    applyAttributeFilter,
    applyDateFilter,
    setAttributeFilterDisplayForm,
    setAttributeFilterTitle,
    setMeasureValueFilterTitle,
    setAttributeFilterSelectionMode,
    setAttributeFilterDependentDateFilters,
    saveFilterView,
    deleteFilterView,
    applyFilterView,
    setFilterViewAsDefault,
    reloadFilterViews,
    applyFilterContextWorkingSelection,
    resetFilterContextWorkingSelection,
} from "./model/commands/filters.js";
export {
    type IAddLayoutSection,
    type IAddLayoutSectionPayload,
    type IMoveLayoutSection,
    type IMoveLayoutSectionPayload,
    type IRemoveLayoutSection,
    type IRemoveLayoutSectionPayload,
    type ChangeLayoutSectionHeader,
    type ChangeLayoutSectionHeaderPayload,
    type IAddSectionItems,
    type IAddSectionItemsPayload,
    type IReplaceSectionItem,
    type IReplaceSectionItemPayload,
    type IMoveSectionItem,
    type IMoveSectionItemPayload,
    type IMoveSectionItemToNewSection,
    type IMoveSectionItemToNewSectionPayload,
    type IRemoveSectionItem,
    type IRemoveSectionItemPayload,
    type IRemoveSectionItemByWidgetRef,
    type IRemoveSectionItemByWidgetRefPayload,
    type IUndoLayoutChanges,
    type IUndoLayoutChangesPayload,
    type DashboardLayoutCommands,
    type UndoPointSelector,
    type IResizeHeight,
    type IResizeHeightPayload,
    type IResizeWidth,
    type IResizeWidthPayload,
    type ISetScreenSize,
    type ISetScreenSizePayload,
    type IToggleLayoutSectionHeaders,
    type IToggleLayoutSectionHeadersPayload,
    type IToggleLayoutDirection,
    type IToggleLayoutDirectionPayload,
    addLayoutSection,
    addNestedLayoutSection,
    moveLayoutSection,
    moveNestedLayoutSection,
    removeLayoutSection,
    removeNestedLayoutSection,
    changeLayoutSectionHeader,
    changeNestedLayoutSectionHeader,
    addSectionItem,
    addNestedLayoutSectionItem,
    replaceSectionItem,
    replaceNestedLayoutSectionItem,
    moveSectionItem,
    moveNestedLayoutSectionItem,
    moveSectionItemAndRemoveOriginalSectionIfEmpty,
    moveNestedLayoutSectionItemAndRemoveOriginalSectionIfEmpty,
    moveSectionItemToNewSection,
    moveNestedLayoutSectionItemToNewSection,
    moveSectionItemToNewSectionAndRemoveOriginalSectionIfEmpty,
    moveNestedLayoutSectionItemToNewSectionAndRemoveOriginalSectionIfEmpty,
    removeSectionItem,
    removeNestedLayoutSectionItem,
    eagerRemoveSectionItem,
    eagerRemoveNestedLayoutSectionItem,
    removeSectionItemByWidgetRef,
    eagerRemoveSectionItemByWidgetRef,
    undoLayoutChanges,
    revertLastLayoutChange,
    resizeHeight,
    resizeNestedLayoutItemsHeight,
    resizeWidth,
    resizeNestedLayoutItemWidth,
    setScreenSize,
    toggleLayoutSectionHeaders,
    toggleLayoutDirection,
} from "./model/commands/layout.js";
export {
    type ICreateAlert,
    type ICreateAlertPayload,
    type ISaveAlert,
    type ISaveAlertPayload,
    createAlert,
    saveAlert,
} from "./model/commands/alerts.js";
export {
    type ICreateScheduledEmail,
    type ICreateScheduledEmailPayload,
    type ISaveScheduledEmail,
    type ISaveScheduledEmailPayload,
    type IRefreshAutomations,
    type IInitializeAutomations,
    createScheduledEmail,
    saveScheduledEmail,
    refreshAutomations,
    initializeAutomations,
} from "./model/commands/scheduledEmail.js";
export {
    type IDrill,
    type IDrillPayload,
    type IDrillDown,
    type IDrillDownPayload,
    type IDrillToAttributeUrl,
    type IDrillToAttributeUrlPayload,
    type IDrillToCustomUrl,
    type IDrillToCustomUrlPayload,
    type IDrillToDashboard,
    type IDrillToDashboardPayload,
    type IDrillToInsight,
    type IDrillToInsightPayload,
    type IDrillToLegacyDashboard,
    type IDrillToLegacyDashboardPayload,
    type IChangeDrillableItems,
    type IChangeDrillableItemsPayload,
    type DashboardDrillCommand,
    type ICrossFiltering,
    type ICrossFilteringPayload,
    type IKeyDriverAnalysis,
    type IKeyDriverAnalysisPayload,
    drill,
    drillDown,
    drillToAttributeUrl,
    drillToCustomUrl,
    drillToDashboard,
    drillToInsight,
    drillToLegacyDashboard,
    changeDrillableItems,
    crossFiltering,
    keyDriverAnalysis,
} from "./model/commands/drill.js";
export {
    type IUpsertExecutionResult,
    setExecutionResultData,
    setExecutionResultError,
    setExecutionResultErrorWithResult,
    setExecutionResultLoading,
} from "./model/commands/executionResults.js";
export {
    type IChangeKpiWidgetHeader,
    type IChangeKpiWidgetHeaderPayload,
    type IChangeKpiWidgetDescription,
    type IChangeKpiWidgetDescriptionPayload,
    type IChangeKpiWidgetConfiguration,
    type IChangeKpiWidgetConfigurationPayload,
    type IChangeKpiWidgetMeasure,
    type IChangeKpiWidgetMeasurePayload,
    type IChangeKpiWidgetFilterSettings,
    type IChangeKpiWidgetFilterSettingsPayload,
    type IChangeKpiWidgetComparison,
    type IChangeKpiWidgetComparisonPayload,
    type IRefreshKpiWidget,
    type IRefreshKpiWidgetPayload,
    type IKpiWidgetComparison,
    type IRemoveDrillForKpiWidget,
    type IRemoveDrillForKpiWidgetPayload,
    type ISetDrillForKpiWidget,
    type ISetDrillForKpiWidgetPayload,
    changeKpiWidgetHeader,
    changeKpiWidgetDescription,
    changeKpiWidgetConfiguration,
    changeKpiWidgetMeasure,
    replaceKpiWidgetFilterSettings,
    enableKpiWidgetDateFilter,
    disableKpiWidgetDateFilter,
    replaceKpiWidgetIgnoredFilters,
    ignoreFilterOnKpiWidget,
    unignoreFilterOnKpiWidget,
    changeKpiWidgetComparison,
    refreshKpiWidget,
    removeDrillForKpiWidget,
    setDrillForKpiWidget,
} from "./model/commands/kpi.js";
export {
    type IChangeInsightWidgetHeader,
    type IChangeInsightWidgetHeaderPayload,
    type IChangeInsightWidgetDescription,
    type IChangeInsightWidgetDescriptionPayload,
    type IChangeInsightWidgetIgnoreCrossFiltering,
    type IChangeInsightWidgetIgnoreCrossFilteringPayload,
    type IChangeInsightWidgetFilterSettings,
    type IChangeInsightWidgetFilterSettingsPayload,
    type IChangeInsightWidgetVisProperties,
    type IChangeInsightWidgetVisPropertiesPayload,
    type ChangeInsightWidgetVisConfiguration,
    type ChangeInsightWidgetVisConfigurationPayload,
    type IChangeInsightWidgetInsight,
    type IChangeInsightWidgetInsightPayload,
    type IModifyDrillsForInsightWidget,
    type IModifyDrillsForInsightWidgetPayload,
    type IRemoveDrillsForInsightWidget,
    type IRemoveDrillsForInsightWidgetPayload,
    type IRemoveDrillDownForInsightWidget,
    type IRemoveDrillDownForInsightWidgetPayload,
    type IRemoveDrillToUrlForInsightWidget,
    type IRemoveDrillToUrlForInsightWidgetPayload,
    type IAddDrillDownForInsightWidget,
    type IAddDrillDownForInsightWidgetPayload,
    type IModifyDrillDownForInsightWidget,
    type IModifyDrillDownForInsightWidgetPayload,
    type RemoveDrillsSelector,
    type IRefreshInsightWidget,
    type IRefreshInsightWidgetPayload,
    type IExportInsightWidget,
    type IExportInsightWidgetPayload,
    type IAttributeHierarchyModified,
    type IExportRawInsightWidget,
    type IExportRawInsightWidgetOptions,
    type IExportRawInsightWidgetPayload,
    type IExportSlidesInsightWidget,
    type IExportSlidesInsightWidgetPayload,
    type IExportImageInsightWidget,
    type IExportImageInsightWidgetPayload,
    changeInsightWidgetHeader,
    changeInsightWidgetDescription,
    changeInsightWidgetIgnoreCrossFiltering,
    replaceInsightWidgetFilterSettings,
    enableInsightWidgetDateFilter,
    disableInsightWidgetDateFilter,
    replaceInsightWidgetIgnoredFilters,
    ignoreFilterOnInsightWidget,
    unignoreFilterOnInsightWidget,
    ignoreDateFilterOnInsightWidget,
    unignoreDateFilterOnInsightWidget,
    changeInsightWidgetVisProperties,
    changeInsightWidgetVisConfiguration,
    changeInsightWidgetInsight,
    modifyDrillsForInsightWidget,
    removeDrillsForInsightWidget,
    removeDrillDownForInsightWidget,
    removeDrillToUrlForInsightWidget,
    addDrillDownForInsightWidget,
    modifyDrillDownForInsightWidget,
    refreshInsightWidget,
    exportInsightWidget,
    exportRawInsightWidget,
    exportSlidesInsightWidget,
    attributeHierarchyModified,
    exportImageInsightWidget,
} from "./model/commands/insight.js";
export {
    type IDeleteInsight,
    type IDeleteInsightPayload,
    deleteInsight,
} from "./model/commands/insightDelete.js";
export {
    type IChangeRichTextWidgetContent,
    type IChangeRichTextWidgetContentPayload,
    type IChangeRichTextWidgetFilterSettings,
    type IChangeRichTextWidgetFilterSettingsPayload,
    changeRichTextWidgetContent,
    enableRichTextWidgetDateFilter,
    disableRichTextWidgetDateFilter,
    ignoreDateFilterOnRichTextWidget,
    unignoreDateFilterOnRichTextWidget,
    ignoreFilterOnRichTextWidget,
    unignoreFilterOnRichTextWidget,
} from "./model/commands/richText.js";
export {
    type IAddVisualizationToVisualizationSwitcherWidgetContent,
    type IAddVisualizationToVisualizationSwitcherWidgetContentPayload,
    type IChangeVisualizationSwitcherActiveVisualization,
    type IChangeVisualizationSwitcherActiveVisualizationPayload,
    type IUpdateVisualizationsFromVisualizationSwitcherWidgetContent,
    type IUpdateVisualizationsFromVisualizationSwitcherWidgetContentPayload,
    addVisualizationToSwitcherWidgetContent,
    changeVisualizationSwitcherActiveVisualization,
    updateVisualizationsFromSwitcherWidgetContent,
} from "./model/commands/visualizationSwitcher.js";
export {
    type RequestAsyncRender,
    type RequestAsyncRenderPayload,
    type ResolveAsyncRender,
    type ResolveAsyncRenderPayload,
    requestAsyncRender,
    resolveAsyncRender,
} from "./model/commands/render.js";
export {
    type IChangeRenderMode,
    type IChangeRenderModePayload,
    type IRenderModeChangeOptions,
    changeRenderMode,
    cancelEditRenderMode,
    switchToEditRenderMode,
} from "./model/commands/renderMode.js";
export {
    type IChangeDashboardDensity,
    type IChangeDashboardDensityPayload,
    changeDashboardDensity,
    type IRequestOpenDensityDialog,
    requestOpenDensityDialog,
} from "./model/commands/density.js";
export {
    type IChangeDashboardTimezoneOverride,
    type IChangeDashboardTimezoneOverridePayload,
    changeDashboardTimezoneOverride,
} from "./model/commands/timezone.js";
export {
    type IAddDrillTargets,
    type IAddDrillTargetsPayload,
    addDrillTargets,
} from "./model/commands/drillTargets.js";
export {
    type ISetShowWidgetAsTable,
    type ISetShowWidgetAsTablePayload,
    setShowWidgetAsTable,
} from "./model/commands/showWidgetAsTable.js";
export {
    type ISwitchDashboardTab,
    type ISwitchDashboardTabPayload,
    type DashboardTabSwitchSource,
    type ICreateDashboardTab,
    type ICreateDashboardTabPayload,
    type IRepositionDashboardTab,
    type IRepositionDashboardTabPayload,
    type IDeleteDashboardTab,
    type IDeleteDashboardTabPayload,
    type IStartRenamingDashboardTab,
    type IStartRenamingDashboardTabPayload,
    type ICancelRenamingDashboardTab,
    type ICancelRenamingDashboardTabPayload,
    type IRenameDashboardTab,
    type IRenameDashboardTabPayload,
    switchDashboardTab,
    repositionDashboardTab,
    createDashboardTab,
    deleteDashboardTab,
    startRenamingDashboardTab,
    cancelRenamingDashboardTab,
    renameDashboardTab,
} from "./model/commands/tabs.js";
export {
    type IChangeParameterValues,
    type IChangeParameterValuesPayload,
    type IParameterValueChange,
    type ChangeParameterValuesParams,
    changeParameterValues,
    type IAddParameters,
    type IAddParametersPayload,
    addParameters,
    type IRemoveParameters,
    type IRemoveParametersPayload,
    removeParameters,
} from "./model/commands/parameters.js";

// Re-export from events
export {
    type IDashboardEvent,
    type DashboardEventType,
    type ICustomDashboardEvent,
    type DashboardEventBody,
    isDashboardEvent,
    isCustomDashboardEvent,
    isDashboardEventOrCustomDashboardEvent,
} from "./model/events/base.js";
export {
    type DateFilterValidationFailed,
    type DateFilterValidationFailedPayload,
    type DashboardInitialized,
    type DashboardInitializedPayload,
    type DashboardDeinitialized,
    type DashboardDeinitializedPayload,
    type DashboardSaved,
    type DashboardSavedPayload,
    type DashboardCopySaved,
    type DashboardCopySavedPayload,
    type IDashboardRenamed,
    type IDashboardRenamedPayload,
    type IDashboardWasReset,
    type IDashboardWasResetPayload,
    type IDashboardDeleted,
    type IDashboardDeletedPayload,
    type IDashboardExportToPdfRequested,
    type IDashboardExportToPdfResolved,
    type IDashboardExportToPdfResolvedPayload,
    type DashboardSharingChanged,
    type DashboardSharingChangedPayload,
    type IDashboardExportToExcelRequested,
    type IDashboardExportToExcelResolved,
    type IDashboardExportToPdfPresentationRequested,
    type IDashboardExportToPdfPresentationResolved,
    type IDashboardExportToPptPresentationRequested,
    type IDashboardExportToPptPresentationResolved,
    type IDashboardExportToExcelResolvedPayload,
    type IDashboardExportToPdfPresentationResolvedPayload,
    type IDashboardExportToPptPresentationResolvedPayload,
    type IDashboardIgnoreExecutionTimestampChanged,
    type IDashboardIgnoreExecutionTimestampChangedPayload,
    type IDashboardDefinitionChanged,
    type IDashboardDefinitionChangedPayload,
    type IDashboardExportToImageRequested,
    type IDashboardExportToImageResolved,
    type IDashboardExportToImageResolvedPayload,
    isDashboardSaved,
    isDashboardCopySaved,
    isDashboardInitialized,
    isDashboardDeinitialized,
    isDashboardRenamed,
    isDashboardWasReset,
    isDashboardDefinitionChanged,
    isDashboardDeleted,
    isDateFilterValidationFailed,
    isDashboardExportToPdfRequested,
    isDashboardExportToPdfResolved,
    isDashboardSharingChanged,
    isDashboardExportToExcelRequested,
    isDashboardExportToExcelResolved,
    isDashboardExportToPdfPresentationRequested,
    isDashboardExportToPdfPresentationResolved,
    isDashboardExportToPptPresentationResolved,
    isDashboardExportToPptPresentationRequested,
    isDashboardExportToImageRequested,
    isDashboardExportToImageResolved,
    isDashboardIgnoreExecutionTimestampChanged,
} from "./model/events/dashboard.js";
export {
    type IDashboardTabSwitched,
    type IDashboardTabSwitchedPayload,
    type IDashboardTabCreated,
    type IDashboardTabCreatedPayload,
    type IDashboardTabDeleted,
    type IDashboardTabDeletedPayload,
    type IDashboardTabRenamingStarted,
    type IDashboardTabRenamingStartedPayload,
    type IDashboardTabRenamingCanceled,
    type IDashboardTabRenamingCanceledPayload,
    type IDashboardTabRenamed,
    type IDashboardTabRenamedPayload,
    dashboardTabSwitched,
    isDashboardTabSwitched,
    dashboardTabCreated,
    isDashboardTabCreated,
    dashboardTabDeleted,
    isDashboardTabDeleted,
    dashboardTabRenamingStarted,
    isDashboardTabRenamingStarted,
    dashboardTabRenamingCanceled,
    isDashboardTabRenamingCanceled,
    dashboardTabRenamed,
    isDashboardTabRenamed,
} from "./model/events/tabs.js";
export {
    type IDashboardParametersSelectionReset,
    parametersSelectionReset,
    isDashboardParametersSelectionReset,
    type IDashboardParametersChanged,
    type IDashboardParametersChangedPayload,
    parametersChanged,
    isDashboardParametersChanged,
    type IDashboardParametersAdded,
    type IDashboardParametersAddedPayload,
    parametersAdded,
    type IDashboardParametersRemoved,
    type IDashboardParametersRemovedPayload,
    parametersRemoved,
} from "./model/events/parameters.js";
export {
    type IDashboardCommandStarted,
    type IDashboardCommandStartedPayload,
    type IDashboardCommandRejected,
    type IDashboardCommandFailed,
    type IDashboardCommandFailedPayload,
    type ActionFailedErrorReason,
    type IDashboardQueryRejected,
    type IDashboardQueryFailed,
    type IDashboardQueryFailedPayload,
    type IDashboardQueryStarted,
    type IDashboardQueryStartedPayload,
    type IDashboardQueryCompleted,
    type IDashboardQueryCompletedPayload,
    isDashboardCommandStarted,
    isDashboardCommandFailed,
    isDashboardQueryFailed,
    isDashboardCommandRejected,
    isDashboardQueryCompleted,
    isDashboardQueryRejected,
    isDashboardQueryStarted,
} from "./model/events/general.js";
export {
    type DashboardDateFilterSelectionChanged,
    type DashboardDateFilterSelectionChangedPayload,
    type DashboardDateFilterOfAnyTypeSelectionChanged,
    type DashboardDateFilterOfAnyTypeSelectionChangedPayload,
    type IDashboardDateFilterOfAnyTypeTitleChanged,
    type IDashboardDateFilterOfAnyTypeTitleChangedPayload,
    type IDashboardDateFilterOfAnyTypeModeChanged,
    type IDashboardDateFilterOfAnyTypeModeChangedPayload,
    type IDashboardDateFilterOfAnyTypeRemoved,
    type IDashboardDateFilterOfAnyTypeRemovedPayload,
    type IDashboardDateFilterOfAnyTypeMoved,
    type IDashboardDateFilterOfAnyTypeMovedPayload,
    type DashboardAttributeFilterSelectionChangedPayload,
    type DashboardAttributeFilterItemSelectionReplaced,
    type DashboardAttributeFilterItemSelectionReplacedPayload,
    type DashboardFilterContextChanged,
    type DashboardFilterContextChangedPayload,
    type IDashboardAttributeFilterParentChanged,
    type IDashboardAttributeFilterParentChangedPayload,
    type IDashboardAttributeFilterRemoved,
    type IDashboardAttributeFilterRemovedPayload,
    type DashboardAttributeFilterSelectionChanged,
    type IDashboardAttributeTitleChanged,
    type IDashboardAttributeTitleChangedPayload,
    type IDashboardAttributeSelectionModeChanged,
    type IDashboardAttributeSelectionModeChangedPayload,
    type IDashboardAttributeFilterMoved,
    type IDashboardAttributeFilterMovedPayload,
    type IDashboardAttributeFilterAdded,
    type IDashboardAttributeFilterAddedPayload,
    type IDashboardAttributeFilterConfigModeChanged,
    type IDashboardAttributeFilterConfigModeChangedPayload,
    type IDashboardAttributeFilterConfigLimitingItemsChanged,
    type IDashboardAttributeFilterConfigLimitingItemsChangedPayload,
    type IDashboardMeasureValueFilterAdded,
    type IDashboardMeasureValueFilterAddedPayload,
    type IDashboardMeasureValueFilterRemoved,
    type IDashboardMeasureValueFilterRemovedPayload,
    type IDashboardMeasureValueFilterMoved,
    type IDashboardMeasureValueFilterMovedPayload,
    type IDashboardMeasureValueFilterTitleChanged,
    type IDashboardMeasureValueFilterTitleChangedPayload,
    type IDashboardMeasureValueFilterConfigModeChanged,
    type IDashboardMeasureValueFilterConfigModeChangedPayload,
    type IDashboardFilterViewCreationSucceeded,
    type IDashboardFilterViewCreationSucceededPayload,
    type IDashboardFilterViewCreationFailed,
    type IDashboardFilterViewDeletionSucceeded,
    type IDashboardFilterViewDeletionSucceededPayload,
    type IDashboardFilterViewDeletionFailed,
    type IDashboardFilterViewApplicationSucceeded,
    type IDashboardFilterViewApplicationSucceededPayload,
    type IDashboardFilterViewApplicationFailed,
    type IDashboardFilterViewDefaultStatusChangeSucceeded,
    type IDashboardFilterViewDefaultStatusChangeSucceededPayload,
    type IDashboardFilterViewDefaultStatusChangeFailed,
    type IDashboardFilterViewDefaultStatusChangeFailedPayload,
    type IDashboardFilterContextSelectionReset,
    type IDashboardFilterContextWorkingSelectionApplied,
    type IDashboardMeasureValueFilterConditionChanged,
    type IDashboardMeasureValueFilterConditionChangedPayload,
    type IDashboardMeasureValueFilterDimensionalityChanged,
    type IDashboardMeasureValueFilterDimensionalityChangedPayload,
    isDashboardMeasureValueFilterAdded,
    isDashboardMeasureValueFilterRemoved,
    isDashboardMeasureValueFilterMoved,
    isDashboardMeasureValueFilterTitleChanged,
    isDashboardMeasureValueFilterConfigModeChanged,
    isDashboardMeasureValueFilterConditionChanged,
    isDashboardMeasureValueFilterDimensionalityChanged,
    isDashboardAttributeFilterAdded,
    isDashboardAttributeFilterMoved,
    isDashboardAttributeFilterParentChanged,
    isDashboardAttributeFilterRemoved,
    isDashboardAttributeFilterSelectionChanged,
    isDashboardAttributeFilterItemSelectionReplaced,
    isDashboardAttributeFilterSelectionModeChanged,
    isDashboardAttributeFilterTitleChanged,
    isDashboardDateFilterSelectionChanged,
    isDashboardDateFilterOfAnyTypeSelectionChanged,
    isDashboardDateFilterOfAnyTypeTitleChanged,
    isDashboardDateFilterOfAnyTypeModeChanged,
    isDashboardDateFilterOfAnyTypeRemoved,
    isDashboardDateFilterOfAnyTypeMoved,
    isDashboardFilterContextChanged,
    isDashboardAttributeFilterConfigModeChanged,
    isDashboardAttributeFilterConfigLimitingItemsChanged,
    isDashboardFilterViewCreationSucceeded,
    isDashboardFilterViewCreationFailed,
    isDashboardFilterViewDeletionSucceeded,
    isDashboardFilterViewDeletionFailed,
    isDashboardFilterViewApplicationSucceeded,
    isDashboardFilterViewApplicationFailed,
    isDashboardFilterViewDefaultStatusChangeSucceeded,
    isDashboardFilterViewDefaultStatusChangeFailed,
    isDashboardFilterContextSelectionReset,
    isDashboardFilterContextWorkingSelectionApplied,
    filterContextSelectionReset,
    filterContextWorkingSelectionApplied,
} from "./model/events/filters.js";
export {
    type IDashboardLayoutSectionAdded,
    type IDashboardLayoutSectionAddedPayload,
    type IDashboardLayoutSectionMoved,
    type IDashboardLayoutSectionMovedPayload,
    type IDashboardLayoutSectionRemoved,
    type IDashboardLayoutSectionRemovedPayload,
    type IDashboardLayoutSectionHeaderChanged,
    type IDashboardLayoutSectionHeaderChangedPayload,
    type IDashboardLayoutSectionItemsAdded,
    type IDashboardLayoutSectionItemsAddedPayload,
    type IDashboardLayoutSectionItemReplaced,
    type IDashboardLayoutSectionItemReplacedPayload,
    type IDashboardLayoutSectionItemMoved,
    type IDashboardLayoutSectionItemMovedPayload,
    type IDashboardLayoutSectionItemRemoved,
    type IDashboardLayoutSectionItemRemovedPayload,
    type IDashboardLayoutSectionItemMovedToNewSection,
    type IDashboardLayoutSectionItemMovedToNewSectionPayload,
    type IDashboardLayoutChanged,
    type IDashboardLayoutChangedPayload,
    type ILayoutSectionHeadersToggled,
    type ILayoutSectionHeadersToggledPayload,
    type IScreenSizeChanged,
    type IScreenSizeChangedPayload,
    type ILayoutDirectionChanged,
    type ILayoutDirectionChangedPayload,
    isDashboardLayoutChanged,
    isDashboardLayoutSectionAdded,
    isDashboardLayoutSectionHeaderChanged,
    isDashboardLayoutSectionItemMoved,
    isDashboardLayoutSectionItemMovedToNewSection,
    isDashboardLayoutSectionItemRemoved,
    isDashboardLayoutSectionItemReplaced,
    isDashboardLayoutSectionItemsAdded,
    isDashboardLayoutSectionMoved,
    isDashboardLayoutSectionRemoved,
    isScreenSizeChanged,
    isLayoutSectionHeadersToggled,
    isLayoutDirectionChanged,
} from "./model/events/layout.js";
export {
    type IDashboardKpiWidgetHeaderChanged,
    type IDashboardKpiWidgetHeaderChangedPayload,
    type IDashboardKpiWidgetDescriptionChanged,
    type IDashboardKpiWidgetDescriptionChangedPayload,
    type IDashboardKpiWidgetConfigurationChanged,
    type IDashboardKpiWidgetConfigurationChangedPayload,
    type IDashboardKpiWidgetMeasureChanged,
    type IDashboardKpiWidgetMeasureChangedPayload,
    type IDashboardKpiWidgetFilterSettingsChanged,
    type IDashboardKpiWidgetFilterSettingsChangedPayload,
    type IDashboardKpiWidgetComparisonChanged,
    type IDashboardKpiWidgetComparisonChangedPayload,
    type IDashboardKpiWidgetDrillRemoved,
    type IDashboardKpiWidgetDrillRemovedPayload,
    type IDashboardKpiWidgetDrillSet,
    type IDashboardKpiWidgetDrillSetPayload,
    type IDashboardKpiWidgetChanged,
    type IDashboardKpiWidgetChangedPayload,
    isDashboardKpiWidgetChanged,
    isDashboardKpiWidgetComparisonChanged,
    isDashboardKpiWidgetFilterSettingsChanged,
    isDashboardKpiWidgetHeaderChanged,
    isDashboardKpiWidgetDescriptionChanged,
    isDashboardKpiWidgetConfigurationChanged,
    isDashboardKpiWidgetMeasureChanged,
    isDashboardKpiWidgetDrillRemoved,
    isDashboardKpiWidgetDrillSet,
} from "./model/events/kpi.js";
export {
    type IDashboardInsightWidgetHeaderChanged,
    type IDashboardInsightWidgetHeaderChangedPayload,
    type IDashboardInsightWidgetDescriptionChanged,
    type IDashboardInsightWidgetDescriptionChangedPayload,
    type IDashboardInsightWidgetFilterSettingsChanged,
    type IDashboardInsightWidgetFilterSettingsChangedPayload,
    type IDashboardInsightWidgetVisPropertiesChanged,
    type IDashboardInsightWidgetVisPropertiesChangedPayload,
    type IDashboardInsightWidgetVisConfigurationChanged,
    type IDashboardInsightWidgetVisConfigurationChangedPayload,
    type IDashboardInsightWidgetInsightSwitched,
    type IDashboardInsightWidgetInsightSwitchedPayload,
    type IDashboardInsightWidgetDrillsModified,
    type IDashboardInsightWidgetDrillsModifiedPayload,
    type IDashboardInsightWidgetDrillsRemoved,
    type IDashboardInsightWidgetDrillsRemovedPayload,
    type IDashboardInsightWidgetChanged,
    type IDashboardInsightWidgetChangedPayload,
    type IDashboardInsightWidgetExportRequested,
    type IDashboardInsightWidgetExportRequestedPayload,
    type IDashboardInsightWidgetExportResolved,
    type IDashboardInsightWidgetExportResolvedPayload,
    type IDashboardInsightWidgetRefreshed,
    type IDashboardInsightWidgetRefreshedPayload,
    isDashboardInsightWidgetChanged,
    isDashboardInsightWidgetDrillsModified,
    isDashboardInsightWidgetDrillsRemoved,
    isDashboardInsightWidgetFilterSettingsChanged,
    isDashboardInsightWidgetHeaderChanged,
    isDashboardInsightWidgetDescriptionChanged,
    isDashboardInsightWidgetInsightSwitched,
    isDashboardInsightWidgetVisPropertiesChanged,
    isDashboardInsightWidgetVisConfigurationChanged,
    isDashboardInsightWidgetExportRequested,
    isDashboardInsightWidgetExportResolved,
    isDashboardInsightWidgetRefreshed,
} from "./model/events/insight.js";
export {
    type IDashboardInsightDeleted,
    type IDashboardInsightDeletedPayload,
    isDashboardInsightDeleted,
} from "./model/events/insightDelete.js";
export {
    type IDashboardRichTextWidgetContentChanged,
    type IDashboardRichTextWidgetContentChangedPayload,
    type IDashboardRichTextWidgetFilterSettingsChanged,
    type IDashboardRichTextWidgetFilterSettingsChangedPayload,
    isDashboardRichTextWidgetContentChanged,
    richTextWidgetContentChanged,
    isDashboardRichTextWidgetFilterSettingsChanged,
    richTextWidgetFilterSettingsChanged,
} from "./model/events/richText.js";
export {
    type IDashboardVisualizationSwitcherWidgetActiveVisualizationChanged,
    type IDashboardVisualizationSwitcherWidgetActiveVisualizationChangedPayload,
    type IDashboardVisualizationSwitcherWidgetVisualizationAdded,
    type IDashboardVisualizationSwitcherWidgetVisualizationAddedPayload,
    type IDashboardVisualizationSwitcherWidgetVisualizationsUpdated,
    type IDashboardVisualizationSwitcherWidgetVisualizationsUpdatedPayload,
    isDashboardVisualizationSwitcherWidgetActiveVisualizationChanged,
    isDashboardVisualizationSwitcherWidgetVisualizationAdded,
    visualizationSwitcherWidgetActiveVisualizationChanged,
    visualizationSwitcherWidgetVisualizationAdded,
    isDashboardVisualizationSwitcherWidgetVisualizationsUpdated,
    visualizationSwitcherWidgetVisualizationsUpdated,
} from "./model/events/visualizationSwitcher.js";
export {
    type IDashboardWidgetExecutionStarted,
    type IDashboardWidgetExecutionStartedPayload,
    type IDashboardWidgetExecutionSucceeded,
    type IDashboardWidgetExecutionSucceededPayload,
    type IDashboardWidgetExecutionFailed,
    type IDashboardWidgetExecutionFailedPayload,
    isDashboardWidgetExecutionStarted,
    isDashboardWidgetExecutionSucceeded,
    isDashboardWidgetExecutionFailed,
} from "./model/events/widget.js";
export {
    type IDashboardAlertCreated,
    type IDashboardAlertCreatedPayload,
    type IDashboardAlertSaved,
    type IDashboardAlertSavedPayload,
    isDashboardAlertCreated,
    isDashboardAlertSaved,
} from "./model/events/alerts.js";
export {
    type IDashboardScheduledEmailCreated,
    type IDashboardScheduledEmailCreatedPayload,
    type IDashboardScheduledEmailSaved,
    type IDashboardAutomationsRefreshed,
    isDashboardScheduledEmailCreated,
    isDashboardScheduledEmailSaved,
    isDashboardAutomationsRefreshed,
} from "./model/events/scheduledEmail.js";
export {
    type IDashboardDrillRequested,
    type IDashboardDrillRequestedPayload,
    type IDashboardDrillResolved,
    type IDashboardDrillResolvedPayload,
    type IDashboardDrillDownRequested,
    type IDashboardDrillDownRequestedPayload,
    type IDashboardDrillDownResolved,
    type IDashboardDrillDownResolvedPayload,
    type IDashboardDrillToAttributeUrlRequested,
    type IDashboardDrillToAttributeUrlRequestedPayload,
    type IDashboardDrillToAttributeUrlResolved,
    type IDashboardDrillToAttributeUrlResolvedPayload,
    type IDashboardDrillToCustomUrlRequested,
    type IDashboardDrillToCustomUrlRequestedPayload,
    type IDashboardDrillToCustomUrlResolved,
    type IDashboardDrillToCustomUrlResolvedPayload,
    type IDashboardDrillToInsightRequested,
    type IDashboardDrillToInsightRequestedPayload,
    type IDashboardDrillToInsightResolved,
    type IDashboardDrillToInsightResolvedPayload,
    type IDashboardDrillToDashboardRequested,
    type IDashboardDrillToDashboardRequestedPayload,
    type IDashboardDrillToDashboardResolved,
    type IDashboardDrillToDashboardResolvedPayload,
    type IDashboardDrillToLegacyDashboardRequested,
    type IDashboardDrillToLegacyDashboardRequestedPayload,
    type IDashboardDrillToLegacyDashboardResolved,
    type IDashboardDrillToLegacyDashboardResolvedPayload,
    type IDashboardDrillableItemsChanged,
    type IDashboardDrillableItemsChangedPayload,
    type IDashboardCrossFilteringRequested,
    type IDashboardCrossFilteringRequestedPayload,
    type IDashboardCrossFilteringResolved,
    type IDashboardCrossFilteringResolvedPayload,
    type IDashboardKeyDriverAnalysisResolved,
    type IDashboardKeyDriverAnalysisResolvedPayload,
    type IDashboardKeyDriverAnalysisRequested,
    type IDashboardKeyDriverAnalysisRequestedPayload,
    type IDashboardKeyDriverCombinationItem,
    isDashboardDrillDownRequested,
    isDashboardDrillDownResolved,
    isDashboardDrillRequested,
    isDashboardDrillResolved,
    isDashboardDrillToAttributeUrlRequested,
    isDashboardDrillToAttributeUrlResolved,
    isDashboardDrillToCustomUrlRequested,
    isDashboardDrillToCustomUrlResolved,
    isDashboardDrillToDashboardRequested,
    isDashboardDrillToDashboardResolved,
    isDashboardDrillToInsightRequested,
    isDashboardDrillToInsightResolved,
    isDashboardDrillToLegacyDashboardRequested,
    isDashboardDrillToLegacyDashboardResolved,
    isDashboardDrillableItemsChanged,
    isDashboardCrossFilteringRequested,
    isDashboardCrossFilteringResolved,
    isDashboardKeyDriverAnalysisResolved,
    isDashboardKeyDriverAnalysisRequested,
} from "./model/events/drill.js";
export {
    type IDrillTargetsAdded,
    type IDrillTargetsAddedPayload,
    drillTargetsAdded,
    isDrillTargetsAdded,
} from "./model/events/drillTargets.js";
export {
    type IUserInteractionPayloadWithDataBase,
    type KpiAlertDialogOpenedPayload,
    type DescriptionTooltipOpenedFrom,
    type DescriptionTooltipOpenedType,
    type DescriptionTooltipOpenedData,
    type DescriptionTooltipOpenedPayload,
    type ShareDialogInteractionType,
    type ShareDialogInteractionData,
    type ShareDialogInteractionPayload,
    type AttributeFilterInteractionType,
    type AttributeHierarchiesInteractionType,
    type VisualizationSwitcherInteractionType,
    type NestedLayoutInteractionType,
    type AutomationInteractionType,
    type AutomationInteractionAttachment,
    type AutomationInteractionData,
    type AutomationInteractionPayload,
    type SavedFilterViewInteractionType,
    type ISavedFilterViewInteractionData,
    type SavedFilterViewInteractionPayload,
    type IBareUserInteractionPayload,
    type DateFilterInteractionType,
    type UserInteractionPayloadWithData,
    type UserInteractionPayload,
    type UserInteractionType,
    type BareUserInteractionType,
    type IDashboardUserInteractionTriggered,
    userInteractionTriggered,
    isDashboardUserInteractionTriggered,
} from "./model/events/userInteraction.js";

export {
    type IShowWidgetAsTableSet,
    type IShowWidgetAsTableSetPayload,
    isShowWidgetAsTableSet,
    showWidgetAsTableSet,
} from "./model/events/showWidgetAsTable.js";
export {
    type DashboardRenderRequested,
    type DashboardAsyncRenderRequestedPayload,
    type DashboardAsyncRenderRequested,
    type DashboardAsyncRenderResolved,
    type DashboardAsyncRenderResolvedPayload,
    type DashboardRenderResolved,
    isDashboardAsyncRenderRequested,
    isDashboardAsyncRenderResolved,
    isDashboardRenderRequested,
    isDashboardRenderResolved,
} from "./model/events/render.js";
export {
    type IDashboardRenderModeChanged,
    type IDashboardRenderModeChangedPayload,
    isDashboardRenderModeChanged,
} from "./model/events/renderMode.js";
export {
    type IDashboardTimezoneOverrideChanged,
    type IDashboardTimezoneOverrideChangedPayload,
    dashboardTimezoneOverrideChanged,
    isDashboardTimezoneOverrideChanged,
} from "./model/events/timezone.js";
export {
    type ICreateInsightRequested,
    createInsightRequested,
    isCreateInsightRequested,
} from "./model/events/lab.js";
export {
    type IDashboardInsightEditorOpened,
    type IDashboardInsightEditorOpenedPayload,
    type IDashboardInsightEditorInsightSaved,
    type IDashboardInsightEditorInsightSavedPayload,
    type IDashboardInsightEditorCancelled,
    type IDashboardInsightEditorCancelledPayload,
    type IDashboardInsightEditorCacheResetRequested,
    type IDashboardInsightEditorCacheResetRequestedPayload,
    insightEditorOpened,
    insightEditorInsightSaved,
    insightEditorCancelled,
    insightEditorCacheResetRequested,
    isDashboardInsightEditorOpened,
    isDashboardInsightEditorInsightSaved,
    isDashboardInsightEditorCancelled,
    isDashboardInsightEditorCacheResetRequested,
} from "./model/events/insightEditor.js";
export {
    type ICreateAttributeHierarchyRequested,
    type IDeleteAttributeHierarchyRequested,
    createAttributeHierarchyRequested,
    isCreateAttributeHierarchyRequested,
    deleteAttributeHierarchyRequested,
    isDeleteAttributeHierarchyRequested,
} from "./model/events/attributeHierarchies.js";
export { newDashboardEventPredicate, type DashboardEvents } from "./model/events/index.js";

export type { IDashboardQuery, DashboardQueryType } from "./model/queries/base.js";
export type { DashboardQueries } from "./model/queries/index.js";
export {
    type IQueryInsightDateDatasets,
    type IInsightDateDatasets,
    type IQueryInsightAttributesMeta,
    type IInsightAttributesMeta,
    queryDateDatasetsForInsight,
    queryInsightAttributesMeta,
    insightSelectDateDataset,
} from "./model/queries/insights.js";
export {
    type IQueryMeasureDateDatasets,
    type IMeasureDateDatasets,
    queryDateDatasetsForMeasure,
} from "./model/queries/kpis.js";
export {
    type IQueryWidgetFilters,
    type IQueryWidgetBrokenAlerts,
    type IQueryWidgetAlertCount,
    queryWidgetFilters,
    queryWidgetBrokenAlerts,
    queryWidgetAlertCount,
} from "./model/queries/widgets.js";
export {
    type IQueryConnectingAttributes,
    queryConnectingAttributes,
} from "./model/queries/connectingAttributes.js";
export {
    type IQueryConnectedAttributes,
    type IQueryConnectedAttributesOptions,
    queryConnectedAttributes,
} from "./model/queries/connectedAttributes.js";
export { isComputedAttributesUnavailableError } from "./_staging/catalog/computedAttributes.js";
export {
    type IQueryAttributeByDisplayForm,
    queryAttributeByDisplayForm,
} from "./model/queries/attributes.js";
export { type IQueryAttributeDataSet, queryAttributeDataSet } from "./model/queries/attributeDataSet.js";
export { type IQueryAttributeElements, queryAttributeElements } from "./model/queries/attributeElements.js";
export {
    type IQueryComputedAttributeExpression,
    queryComputedAttributeExpression,
} from "./model/queries/computedAttributeExpression.js";
export {
    type IQueryMetricsAndFacts,
    type IMetricsAndFacts,
    queryMetricsAndFacts,
} from "./model/queries/metricsAndFacts.js";
export {
    type IQueryAvailableDatasetsForItems,
    queryAvailableDatasetsForItems,
} from "./model/queries/availableDatasetsForItems.js";

// Re-export from store
export type {
    DashboardDispatch,
    DashboardState,
    DashboardSelector,
    DashboardSelectorEvaluator,
} from "./model/store/types.js";
export { selectDashboardLoading, selectIsDashboardLoading } from "./model/store/loading/loadingSelectors.js";
export type { ILoadingState } from "./model/store/loading/loadingState.js";
export { selectDashboardSaving, selectIsDashboardSaving } from "./model/store/saving/savingSelectors.js";
export type { SavingState } from "./model/store/saving/savingState.js";
export type { BackendCapabilitiesState } from "./model/store/backendCapabilities/backendCapabilitiesState.js";
export {
    selectBackendCapabilities,
    selectSupportsElementsQueryParentFiltering,
    selectSupportsElementUris,
    selectSupportsKpiWidgetCapability,
    selectSupportsAccessControlCapability,
    selectSupportsHierarchicalWorkspacesCapability,
    selectSupportsObjectUris,
    selectSupportsSettingConnectingAttributes,
    selectSupportsKeepingDependentFiltersSelection,
    selectAllowMultipleInteractionsPerAttributeAndMeasure,
    selectSupportsAttributeHierarchies,
    selectSupportsSingleSelectDependentFilters,
    selectSupportsCrossFiltering,
    selectSupportsMultipleDateFilters,
    selectSupportsRichTextWidgets,
} from "./model/store/backendCapabilities/backendCapabilitiesSelectors.js";
export type { ConfigState } from "./model/store/config/configState.js";
export {
    selectConfig,
    selectLocale,
    selectSeparators,
    selectSettings,
    selectColorPalette,
    selectDateFilterConfig,
    selectObjectAvailabilityConfig,
    selectIsReadOnly,
    selectMapboxToken,
    selectAgGridToken,
    selectDateFormat,
    selectIsEmbedded,
    selectIsExport,
    selectExportMetadata,
    selectPlatformEdition,
    selectDisableDefaultDrills,
    selectEnableFilterValuesResolutionInDrillEvents,
    selectDisableKpiDashboardHeadlineUnderline,
    selectIsWhiteLabeled,
    selectIsSaveAsNewButtonHidden,
    selectAllowUnfinishedFeatures,
    selectAllowCreateInsightRequest,
    selectEnableInsightEditing,
    selectIsAiMode,
    selectIsAiGenerating,
    selectIsAiLoading,
    selectIsKPIDashboardDependentFiltersEnabled,
    selectIsShareButtonHidden,
    selectWeekStart,
    selectTimezone,
    selectEnableUnavailableItemsVisibility,
    selectEnableKDDependentFilters,
    selectIsKDDependentFiltersEnabled,
    selectEnableComputedAttributes,
    selectEnableMeasureValueFilterKD,
    selectEnableImmediateAttributeFilterDisplayAsLabelMigration,
    selectIsDisabledCrossFiltering,
    selectIsDisableUserFilterReset,
    selectEnableParameters,
    selectFocusObject,
    selectEnableDashboardDescriptionDynamicHeight,
    selectEnableSlideshowExports,
    selectEnableRichTextWidgetFilterConfiguration,
    selectEnableDashboardSectionHeadersDateDataSet,
    selectDashboardFiltersApplyMode,
    selectIsApplyFiltersAllAtOnceEnabledAndSet,
    selectEnableExecutionCancelling,
    selectEnableOrchestratedTabularExports,
    selectEnableDashboardTabularExport,
    selectEnableSnapshotExportAccessibility,
    selectEnableExportTimeoutFix,
    selectEnableExportToDocumentStorage,
    selectExternalRecipient,
    selectEnableDashboardShareDialogLink,
    selectEnableDashboardPartialRendering,
    selectEnableAutomationEvaluationMode,
    selectEnableScheduledExportMultipleAttachments,
    selectEnableSnapshotExport,
    selectEnableAccessibilityMode,
    selectIsAddTabButtonHidden,
    selectExportResultPollingTimeout,
    selectEnableAnomalyDetectionAlert,
    selectEnableFiscalCalendars,
    selectEnableSecondGranularities,
    selectEnableTimezoneChange,
    selectEnableDashboardPersistentFiltersAcrossTabs,
    selectActiveCalendars,
    selectEnableDashboardFilterGroups,
    selectEnableDashboardDensitySetting,
} from "./model/store/config/configSelectors.js";
export type { IEntitlementsState } from "./model/store/entitlements/entitlementsState.js";
export {
    selectEntitlementMaxAutomationRecipients,
    selectEntitlementMaxAutomations,
    selectEntitlementMinimumRecurrenceMinutes,
    selectEntitlementUnlimitedAutomations,
    selectEntitlementUnlimitedAutomationRecipients,
    selectMaxAutomationRecipients,
} from "./model/store/entitlements/entitlementsSelectors.js";
export type { PermissionsState } from "./model/store/permissions/permissionsState.js";
export {
    selectPermissions,
    selectCanListUsersInWorkspace,
    selectCanManageWorkspace,
    selectCanExportReport,
    selectCanExportTabular,
    selectCanExportPdf,
    selectCanCreateAnalyticalDashboard,
    selectCanManageACL,
    selectCanManageAnalyticalDashboard,
    selectCanCreateScheduledMail,
    selectCanInitData,
    selectCanUploadNonProductionCSV,
    selectCanExecuteRaw,
    selectCanCreateVisualization,
    selectCanManageMetric,
    selectCanManageDomain,
    selectCanInviteUserToWorkspace,
    selectCanRefreshData,
    selectCanManageScheduledMail,
    selectCanManageAttributeHierarchy,
    selectCanCreateFilterView,
    selectCanCreateAutomation,
    selectCanUseAiAssistant,
} from "./model/store/permissions/permissionsSelectors.js";
export type { DashboardPermissionsState } from "./model/store/dashboardPermissions/dashboardPermissionsState.js";
export {
    selectCanViewDashboardPermission,
    selectCanShareDashboardPermission,
    selectCanShareLockedDashboardPermission,
    selectCanEditDashboardPermission,
    selectCanEditLockedDashboardPermission,
    selectDashboardPermissions,
} from "./model/store/dashboardPermissions/dashboardPermissionsSelectors.js";
export {
    selectFilterContextDefinition,
    selectFilterContextIdentity,
    selectFilterContextFilters,
    selectFiltersByTab,
    selectFilterContextDateFilter,
    selectFilterContextDateFiltersWithDimension,
    selectFilterContextAttributeFilters,
    selectFilterContextAttributeFilterItems,
    selectFilterContextMeasureValueFilters,
    selectWorkingFilterContextDefinition,
    selectWorkingFilterContextFilters,
    selectWorkingFilterContextAttributeFilters,
    selectWorkingFilterContextAttributeFilterItems,
    selectWorkingFilterContextDateFilter,
    selectWorkingFilterContextDateFiltersWithDimension,
    selectWorkingFilterContextDateFiltersWithDimensionOfAnyType,
    selectFilterContextDateFiltersWithDimensionOfAnyType,
    selectIsWorkingFilterContextChanged,
    selectOtherContextAttributeFilters,
    selectOtherContextAttributeFilterItems,
    selectAttributeFilterDisplayFormsMap,
    selectAttributeFilterDisplayForms,
    selectFilterContextAttributeFilterByLocalId,
    selectFilterContextAttributeFilterItemByLocalId,
    selectFilterContextAttributeFilterByDisplayForm,
    selectFilterContextAttributeFilterItemByDisplayForm,
    selectOriginalFilterContextDefinition,
    selectOriginalFilterContextFilters,
    selectOriginalFilterContextFiltersByTab,
    selectPeriodRefsHeldByDashboard,
    selectFiltersWithInvalidSelection,
    selectAttributeFilterDescendants,
    selectAttributeFilterDisplayFormByLocalId,
    selectAttributeFilterItemDisplayFormByLocalId,
    selectFilterContextAttributeFilterIndexByLocalId,
    selectFilterContextAttributeFilterItemIndexByLocalId,
    selectIsCircularDependency,
    selectCanAddMoreAttributeFilters,
    selectCanAddMoreFilters,
    selectFilterContextDraggableFilters,
    selectFilterContextDraggableFilterItems,
    selectFilterContextDraggableFilterItemsOfAnyType,
    selectIsAttributeFilterDependentByLocalIdentifier,
    selectIsAttributeFilterDependentByLocalIdentifierForTab,
    selectFilterContextDateFilterByDataSet,
    selectFilterContextDateFilterOfAnyTypeByDataSet,
    selectPreloadedAttributesWithReferences,
    selectDefaultFilterOverrides,
    selectNamesOfFiltersWithInvalidSelection,
    selectFiltersForTab,
    selectFilterContextAttributeFiltersForTab,
    selectFilterContextAttributeFilterItemsForTab,
    selectFilterContextAttributeFilterByDisplayFormForTab,
    selectFilterContextAttributeFilterItemByDisplayFormForTab,
    selectFilterContextAttributeFilterByLocalIdForTab,
    selectFilterContextAttributeFilterItemByLocalIdForTab,
    selectFilterContextDateFiltersWithDimensionForTab,
    selectFilterContextDateFilterForTab,
    selectFilterContextDateFilterByDataSetForTab,
    selectWorkingFilterContextAttributeFiltersForTab,
    selectWorkingFilterContextAttributeFilterItemsForTab,
    selectWorkingFilterContextDateFiltersWithDimensionForTab,
    selectWorkingFilterContextDateFilterForTab,
    selectFilterContextDateFilterOfAnyType,
    selectWorkingFilterContextDateFilterOfAnyType,
} from "./model/store/tabs/filterContext/filterContextSelectors.js";
export { getFilterIdentifier } from "./model/store/tabs/filterContext/filterContextUtils.js";
export { generateMeasureValueFilterLocalIdentifier } from "./model/store/_infra/generators.js";
export {
    type IImplicitDrillWithPredicates,
    selectImplicitDrillsDownByWidgetRef,
    selectConfiguredDrillsByWidgetRef,
    selectDrillableItemsByWidgetRef,
    selectConfiguredAndImplicitDrillsByWidgetRef,
    selectValidConfiguredDrillsByWidgetRef,
    selectImplicitDrillsByAvailableDrillTargets,
    selectDrillableItemsByAvailableDrillTargets,
    selectImplicitDrillsToUrlByWidgetRef,
    selectDrillsToUrlAttributeByWidgetRef,
    selectGlobalDrillsDownAttributeHierarchyByWidgetRef,
} from "./model/store/widgetDrills/widgetDrillSelectors.js";
export {
    selectIsExportableToCSV,
    selectIsExportableToXLSX,
    selectIsExportableToPngImage,
} from "./model/store/widgetExports/widgetExportsSelectors.js";
export {
    selectDeleteVisible,
    selectFilterViewsVisible,
    selectPdfExportVisible,
    selectSaveAsVisible,
    selectCommonExportAvailable,
    selectSlideShowExportAvailable,
    selectSlideShowExportVisible,
    selectCanEnterEditModeAndIsLoaded,
    selectIsShareGrantVisible,
    selectIsDashboardShareLinkVisible,
    selectIsShareButtonVisible,
    selectIsSaveAsNewButtonVisible,
    selectCanSaveDashboard,
    selectCanEnterEditMode,
    selectIsPrivateDashboard,
    selectIsCurrentDashboardVisibleInList,
    selectCrossFilteringEnabledAndSupported,
    selectSettingsVisible,
} from "./model/store/topBar/topBarSelectors.js";
export type { IUndoEnhancedState, IUndoEntry, IUndoPayload } from "./model/store/_infra/undoEnhancer.js";
export {
    type IWidgetTabContext,
    selectLayout,
    selectStash,
    selectScreen,
    selectWidgetByRef,
    selectAnalyticalWidgetByRef,
    selectFilterableWidgetByRef,
    selectWidgets,
    selectWidgetsMap,
    selectAllInsightWidgets,
    selectAllCustomWidgets,
    selectAllKpiWidgets,
    selectAllAnalyticalWidgets,
    selectIsLayoutEmpty,
    selectLayoutHasAnalyticalWidgets,
    selectWidgetDrills,
    selectWidgetPathByRef,
    selectWidgetCoordinatesByRef,
    selectWidgetPlaceholder,
    selectWidgetPlaceholderPath,
    selectWidgetPlaceholderCoordinates,
    selectInsightWidgetPlaceholder,
    selectInsightWidgetPlaceholderPath,
    selectInsightWidgetPlaceholderCoordinates,
    selectKpiWidgetPlaceholder,
    selectKpiWidgetPlaceholderPath,
    selectKpiWidgetPlaceholderCoordinates,
    selectIgnoredDrillDownHierarchiesByWidgetRef,
    selectWidgetLocalIdToTabIdMap,
    selectAllFiltersForWidgetByRefAcrossTabs,
    selectAllTabsWidgetContexts,
} from "./model/store/tabs/layout/layoutSelectors.js";
export type { IDateFilterConfigState } from "./model/store/tabs/dateFilterConfig/dateFilterConfigState.js";
export {
    selectDateFilterConfigOverrides,
    selectDateFilterConfigOverridesByTab,
    selectEffectiveDateFilterConfig,
    selectEffectiveDateFilterConfigForTab,
    selectEffectiveDateFilterTitle,
    selectEffectiveDateFilterMode,
    selectEffectiveDateFilterOptions,
    selectEffectiveDateFilterOptionsForTab,
    selectEffectiveDateFilterOptionsWithPeriods,
    selectEffectiveDateFilterAvailableGranularities,
    selectEffectiveDateFilterAvailableGranularitiesForTab,
    selectDateFilterConfigValidationWarnings,
} from "./model/store/tabs/dateFilterConfig/dateFilterConfigSelectors.js";
export {
    selectAttributeFilterConfigsOverrides,
    selectAttributeFilterConfigsOverridesByTab,
    selectAttributeFilterConfigsModeMap,
    selectEffectiveAttributeFiltersModeMap,
    selectAttributeFilterConfigsDisplayAsLabelMap,
    selectAttributeFilterConfigsModeMapByTab,
    selectAttributeFilterConfigsSelectionTypeMap,
    selectAttributeFilterConfigsSelectionTypeMapByTab,
} from "./model/store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js";
export type { IDateFilterConfigsState } from "./model/store/tabs/dateFilterConfigs/dateFilterConfigsState.js";
export type { IAttributeFilterConfigsState } from "./model/store/tabs/attributeFilterConfigs/attrtibuteFilterConfigsState.js";
export type {
    IChangeAttributeFilterConfigModePayload,
    IChangeAttributeFilterDisplayAsLabelPayload,
    IChangeAttributeFilterSelectionTypePayload,
    IRemoveAttributeFilterConfigPayload,
} from "./model/store/tabs/attributeFilterConfigs/attributeFilterConfigsReducers.js";
export type { IMeasureValueFilterConfigsState } from "./model/store/tabs/measureValueFilterConfigs/measureValueFilterConfigsState.js";
export type {
    IChangeMeasureValueFilterConfigModePayload,
    ISetMeasureValueFilterConfigsPayload,
} from "./model/store/tabs/measureValueFilterConfigs/measureValueFilterConfigsReducers.js";
export type { ILayoutState, LayoutStash } from "./model/store/tabs/layout/layoutState.js";
export type { IApplyWorkingSelectionPayload, TabsReducer } from "./model/store/tabs/tabsReducers.js";
export type {
    CrossFilteringLocalIdsByTab,
    IMirroredParameterValue,
    IMirroredSelection,
} from "./model/store/tabs/filterContext/filterSync.js";
export type { IdentityMapping } from "./_staging/dashboard/dashboardLayout.js";
export type {
    IAddAttributeFilterPayload,
    IAddDateFilterReducerPayload,
    IAddMeasureValueFilterReducerPayload,
    IAddTextAttributeFilterReducerPayload,
    IRemoveAttributeFilterPayload,
    IRemoveAttributeFilterDisplayFormsPayload,
    ISetAttributeFilterDependentDateFiltersPayload,
    ISetAttributeFilterParentsPayload,
    IMoveAttributeFilterPayload,
    IRemoveDateFilterPayload,
    IMoveDateFilterPayload,
    IUpdateAttributeFilterSelectionPayload,
    IReplaceAttributeFilterItemPayload,
    IClearAttributeFiltersSelectionPayload,
    IUpsertDateFilterPayload,
    IUpsertDateFilterAllTimePayload,
    IUpsertDateFilterNonAllTimePayload,
    IUpsertDateFilterAbsoluteGranularityPayload,
    IUpsertDateFilterParameterizedPayload,
    IChangeAttributeDisplayFormPayload,
    IChangeTextFilterDisplayFormPayload,
    IChangeAttributeTitlePayload,
    IChangeAttributeSelectionModePayload,
    IChangeAttributeLimitingItemsPayload,
    IChangeMeasureValueFilterTitleReducerPayload,
    IAddAttributeFilterDisplayFormPayload,
    IRemoveMeasureValueFilterReducerPayload,
    IMoveMeasureValueFilterPayload,
    IChangeMeasureValueFilterConditionReducerPayload,
    IWrittenTabFilters,
} from "./model/store/tabs/filterContext/filterContextReducers.js";
export {
    selectTabs,
    selectActiveTabLocalIdentifier,
    selectActiveTab,
    selectTabById,
    selectHasTabs,
} from "./model/store/tabs/tabsSelectors.js";
export { selectIsWorkingSelectionChanged } from "./model/store/tabs/workingSelectionSelectors.js";
export { tabsActions } from "./model/store/tabs/index.js";
export { type ITabState, DEFAULT_TAB_ID, type ITabsState } from "./model/store/tabs/tabsState.js";
export type {
    FilterContextState,
    WorkingDashboardAttributeFilter,
    WorkingDashboardMeasureValueFilter,
    WorkingFilterContextItem,
    IWorkingFilterContextDefinition,
} from "./model/store/tabs/filterContext/filterContextState.js";
export { selectFilterGroupsConfig } from "./model/store/tabs/filterGroups/filterGroupsSelectors.js";
export {
    selectDateFilterConfigsOverrides,
    selectDateFilterConfigsOverridesByTab,
    selectDateFilterConfigsModeMap,
    selectEffectiveDateFiltersModeMap,
    selectDateFilterConfigsModeMapByTab,
} from "./model/store/tabs/dateFilterConfigs/dateFilterConfigsSelectors.js";
export {
    selectInsights,
    selectInsightRefs,
    selectInsightsMap,
    selectInsightByRef,
    selectInsightByWidgetRef,
    selectRawExportOverridesForInsightByRef,
} from "./model/store/insights/insightsSelectors.js";
export type {
    CatalogState,
    CatalogParametersStatus,
    ICatalogParametersState,
    CatalogParameterDependenciesStatus,
    ICatalogParameterDependenciesState,
} from "./model/store/catalog/catalogState.js";
export {
    selectCatalogIsLoaded,
    selectAttributesWithDrillDown,
    selectCatalogAttributes,
    selectCatalogAttributesWithComputed,
    selectCatalogComputedAttributes,
    selectCatalogAttributeDisplayForms,
    selectCatalogDateDatasets,
    selectCatalogFacts,
    selectCatalogMeasures,
    selectAllCatalogAttributesMap,
    selectAllCatalogDisplayFormsMap,
    selectAllCatalogDateDatasetsMap,
    selectAllCatalogMeasuresMap,
    selectHasCatalogAttributes,
    selectHasCatalogMeasures,
    selectHasCatalogDateDatasets,
    selectHasCatalogFacts,
    selectCatalogAttributeHierarchies,
    selectCatalogDateAttributes,
    selectDateHierarchyTemplates,
    selectAdhocDateHierarchies,
    selectAllCatalogAttributeHierarchies,
    selectCatalogAttributeDisplayFormsById,
    selectCatalogParameters,
    selectCatalogDateRangeParameters,
    selectCatalogParametersStatus,
    selectCatalogParametersIsLoaded,
    selectCatalogDateRangeParametersStatus,
    selectCatalogParameterDependencies,
    selectCatalogParameterDependenciesStatus,
    selectCatalogRequestedParameterRoots,
} from "./model/store/catalog/catalogSelectors.js";
export { catalogActions } from "./model/store/catalog/index.js";
export type {
    SetCatalogMeasuresAndFactsPayload,
    SetCatalogItemsPayload,
} from "./model/store/catalog/catalogReducers.js";
export type {
    IAddParameterPayload,
    IRemoveParameterPayload,
    ISetParameterRuntimeValuesPayload,
    ISetParameterWorkingValuePayload,
    IWrittenTabParameters,
} from "./model/store/tabs/parameters/parametersReducers.js";
export type {
    IDashboardParameterEntry,
    IParametersState,
} from "./model/store/tabs/parameters/parametersState.js";
export {
    selectDashboardParameterEntries,
    selectDashboardParameters,
    selectDashboardParametersByTab,
    selectEffectiveParameterValuesForWidget,
    selectExportEffectiveParameters,
    selectFilterViewParameters,
    selectHasAnyResettableParameterOnActiveTab,
    selectIsParametersChanged,
    selectIsWorkingParametersChanged,
    selectOriginalParameterValuesByTab,
    selectParameterDisplayValueByRef,
    selectParameterRuntimeOverrideByRef,
    selectParameterValuesByTab,
} from "./model/store/tabs/parameters/parametersSelectors.js";
export { drillActions } from "./model/store/drill/index.js";
export {
    selectDrillableItems,
    selectIsCrossFiltering,
    selectCrossFilteringItems,
    selectCrossFilteringItemByWidgetRef,
    selectCrossFilteringFiltersLocalIdentifiers,
    selectCrossFilteringFiltersLocalIdentifiersByWidgetRef,
    selectCrossFilteringSelectedPointsByWidgetRef,
    selectIsFilterFromCrossFilteringByLocalIdentifier,
} from "./model/store/drill/drillSelectors.js";
export type { IDrillState } from "./model/store/drill/drillState.js";
export type { ICrossFilteringItem } from "./model/store/drill/types.js";
export type { UserState } from "./model/store/user/userState.js";
export { selectCurrentUser, selectCurrentUserRef } from "./model/store/user/userSelectors.js";
export type { IDashboardMetaState, DashboardDescriptor } from "./model/store/meta/metaState.js";
export {
    selectDashboardRef,
    selectDashboardUriRef,
    selectDashboardTitle,
    selectDashboardDescription,
    selectDashboardIdRef,
    selectDashboardTags,
    selectDashboardUri,
    selectDashboardId,
    selectDashboardShareStatus,
    selectDashboardShareInfo,
    selectPersistedDashboard,
    selectDashboardLockStatus,
    selectIsNewDashboard,
    selectIsNewDashboardWithContent,
    selectIsDashboardDirty,
    selectIsDashboardPrivate,
    selectDashboardWorkingDefinition,
    selectDashboardAiDefinition,
    selectDashboardAiLiveFilters,
    selectDisableDashboardCrossFiltering,
    selectDashboardPersistentFiltersAcrossTabs,
    selectDisableDashboardUserFilterReset,
    selectDisableDashboardUserFilterSave,
    selectDisableFilterViews,
    selectDashboardDescriptor,
    selectEvaluationFrequency,
    selectDashboardTimezoneConfig,
    selectEffectiveDashboardTimezone,
    selectScheduledExportTimezone,
    selectPersistedDashboardTimezoneConfig,
    selectPersistedDashboardFilterContextDateFilterConfig,
    selectSectionHeadersDateDataSet,
    selectEnablePersistentFiltersAcrossTabs,
} from "./model/store/meta/metaSelectors.js";
export { metaActions } from "./model/store/meta/index.js";
export {
    selectListedDashboards,
    selectListedDashboardsMap,
} from "./model/store/listedDashboards/listedDashboardsSelectors.js";
export {
    selectAccessibleDashboards,
    selectAccessibleDashboardsLoaded,
    selectAccessibleDashboardsMap,
} from "./model/store/accessibleDashboards/accessibleDashboardsSelectors.js";
export {
    selectInaccessibleDashboards,
    selectInaccessibleDashboardsMap,
} from "./model/store/inaccessibleDashboards/inaccessibleDashboardsSelectors.js";
export {
    selectRestrictedInsightsMap,
    selectRestrictedRichTextReferences,
    selectUnavailableObjects,
    selectUnavailableObjectsMapByType,
} from "./model/store/unavailableObjects/unavailableObjectsSelectors.js";
export {
    selectDrillTargetsByWidgetRef,
    selectDrillTargets,
} from "./model/store/drillTargets/drillTargetsSelectors.js";
export type { IDrillTargets } from "./model/store/drillTargets/drillTargetsTypes.js";
export {
    selectExecutionResult,
    selectExecutionResultByRef,
    selectIsExecutionResultExportableToCsvByRef,
    selectIsExecutionResultExportableToXlsxByRef,
    selectIsExecutionResultExportableToPdfByRef,
    selectIsExecutionResultReadyForExportByRef,
    selectHasSomeExecutionResult,
    selectIsExecutionResultExportableToCsvRawByRef,
    selectExecutionResultLimitBreaksByRef,
    selectHasExecutionResultLimitBreaksByRef,
    selectHasAnyExecutionResultLimitBreaks,
} from "./model/store/executionResults/executionResultsSelectors.js";
export type { IExecutionResultEnvelope } from "./model/store/executionResults/types.js";
export type {
    IUiState,
    IInvalidCustomUrlDrillParameterInfo,
    FilterViewDialogMode,
} from "./model/store/ui/uiState.js";
export {
    selectIsScheduleEmailDialogOpen,
    selectIsScheduleEmailManagementDialogOpen,
    selectIsScheduleEmailDialogContext,
    selectIsScheduleEmailManagementDialogContext,
    selectIsAlertingManagementDialogContext,
    selectIsSaveAsDialogOpen,
    selectIsShareDialogOpen,
    selectFilterBarExpanded,
    selectIsKpiAlertOpenedByWidgetRef,
    selectIsKpiAlertHighlightedByWidgetRef,
    selectMenuButtonItemsVisibility,
    selectScheduleEmailDialogReturnFocusTo,
    selectAlertingDialogContext,
    selectAlertingDialogReturnFocusTo,
    selectScheduleEmailDialogDefaultAttachment,
    selectSelectedWidgetRef,
    selectConfigurationPanelOpened,
    selectWidgetDateDatasetAutoSelect,
    selectIsDeleteDialogOpen,
    selectIsKpiDeleteDialogOpen,
    selectKpiDeleteDialogWidgetLayoutPath,
    selectKpiDeleteDialogWidgetCoordinates,
    selectInsightListLastUpdateRequested,
    selectInsightEditorTarget,
    selectIsWidgetLoadingAdditionalDataByWidgetRef,
    selectIsFilterAttributeSelectionOpen,
    selectSelectedFilterIndex,
    selectIsDraggingWidget,
    selectActiveSection,
    selectActiveSectionIndex,
    selectIsCancelEditModeDialogOpen,
    selectDraggingWidgetSource,
    selectDraggingWidgetTargetLayoutPath,
    selectDraggingWidgetTriggeringDropZoneType,
    selectDraggingWidgetTarget,
    selectWidgetsOverlay,
    selectWidgetsOverlayState,
    selectWidgetsModification,
    selectSectionModification,
    selectIsSectionInsertedByPlugin,
    selectInvalidDrillWidgetRefs,
    selectInvalidUrlDrillParameterDrillLocalIdsByWidgetRef,
    selectInvalidUrlDrillParameterWidgetRefs,
    selectInvalidUrlDrillParameterWidgetWarnings,
    selectFilterViewsDialogMode,
    selectIsFilterViewsDialogOpen,
    selectIsAlertingDialogOpen,
    selectIsAlertsManagementDialogOpen,
    selectIsWidgetDeleteDialogOpen,
    selectWidgetDeleteDialogWidgetRef,
    selectIgnoreExecutionTimestamp,
    selectExecutionTimestamp,
    selectIsSettingsDialogOpen,
    selectIsDensityDialogOpen,
    selectDashboardDensity,
    selectFilterValidationIncompatibleDefaultFiltersOverride,
    selectAutomationsInvalidationId,
    selectTimezoneOverride,
    selectVisualizationSwitcherActiveVisualizations,
    selectVisualizationSwitcherActiveVisualizationByWidgetRef,
} from "./model/store/ui/uiSelectors.js";
export { uiActions } from "./model/store/ui/index.js";
export type { IRenderModeState } from "./model/store/renderMode/renderModeState.js";
export {
    selectIsInEditMode,
    selectIsInExportMode,
    selectIsInViewMode,
    selectRenderMode,
} from "./model/store/renderMode/renderModeSelectors.js";
export { renderModeActions } from "./model/store/renderMode/index.js";
export { queryAndWaitFor } from "./model/store/_infra/queryAndWaitFor.js";
export { dispatchAndWaitFor } from "./model/store/_infra/dispatchAndWaitFor.js";
export type {
    IDashboardQueryService,
    QueryCache,
    QueryActions,
    QueryCacheEntry,
    QueryCacheEntryResult,
    AllQueryCacheReducers,
    QueryCacheReducer,
} from "./model/store/_infra/queryService.js";
export { DashboardStoreAccessor } from "./model/store/storeAccessors/DashboardStoreAccessor.js";
export { DashboardStoreAccessorRepository } from "./model/store/storeAccessors/DashboardStoreAccessorRepository.js";
export { SingleDashboardStoreAccessor } from "./model/store/storeAccessors/SingleDashboardStoreAccessor.js";
export type {
    IRefusedExecution,
    IRestrictedDataState,
} from "./model/store/restrictedData/restrictedDataState.js";
export {
    selectNotificationChannels,
    selectNotificationChannelsCount,
    selectNotificationChannelsWithoutInPlatform,
    selectNotificationChannelsCountWithoutInPlatform,
} from "./model/store/notificationChannels/notificationChannelsSelectors.js";
export type { INotificationChannelsState } from "./model/store/notificationChannels/notificationChannelsState.js";
export type { IAutomationsState } from "./model/store/automations/automationsState.js";
export {
    selectAutomationsIsInitialized,
    selectAllAutomationsCount,
    selectDashboardUserAutomations,
    selectDashboardUserAutomationAlerts,
    selectDashboardUserAutomationSchedules,
    selectDashboardUserAutomationAlertsInContext,
    selectDashboardUserAutomationSchedulesInContext,
    selectAutomationsIsLoading,
    selectAutomationsError,
} from "./model/store/automations/automationsSelectors.js";
export {
    getKeyDriverAnalysisSupportedGranularities,
    getKeyDriverAnalysisSupportedStringGranularities,
} from "./model/store/keyDriverAnalysis/const.js";
export {
    selectFilterViews,
    selectFilterViewsAreLoading,
} from "./model/store/filterViews/filterViewsReducersSelectors.js";
export type { IFilterViewsState, IFilterViews } from "./model/store/filterViews/filterViewsState.js";
export type { IExecutedState } from "./model/store/executed/executedState.js";
export { selectIsDashboardExecuted } from "./model/store/executed/executedSelectors.js";
export type { IAccessibleDashboardsState } from "./model/store/accessibleDashboards/index.js";
export type { IShowWidgetAsTableState } from "./model/store/showWidgetAsTable/showWidgetAsTableState.js";
export { selectShowWidgetAsTable } from "./model/store/showWidgetAsTable/showWidgetAsTableSelectors.js";

export {
    selectDateDatasetsForInsight,
    type selectDateDatasetsForInsightType,
} from "./model/queryServices/queryInsightDateDatasets.js";
export {
    selectInsightAttributesMeta,
    type selectInsightAttributesMetaType,
} from "./model/queryServices/queryInsightAttributesMeta.js";
export {
    selectDateDatasetsForMeasure,
    type selectDateDatasetsForMeasureType,
} from "./model/queryServices/queryMeasureDateDatasets.js";

export type { IRenderingWorkerConfiguration } from "./model/commandHandlers/render/types.js";
export {
    type DashboardEventHandler,
    type DashboardEventHandlerFn,
    type DashboardEventEvalFn,
    anyEventHandler,
    anyDashboardEventHandler,
    singleEventTypeHandler,
    commandStartedEventHandler,
    commandFailedEventHandler,
} from "./model/eventHandlers/eventHandler.js";
export { newDrillToSameDashboardHandler } from "./model/eventHandlers/drillToSameDashboardHandlerFactory.js";
export {
    type IHeadlessDashboardConfig,
    type IMonitoredAction,
    HeadlessDashboard,
} from "./model/headlessDashboard/HeadlessDashboard.js";

export { isTemporaryIdentity, getWidgetTitle } from "./model/utils/dashboardItemUtils.js";
export { existBlacklistHierarchyPredicate } from "./model/utils/attributeHierarchyUtils.js";
export { getAttributeFilters, removeIgnoredWidgetFilters } from "./model/utils/widgetFilters.js";
export { getAuthor } from "./model/utils/author.js";

export type {
    ICustomComponentBase,
    IDraggingComponentProps,
    IDropTargetComponentProps,
    IAttributeFilterDraggingComponentProps,
    IDateFilterDraggingComponentProps,
    IInsightDraggingComponentProps,
    IKpiDraggingComponentProps,
    IRichTextDraggingComponentProps,
    IVisualizationSwitcherDraggingComponentProps,
    IDashboardLayoutDraggingComponentProps,
    ICustomDraggingComponentProps,
    AttributeFilterDraggingComponent,
    DateFilterDraggingComponent,
    InsightDraggingComponent,
    KpiDraggingComponent,
    RichTextDraggingComponent,
    VisualizationSwitcherDraggingComponent,
    DashboardLayoutDraggingComponent,
    CustomDraggingComponent,
    AttributeFilterDraggableComponent,
    DateFilterDraggableComponent,
    InsightDraggableComponent,
    KpiDraggableComponent,
    RichTextDraggableComponent,
    VisualizationSwitcherDraggableComponent,
    DashboardLayoutDraggableComponent,
    CustomDraggableComponent,
    DraggableComponent,
    DropTarget,
    ICreatePanelItemComponentProps,
    CustomCreatePanelItemComponent,
    CreatableByDragComponent,
    CreatablePlaceholderComponent,
    CustomWidgetConfigPanelComponent,
    IWidgetConfigPanelProps,
    ConfigurableWidget,
    AttributeFilterComponentSet,
    DateFilterComponentSet,
    InsightWidgetComponentSet,
    RichTextWidgetComponentSet,
    VisualizationSwitcherWidgetComponentSet,
    DashboardLayoutWidgetComponentSet,
    CustomWidgetComponentSet,
    InsightComponentSetProvider,
} from "./presentation/componentDefinition/types.js";
export { renderModeAware } from "./presentation/componentDefinition/renderModeAware.js";
export { Dashboard } from "./presentation/dashboard/Dashboard.js";
export { defaultDashboardThemeModifier } from "./presentation/dashboard/defaultDashboardThemeModifier.js";
export type {
    CustomSidebarComponent,
    ISidebarProps,
} from "./presentation/dashboard/DashboardSidebar/types.js";
export { SidebarConfigurationPanel } from "./presentation/dashboard/DashboardSidebar/SidebarConfigurationPanel.js";
export { DefaultDashboardMainContent } from "./presentation/dashboard/DefaultDashboardContent/DefaultDashboardMainContent.js";
export {
    type IDashboardCustomComponentProps,
    type IDashboardCustomizationProps,
    type IDashboardWidgetsOverlayProps,
    type IDashboardThemingProps,
    type IDashboardEventing,
    DashboardPartId,
    type IKeyboardNavigationConfigItem,
    type KeyboardNavigationConfig,
    type IDashboardBaseProps,
    type IDashboardExtensionProps,
    type IDashboardProps,
} from "./presentation/dashboard/types.js";
// only export the types for this, not the actual code
export type {
    OptionalProvider,
    WidgetComponentProvider,
    OptionalWidgetComponentProvider,
    InsightComponentProvider,
    OptionalInsightComponentProvider,
    InsightBodyComponentProvider,
    OptionalInsightBodyComponentProvider,
    InsightMenuButtonComponentProvider,
    OptionalInsightMenuButtonComponentProvider,
    InsightMenuComponentProvider,
    OptionalInsightMenuComponentProvider,
    RichTextMenuComponentProvider,
    OptionalRichTextMenuComponentProvider,
    InsightMenuTitleComponentProvider,
    OptionalInsightMenuTitleComponentProvider,
    InsightMenuItemsProvider,
    RichTextMenuItemsProvider,
    RichTextComponentProvider,
    OptionalRestrictedPlaceholderComponentProvider,
    RestrictedPlaceholderComponentProvider,
    CustomRestrictedPlaceholderComponent,
    OptionalRestrictedFiltersPlaceholderComponentProvider,
    RestrictedFiltersPlaceholderComponentProvider,
    CustomRestrictedFiltersPlaceholderComponent,
    OptionalRichTextComponentProvider,
    ShowAsTableButtonComponentProvider,
    OptionalShowAsTableButtonComponentProvider,
    RichTextMenuTitleComponentProvider,
    OptionalRichTextMenuTitleComponentProvider,
    VisualizationSwitcherComponentProvider,
    DashboardLayoutComponentProvider,
    VisualizationSwitcherToolbarComponentProvider,
    OptionalVisualizationSwitcherToolbarComponentProvider,
    OptionalVisualizationSwitcherComponentProvider,
    OptionalDashboardLayoutComponentProvider,
    DateFilterComponentProvider,
    OptionalDateFilterComponentProvider,
    DateFilterOfAnyTypeComponentProvider,
    OptionalDateFilterOfAnyTypeComponentProvider,
    AttributeFilterComponentProvider,
    OptionalAttributeFilterComponentProvider,
    MeasureValueFilterComponentProvider,
    OptionalMeasureValueFilterComponentProvider,
    TopBarComponentProvider,
    OptionalTopBarComponentProvider,
    FilterBarComponentProvider,
    OptionalTitleComponentProvider,
    TitleComponentProvider,
    OptionalFilterBarComponentProvider,
    OptionalLayoutComponentProvider,
    LayoutComponentProvider,
    OptionalLoadingComponentProvider,
    LoadingComponentProvider,
    DashboardContentComponentProvider,
    OptionalDashboardContentComponentProvider,
    IDashboardContentBaseProps,
    CustomDashboardContentComponent,
    OptionalFilterGroupComponentProvider,
    FilterGroupComponentProvider,
    DrillDialogExportDropdownComponentProvider,
    OptionalDrillDialogExportDropdownComponentProvider,
} from "./presentation/dashboardContexts/types.js";
export { DefaultDashboardFilterGroup } from "./presentation/filterBar/filterBar/DefaultDashboardFilterGroup.js";
export type {
    IFilterBarFilterGroupItem,
    FilterBarItem,
    FilterBarFilterPlaceholder,
    FilterBarAttributeFilterIndexed,
    FilterBarDateFilterIndexed,
    FilterBarMeasureValueFilterIndexed,
} from "./presentation/filterBar/filterBar/useFiltersWithAddedPlaceholder.js";
export { DefaultDashboardMeasureValueFilter } from "./presentation/filterBar/measureValueFilter/DefaultDashboardMeasureValueFilter.js";
export type {
    IDashboardMeasureValueFilterProps,
    CustomDashboardMeasureValueFilterComponent,
} from "./presentation/filterBar/measureValueFilter/types.js";
export {
    type DraggableContentItemType,
    type DraggableInternalItemType,
    isDraggableInternalItemType,
    type DraggableItemType,
    type AttributeFilterDraggableItem,
    isAttributeFilterDraggableItem,
    type DateFilterDraggableItem,
    isDateFilterDraggableItem,
    type ParameterDraggableItem,
    isParameterDraggableItem,
    type MeasureValueFilterDraggableItem,
    isMeasureValueFilterDraggableItem,
    type BaseDraggableLayoutItemSize,
    type BaseDraggableLayoutItem,
    isBaseDraggableLayoutItem,
    type BaseDraggableMovingItem,
    isBaseDraggableMovingItem,
    type InsightDraggableItem,
    isInsightDraggableItem,
    type KpiDraggableItem,
    isKpiDraggableItem,
    type RichTextDraggableItem,
    isRichTextDraggableItem,
    type RichTextDraggableListItem,
    isRichTextDraggableListItem,
    type VisualizationSwitcherDraggableItem,
    isVisualizationSwitcherDraggableItem,
    type VisualizationSwitcherDraggableListItem,
    isVisualizationSwitcherDraggableListItem,
    type DashboardLayoutDraggableItem,
    isDashboardLayoutDraggableItem,
    type DashboardLayoutDraggableListItem,
    isDashboardLayoutDraggableListItem,
    type CustomWidgetDraggableItem,
    type AttributeFilterPlaceholderDraggableItem,
    isAttributeFilterPlaceholderDraggableItem,
    type KpiPlaceholderDraggableItem,
    isKpiPlaceholderDraggableItem,
    type InsightPlaceholderDraggableItem,
    isInsightPlaceholderDraggableItem,
    type InsightDraggableListItem,
    isInsightDraggableListItem,
    type CustomDraggableItem,
    type DraggableContentItem,
    type DraggableLayoutItem,
    type DraggableInternalItem,
    type DraggableItem,
    type DraggableItemTypeMapping,
    type DraggableItemComponentTypeMapping,
    type IHeightResizerDragItem,
    type IWidthResizerDragItem,
    type DraggableItemInternalTypeMapping,
    type CustomDashboardInsightListItemComponentProps,
    type CustomDashboardInsightListItemComponent,
    type IWrapCreatePanelItemWithDragProps,
    type IWrapCreatePanelItemWithDragInnerProps,
    type IWrapCreatePanelItemWithDragComponent,
    type IWrapInsightListItemWithDragProps,
    type IWrapInsightListItemWithDragComponent,
} from "./presentation/dragAndDrop/types.js";
export { useWidgetDragEndHandler } from "./presentation/dragAndDrop/draggableWidget/useWidgetDragEndHandler.js";
export {
    DraggableCreatePanelItem,
    type IDraggableCreatePanelItemProps,
} from "./presentation/dragAndDrop/DraggableCreatePanelItem.js";
export { type IUseDrillProps, useDrill } from "./presentation/drill/hooks/useDrill.js";
export { type IUseDrillDownProps, useDrillDown } from "./presentation/drill/hooks/useDrillDown.js";
export {
    type IUseDrillToInsightProps,
    useDrillToInsight,
} from "./presentation/drill/hooks/useDrillToInsight.js";
export {
    type IUseDrillToDashboardProps,
    useDrillToDashboard,
} from "./presentation/drill/hooks/useDrillToDashboard.js";
export {
    type IUseDrillToAttributeUrlProps,
    useDrillToAttributeUrl,
} from "./presentation/drill/hooks/useDrillToAttributeUrl.js";
export {
    type IUseDrillToCustomUrlProps,
    useDrillToCustomUrl,
} from "./presentation/drill/hooks/useDrillToCustomUrl.js";
export {
    type IUseDrillToLegacyDashboardProps,
    useDrillToLegacyDashboard,
} from "./presentation/drill/hooks/useDrillToLegacyDashboard.js";
export {
    type IWithDrillSelectProps,
    WithDrillSelect,
} from "./presentation/drill/DrillSelect/WithDrillSelect.js";
export type {
    OnWidgetDrill,
    OnDashboardDrill,
    IDrillStep,
    OnDrillDown,
    OnDrillToAttributeUrl,
    OnDrillToCustomUrl,
    OnDrillToDashboard,
    OnDrillToInsight,
    OnDashboardDrillError,
    OnDashboardDrillSuccess,
    OnDrillDownSuccess,
    OnDrillToAttributeUrlSuccess,
    OnDrillToCustomUrlSuccess,
    OnDrillToDashboardSuccess,
    OnDrillToInsightSuccess,
    OnDrillToLegacyDashboard,
    OnDrillToLegacyDashboardSuccess,
    OnKeyDriverAnalysis,
    OnKeyDriverAnalysisError,
    OnKeyDriverAnalysisSuccess,
    IKeyDriveInfo,
    IDrillToUrl,
} from "./presentation/drill/types.js";
export { getDrillDownTitle } from "./presentation/drill/utils/drillDownUtils.js";
export {
    getKdaKeyDriverCombinations,
    getKeyDriverCombinationItemTitle,
} from "./presentation/drill/utils/kdaUtils.js";
export { DefaultDashboardAttributeFilter } from "./presentation/filterBar/attributeFilter/DefaultDashboardAttributeFilter.js";
export { HiddenDashboardAttributeFilter } from "./presentation/filterBar/attributeFilter/HiddenDashboardAttributeFilter.js";
export { CreatableAttributeFilter } from "./presentation/filterBar/attributeFilter/CreatableAttributeFilter.js";
export { DefaultDashboardAttributeFilterComponentSetFactory } from "./presentation/filterBar/attributeFilter/DefaultDashboardAttributeFilterComponentSetFactory.js";
export {
    type IAddAttributeFilterButtonProps,
    AddAttributeFilterButton,
} from "./presentation/filterBar/attributeFilter/addAttributeFilter/AddAttributeFilterButton.js";
export {
    type IAddAttributeFilterPlaceholderProps,
    AddAttributeFilterPlaceholder,
} from "./presentation/filterBar/attributeFilter/addAttributeFilter/AddAttributeFilterPlaceholder.js";
export {
    AttributesDropdown,
    type IAttributesDropdownProps,
} from "./presentation/filterBar/attributeFilter/addAttributeFilter/AttributesDropdown.js";
export {
    type IAddableParameter,
    type IParameterDropdownListItem,
} from "./presentation/filterBar/attributeFilter/addAttributeFilter/useParameterDropdownItems.js";
export type {
    IDashboardAttributeFilterProps,
    CustomDashboardAttributeFilterComponent,
    CustomDashboardFilterGroupComponent,
    IDashboardAttributeFilterAccessibilityConfig,
    IDashboardAttributeFilterPlaceholderProps,
    IDashboardFilterGroupProps,
    ValuesLimitingItem,
} from "./presentation/filterBar/attributeFilter/types.js";
export type { DashboardFilterSelectionType } from "./presentation/filterBar/filterSelectionTypes.js";
export {
    type UseParentFiltersResult,
    useParentFilters,
} from "./presentation/filterBar/attributeFilter/useParentFilters.js";
export { DefaultDashboardDateFilter } from "./presentation/filterBar/dateFilter/DefaultDashboardDateFilter.js";
export { HiddenDashboardDateFilter } from "./presentation/filterBar/dateFilter/HiddenDashboardDateFilter.js";
export { DefaultDashboardDateFilterComponentSetFactory } from "./presentation/filterBar/dateFilter/DefaultDashboardDateFilterComponentSetFactory.js";
export type {
    IDashboardDateFilterConfig,
    IDashboardDateFilterProps,
    CustomDashboardDateFilterComponent,
    IDashboardDateFilterOfAnyTypeProps,
    CustomDashboardDateFilterOfAnyTypeComponent,
    IDefaultDashboardDateFilterProps,
} from "./presentation/filterBar/dateFilter/types.js";
export { DefaultFilterBar, useFilterBarProps } from "./presentation/filterBar/filterBar/DefaultFilterBar.js";
export { FilterBar } from "./presentation/filterBar/filterBar/FilterBar.js";
export { HiddenFilterBar } from "./presentation/filterBar/filterBar/HiddenFilterBar.js";
export { RenderModeAwareFilterBar } from "./presentation/filterBar/filterBar/RenderModeAwareFilterBar.js";
export type { IFilterBarProps, CustomFilterBarComponent } from "./presentation/filterBar/filterBar/types.js";
export { DefaultFlexibleDashboardLayout } from "./presentation/flexibleLayout/DefaultFlexibleDashboardLayout.js";
export { DefaultDashboardLayout } from "./presentation/flexibleLayout/DefaultDashboardLayout.js";
export type { CustomEmptyLayoutDropZoneBodyComponent } from "./presentation/flexibleLayout/types.js";
export { DefaultScheduledEmailDialog } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/DefaultScheduledEmailDialog.js";
export { ScheduledEmailManagementDialog as DefaultScheduledEmailManagementDialog } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailManagementDialog/DefaultScheduledEmailManagementDialog.js";
export { ScheduledEmailDialog } from "./presentation/automations/scheduledEmail/ScheduledEmailDialog.js";
export { ScheduledEmailManagementDialog } from "./presentation/automations/scheduledEmail/ScheduledEmailManagementDialog.js";
export type {
    IScheduledEmailDialogProps,
    IScheduledEmailManagementDialogProps,
    CustomScheduledEmailDialogComponent,
    CustomScheduledEmailDialogContextDecoratorComponent,
    CustomScheduledEmailManagementDialogComponent,
    CustomScheduledEmailManagementDialogContextDecoratorComponent,
    IScheduledEmailDialogHeaderProps,
    ScheduledEmailDialogHeaderDefaultProps,
    IScheduledEmailDialogFiltersProps,
    IScheduleTimezoneSelection,
    IScheduledEmailDialogTimezoneProps,
    ScheduledEmailDialogTimezoneDefaultProps,
    IScheduledEmailDialogDestinationProps,
    IScheduledEmailDialogRecipientsProps,
    IScheduledEmailDialogSlots,
    IDefaultScheduledEmailDialogProps,
    IScheduledEmailDialogShellProps,
    IScheduledEmailDialogRecurrenceProps,
    IScheduledEmailDialogSubjectProps,
    IScheduledEmailDialogMessageProps,
    IScheduledEmailDialogWidgetAttachmentsProps,
    IScheduledEmailDialogDashboardAttachmentsProps,
    IScheduledEmailDialogAttachmentsProps,
    IScheduledEmailDialogAttachment,
    IScheduledEmailDialogAttachmentChange,
    IScheduledEmailDialogAttachmentSettings,
    IScheduledEmailDialogAttachmentTemplateIds,
    ScheduledEmailDialogAttachmentFormat,
    IScheduledEmailDialogEvaluationModeProps,
} from "./presentation/automations/scheduledEmail/types.js";
export { DefaultAlertingDialog } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialog.js";
export { DefaultAlertingManagementDialogNew } from "./presentation/automations/connectors/DefaultAlertingManagementDialogConnected.js";
export { AlertingDialog } from "./presentation/automations/alerting/AlertingDialog.js";
export { AlertingManagementDialog } from "./presentation/automations/alerting/AlertingManagementDialog.js";
export {
    AlertMetricComparatorType,
    type CustomAlertingManagementDialogComponent,
    type CustomAlertingManagementDialogContextDecoratorComponent,
    type CustomAlertingDialogComponent,
    type CustomAlertingDialogContextDecoratorComponent,
    type IAlertingManagementDialogProps,
    type IAlertingDialogProps,
    type IAlertingDialogHeaderProps,
    type AlertingDialogHeaderDefaultProps,
    type IAlertingDialogFiltersProps,
    type IAlertingDialogSlots,
    type IDefaultAlertingDialogProps,
    type IAlertingDialogShellProps,
    type IAlertingDialogFormFieldGroupProps,
    type AlertAttribute,
    type AlertMetric,
    type AlertMetricComparator,
    type AlertAiOperator,
    type IAlertingDialogAttributeProps,
    type IAlertingDialogComparisonOperatorProps,
    type IAlertingDialogComparisonPeriodProps,
    type IAlertingDialogGranularityProps,
    type IAlertingDialogMeasureProps,
    type IAlertingDialogSensitivityProps,
    type IAlertingDialogThresholdProps,
    type IAlertingDialogTriggerIntervalProps,
    type IAlertingDialogTriggerModeProps,
} from "./presentation/automations/alerting/types.js";
export type { AttributeValue } from "./presentation/automations/alerting/hooks/useAttributeValuesFromExecResults.js";
export type { IMeasureFormatMap } from "./presentation/automations/alerting/utils/getters.js";
export type {
    IAlertActionsContextValue,
    IAlertDataContextValue,
    IAlertDialogValidity,
    IAlertDraftContextValue,
    IAlertFiltersContextValue,
    IAlertSelectedValues,
    IAlertSubmitState,
    IUseAlertSubmitCallbacks,
} from "./presentation/automations/alerting/state/types.js";
export { useAlertDraft } from "./presentation/automations/alerting/state/AlertDraftContext.js";
export { useAlertActions } from "./presentation/automations/alerting/state/AlertActionsContext.js";
export { useAlertData } from "./presentation/automations/alerting/state/AlertDataContext.js";
export { useAlertFilters } from "./presentation/automations/alerting/state/AlertFiltersContext.js";
export { useAlertSelectedValues } from "./presentation/automations/alerting/state/useAlertSelectedValues.js";
export { useAlertDialogValidity } from "./presentation/automations/alerting/state/useAlertDialogValidity.js";
export { useAlertSubmit } from "./presentation/automations/alerting/state/useAlertSubmit.js";
export {
    useAlertingDialogActionBarProps,
    useAlertingDialogDestinationProps,
    useAlertingDialogFiltersProps,
    useAlertingDialogHeaderProps,
    useAlertingDialogRecipientsProps,
    type IUseAlertingDialogActionBarPropsInput,
    type IUseAlertingDialogHeaderPropsInput,
} from "./presentation/automations/alerting/state/useAlertingDialogRegionProps.js";
export { DefaultAlertingDialogHeader } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogHeader.js";
export { DefaultAlertingDialogFilters } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogFilters.js";
export { DefaultAlertingDialogDestination } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogDestination.js";
export { DefaultAlertingDialogRecipients } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogRecipients.js";
export { DefaultAutomationDialogActionBar } from "./presentation/automations/shared/slots/DefaultAutomationDialogActionBar.js";
export { AlertingDialogHeader } from "./presentation/automations/alerting/blocks/AlertingDialogHeader.js";
export { AlertingDialogFilters } from "./presentation/automations/alerting/blocks/AlertingDialogFilters.js";
export { AlertingDialogDestination } from "./presentation/automations/alerting/blocks/AlertingDialogDestination.js";
export { AlertingDialogRecipients } from "./presentation/automations/alerting/blocks/AlertingDialogRecipients.js";
export {
    AlertingDialogActionBar,
    type IAlertingDialogActionBarBlockProps,
} from "./presentation/automations/alerting/blocks/AlertingDialogActionBar.js";
export {
    useAlertingDialogAttributeProps,
    useAlertingDialogComparisonOperatorProps,
    useAlertingDialogComparisonPeriodProps,
    useAlertingDialogGranularityProps,
    useAlertingDialogMeasureProps,
    useAlertingDialogSensitivityProps,
    useAlertingDialogThresholdProps,
    useAlertingDialogTriggerIntervalProps,
    useAlertingDialogTriggerModeProps,
} from "./presentation/automations/alerting/state/useAlertingDialogFieldProps.js";
export { DefaultAlertingDialogMeasure } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogMeasure.js";
export { DefaultAlertingDialogAttribute } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogAttribute.js";
export { DefaultAlertingDialogComparisonOperator } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogComparisonOperator.js";
export { DefaultAlertingDialogThreshold } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogThreshold.js";
export { DefaultAlertingDialogComparisonPeriod } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogComparisonPeriod.js";
export { DefaultAlertingDialogSensitivity } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogSensitivity.js";
export { DefaultAlertingDialogGranularity } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogGranularity.js";
export { DefaultAlertingDialogTriggerMode } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogTriggerMode.js";
export { DefaultAlertingDialogTriggerInterval } from "./presentation/automations/alerting/DefaultAlertingDialog/DefaultAlertingDialogTriggerInterval.js";
export { AlertingDialogMeasure } from "./presentation/automations/alerting/blocks/AlertingDialogMeasure.js";
export { AlertingDialogAttribute } from "./presentation/automations/alerting/blocks/AlertingDialogAttribute.js";
export { AlertingDialogComparisonOperator } from "./presentation/automations/alerting/blocks/AlertingDialogComparisonOperator.js";
export { AlertingDialogThreshold } from "./presentation/automations/alerting/blocks/AlertingDialogThreshold.js";
export { AlertingDialogComparisonPeriod } from "./presentation/automations/alerting/blocks/AlertingDialogComparisonPeriod.js";
export { AlertingDialogSensitivity } from "./presentation/automations/alerting/blocks/AlertingDialogSensitivity.js";
export { AlertingDialogGranularity } from "./presentation/automations/alerting/blocks/AlertingDialogGranularity.js";
export { AlertingDialogTriggerMode } from "./presentation/automations/alerting/blocks/AlertingDialogTriggerMode.js";
export { AlertingDialogTriggerInterval } from "./presentation/automations/alerting/blocks/AlertingDialogTriggerInterval.js";
export { AutomationDialogFormField } from "./presentation/automations/shared/slots/AutomationDialogFormField.js";
export { AlertingDialogFormFieldGroup } from "./presentation/automations/alerting/blocks/AlertingDialogFormFieldGroup.js";
export { AlertingDialogShell } from "./presentation/automations/alerting/blocks/AlertingDialogShell.js";
export type {
    IScheduledEmailSaveState,
    IScheduledExportActionsContextValue,
    IScheduledExportAttachments,
    IScheduledExportDataContextValue,
    IScheduledExportDialogValidity,
    IScheduledExportDraftContextValue,
    IScheduledExportFiltersContextValue,
    IUseSaveScheduledEmailCallbacks,
} from "./presentation/automations/scheduledEmail/state/types.js";
export { useScheduledExportDraft } from "./presentation/automations/scheduledEmail/state/ScheduledExportDraftContext.js";
export { useScheduledExportActions } from "./presentation/automations/scheduledEmail/state/ScheduledExportActionsContext.js";
export { useScheduledExportData } from "./presentation/automations/scheduledEmail/state/ScheduledExportDataContext.js";
export { useScheduledExportFilters } from "./presentation/automations/scheduledEmail/state/ScheduledExportFiltersContext.js";
export { useScheduledExportDialogValidity } from "./presentation/automations/scheduledEmail/state/useScheduledExportDialogValidity.js";
export { useScheduledExportAttachments } from "./presentation/automations/scheduledEmail/state/useScheduledExportAttachments.js";
export { useSaveScheduledEmailToBackend } from "./presentation/automations/scheduledEmail/state/useSaveScheduledEmailToBackend.js";
export {
    useScheduledEmailDialogActionBarProps,
    useScheduledEmailDialogDestinationProps,
    useScheduledEmailDialogFiltersProps,
    useScheduledEmailDialogHeaderProps,
    useScheduledEmailDialogRecipientsProps,
    useScheduledEmailDialogTimezoneProps,
    type IUseScheduledEmailDialogActionBarPropsInput,
    type IUseScheduledEmailDialogHeaderPropsInput,
    type IUseScheduledEmailDialogRecipientsPropsInput,
} from "./presentation/automations/scheduledEmail/state/useScheduledEmailDialogRegionProps.js";
export {
    useScheduledEmailDialogRecurrenceProps,
    useScheduledEmailDialogSubjectProps,
    useScheduledEmailDialogMessageProps,
    useScheduledEmailDialogWidgetAttachmentsProps,
    useScheduledEmailDialogDashboardAttachmentsProps,
    useScheduledEmailDialogAttachmentsProps,
    useScheduledEmailDialogEvaluationModeProps,
    type IUseScheduledEmailDialogRecurrencePropsInput,
    type IUseScheduledEmailDialogSubjectPropsInput,
} from "./presentation/automations/scheduledEmail/state/useScheduledEmailDialogFieldProps.js";
export { DefaultScheduledEmailDialogHeader } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogHeader.js";
export { DefaultScheduledEmailDialogFilters } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogFilters.js";
export { DefaultScheduledEmailDialogDestination } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogDestination.js";
export { DefaultScheduledEmailDialogRecipients } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogRecipients.js";
export { DefaultScheduledEmailDialogRecurrence } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogRecurrence.js";
export { DefaultScheduledEmailDialogSubject } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogSubject.js";
export { DefaultScheduledEmailDialogMessage } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogMessage.js";
export { DefaultScheduledEmailDialogWidgetAttachments } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogWidgetAttachments.js";
export { DefaultScheduledEmailDialogDashboardAttachments } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogDashboardAttachments.js";
export { DefaultScheduledEmailDialogAttachments } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogAttachments.js";
export { DefaultScheduledEmailDialogEvaluationMode } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogEvaluationMode.js";
export { DefaultScheduledEmailDialogTimezone } from "./presentation/automations/scheduledEmail/DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogTimezone.js";
export { ScheduledEmailDialogHeader } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogHeader.js";
export { ScheduledEmailDialogFilters } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogFilters.js";
export { ScheduledEmailDialogDestination } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogDestination.js";
export { ScheduledEmailDialogRecipients } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogRecipients.js";
export { ScheduledEmailDialogRecurrence } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogRecurrence.js";
export { ScheduledEmailDialogSubject } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogSubject.js";
export { ScheduledEmailDialogMessage } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogMessage.js";
export { ScheduledEmailDialogWidgetAttachments } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogWidgetAttachments.js";
export { ScheduledEmailDialogDashboardAttachments } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogDashboardAttachments.js";
export { ScheduledEmailDialogAttachments } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogAttachments.js";
export { ScheduledEmailDialogEvaluationMode } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogEvaluationMode.js";
export { ScheduledEmailDialogTimezone } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogTimezone.js";
export {
    ScheduledEmailDialogActionBar,
    type IScheduledEmailDialogActionBarBlockProps,
} from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogActionBar.js";
export { ScheduledEmailDialogShell } from "./presentation/automations/scheduledEmail/blocks/ScheduledEmailDialogShell.js";
export {
    useScheduledEmailSubmitOnEnter,
    type IUseScheduledEmailSubmitOnEnterInput,
} from "./presentation/automations/scheduledEmail/state/useScheduledEmailSubmitOnEnter.js";
export type {
    IAutomationDialogActionBarProps,
    IAutomationDialogDestinationProps,
    IAutomationDialogFiltersProps,
    IAutomationDialogFormFieldProps,
    IAutomationDialogHeaderProps,
    IAutomationDialogRecipientsProps,
} from "./presentation/automations/shared/slots/types.js";
export type {
    AutomationDashboardUrlBuilder,
    IAutomationDialogCallbacks,
    IAutomationManagementDialogCallbacks,
} from "./presentation/automations/shared/types.js";
export type { ISlotProps } from "@gooddata/sdk-ui-kit";
export type {
    IAutomationParameter,
    IAvailableAutomationParameter,
} from "./presentation/automations/shared/automationFilters/automationParameters.js";
export {
    useWorkspaceUsersSearch,
    type IUseWorkspaceUsersSearchResult,
} from "./presentation/automations/shared/hooks/useWorkspaceUsersSearch.js";
export {
    AutomationsContextProvider,
    useAutomationsContext,
    type IAutomationsContextValue,
    type IAutomationsDateFilterConfig,
    type IAutomationsParameters,
} from "./presentation/automations/contexts/AutomationsContext.js";
export {
    AlertingDialogContextProvider,
    useAlertingDialogContext,
    type IAlertingDialogContextValue,
} from "./presentation/automations/contexts/AlertingDialogContext.js";
export {
    AlertingManagementDialogContextProvider,
    useAlertingManagementDialogContext,
    type IAlertingManagementDialogContextValue,
} from "./presentation/automations/contexts/AlertingManagementDialogContext.js";
export {
    ScheduledEmailDialogContextProvider,
    useScheduledEmailDialogContext,
    type IScheduledEmailDialogContextValue,
    type IScheduledEmailDialogAttachmentWidget,
    type IScheduledEmailDialogAttachmentOption,
    type IScheduledEmailDialogAttachmentOptionGroup,
    type ScheduledEmailDialogAttachmentDisabledReason,
} from "./presentation/automations/contexts/ScheduledEmailDialogContext.js";
export {
    ScheduledEmailManagementDialogContextProvider,
    useScheduledEmailManagementDialogContext,
    type IScheduledEmailManagementDialogContextValue,
} from "./presentation/automations/contexts/ScheduledEmailManagementDialogContext.js";
export {
    DefaultSaveAsDialog,
    useSaveAsDialogProps,
} from "./presentation/saveAs/DefaultSaveAsDialog/index.js";
export { SaveAsDialog } from "./presentation/saveAs/SaveAsDialog.js";
export type { CustomSaveAsDialogComponent, ISaveAsDialogProps } from "./presentation/saveAs/types.js";
export { ButtonBar } from "./presentation/topBar/buttonBar/ButtonBar.js";
export { DefaultButtonBar } from "./presentation/topBar/buttonBar/DefaultButtonBar.js";
export { HiddenButtonBar } from "./presentation/topBar/buttonBar/HiddenButtonBar.js";
export type { IButtonBarProps, CustomButtonBarComponent } from "./presentation/topBar/buttonBar/types.js";
export { CancelButton } from "./presentation/topBar/buttonBar/button/cancelButton/CancelButton.js";
export {
    DefaultCancelButton,
    useCancelButtonProps,
} from "./presentation/topBar/buttonBar/button/cancelButton/DefaultCancelButton.js";
export type {
    ICancelButtonProps,
    CustomCancelButtonComponent,
} from "./presentation/topBar/buttonBar/button/cancelButton/types.js";
export {
    DefaultEditButton,
    useEditButtonProps,
} from "./presentation/topBar/buttonBar/button/editButton/DefaultEditButton.js";
export { EditButton } from "./presentation/topBar/buttonBar/button/editButton/EditButton.js";
export type {
    IEditButtonProps,
    CustomEditModeButtonComponent,
} from "./presentation/topBar/buttonBar/button/editButton/types.js";
export {
    DefaultSaveAsNewButton,
    useSaveAsNewButtonProps,
} from "./presentation/topBar/buttonBar/button/saveAsButton/DefaultSaveAsNewButton.js";
export { SaveAsNewButton } from "./presentation/topBar/buttonBar/button/saveAsButton/SaveAsNewButton.js";
export type {
    ISaveAsNewButtonProps,
    CustomSaveAsNewButtonComponent,
} from "./presentation/topBar/buttonBar/button/saveAsButton/types.js";
export {
    DefaultSaveButton,
    useSaveButtonProps,
} from "./presentation/topBar/buttonBar/button/saveButton/DefaultSaveButton.js";
export { SaveButton } from "./presentation/topBar/buttonBar/button/saveButton/SaveButton.js";
export type {
    ISaveButtonProps,
    CustomSaveButtonComponent,
} from "./presentation/topBar/buttonBar/button/saveButton/types.js";
export {
    DefaultShareButton,
    useShareButtonProps,
} from "./presentation/topBar/buttonBar/button/shareButton/DefaultShareButton.js";
export { HiddenShareButton } from "./presentation/topBar/buttonBar/button/shareButton/HiddenShareButton.js";
export { ShareButton } from "./presentation/topBar/buttonBar/button/shareButton/ShareButton.js";
export type {
    IShareButtonProps,
    CustomShareButtonComponent,
} from "./presentation/topBar/buttonBar/button/shareButton/types.js";
export {
    DefaultSettingButton,
    useSettingButtonProps,
} from "./presentation/topBar/buttonBar/button/settingButton/DefaultSettingButton.js";
export { SettingButton } from "./presentation/topBar/buttonBar/button/settingButton/SettingButton.js";
export type {
    ISettingButtonProps,
    CustomSettingButtonComponent,
} from "./presentation/topBar/buttonBar/button/settingButton/types.js";
export { useReturnFocusTo } from "./_staging/accessibility/useReturnFocusTo.js";
export { DefaultMenuButton } from "./presentation/topBar/menuButton/DefaultMenuButton.js";
export { HiddenMenuButton } from "./presentation/topBar/menuButton/HiddenMenuButton.js";
export { MenuButton } from "./presentation/topBar/menuButton/MenuButton.js";
export { useDefaultMenuItems } from "./presentation/topBar/menuButton/useDefaultMenuItems.js";
export type {
    IMenuItemCommonProps,
    IMenuButtonItemButton,
    IMenuButtonItemMenu,
    IMenuButtonItemSeparator,
    IMenuButtonItemHeader,
    IMenuButtonItem,
    IMenuButtonProps,
    CustomMenuButtonComponent,
    IMenuButtonConfiguration,
} from "./presentation/topBar/menuButton/types.js";
export { DefaultTitle } from "./presentation/topBar/title/DefaultTitle.js";
export { EditableTitle } from "./presentation/topBar/title/EditableTitle.js";
export { HiddenTitle } from "./presentation/topBar/title/HiddenTitle.js";
export { Title } from "./presentation/topBar/title/Title.js";
export { RenderModeAwareTitle } from "./presentation/topBar/title/RenderModeAwareTitle.js";
export type { ITitleProps, CustomTitleComponent } from "./presentation/topBar/title/types.js";
export { DefaultTopBar, useTopBarProps } from "./presentation/topBar/topBar/DefaultTopBar.js";
export { HiddenTopBar } from "./presentation/topBar/topBar/HiddenTopBar.js";
export { TopBar } from "./presentation/topBar/topBar/TopBar.js";
export { RenderModeAwareTopBar } from "./presentation/topBar/topBar/RenderModeAwareTopBar.js";
export type { ITopBarProps, CustomTopBarComponent } from "./presentation/topBar/topBar/types.js";
export { LockedStatusIndicator } from "./presentation/topBar/shareIndicators/lockedStatus/LockedStatusIndicator.js";
export { DefaultLockedStatus } from "./presentation/topBar/shareIndicators/lockedStatus/DefaultLockedStatus.js";
export { ShareStatusIndicator } from "./presentation/topBar/shareIndicators/shareStatus/ShareStatusIndicator.js";
export { DefaultShareStatus } from "./presentation/topBar/shareIndicators/shareStatus/DefaultShareStatus.js";
export type { ILockedStatusProps } from "./presentation/topBar/shareIndicators/lockedStatus/types.js";
export type { IShareStatusProps } from "./presentation/topBar/shareIndicators/shareStatus/types.js";
export { TimezoneIndicator } from "./presentation/topBar/timezoneIndicator/TimezoneIndicator.js";
export { DefaultTimezoneIndicator } from "./presentation/topBar/timezoneIndicator/DefaultTimezoneIndicator.js";
export { resolveDashboardTimezoneInfo } from "./presentation/topBar/timezoneIndicator/resolveDashboardTimezoneInfo.js";
export type {
    IDashboardTimezoneInfo,
    ITimezoneIndicatorProps,
} from "./presentation/topBar/timezoneIndicator/types.js";
export { DefaultDashboardToolbar } from "./presentation/toolbar/DefaultDashboardToolbar/DefaultDashboardToolbar.js";
export {
    DefaultDashboardToolbarGroup,
    type IDefaultDashboardToolbarGroupProps,
} from "./presentation/toolbar/DefaultDashboardToolbar/DefaultDashboardToolbarGroup.js";
export {
    DefaultDashboardToolbarButton,
    type IDefaultDashboardToolbarButtonProps,
} from "./presentation/toolbar/DefaultDashboardToolbar/DefaultDashboardToolbarButton.js";
export { HiddenToolbar } from "./presentation/toolbar/HiddenToolbar.js";
export { Toolbar } from "./presentation/toolbar/Toolbar.js";
export type { IToolbarProps, CustomToolbarComponent } from "./presentation/toolbar/types.js";
export {
    type IUseInsightWidgetDataView,
    type UseInsightWidgetInsightDataViewCallbacks,
    useInsightWidgetDataView,
} from "./presentation/widget/common/useInsightWidgetDataView.js";
export {
    type IUseCustomWidgetExecutionDataViewConfig,
    type UseCustomWidgetExecutionDataViewCallbacks,
    useCustomWidgetExecutionDataView,
} from "./presentation/widget/common/useCustomWidgetExecutionDataView.js";
export {
    type IUseCustomWidgetInsightDataViewConfig,
    type UseCustomWidgetInsightDataViewCallbacks,
    useCustomWidgetInsightDataView,
} from "./presentation/widget/common/useCustomWidgetInsightDataView.js";
export { DefaultInsightBody } from "./presentation/widget/insight/DefaultInsightBody/DefaultInsightBody.js";
export { DashboardInsight } from "./presentation/widget/insight/DashboardInsight.js";
export { DefaultDashboardInsight } from "./presentation/widget/insight/DefaultDashboardInsight.js";
export { DefaultDashboardInsightComponentSetFactory } from "./presentation/widget/insight/DefaultDashboardInsightComponentSetFactory.js";
export type {
    IDashboardInsightProps,
    CustomDashboardInsightComponent,
    IInsightBodyProps,
    CustomInsightBodyComponent,
} from "./presentation/widget/insight/types.js";
export type { ILayerTableDefinition } from "@gooddata/sdk-ui-ext";
export { DefaultDashboardInsightMenu } from "./presentation/widget/insightMenu/DefaultDashboardInsightMenu/DefaultDashboardInsightMenu.js";
export { DefaultDashboardInsightMenuButton } from "./presentation/widget/insightMenu/DefaultDashboardInsightMenu/DefaultDashboardInsightMenuButton.js";
export { DefaultDashboardInsightMenuTitle } from "./presentation/widget/insightMenu/DefaultDashboardInsightMenu/DefaultDashboardInsightMenuTitle.js";
export type {
    AlertingDisabledReason,
    SchedulingDisabledReason,
    IUseInsightMenuConfig,
    DisabledReason,
} from "./presentation/widget/insightMenu/DefaultDashboardInsightMenu/types.js";
export { getDefaultInsightMenuItems } from "./presentation/widget/insightMenu/DefaultDashboardInsightMenu/getDefaultInsightMenuItems.js";
export {
    getDefaultInsightEditMenuItems,
    type InsightMenuItemDependencies,
} from "./presentation/widget/insightMenu/DefaultDashboardInsightMenu/getDefaultInsightEditMenuItems.js";
export { DashboardInsightMenuButton } from "./presentation/widget/insightMenu/DashboardInsightMenuButton.js";
export { DashboardInsightMenu } from "./presentation/widget/insightMenu/DashboardInsightMenu.js";
export { DashboardInsightMenuTitle } from "./presentation/widget/insightMenu/DashboardInsightMenuTitle.js";
export type {
    CustomDashboardInsightMenuButtonComponent,
    CustomDashboardInsightMenuComponent,
    CustomDashboardInsightMenuTitleComponent,
    IDashboardInsightMenuButtonProps,
    IDashboardInsightMenuProps,
    IDashboardInsightMenuTitleProps,
    IInsightMenuItem,
    IInsightMenuSubmenu,
    IInsightMenuGroup,
    IInsightMenuItemButton,
    IInsightMenuItemSeparator,
    IInsightMenuSubmenuComponentProps,
} from "./presentation/widget/insightMenu/types.js";
export type {
    CustomDashboardRichTextComponent,
    IDashboardRichTextProps,
} from "./presentation/widget/richText/types.js";
export { DefaultDashboardRichText } from "./presentation/widget/richText/DefaultDashboardRichText.js";
export { DefaultDashboardRichTextComponentSetFactory } from "./presentation/widget/richText/DefaultDashboardRichTextComponentSetFactory.js";
export { DefaultDashboardRichTextMenu } from "./presentation/widget/richTextMenu/DefaultDashboardRichTextMenu/DefaultDashboardRichTextMenu.js";
export { DefaultDashboardRichTextMenuTitle } from "./presentation/widget/richTextMenu/DefaultDashboardRichTextMenu/DefaultDashboardRichTextMenuTitle.js";
export {
    getDefaultRichTextEditMode,
    type RichTextMenuItemDependencies,
} from "./presentation/widget/richTextMenu/DefaultDashboardRichTextMenu/getDefaultRichTextEditMenuItems.js";
export type {
    CustomDashboardRichTextMenuComponent,
    CustomDashboardRichTextMenuTitleComponent,
    CustomDashboardRichTextMenuButtonComponent,
    IRichTextMenuItem,
    IDashboardRichTextMenuButtonProps,
    IDashboardRichTextMenuTitleProps,
    IDashboardRichTextMenuProps,
    IRichTextMenuItemButton,
    IIRichTextMenuItemSeparator,
    IRichTextMenuSubmenu,
    IRichTextMenuSubmenuComponentProps,
} from "./presentation/widget/richTextMenu/types.js";
export type {
    CustomDashboardVisualizationSwitcherComponent,
    IDashboardVisualizationSwitcherProps,
} from "./presentation/widget/visualizationSwitcher/types.js";
export { DefaultDashboardVisualizationSwitcher } from "./presentation/widget/visualizationSwitcher/DefaultDashboardVisualizationSwitcher.js";
export { DefaultDashboardVisualizationSwitcherComponentSetFactory } from "./presentation/widget/visualizationSwitcher/DefaultDashboardVisualizationSwitcherComponentSetFactory.js";
export type {
    CustomVisualizationSwitcherToolbarComponent,
    IVisualizationSwitcherToolbarProps,
} from "./presentation/widget/visualizationSwitcher/configuration/types.js";
export { DefaultVisualizationSwitcherToolbar } from "./presentation/widget/visualizationSwitcher/configuration/DefaultVisualizationSwitcherToolbar.js";
export type {
    CustomDashboardLayoutComponent as CustomDashboardNestedLayoutComponent,
    IDashboardLayoutProps as IDashboardNestedLayoutProps,
    INestedLayoutProps,
    IDashboardLayoutProps,
    CustomDashboardLayoutComponent,
} from "./presentation/widget/dashboardLayout/types.js";
export { DefaultDashboardLayout as DefaultDashboardNestedLayout } from "./presentation/widget/dashboardLayout/DefaultDashboardLayout.js";
export { DefaultDashboardLayoutComponentSetFactory } from "./presentation/widget/dashboardLayout/DefaultDashboardLayoutComponentSetFactory.js";
export { DashboardLayout } from "./presentation/widget/dashboardLayout/DashboardLayout.js";
export type {
    IDashboardWidgetProps,
    CustomDashboardWidgetComponent,
} from "./presentation/widget/widget/types.js";
export { DefaultDashboardWidget } from "./presentation/widget/widget/DefaultDashboardWidget.js";
export { DashboardWidget } from "./presentation/widget/widget/DashboardWidget.js";
export { DefaultShowAsTableButton } from "./presentation/widget/showAsTableButton/DefaultShowAsTableButton/DefaultShowAsTableButton.js";
export { ShowAsTableButton } from "./presentation/widget/showAsTableButton/ShowAsTableButton.js";
export type {
    CustomShowAsTableButtonComponent,
    IShowAsTableButtonProps,
} from "./presentation/widget/showAsTableButton/types.js";
export { DefaultShareDialog } from "./presentation/shareDialog/DefaultShareDialog.js";
export type {
    CustomShareDialogComponent,
    IShareDialogProps,
    ISharingApplyPayload,
} from "./presentation/shareDialog/types.js";
export { ShareDialog } from "./presentation/shareDialog/ShareDialog.js";
export { DefaultDashboardSettingsDialog } from "./presentation/dashboardSettingsDialog/DefaultDashboardSettingsDialog.js";
export { DensityDialog } from "./presentation/densityDialog/DensityDialog.js";
export type {
    CustomDashboardSettingsDialogComponent,
    IDashboardSettingsDialogProps,
    IDashboardSettingsApplyPayload,
} from "./presentation/dashboardSettingsDialog/types.js";
export { DashboardSettingsDialog } from "./presentation/dashboardSettingsDialog/DashboardSettingsDialog.js";
export type { IInsightListProps, InsightListRow } from "./presentation/insightList/types.js";
export { InsightList } from "./presentation/insightList/InsightList.js";
export type { ICancelEditDialogProps } from "./presentation/cancelEditDialog/types.js";
export {
    DefaultCancelEditDialog,
    useCancelEditDialog,
} from "./presentation/cancelEditDialog/DefaultCancelEditDialog.js";
export { CancelEditDialog } from "./presentation/cancelEditDialog/CancelEditDialog.js";
export type {
    ExportElementType,
    ExportMetaType,
    CommonExportDataAttributes,
    MetaExportDataAttributes,
    MetaExportData,
    HeaderExportData,
    DescriptionExportData,
    WidgetExportDimensionsAttributes,
    WidgetExportDataAttributes,
    SectionDescriptionExportDataAttributes,
    WidgetExportData,
    RichTextDataAttributes,
    RichTextExportData,
    SectionExportData,
} from "./presentation/export/types.js";
export {
    EXPORT_VIS_WARNING_MINIMAL_FONT_SIZE,
    EXPORT_VIS_MINIMAL_WIDTH,
    EXPORT_VIS_MINIMAL_HEIGHT,
} from "./presentation/export/const.js";
export {
    useDashboardExportData,
    useSectionExportData,
    useSectionDescriptionExportData,
    useWidgetExportData,
    useRichTextExportData,
    useVisualizationExportData,
    useMetaExportData,
    useMetaExportImageData,
    useMetaPaletteData,
} from "./presentation/export/useExportData.js";
export {
    type IDefaultDashboardExportVariablesProps,
    DefaultDashboardExportVariables,
} from "./presentation/export/DefaultDashboardExportVariables.js";
export {
    type IExportThemeProviderProps,
    ExportThemeProvider,
} from "./presentation/export/ExportThemeProvider.js";
export { useMinimalSizeValidation } from "./presentation/export/hooks/useMinimalSizeValidation.js";
export type { DashboardRelatedFilter } from "./presentation/export/hooks/useDashboardRelatedFilters.js";
export { resolveMessages, DEFAULT_MESSAGES } from "./presentation/localization/translations.js";

export {
    type CustomAutomationsContextDecoratorComponent,
    type IDashboardFilter,
    isDashboardFilter,
    type DashboardDrillDefinition,
    type IDashboardDrillEvent,
    type OnFiredDashboardDrillEvent,
    type IDrillDownContext,
    type IDrillDownDefinition,
    isDrillDownDefinition,
    type IDashboardDrillContext,
    type IDrillToUrlPlaceholder,
    type ISharingProperties,
    type IMenuButtonItemsVisibility,
    type RenderMode,
    type DashboardDensity,
    type DateFilterValidationResult,
    type ILegacyDashboardTab,
    type ILegacyDashboard,
    type ILayoutCoordinates,
    isLayoutCoordinates,
    type DropZoneType,
    type ILayoutItemPath,
    isLayoutItemPath,
    type ILayoutSectionPath,
    isLayoutSectionPath,
    type IGlobalDrillDownAttributeHierarchyDefinition,
    type IDrillToUrlAttributeDefinition,
    type IScheduleEmailContext,
    type IAlertDialogContext,
} from "./types.js";

export {
    filterContextItemsToDashboardFiltersByWidget,
    filterContextItemsToDashboardFiltersByDateDataSet,
    filterContextToDashboardFiltersByWidget,
    filterContextToDashboardFiltersByDateDataSet,
    filterContextItemsToDashboardFiltersByRichTextWidget,
    dashboardDateFilterToDateFilterByWidget,
    dashboardDateFilterToDateFilterByDateDataSet,
    dashboardAttributeFilterToAttributeFilter,
    dashboardAttributeFilterItemToAttributeFilter,
} from "@gooddata/sdk-model";

export {
    DashboardPluginV1,
    type IDashboardPluginContract_V1,
    type DashboardPluginDescriptor,
} from "./plugins/plugin.js";
export { newDashboardEngine, type IDashboardEngine } from "./plugins/engine.js";
export type {
    IDashboardEventHandling,
    IDashboardCustomizer,
    IDashboardInsightCustomizer,
    IDashboardLayoutCustomizer,
    IDashboardContentCustomizer,
    IDashboardWidgetCustomizer,
    FluidLayoutCustomizationFn,
    IFluidLayoutCustomizer,
    IFilterBarCustomizer,
    DashboardStateChangeCallback,
    FilterBarRenderingMode,
    IAttributeFiltersCustomizer,
    IFilterGroupsCustomizer,
    IMeasureValueFiltersCustomizer,
    IDateFiltersCustomizer,
    IFiltersCustomizer,
    ITitleCustomizer,
    ITopBarCustomizer,
    ILoadingCustomizer,
    IVisualizationSwitcherCustomizer,
    IRichTextCustomizer,
    ExportLayoutCustomizationFn,
    IExportLayoutCustomizer,
    SectionSlidesTransformer,
    ISectionSlidesTransformerFunction,
} from "./plugins/customizer.js";

export {
    type IKpiPlaceholderWidget,
    isKpiPlaceholderWidget,
    KPI_PLACEHOLDER_WIDGET_ID,
    newKpiPlaceholderWidget,
    type IInsightPlaceholderWidget,
    isInsightPlaceholderWidget,
    INSIGHT_PLACEHOLDER_WIDGET_ID,
    newInsightPlaceholderWidget,
    type IPlaceholderWidget,
    isPlaceholderWidget,
    isInitialPlaceholderWidget,
    isLoadingPlaceholderWidget,
    PLACEHOLDER_WIDGET_ID,
    newPlaceholderWidget,
    newInitialPlaceholderWidget,
    newLoadingPlaceholderWidget,
    isAnyPlaceholderWidget,
} from "./widgets/placeholders/types.js";
export {
    newInsightWidget,
    InsightWidgetBuilder,
    type InsightWidgetModifications,
} from "./tools/InsightWidgetBuilder.js";

export { KdaDialog } from "./kdaDialog/KdaDialog.js";
export type {
    IKdaDialogProps,
    IKdaDefinition,
    IKdaDataPoint,
    KdaPeriodType,
    DeepReadonly,
    DeepReadonlyObject,
} from "./kdaDialog/types.js";
export { formatKeyDriverAnalysisDateRange } from "./kdaDialog/utils.js";
export type {
    IDrillDialogExportDropdownProps,
    CustomDrillDialogExportDropdownComponent,
} from "./presentation/widget/insight/ViewModeDashboardInsight/InsightDrillDialog/drillDialogExportDropdownTypes.js";
export { DefaultDrillDialogExportDropdown } from "./presentation/widget/insight/ViewModeDashboardInsight/InsightDrillDialog/DefaultDrillDialogExportDropdown.js";
