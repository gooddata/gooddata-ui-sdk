// (C) 2026 GoodData Corporation

import { type IInsight, type IWidget } from "@gooddata/sdk-model";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useScheduledEmailDialogContext } from "../../contexts/ScheduledEmailDialogContext.js";

/**
 * The widget that scopes the filters, the time zone and the parameters of the schedule: the widget the
 * dialog is opened for. With multiple attachments there is none: these follow the dashboard and apply to
 * every attachment, and the widget the dialog is opened for only becomes the first attachment of a new
 * schedule.
 *
 * @internal
 */
export function useScheduledEmailScopeWidget(): { widget?: IWidget; insight?: IInsight } {
    const {
        features: { enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();
    const { widget, insight } = useScheduledEmailDialogContext();
    return enableScheduledExportMultipleAttachments ? {} : { widget, insight };
}
