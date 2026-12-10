// (C) 2024-2026 GoodData Corporation

import { type IInsight } from "@gooddata/sdk-model";
import {
    isInsightScheduledExportsConfigurationEnabled,
    isInsightSupportedForScheduledExports,
} from "@gooddata/sdk-ui-ext";

import { type ExtendedDashboardWidget, isCustomWidget } from "../../../../model/types/layoutTypes.js";

import { type SchedulingDisabledReason } from "./types.js";

/**
 * Why an export of the widget cannot be scheduled; undefined when it can.
 *
 * @internal
 */
export function getScheduleExportDisabledReason(
    widget: ExtendedDashboardWidget,
    insight: IInsight | undefined,
): SchedulingDisabledReason | undefined {
    // a widget without a localIdentifier comes from an old dashboard; automations identify widgets by it
    if (!widget.localIdentifier) {
        return "oldWidget";
    }
    if (isCustomWidget(widget)) {
        return "incompatibleWidget";
    }
    if (
        !isInsightScheduledExportsConfigurationEnabled(insight) ||
        !isInsightSupportedForScheduledExports(insight)
    ) {
        return "disabledOnInsight";
    }
    return undefined;
}
