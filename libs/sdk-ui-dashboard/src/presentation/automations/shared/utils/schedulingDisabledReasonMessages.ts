// (C) 2024-2026 GoodData Corporation

import { type MessageDescriptor, defineMessages } from "react-intl";

import { type ScheduledEmailDialogAttachmentDisabledReason } from "../../contexts/ScheduledEmailDialogContext.js";

/**
 * The tooltip that explains why an export of a widget cannot be scheduled.
 *
 * @internal
 */
export const SCHEDULING_DISABLED_REASON_MESSAGES: Record<
    ScheduledEmailDialogAttachmentDisabledReason,
    MessageDescriptor
> = defineMessages({
    oldWidget: { id: "options.menu.unsupported.oldWidget" },
    incompatibleWidget: { id: "options.menu.unsupported.incompatibleWidget" },
    disabledOnInsight: { id: "options.menu.unsupported.schedulingForInsightNotEnabled" },
});
