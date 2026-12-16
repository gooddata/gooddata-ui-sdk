// (C) 2026 GoodData Corporation

import { type ReactNode, useState } from "react";

import { isInsightWidget } from "@gooddata/sdk-model";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";
import { useAutomationFiltersSelect } from "../../shared/automationFilters/useAutomationFiltersSelect.js";
import { useShallowStable } from "../../shared/hooks/useShallowStable.js";
import { useScheduleTimezone } from "../hooks/useScheduleTimezone.js";

import { getAttachmentWidgetExportFilters } from "./attachmentWidgetFilters.js";
import { ScheduledExportActionsContextProvider } from "./ScheduledExportActionsContext.js";
import { ScheduledExportDataContextProvider } from "./ScheduledExportDataContext.js";
import { ScheduledExportDraftContextProvider } from "./ScheduledExportDraftContext.js";
import { ScheduledExportFiltersContextProvider } from "./ScheduledExportFiltersContext.js";
import {
    ScheduledExportFilterWritesContextProvider,
    useScheduledExportFilterWrites,
} from "./ScheduledExportFilterWritesContext.js";
import {
    type IScheduledExportActionsContextValue,
    type IScheduledExportDataContextValue,
    type IScheduledExportDraftContextValue,
} from "./types.js";
import { useScheduledEmailDialogAttachmentsInput } from "./useScheduledEmailDialogAttachmentsInput.js";
import { useScheduledEmailDraftFilterWrites } from "./useScheduledEmailDraftFilterWrites.js";
import { useScheduledEmailEffectiveFilters } from "./useScheduledEmailEffectiveFilters.js";
import { useScheduledEmailExportSettings } from "./useScheduledEmailExportSettings.js";
import { useScheduledEmailFiltersModel } from "./useScheduledEmailFiltersModel.js";
import { useScheduledEmailFormState } from "./useScheduledEmailFormState.js";
import { useScheduledEmailScopeWidget } from "./useScheduledEmailScopeWidget.js";

/**
 * Publishes the scheduled-export create/edit dialog's state as the four scheduled-export state
 * contexts from the first render where the dialog's data has loaded.
 *
 * Mounts above the resolved `ScheduledEmailDialogComponent`, so the default dialog, a shell of
 * blocks and a wholesale replacement all read the same state with no extra wiring. Mounts the
 * state model on the first render where `useScheduledEmailDialogContext().isLoading` is false and
 * keeps it mounted for the rest of the dialog's life: the model seeds its draft from the dialog's
 * loaded data in `useState` initializers that never re-run, so mounting earlier would freeze that
 * seed against not-yet-loaded data — that is the ordinary path here, not an edge case: a widget
 * export's filters load after the dialog opens — and unmounting on a later `isLoading` flip (an
 * automations refresh) would discard the in-flight draft.
 *
 * Runs `useIntl`-calling hooks, so an `IntlProvider` must sit above it. Inside a `Dashboard` the
 * ambient wrapper in `DashboardInner` supplies one with the same locale; a mount site without one
 * throws in react-intl.
 *
 * @internal
 */
export function ScheduledEmailDialogStateProvider({ children }: { children: ReactNode }) {
    const { isLoading } = useScheduledEmailDialogContext();

    // Latches on the first non-loading render: the draft seed must not run against unloaded
    // data, and once seeded it must survive isLoading flipping back (an automations refresh).
    const [hasLoaded, setHasLoaded] = useState(!isLoading);
    if (!isLoading && !hasLoaded) {
        setHasLoaded(true);
    }

    return hasLoaded ? (
        <LoadedScheduledEmailDialogState>{children}</LoadedScheduledEmailDialogState>
    ) : (
        <>{children}</>
    );
}

