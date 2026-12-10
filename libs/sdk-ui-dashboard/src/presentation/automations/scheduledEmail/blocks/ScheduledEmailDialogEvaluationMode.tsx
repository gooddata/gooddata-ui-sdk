// (C) 2026 GoodData Corporation

import { type ReactElement } from "react";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { DefaultScheduledEmailDialogEvaluationMode } from "../DefaultScheduledEmailDialog/components/DefaultScheduledEmailDialogEvaluationMode.js";
import { useScheduledExportDestinationFields } from "../state/scheduledExportDestinationFields.js";
import { useScheduledEmailDialogEvaluationModeProps } from "../state/useScheduledEmailDialogFieldProps.js";
import { type IScheduledEmailDialogEvaluationModeProps } from "../types.js";

import { WhenScheduledEmailDialogLoaded } from "./WhenScheduledEmailDialogLoaded.js";

/**
 * The scheduled-export dialog's evaluation-mode checkbox, connected to the dialog's state.
 *
 * Renders {@link DefaultScheduledEmailDialogEvaluationMode} with the props of
 * {@link useScheduledEmailDialogEvaluationModeProps}; every prop passed here replaces the hook's
 * value for that prop wholesale. Renders nothing while
 * `useScheduledEmailDialogContext().isLoading` is true, while
 * `useAutomationsContext().features.enableAutomationEvaluationMode` is off and for a notification
 * channel without recipients (Amazon S3), the same visibility the default dialog gives the field.
 *
 * @beta
 */
export function ScheduledEmailDialogEvaluationMode(
    props: Partial<IScheduledEmailDialogEvaluationModeProps>,
): ReactElement {
    return (
        <WhenScheduledEmailDialogLoaded>
            <ConnectedScheduledEmailDialogEvaluationMode {...props} />
        </WhenScheduledEmailDialogLoaded>
    );
}

function ConnectedScheduledEmailDialogEvaluationMode(
    overrides: Partial<IScheduledEmailDialogEvaluationModeProps>,
) {
    const defaultProps = useScheduledEmailDialogEvaluationModeProps();
    const {
        features: { enableAutomationEvaluationMode },
    } = useAutomationsContext();
    const fields = useScheduledExportDestinationFields();
    if (!enableAutomationEvaluationMode || !fields.evaluationMode) {
        return null;
    }
    return <DefaultScheduledEmailDialogEvaluationMode {...defaultProps} {...overrides} />;
}
