// (C) 2026 GoodData Corporation

import { type ReactElement } from "react";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { DefaultScheduledEmailDialogAttachments } from "../DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogAttachments.js";
import { useScheduledEmailDialogAttachmentsProps } from "../state/useScheduledEmailDialogFieldProps.js";
import { type IScheduledEmailDialogAttachmentsProps } from "../types.js";

import { WhenScheduledEmailDialogLoaded } from "./WhenScheduledEmailDialogLoaded.js";

/**
 * The scheduled-export dialog's attachments field that lists one attachment per object (the dashboard
 * or a widget), connected to the dialog's state.
 *
 * Renders {@link DefaultScheduledEmailDialogAttachments} with the props of
 * {@link useScheduledEmailDialogAttachmentsProps}; every prop passed here replaces the hook's value for
 * that prop wholesale. Renders nothing while `useScheduledEmailDialogContext().isLoading` is true and
 * while `useAutomationsContext().features.enableScheduledExportMultipleAttachments` is off, when
 * {@link ScheduledEmailDialogDashboardAttachments} and {@link ScheduledEmailDialogWidgetAttachments}
 * render the attachments instead; the same visibility the default dialog gives the field.
 *
 * @beta
 */
export function ScheduledEmailDialogAttachments(
    props: Partial<IScheduledEmailDialogAttachmentsProps>,
): ReactElement {
    return (
        <WhenScheduledEmailDialogLoaded>
            <ConnectedScheduledEmailDialogAttachments {...props} />
        </WhenScheduledEmailDialogLoaded>
    );
}

function ConnectedScheduledEmailDialogAttachments(overrides: Partial<IScheduledEmailDialogAttachmentsProps>) {
    const defaultProps = useScheduledEmailDialogAttachmentsProps();
    const {
        features: { enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();
    if (!enableScheduledExportMultipleAttachments) {
        return null;
    }
    return <DefaultScheduledEmailDialogAttachments {...defaultProps} {...overrides} />;
}
