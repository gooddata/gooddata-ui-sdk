// (C) 2024-2026 GoodData Corporation

import { type IInsight, type IInsightWidget } from "@gooddata/sdk-model";
import { isInsightAlertingConfigurationEnabled, isInsightSupportedForAlerts } from "@gooddata/sdk-ui-ext";

import { useDashboardSelector } from "../../../../model/react/DashboardStoreProvider.js";
import { selectIsReadOnly } from "../../../../model/store/config/configSelectors.js";
import { selectAlertNotificationChannelsCount } from "../../../../model/store/notificationChannels/notificationChannelsSelectors.js";
import { selectCanManageWorkspace } from "../../../../model/store/permissions/permissionsSelectors.js";
import { isCustomWidget } from "../../../../model/types/layoutTypes.js";
import { getScheduleExportDisabledReason } from "../../insightMenu/DefaultDashboardInsightMenu/schedulingDisabledReason.js";
import {
    type AlertingDisabledReason,
    type SchedulingDisabledReason,
} from "../../insightMenu/DefaultDashboardInsightMenu/types.js";

type UseAlertingAndSchedulingConfig = {
    insight?: IInsight;
    widget: IInsightWidget;
};

export const useAlertingAndScheduling = ({
    widget,
    insight,
}: UseAlertingAndSchedulingConfig): {
    isAlertingVisible: boolean;
    alertingDisabled: boolean;
    alertingDisabledReason?: AlertingDisabledReason;
    scheduleExportDisabled: boolean;
    scheduleExportManagementDisabled: boolean;
    scheduleExportDisabledReason?: SchedulingDisabledReason;
} => {
    const isReadOnly = useDashboardSelector(selectIsReadOnly);
    const isWorkspaceManager = useDashboardSelector(selectCanManageWorkspace);

    const numberOfAvailableDestinations = useDashboardSelector(selectAlertNotificationChannelsCount);
    /**
     * We want to hide automations when there are no destinations unless the user is admin.
     */
    const showDueToNumberOfAvailableDestinations = numberOfAvailableDestinations > 0 || isWorkspaceManager;
    const isStandardWidget = !isCustomWidget(widget);
    const hasNoDestinations = numberOfAvailableDestinations === 0;

    //NOTE: Check if widget has localIdentifier, if not that is probably widget from old dashboard
    // and we should not allow to schedule export/alert because we need localIdentifier to identify the widget
    const widgetHasNoLocalIdentifier = !widget.localIdentifier;

    const isInsightTypeSupportedForAlerting = isInsightSupportedForAlerts(insight);
    const isInsightEnabledForAlerting = isInsightAlertingConfigurationEnabled(insight);
    const isAlertingVisible =
        isStandardWidget &&
        isInsightTypeSupportedForAlerting &&
        !isReadOnly &&
        showDueToNumberOfAvailableDestinations;
    const alertingDisabled = hasNoDestinations || !isInsightEnabledForAlerting || widgetHasNoLocalIdentifier;
    let alertingDisabledReason: AlertingDisabledReason | undefined = undefined;
    if (widgetHasNoLocalIdentifier) {
        alertingDisabledReason = "oldWidget";
    } else if (hasNoDestinations) {
        alertingDisabledReason = "noDestinations";
    } else if (!isInsightEnabledForAlerting) {
        alertingDisabledReason = "disabledOnInsight";
    }

    const scheduleExportDisabledReason = getScheduleExportDisabledReason(widget, insight);
    const scheduleExportDisabled = scheduleExportDisabledReason !== undefined;
    const scheduleExportManagementDisabled = !isStandardWidget;

    return {
        isAlertingVisible,
        alertingDisabled,
        alertingDisabledReason,
        scheduleExportDisabled,
        scheduleExportManagementDisabled,
        scheduleExportDisabledReason,
    };
};
