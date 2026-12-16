// (C) 2026 GoodData Corporation

import { useCallback, useMemo } from "react";

import { useIntl } from "react-intl";

import {
    type FilterContextItem,
    type IAutomationMetadataObject,
    type IInsight,
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
    type IWidget,
    insightVisualizationType,
    isInsightWidget,
    objRefToString,
} from "@gooddata/sdk-model";

import {
    createScheduledEmail as createScheduledEmailCmd,
    saveScheduledEmail as saveScheduledEmailCmd,
} from "../../../../model/commands/scheduledEmail.js";
import type { IDashboardScheduledEmailCreated } from "../../../../model/events/scheduledEmail.js";
import { useDashboardSelector } from "../../../../model/react/DashboardStoreProvider.js";
import { useExportTemplates } from "../../../../model/react/useExportTemplates.js";
import {
    selectDateFormat,
    selectEnableScheduledExportMultipleAttachments,
} from "../../../../model/store/config/configSelectors.js";
import { selectIsCrossFiltering } from "../../../../model/store/drill/drillSelectors.js";
import {
    selectAutomationCommonDateFilterId,
    selectDashboardHiddenFilters,
} from "../../../../model/store/filtering/dashboardFilterSelectors.js";
import { selectInsightsMap } from "../../../../model/store/insights/insightsSelectors.js";
import { selectDashboardId, selectDashboardTitle } from "../../../../model/store/meta/metaSelectors.js";
import { selectEffectiveAttributeFiltersModeMap } from "../../../../model/store/tabs/attributeFilterConfigs/attributeFilterConfigsSelectors.js";
import { selectEffectiveDateFilterMode } from "../../../../model/store/tabs/dateFilterConfig/dateFilterConfigSelectors.js";
import { selectEffectiveDateFiltersModeMap } from "../../../../model/store/tabs/dateFilterConfigs/dateFilterConfigsSelectors.js";
import {
    type IWidgetTabContext,
    selectAllTabsInsightWidgetContexts,
    selectAllTabsWidgetContexts,
} from "../../../../model/store/tabs/layout/layoutSelectors.js";
import { selectExportEffectiveParameters } from "../../../../model/store/tabs/parameters/parametersSelectors.js";
import { selectActiveTabLocalIdentifier, selectTabs } from "../../../../model/store/tabs/tabsSelectors.js";
import { selectRestrictedInsightsMap } from "../../../../model/store/unavailableObjects/unavailableObjectsSelectors.js";
import { type ExtendedDashboardWidget, isCustomWidget } from "../../../../model/types/layoutTypes.js";
import { getWidgetTitle } from "../../../../model/utils/dashboardItemUtils.js";
import { getScheduleExportDisabledReason } from "../../../widget/insightMenu/DefaultDashboardInsightMenu/schedulingDisabledReason.js";
import type {
    IScheduledEmailDialogAttachmentOption,
    IScheduledEmailDialogAttachmentOptionGroup,
    IScheduledEmailDialogAttachmentWidget,
    IScheduledEmailDialogContextValue,
} from "../../contexts/ScheduledEmailDialogContext.js";
import { getWidgetAttachmentId } from "../../scheduledEmail/state/attachments.js";
import { getRawExportWidgetIdsToPrepare } from "../../scheduledEmail/state/exportDefinitions.js";

import { useCommandAsPromise, useDeleteAutomation } from "./useCommandAsPromise.js";

export interface IUseBuildScheduledEmailDialogContextOpts {
    widget?: IWidget;
    insight?: IInsight;
    scheduledExportToEdit?: IAutomationMetadataObject;
    notificationChannels: INotificationChannelIdentifier[] | INotificationChannelMetadataObject[];
    isLoading: boolean;
    dashboardFilters?: FilterContextItem[];
}

