// (C) 2026 GoodData Corporation

import { type ReactElement } from "react";

import { DefaultScheduledEmailDialogMessage } from "../DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogMessage.js";
import { useScheduledExportDestinationFields } from "../state/scheduledExportDestinationFields.js";
import { useScheduledEmailDialogMessageProps } from "../state/useScheduledEmailDialogFieldProps.js";
import { type IScheduledEmailDialogMessageProps } from "../types.js";

import { WhenScheduledEmailDialogLoaded } from "./WhenScheduledEmailDialogLoaded.js";

/**
 * The scheduled-export dialog's message field, connected to the dialog's state.
 *
 * Renders {@link DefaultScheduledEmailDialogMessage} with the props of
 * {@link useScheduledEmailDialogMessageProps}; every prop passed here replaces the hook's value for
 * that prop wholesale. Renders nothing while `useScheduledEmailDialogContext().isLoading` is true
 * and for a notification channel without an e-mail message (in-platform and Amazon S3), the same
 * visibility the default dialog gives the field.
 *
 * @beta
 */
export function ScheduledEmailDialogMessage(props: Partial<IScheduledEmailDialogMessageProps>): ReactElement {
    return (
        <WhenScheduledEmailDialogLoaded>
            <ConnectedScheduledEmailDialogMessage {...props} />
        </WhenScheduledEmailDialogLoaded>
    );
}

function ConnectedScheduledEmailDialogMessage(overrides: Partial<IScheduledEmailDialogMessageProps>) {
    const defaultProps = useScheduledEmailDialogMessageProps();
    const fields = useScheduledExportDestinationFields();
    if (!fields.message) {
        return null;
    }
    return <DefaultScheduledEmailDialogMessage {...defaultProps} {...overrides} />;
}
