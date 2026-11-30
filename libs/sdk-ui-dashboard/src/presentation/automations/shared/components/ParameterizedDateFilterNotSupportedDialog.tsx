// (C) 2026 GoodData Corporation

import { defineMessages, useIntl } from "react-intl";

import {
    ConfirmDialogBase,
    Overlay,
    OverlayController,
    OverlayControllerProvider,
    useId,
} from "@gooddata/sdk-ui-kit";

import { DASHBOARD_DIALOG_OVERS_Z_INDEX } from "../../../constants/zIndex.js";

const overlayController = OverlayController.getInstance(DASHBOARD_DIALOG_OVERS_Z_INDEX);

const messages = {
    alert: defineMessages({
        title: { id: "dialogs.automation.parameterizedDateFilter.alert.title" },
        description: { id: "dialogs.automation.parameterizedDateFilter.alert.description" },
    }),
    scheduledExport: defineMessages({
        title: { id: "dialogs.automation.parameterizedDateFilter.scheduledExport.title" },
        description: { id: "dialogs.automation.parameterizedDateFilter.scheduledExport.description" },
    }),
};

const commonMessages = defineMessages({
    close: { id: "close" },
});

interface IParameterizedDateFilterNotSupportedDialogProps {
    automationType: "alert" | "scheduledExport";
    onCancel?: () => void;
}

/**
 * Shown in place of the automation dialog while automations do not support a date filter set to a period.
 *
 * @internal
 */
export function ParameterizedDateFilterNotSupportedDialog({
    automationType,
    onCancel,
}: IParameterizedDateFilterNotSupportedDialogProps) {
    const intl = useIntl();
    const titleElementId = useId();
    const descriptionElementId = useId();
    const { title, description } = messages[automationType];

    return (
        <Overlay className="gd-notifications-channels-dialog-overlay" isModal positionType="fixed">
            <OverlayControllerProvider overlayController={overlayController}>
                <ConfirmDialogBase
                    className="gd-notifications-channels-dialog s-parameterized-date-filter-not-supported-dialog"
                    headline={intl.formatMessage(title)}
                    cancelButtonText={intl.formatMessage(commonMessages.close)}
                    onCancel={onCancel}
                    accessibilityConfig={{ titleElementId, descriptionElementId }}
                >
                    <div
                        id={descriptionElementId}
                        className="gd-notifications-channel-dialog-content-wrapper"
                    >
                        {intl.formatMessage(description)}
                    </div>
                </ConfirmDialogBase>
            </OverlayControllerProvider>
        </Overlay>
    );
}
