// (C) 2022-2026 GoodData Corporation

import { useCallback, useMemo } from "react";

import cx from "classnames";
import { defineMessage, useIntl } from "react-intl";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import { type IDashboardUrlBuilder, buildDashboardUrl, useBackend, useWorkspace } from "@gooddata/sdk-ui";
import { Automations, type AutomationsAvailableFilters } from "@gooddata/sdk-ui-ext";
import {
    Button,
    ContentDivider,
    Dialog,
    Hyperlink,
    type IButtonAccessibilityConfig,
    OverlayController,
    OverlayControllerProvider,
    Typography,
    UiTooltip,
    useId,
} from "@gooddata/sdk-ui-kit";

import { messages } from "../../../../locales.js";
import {
    AUTOMATIONS_COLUMN_CONFIG,
    AUTOMATIONS_MAX_HEIGHT,
    SCHEDULED_EXPORTS_COLUMN_CONFIG,
} from "../../../constants/automations.js";
import { DASHBOARD_DIALOG_OVERS_Z_INDEX } from "../../../constants/zIndex.js";
import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useScheduledEmailManagementDialogContext } from "../../contexts/ScheduledEmailManagementDialogContext.js";
import { useManagementDialogReturnFocus } from "../../shared/hooks/useManagementDialogReturnFocus.js";
import { type AutomationDashboardUrlBuilder } from "../../shared/types.js";
import { SCHEDULED_EMAIL_DIALOG_ID } from "../DefaultScheduledEmailDialog/constants.js";
import { useScheduleEmailDialogAccessibility } from "../hooks/useScheduleEmailDialogAccessibility.js";
import { isMobileView } from "../utils/responsive.js";

const overlayController = OverlayController.getInstance(DASHBOARD_DIALOG_OVERS_Z_INDEX);

interface IDefaultScheduledEmailManagementDialogContentProps {
    onAdd?: () => void;
    onClose?: () => void;
    onEdit: (scheduledEmail: IAutomationMetadataObject) => void;
    dashboardUrlBuilder?: AutomationDashboardUrlBuilder;
}

