// (C) 2022-2026 GoodData Corporation

import { useCallback } from "react";

import cx from "classnames";
import { FormattedMessage, defineMessage, useIntl } from "react-intl";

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
import { AUTOMATIONS_COLUMN_CONFIG, AUTOMATIONS_MAX_HEIGHT } from "../../../constants/automations.js";
import { DASHBOARD_DIALOG_OVERS_Z_INDEX } from "../../../constants/zIndex.js";
import { useAlertingManagementDialogContext } from "../../contexts/AlertingManagementDialogContext.js";
import { useAutomationsContext } from "../../contexts/AutomationsContext.js";
import { useManagementDialogReturnFocus } from "../../shared/hooks/useManagementDialogReturnFocus.js";
import { type AutomationDashboardUrlBuilder } from "../../shared/types.js";
import { ALERTING_DIALOG_ID } from "../DefaultAlertingDialog/constants.js";
import { useAlertingDialogAccessibility } from "../hooks/useAlertingDialogAccessibility.js";
import { useGetSupportedMeasures } from "../hooks/useGetSupportedMeasures.js";
import { isMobileView } from "../utils/responsive.js";

const overlayController = OverlayController.getInstance(DASHBOARD_DIALOG_OVERS_Z_INDEX);

interface IDefaultAlertingManagementDialogContentProps {
    onAdd?: () => void;
    onClose?: () => void;
    onEdit: (alert: IAutomationMetadataObject) => void;
    dashboardUrlBuilder?: AutomationDashboardUrlBuilder;
}

/**
 * @internal
 */
export function DefaultAlertingManagementDialogContent({
    onAdd,
    onClose,
    onEdit,
    dashboardUrlBuilder: customDashboardUrlBuilder,
}: IDefaultAlertingManagementDialogContentProps) {
    const intl = useIntl();
    const workspace = useWorkspace();
    const backend = useBackend();
    const {
        isWhiteLabeled,
        externalRecipient: externalRecipientOverride,
        features: { canCreateAutomation },
    } = useAutomationsContext();
    const {
        isAlertDialogOpen,
        managementDialogContext,
        enableAccessibilityMode,
        dashboardId,
        dashboardTitle,
        automationsInvalidationId,
        isEmbedded,
        getWidgetByRef,
        getInsightByWidgetRef,
    } = useAlertingManagementDialogContext();

    const timezone = useAutomationsContext().timezone;
    const enableBulkActions = !enableAccessibilityMode;
    const { returnFocusTo } = useAlertingDialogAccessibility();

    const isMobile = isMobileView();

    // Check if widget has metrics for alert creation
    const widget = getWidgetByRef(managementDialogContext.widgetRef);
    const insight = getInsightByWidgetRef(widget?.ref);
    const supportedMeasures = useGetSupportedMeasures(
        managementDialogContext.widgetRef ? insight : undefined,
    );
    const hasMetrics = supportedMeasures.length > 0;

    const availableFilters = externalRecipientOverride
        ? (["dashboard", "status"] as AutomationsAvailableFilters)
        : undefined;

    const helpTextId = isMobile
        ? defineMessage({ id: "dialogs.alerting.footer.title.short" }).id
        : defineMessage({ id: "dialogs.alerting.footer.title" }).id;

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
        useManagementDialogReturnFocus(isAlertDialogOpen);

    const handleAdd = useCallback(() => {
        rememberCreateOpener();
        onAdd?.();
    }, [onAdd, rememberCreateOpener]);

    const handleEdit = useCallback(
        (alert: IAutomationMetadataObject) => {
            rememberEditOpener();
            onEdit(alert);
        },
        [onEdit, rememberEditOpener],
    );

    const titleElementId = useId();

    return (
        <Dialog
            displayCloseButton
            onCancel={onClose}
            shouldCloseOnClick={() => false}
            autofocusOnOpen
            className={cx(
                "gd-notifications-channels-management-dialog s-alerting-management-dialog",
                "gd-dialog--wide gd-notifications-channels-management-dialog--wide",
                "gd-dialog--no-padding",
            )}
            accessibilityConfig={{ titleElementId, isModal: true }}
            returnFocusTo={returnFocusTo}
            returnFocusAfterClose
            refocusKey={isAlertDialogOpen}
            initialFocus={initialFocus}
        >
            <OverlayControllerProvider overlayController={overlayController}>
                <div className="gd-notifications-channels-management-dialog-title">
                    <Typography tagName="h3" className="gd-dialog-header" id={titleElementId}>
                        <FormattedMessage id="dialogs.alerting.management.title" />
                    </Typography>
                </div>
                <ContentDivider className="gd-content-divider--no-spacing" />
                <div className="gd-notifications-channels-content" ref={listContainerRef}>
                    <Automations
                        workspace={workspace}
                        timezone={timezone}
                        backend={backend}
                        scope="workspace"
                        type="alert"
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
                        locale={intl.locale}
                        externalInvalidationId={automationsInvalidationId}
                        dashboardUrlBuilder={dashboardUrlBuilder}
                        renderToolbarCustomElement={() =>
                            managementDialogContext.widgetRef && canCreateAutomation ? (
                                <CreateButton
                                    id={createButtonId}
                                    onClick={handleAdd}
                                    hasMetrics={hasMetrics}
                                    label={intl.formatMessage({
                                        id: messages.alertingManagementCreateNew.id,
                                    })}
                                    tooltipContent={intl.formatMessage({
                                        id: messages.alertingCreateNoMeasureTooltip.id,
                                    })}
                                    accessibilityConfig={{
                                        ariaHaspopup: "dialog",
                                        ariaControls: ALERTING_DIALOG_ID,
                                    }}
                                />
                            ) : null
                        }
                        selectedColumnDefinitions={AUTOMATIONS_COLUMN_CONFIG}
                    />
                </div>
                <ContentDivider className="gd-content-divider--no-spacing" />
                <div className={`gd-buttons${isWhiteLabeled ? " gd-buttons--end" : ""}`}>
                    {isWhiteLabeled ? null : (
                        <Hyperlink
                            text={intl.formatMessage({ id: helpTextId })}
                            href="https://www.gooddata.com/docs/cloud/create-dashboards/automation/alerts/"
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
    hasMetrics: boolean;
    label: string;
    tooltipContent: string;
    accessibilityConfig?: IButtonAccessibilityConfig;
}

function CreateButton({ id, onClick, hasMetrics, label, tooltipContent }: ICreateButtonProps) {
    return (
        <UiTooltip
            optimalPlacement
            anchor={
                <Button
                    id={id}
                    onClick={onClick}
                    size="small"
                    className="gd-button-action s-add-alert-button"
                    value={label}
                    disabled={!hasMetrics}
                />
            }
            disabled={hasMetrics}
            triggerBy={["hover"]}
            content={tooltipContent}
        />
    );
}