function LoadedScheduledEmailDialogState({ children }: { children: ReactNode }) {
    const {
        externalRecipient,
        features: { enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();
    const {
        scheduledExportToEdit,
        widget: dialogWidget,
        insight: dialogInsight,
        notificationChannels,
        attachmentWidgets,
        hiddenFilters,
        commonDateFilterId,
    } = useScheduledEmailDialogContext();
    // with multiple attachments undefined: the filters, time zone and parameters follow the dashboard
    const { widget, insight } = useScheduledEmailScopeWidget();
    const initialWidget =
        enableScheduledExportMultipleAttachments &&
        !scheduledExportToEdit &&
        isInsightWidget(dialogWidget) &&
        dialogInsight
            ? { widget: dialogWidget, insight: dialogInsight }
            : undefined;

    const {
        editedAutomationFilters,
        setEditedAutomationFilters,
        availableFilters,
        availableFiltersAsVisibleFilters,
        filtersForNewAutomation,
        filtersIgnoredByWidget,
        storeFilters,
        setStoreFilters,
        filtersByTab,
        editedAutomationFiltersByTab,
        setEditedAutomationFiltersByTab,
        availableFiltersAsVisibleFiltersByTab,
    } = useAutomationFiltersSelect({
        automationToEdit: scheduledExportToEdit,
        widget,
        // a schedule started from a widget saves its filters, as a widget schedule always did
        storeFiltersByDefault: !!initialWidget,
        showsWidgetExportFiltersByTab: enableScheduledExportMultipleAttachments,
    });

    const attachmentsInput = useScheduledEmailDialogAttachmentsInput(storeFilters);

    const {
        effectiveWidgetFilters,
        effectiveWidgetFiltersWithInsight,
        effectiveVisibleWidgetFilters,
        effectiveDashboardFilters,
        effectiveDashboardFiltersByTab,
        effectiveVisibleDashboardFilters,
        effectiveVisibleDashboardFiltersByTab,
        parametersByTabForNewAutomation,
    } = useScheduledEmailEffectiveFilters({
        widget,
        insight,
        editedAutomationFilters,
        editedAutomationFiltersByTab,
        availableFiltersAsVisibleFilters,
        availableFiltersAsVisibleFiltersByTab,
        filtersDataByTab: filtersByTab,
        storeFilters,
    });

    // read only by the draft's initial value
    const initialAttachmentWidget = initialWidget
        ? {
              ...initialWidget,
              filters: getAttachmentWidgetExportFilters(
                  initialWidget.widget,
                  initialWidget.insight,
                  attachmentWidgets?.find(
                      (attachmentWidget) =>
                          attachmentWidget.widget.identifier === initialWidget.widget.identifier,
                  )?.tabId,
                  {
                      filters: editedAutomationFilters,
                      filtersByTab: editedAutomationFiltersByTab,
                      tabs: filtersByTab,
                      hiddenFilters,
                      commonDateFilterId,
                      storeFilters,
                  },
              ),
          }
        : undefined;

    const formState = useScheduledEmailFormState({
        scheduledExportToEdit,
        widget,
        insight,
        notificationChannels,
        externalRecipientOverride: externalRecipient,
        effectiveWidgetFilters,
        effectiveWidgetFiltersWithInsight,
        effectiveVisibleWidgetFilters,
        effectiveDashboardFilters,
        effectiveDashboardFiltersByTab,
        effectiveVisibleDashboardFilters,
        effectiveVisibleDashboardFiltersByTab,
        parametersByTabForNewAutomation,
        defaultPdfPageSize: attachmentsInput.defaultPdfPageSize,
        initialAttachmentWidget,
    });

    const {
        hasDialogWrittenExportFilters,
        setEditedAutomationWritingFilters,
        setEditedAutomationAddingExports,
    } = useScheduledExportFilterWrites(formState.setEditedAutomation);

    const scheduleTimezoneState = useScheduleTimezone({
        scheduledExportToEdit,
        widget,
        setEditedAutomation: formState.setEditedAutomation,
        widgetExportsFollowDashboard: enableScheduledExportMultipleAttachments,
    });

    const exportSettings = useScheduledEmailExportSettings({
        editedAutomation: formState.editedAutomation,
        setEditedAutomation: setEditedAutomationAddingExports,
        insight,
        widget,
        storeFilters,
        editedAutomationFilters,
        editedAutomationFiltersByTab,
        filtersIgnoredByDialogWidget: filtersIgnoredByWidget,
        filtersByTab,
        effectiveDashboardFilters,
        effectiveDashboardFiltersByTab,
        effectiveVisibleDashboardFiltersByTab,
        effectiveWidgetFilters,
        effectiveWidgetFiltersWithInsight,
        attachmentsInput,
        scheduleTimezone: scheduleTimezoneState.scheduleTimezone,
        widgetExportsFollowDashboard: enableScheduledExportMultipleAttachments,
    });

    const { applyFiltersToDraft, applyFiltersByTabToDraft } = useScheduledEmailDraftFilterWrites({
        setEditedAutomation: setEditedAutomationWritingFilters,
        scheduledExportToEdit,
        widget,
        insight,
        storeFilters,
        availableFiltersAsVisibleFilters,
        availableFiltersAsVisibleFiltersByTab,
        filtersByTab,
    });

    const filtersModel = useScheduledEmailFiltersModel({
        scheduledExportToEdit,
        widget,
        insight,
        editedAutomationFilters,
        setEditedAutomationFilters,
        editedAutomationFiltersByTab,
        setEditedAutomationFiltersByTab,
        availableFilters,
        filtersByTab,
        storeFilters,
        setStoreFilters,
        filtersForNewAutomation,
        setParametersWire: exportSettings.setParametersWire,
        applyFiltersToDraft,
        applyFiltersByTabToDraft,
        exportWidgets: enableScheduledExportMultipleAttachments ? attachmentWidgets : undefined,
    });

    const draft = useShallowStable<IScheduledExportDraftContextValue>({
        editedAutomation: formState.editedAutomation,
        originalAutomation: formState.originalAutomation,
        startDate: formState.startDate,
        isCronValid: formState.isCronValid,
        isTitleValid: formState.isTitleValid,
        isSubjectValid: formState.isSubjectValid,
        isOnMessageValid: formState.isOnMessageValid,
        isTimezoneFeatureEnabled: scheduleTimezoneState.isTimezoneFeatureEnabled,
        canSelectScheduleTimezone: scheduleTimezoneState.canSelectScheduleTimezone,
        scheduleTimezoneSelection: scheduleTimezoneState.scheduleTimezoneSelection,
        defaultResolvedTimezone: scheduleTimezoneState.defaultResolvedTimezone,
        scheduleTimezoneIsStale: scheduleTimezoneState.scheduleTimezoneIsStale,
    });

    const actions = useShallowStable<IScheduledExportActionsContextValue>({
        setEditedAutomation: setEditedAutomationWritingFilters,
        onTitleChange: formState.onTitleChange,
        onRecurrenceChange: formState.onRecurrenceChange,
        onEvaluationModeChange: formState.onEvaluationModeChange,
        onDestinationChange: formState.onDestinationChange,
        onRecipientsChange: formState.onRecipientsChange,
        onSubjectChange: formState.onSubjectChange,
        onMessageChange: formState.onMessageChange,
        onDashboardAttachmentsChange: exportSettings.onDashboardAttachmentsChange,
        onWidgetAttachmentsChange: exportSettings.onWidgetAttachmentsChange,
        onXlsxSettingsChange: exportSettings.onXlsxSettingsChange,
        onPdfSettingsChange: exportSettings.onPdfSettingsChange,
        onCsvSettingsChange: exportSettings.onCsvSettingsChange,
        onCsvRawSettingsChange: exportSettings.onCsvRawSettingsChange,
        onSlidesTemplateIdChange: exportSettings.onSlidesTemplateIdChange,
        onAttachmentChange: exportSettings.onAttachmentChange,
        onAttachmentRemove: exportSettings.onAttachmentRemove,
        onAttachmentsSelect: exportSettings.onAttachmentsSelect,
        onScheduleTimezoneChange: scheduleTimezoneState.onScheduleTimezoneChange,
        applyCurrentScheduleTimezone: scheduleTimezoneState.applyCurrentScheduleTimezone,
    });

    const data = useShallowStable<IScheduledExportDataContextValue>({
        defaultUser: formState.defaultUser,
        defaultRecipient: formState.defaultRecipient,
    });

    return (
        <ScheduledExportDraftContextProvider value={draft}>
            <ScheduledExportActionsContextProvider value={actions}>
                <ScheduledExportDataContextProvider value={data}>
                    <ScheduledExportFiltersContextProvider value={filtersModel}>
                        <ScheduledExportFilterWritesContextProvider value={hasDialogWrittenExportFilters}>
                            {children}
                        </ScheduledExportFilterWritesContextProvider>
                    </ScheduledExportFiltersContextProvider>
                </ScheduledExportDataContextProvider>
            </ScheduledExportActionsContextProvider>
        </ScheduledExportDraftContextProvider>
    );
}