export function useBuildScheduledEmailDialogContext(
    opts: IUseBuildScheduledEmailDialogContextOpts,
): IScheduledEmailDialogContextValue {
    const { widget, insight, scheduledExportToEdit, notificationChannels, isLoading, dashboardFilters } =
        opts;

    const hiddenFilters = useDashboardSelector(selectDashboardHiddenFilters);
    const dashboardId = useDashboardSelector(selectDashboardId);
    const dashboardTitle = useDashboardSelector(selectDashboardTitle);
    const commonDateFilterId = useDashboardSelector(selectAutomationCommonDateFilterId);
    const isMultipleAttachmentsEnabled = useDashboardSelector(selectEnableScheduledExportMultipleAttachments);
    // with multiple attachments, the parameters follow the dashboard, not the widget the dialog is opened for
    const scopeWidget = isMultipleAttachmentsEnabled ? undefined : widget;
    const exportParametersByTab = useDashboardSelector(
        selectExportEffectiveParameters(scopeWidget ? [objRefToString(scopeWidget.ref)] : undefined),
    );
    const exportTemplates = useExportTemplates();

    const dateFormat = useDashboardSelector(selectDateFormat);
    const isCrossFiltering = useDashboardSelector(selectIsCrossFiltering);
    const commonDateFilterMode = useDashboardSelector(selectEffectiveDateFilterMode);
    const dateFiltersModeMap = useDashboardSelector(selectEffectiveDateFiltersModeMap);
    const attributeFiltersModeMap = useDashboardSelector(selectEffectiveAttributeFiltersModeMap);
    const insightWidgetContexts = useDashboardSelector(selectAllTabsInsightWidgetContexts);
    const insightsMap = useDashboardSelector(selectInsightsMap);
    const activeTabLocalIdentifier = useDashboardSelector(selectActiveTabLocalIdentifier);
    const widgetContexts = useDashboardSelector(selectAllTabsWidgetContexts);
    const tabs = useDashboardSelector(selectTabs);
    const restrictedInsights = useDashboardSelector(selectRestrictedInsightsMap);
    const intl = useIntl();
    const restrictedTitle = intl.formatMessage({ id: "dialogs.schedule.email.attachments.restrictedWidget" });

    const attachmentWidgets = useMemo(
        (): IScheduledEmailDialogAttachmentWidget[] =>
            insightWidgetContexts.map(({ tab, widget }) => ({
                widget: restrictedInsights.has(widget.insight)
                    ? { ...widget, title: restrictedTitle }
                    : widget,
                insight: insightsMap.get(widget.insight),
                tabId: tab.localIdentifier,
                isOnActiveTab: tab.localIdentifier === activeTabLocalIdentifier,
            })),
        [insightWidgetContexts, insightsMap, activeTabLocalIdentifier, restrictedInsights, restrictedTitle],
    );

    const attachmentWidgetOptionGroups = useMemo(():
        | IScheduledEmailDialogAttachmentOptionGroup[]
        | undefined => {
        if (!isMultipleAttachmentsEnabled) {
            return undefined;
        }
        if (!tabs || tabs.length <= 1) {
            return [
                {
                    type: "widgets",
                    options: widgetContexts.flatMap((context) =>
                        toAttachmentOption(context, insightsMap, restrictedInsights, restrictedTitle),
                    ),
                },
            ];
        }
        return tabs.map((tab) => ({
            type: "widgets",
            tabId: tab.localIdentifier,
            tabTitle: tab.title || undefined,
            options: widgetContexts
                .filter((context) => context.tab.localIdentifier === tab.localIdentifier)
                .flatMap((context) =>
                    toAttachmentOption(context, insightsMap, restrictedInsights, restrictedTitle),
                ),
        }));
    }, [
        isMultipleAttachmentsEnabled,
        widgetContexts,
        insightsMap,
        tabs,
        restrictedInsights,
        restrictedTitle,
    ]);

    const widgetTitle = useMemo(() => {
        if (widget) {
            return isInsightWidget(widget) && restrictedInsights.has(widget.insight)
                ? restrictedTitle
                : getWidgetTitle(widget);
        }
        return undefined;
    }, [widget, restrictedInsights, restrictedTitle]);

    const createScheduledEmail = useCommandAsPromise({
        commandCreator: createScheduledEmailCmd,
        successEvent: "GDC.DASH/EVT.SCHEDULED_EMAIL.CREATED",
        resolveWith: (event: IDashboardScheduledEmailCreated) => event.payload.scheduledEmail,
    });

    const saveScheduledEmailCommand = useCommandAsPromise({
        commandCreator: saveScheduledEmailCmd,
        successEvent: "GDC.DASH/EVT.SCHEDULED_EMAIL.SAVED",
        resolveWith: (_event, input: IAutomationMetadataObject) => input,
    });

    const widgetId = scopeWidget?.identifier;
    const saveScheduledEmail = useCallback(
        (scheduledEmail: IAutomationMetadataObject) =>
            saveScheduledEmailCommand(
                scheduledEmail,
                undefined,
                getRawExportWidgetIdsToPrepare(
                    scheduledEmail,
                    scheduledExportToEdit,
                    widgetId,
                    // with multiple attachments, a filter or parameter change reaches the raw exports of every widget
                    isMultipleAttachmentsEnabled,
                ),
            ),
        [saveScheduledEmailCommand, widgetId, scheduledExportToEdit, isMultipleAttachmentsEnabled],
    );

    const deleteScheduledEmail = useDeleteAutomation();

    return useMemo(
        () => ({
            widget,
            insight,
            widgetTitle,
            dashboardId,
            dashboardTitle,
            dashboardFilters,
            hiddenFilters,
            commonDateFilterId,
            exportParametersByTab,
            exportTemplates,
            dateFormat,
            isCrossFiltering,
            commonDateFilterMode,
            dateFiltersModeMap,
            attributeFiltersModeMap,
            createScheduledEmail,
            saveScheduledEmail,
            deleteScheduledEmail,
            scheduledExportToEdit,
            notificationChannels,
            attachmentWidgets,
            attachmentWidgetOptionGroups,
            isLoading,
        }),
        [
            widget,
            insight,
            widgetTitle,
            dashboardId,
            dashboardTitle,
            dashboardFilters,
            hiddenFilters,
            commonDateFilterId,
            exportParametersByTab,
            exportTemplates,
            dateFormat,
            isCrossFiltering,
            commonDateFilterMode,
            dateFiltersModeMap,
            attributeFiltersModeMap,
            createScheduledEmail,
            saveScheduledEmail,
            deleteScheduledEmail,
            scheduledExportToEdit,
            notificationChannels,
            attachmentWidgets,
            attachmentWidgetOptionGroups,
            isLoading,
        ],
    );
}