export function DefaultScheduledEmailManagementDialogContent({
    onAdd,
    onClose,
    onEdit,
    dashboardUrlBuilder: customDashboardUrlBuilder,
}: IDefaultScheduledEmailManagementDialogContentProps) {
    const intl = useIntl();
    const isMobile = isMobileView();
    const workspace = useWorkspace();
    const backend = useBackend();

    const {
        timezone,
        locale,
        isWhiteLabeled,
        isExecutionTimestampMode,
        externalRecipient: externalRecipientOverride,
        features: { canCreateAutomation, enableScheduledExportMultipleAttachments },
    } = useAutomationsContext();
    const {
        dashboardId,
        dashboardTitle,
        enableAccessibilityMode,
        isScheduleEmailDialogOpen: isEditDialogOpen,
        automationsInvalidationId,
        isEmbedded,
        maxAutomations,
        unlimitedAutomations,
        automations,
        isLoading: isLoadingScheduleData,
    } = useScheduledEmailManagementDialogContext();

    const enableBulkActions = !enableAccessibilityMode;
    const { returnFocusTo } = useScheduleEmailDialogAccessibility();

    const maxAutomationsReached = automations.length >= maxAutomations && !unlimitedAutomations;

    const isAddButtonDisabled = useMemo(
        () => isLoadingScheduleData || maxAutomationsReached || isExecutionTimestampMode,
        [isLoadingScheduleData, maxAutomationsReached, isExecutionTimestampMode],
    );

    const availableFilters = externalRecipientOverride
        ? (["dashboard", "status"] as AutomationsAvailableFilters)
        : undefined;

    const helpTextId = isMobile
        ? defineMessage({ id: "dialogs.schedule.email.footer.title.short" }).id
        : defineMessage({ id: "dialogs.schedule.email.footer.title" }).id;

    const dashboardUrlBuilder: IDashboardUrlBuilder = useCallback(
        ({ workspaceId, dashboardId, tabId, automationId, notificationChannel }) =>
            customDashboardUrlBuilder && workspaceId && dashboardId
                ? customDashboardUrlBuilder({ workspaceId, dashboardId, tabId })
                : buildDashboardUrl({
                      workspaceId,
                      dashboardId,
                      tabId,
                      automationId,
                      isEmbedded,
                      notificationChannel,
                      queryParams: externalRecipientOverride
                          ? { recipient: externalRecipientOverride }
                          : undefined,
                  }),
        [customDashboardUrlBuilder, isEmbedded, externalRecipientOverride],
    );

    const { listContainerRef, createButtonId, rememberCreateOpener, rememberEditOpener, initialFocus } =
        useManagementDialogReturnFocus(isEditDialogOpen);

    // Do not forward the click event: `onAdd` accepts an optional target widget, and the event
    // object would be mistaken for it.
    const handleAdd = useCallback(() => {
        rememberCreateOpener();
        onAdd?.();
    }, [onAdd, rememberCreateOpener]);

    const handleEdit = useCallback(
        (scheduledEmail: IAutomationMetadataObject) => {
            rememberEditOpener();
            onEdit(scheduledEmail);
        },
        [onEdit, rememberEditOpener],
    );

    const titleElementId = useId();

    return (
        <Dialog
            displayCloseButton
            autofocusOnOpen
            onCancel={onClose}
            className={cx(
                "gd-notifications-channels-management-dialog s-scheduled-email-management-dialog",
                "gd-dialog--wide gd-notifications-channels-management-dialog--wide",
                "gd-dialog--no-padding",
            )}
            // While the create/edit dialog is open on top of this one, this dialog must not stay
            // the active modal: otherwise the create/edit dialog cannot take focus from it.
            accessibilityConfig={{ titleElementId, isModal: !isEditDialogOpen }}
            returnFocusAfterClose
            returnFocusTo={returnFocusTo}
            refocusKey={isEditDialogOpen}
            initialFocus={initialFocus}
        >
            <OverlayControllerProvider overlayController={overlayController}>
                <div className="gd-notifications-channels-management-dialog-title">
                    <Typography tagName="h3" className="gd-dialog-header" id={titleElementId}>
                        {intl.formatMessage({ id: "dialogs.schedule.management.title" })}
                    </Typography>
                </div>
                <ContentDivider className="gd-content-divider--no-spacing" />
                <div className="gd-notifications-channels-content" ref={listContainerRef}>
                    <Automations
                        workspace={workspace}
                        timezone={timezone}
                        type="schedule"
                        backend={backend}
                        scope="workspace"
                        maxHeight={AUTOMATIONS_MAX_HEIGHT}
                        isMobileView={isMobile}
                        tableVariant="small"
                        editAutomation={handleEdit}
                        preselectedFilters={{
                            dashboard: dashboardId
                                ? [{ value: dashboardId, label: dashboardTitle }]
                                : undefined,
                            externalRecipients: externalRecipientOverride
                                ? [{ value: externalRecipientOverride }]
                                : undefined,
                        }}
                        enableBulkActions={enableBulkActions}
                        availableFilters={availableFilters}
                        locale={locale}
                        externalInvalidationId={automationsInvalidationId}
                        renderToolbarCustomElement={() =>
                            canCreateAutomation ? (
                                <CreateButton
                                    id={createButtonId}
                                    onClick={handleAdd}
                                    isDisabled={isAddButtonDisabled}
                                    label={intl.formatMessage({
                                        id: messages.scheduleManagementCreateNew.id,
                                    })}
                                    tooltipContent={
                                        maxAutomationsReached
                                            ? intl.formatMessage({
                                                  id: messages.scheduleManagementCreateTooMany.id,
                                              })
                                            : isExecutionTimestampMode
                                              ? intl.formatMessage({
                                                    id: messages.scheduleManagementExecutionTimestampMode.id,
                                                })
                                              : undefined
                                    }
                                    isTooltipDisabled={!maxAutomationsReached && !isExecutionTimestampMode}
                                    accessibilityConfig={{
                                        ariaHaspopup: "dialog",
                                        ariaControls: SCHEDULED_EMAIL_DIALOG_ID,
                                    }}
                                />
                            ) : null
                        }
                        selectedColumnDefinitions={
                            enableScheduledExportMultipleAttachments
                                ? SCHEDULED_EXPORTS_COLUMN_CONFIG
                                : AUTOMATIONS_COLUMN_CONFIG
                        }
                        dashboardUrlBuilder={dashboardUrlBuilder}
                    />
                </div>
                <ContentDivider className="gd-content-divider--no-spacing" />
                <div className={`gd-buttons${isWhiteLabeled ? " gd-buttons--end" : ""}`}>
                    {isWhiteLabeled ? null : (
                        <Hyperlink
                            text={intl.formatMessage({ id: helpTextId })}
                            href="https://www.gooddata.com/docs/cloud/create-dashboards/automation/scheduled-exports/#ScheduleExportsinDashboards-ScheduleExport"
                            iconClass="gd-icon-circle-question"
                        />
                    )}
                    <div className="gd-buttons-inner">
                        <Button
                            onClick={onClose}
                            className="gd-button-secondary s-close-button"
                            value={intl.formatMessage({ id: "close" })}
                        />
                    </div>
                </div>
            </OverlayControllerProvider>
        </Dialog>
    );
}

interface ICreateButtonProps {
    id: string;
    onClick?: () => void;
    isDisabled: boolean;
    label: string;
    tooltipContent: string | undefined;
    isTooltipDisabled: boolean;
    accessibilityConfig?: IButtonAccessibilityConfig;
}

function CreateButton({
    id,
    onClick,
    isDisabled,
    label,
    tooltipContent,
    isTooltipDisabled,
    accessibilityConfig,
}: ICreateButtonProps) {
    const disabledReasonId = useId();
    const disabledReason = isDisabled && tooltipContent ? tooltipContent : undefined;

    return (
        <>
            <UiTooltip
                optimalPlacement
                anchor={
                    <Button
                        id={id}
                        onClick={onClick}
                        disabled={isDisabled}
                        value={label}
                        size="small"
                        className="gd-button-action"
                        accessibilityConfig={{
                            ...accessibilityConfig,
                            // a disabled button does not open the dialog, so it must not claim to control it
                            ...(isDisabled ? { ariaHaspopup: undefined, ariaControls: undefined } : {}),
                            ...(disabledReason ? { ariaDescribedBy: disabledReasonId } : {}),
                        }}
                    />
                }
                disabled={isTooltipDisabled}
                triggerBy={["hover"]}
                content={tooltipContent}
            />
            {disabledReason ? (
                <span id={disabledReasonId} className="sr-only">
                    {disabledReason}
                </span>
            ) : null}
        </>
    );
}
