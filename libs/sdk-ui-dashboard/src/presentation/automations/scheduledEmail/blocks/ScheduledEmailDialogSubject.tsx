// (C) 2026 GoodData Corporation

import { type ReactElement } from "react";

import { DefaultScheduledEmailDialogSubject } from "../DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogSubject.js";
import { useScheduledExportDestinationFields } from "../state/scheduledExportDestinationFields.js";
import { useScheduledEmailDialogSubjectProps } from "../state/useScheduledEmailDialogFieldProps.js";
import { type IScheduledEmailDialogSubjectProps } from "../types.js";

import { WhenScheduledEmailDialogLoaded } from "./WhenScheduledEmailDialogLoaded.js";

const noop = () => {};

/**
 * The scheduled-export dialog's subject field, connected to the dialog's state.
 *
 * Renders {@link DefaultScheduledEmailDialogSubject} with the props of
 * {@link useScheduledEmailDialogSubjectProps}; every prop passed here replaces the hook's value for
 * that prop wholesale. Pass `onKeyDownSubmit` to submit on Enter from the subject input — the
 * default dialog passes its save action; without it Enter does nothing here. Renders nothing while
 * `useScheduledEmailDialogContext().isLoading` is true and for a notification channel without an
 * e-mail subject (in-platform and Amazon S3), the same visibility the default dialog gives the field.
 *
 * @beta
 */
export function ScheduledEmailDialogSubject(props: Partial<IScheduledEmailDialogSubjectProps>): ReactElement {
    return (
        <WhenScheduledEmailDialogLoaded>
            <ConnectedScheduledEmailDialogSubject {...props} />
        </WhenScheduledEmailDialogLoaded>
    );
}

function ConnectedScheduledEmailDialogSubject({
    onKeyDownSubmit,
    ...overrides
}: Partial<IScheduledEmailDialogSubjectProps>) {
    const defaultProps = useScheduledEmailDialogSubjectProps({ onKeyDownSubmit: onKeyDownSubmit ?? noop });
    const fields = useScheduledExportDestinationFields();
    if (!fields.subject) {
        return null;
    }
    return <DefaultScheduledEmailDialogSubject {...defaultProps} {...overrides} />;
}