function toAttachmentOption(
    { widget }: IWidgetTabContext,
    insightsMap: ReturnType<typeof selectInsightsMap>,
    restrictedInsights: ReturnType<typeof selectRestrictedInsightsMap>,
    restrictedTitle: string,
): IScheduledEmailDialogAttachmentOption[] {
    if (isInsightWidget(widget)) {
        const insight = insightsMap.get(widget.insight);
        return [
            {
                id: getWidgetAttachmentId(widget.identifier),
                type: "widget",
                title: restrictedInsights.has(widget.insight) ? restrictedTitle : getWidgetTitle(widget),
                visualizationType: insight ? insightVisualizationType(insight) : undefined,
                disabledReason: getScheduleExportDisabledReason(widget, insight),
            },
        ];
    }
    const customWidgetTitle = getCustomWidgetTitle(widget);
    return customWidgetTitle
        ? [
              {
                  id: getWidgetAttachmentId(widget.identifier),
                  type: "widget",
                  title: customWidgetTitle,
                  disabledReason: "incompatibleWidget",
              },
          ]
        : [];
}

// custom widgets have no title of their own; one is listed only when its extras carry one
function getCustomWidgetTitle(widget: ExtendedDashboardWidget): string | undefined {
    if (!isCustomWidget(widget)) {
        return undefined;
    }
    const title = "title" in widget ? widget.title : undefined;
    return typeof title === "string" && title ? title : undefined;
}
