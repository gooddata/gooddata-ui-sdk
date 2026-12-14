// (C) 2025-2026 GoodData Corporation

import { type RefObject, useCallback, useMemo } from "react";

import { useIntl } from "react-intl";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import { useWorkspace } from "@gooddata/sdk-ui";
import { type IUiAsyncTableColumn, useAsyncTableResponsiveColumns } from "@gooddata/sdk-ui-kit";

import { AutomationAttachments } from "../attachments/AutomationAttachments.js";
import { useAttachmentsDashboardLayoutLoader } from "../attachments/useAttachmentsDashboardLayoutLoader.js";
import { DEFAULT_COLUMN_WIDTHS } from "../constants.js";
import { formatAutomationSubtitle, formatAutomationUser, formatCellValue } from "../format.js";
import { messages } from "../messages.js";
import { type AutomationsColumnName, type IUseAutomationColumnsProps } from "../types.js";
import { useUser } from "../UserContext.js";
import {
    deliversToRecipients,
    getDashboardLinkTarget,
    getNextRunFromCron,
    getNotificationChannelLink,
    getWidgetId,
    getWidgetName,
    getWorkspaceId,
    isAutomationRestricted,
} from "../utils.js";

import { AutomationIcon } from "./AutomationIcon.js";
import { AutomationMenu } from "./AutomationMenu.js";
export const useAutomationColumns = ({
    type,
    timezone,
    selectedColumnDefinitions,
    automationsType,
    tableVariant,
    isMobileView,
    enableBulkActions,
    deleteAutomation,
    unsubscribeFromAutomation,
    pauseAutomation,
    resumeAutomation,
    triggerAutomation,
    dashboardUrlBuilder,
    widgetUrlBuilder,
    editAutomation,
    setPendingAction,
}: IUseAutomationColumnsProps): {
    columnDefinitions: IUiAsyncTableColumn<IAutomationMetadataObject>[];
    includeAutomationResult: boolean;
    containerRef: RefObject<HTMLDivElement | null>;
} => {
    const workspace = useWorkspace();
    const intl = useIntl();
    const {
        canManageAutomation,
        canUnsubscribeFromAutomation,
        canPauseAutomation,
        canResumeAutomation,
        canTriggerAutomation,
    } = useUser();
    const isSmall = tableVariant === "small";
    const loadDashboardLayout = useAttachmentsDashboardLayoutLoader();

    const getDashboardHref = useCallback(
        (item: IAutomationMetadataObject) =>
            dashboardUrlBuilder({
                workspaceId: getWorkspaceId(item, workspace),
                dashboardId: item.dashboard?.id,
                tabId: item.metadata?.targetTabIdentifier,
                automationId: item.id,
                notificationChannel: getNotificationChannelLink(item),
            }),
        [dashboardUrlBuilder, workspace],
    );

    const getWidgetHref = useCallback(
        (item: IAutomationMetadataObject) =>
            widgetUrlBuilder({
                workspaceId: getWorkspaceId(item, workspace),
                dashboardId: item.dashboard?.id,
                widgetId: getWidgetId(item, type),
                tabId: item.metadata?.targetTabIdentifier,
                automationId: item.id,
                notificationChannel: getNotificationChannelLink(item),
            }),
        [widgetUrlBuilder, workspace, type],
    );

    const allColumns = useMemo(
        (): Partial<Record<AutomationsColumnName, IUiAsyncTableColumn<IAutomationMetadataObject>>> => ({
            ["id"]: {
                key: "id",
                label: intl.formatMessage(messages.columnId),
                width: DEFAULT_COLUMN_WIDTHS.ID,
            },
            ["title"]: {
                label: intl.formatMessage(messages.columnName),
                key: "title",
                renderRoleIcon: (item) => <AutomationIcon type={type} state={item.state} />,
                getMultiLineTextContent: (item) => [
                    formatCellValue(item.title),
                    formatCellValue(formatAutomationSubtitle(item, intl)),
                ],
                isLocked: isAutomationRestricted,
                renderSuffixIcon: isSmall
                    ? (item) => (
                          <AutomationIcon type="automationDetails" automation={item} timezone={timezone} />
                      )
                    : undefined,
                sortable: true,
                width: DEFAULT_COLUMN_WIDTHS.NAME,
            },
            ["dashboard"]: {
                key: "dashboard",
                label: intl.formatMessage(messages.columnDashboard),
                getTextContent: (item) => formatCellValue(item.dashboard?.title),
                getTextHref: getDashboardHref,
                getTextHrefTarget: (item) =>
                    getDashboardLinkTarget(getDashboardHref(item), item, getWorkspaceId(item, workspace)),
                width: DEFAULT_COLUMN_WIDTHS.DASHBOARD,
            },
            ["workspace"]: {
                label: intl.formatMessage(messages.columnWorkspace),
                getTextContent: (item) => formatCellValue(item.workspace?.title),
                width: DEFAULT_COLUMN_WIDTHS.WORKSPACE,
            },
            ["widget"]: {
                label: intl.formatMessage(messages.columnWidget),
                getTextContent: (item) => formatCellValue(getWidgetName(item, type)),
                getTextHref: (item) => (isAutomationRestricted(item) ? undefined : getWidgetHref(item)),
                getTextHrefTarget: (item) =>
                    isAutomationRestricted(item)
                        ? undefined
                        : getDashboardLinkTarget(getWidgetHref(item), item, getWorkspaceId(item, workspace)),
                width: DEFAULT_COLUMN_WIDTHS.WIDGET,
            },
            ["attachments"]: {
                label: intl.formatMessage(messages.columnAttachments),
                renderButton: (item) => (
                    <AutomationAttachments automation={item} loadDashboardLayout={loadDashboardLayout} />
                ),
                width: DEFAULT_COLUMN_WIDTHS.ATTACHMENTS,
            },
            ["nextRun"]: {
                label: intl.formatMessage(messages.columnNextRun),
                getTextContent: (item) =>
                    formatCellValue(getNextRunFromCron(item.schedule?.cron), "date", timezone),
                width: DEFAULT_COLUMN_WIDTHS.NEXT_RUN,
            },
            ["recipients"]: {
                key: "recipients",
                label: intl.formatMessage(messages.columnRecipients),
                getTextContent: (item) =>
                    formatCellValue(
                        deliversToRecipients(item) ? item.recipients?.length : undefined,
                        "number",
                    ),
                width: DEFAULT_COLUMN_WIDTHS.RECIPIENTS,
            },
            ["lastRun"]: {
                label: intl.formatMessage(messages.columnLastSent),
                getTextContent: (item) => {
                    if (item.lastRun?.executedAt) {
                        return formatCellValue(item.lastRun?.executedAt, "date", timezone);
                    }
                    return intl.formatMessage(messages.cellLastRunNever);
                },
                renderPrefixIcon: (item) => {
                    const lastRunStatus = item.lastRun?.status;
                    return lastRunStatus === "FAILED"
                        ? AutomationIcon({ type: lastRunStatus, automation: item })
                        : null;
                },
                width: DEFAULT_COLUMN_WIDTHS.LAST_SENT,
            },
            ["lastRunStatus"]: {
                label: intl.formatMessage(messages.columnLastRunStatus),
                getTextContent: (item) => formatCellValue(item.lastRun?.status),
                width: DEFAULT_COLUMN_WIDTHS.LAST_RUN_STATUS,
            },
            ["state"]: {
                label: intl.formatMessage(messages.columnState),
                getTextContent: (item) => formatCellValue(item.state),
                width: DEFAULT_COLUMN_WIDTHS.STATE,
            },
            ["createdBy"]: {
                key: "createdBy",
                label: intl.formatMessage(messages.columnCreatedBy),
                getTextContent: (item) => formatCellValue(formatAutomationUser(item.createdBy)),
                getTextTitle: (item) => formatCellValue(item.createdBy?.email),
                width: DEFAULT_COLUMN_WIDTHS.CREATED_BY,
            },
            ["createdAt"]: {
                key: "created",
                label: intl.formatMessage(messages.columnCreatedAt),
                getTextContent: (item) => formatCellValue(item.created, "date", timezone),
                width: DEFAULT_COLUMN_WIDTHS.CREATED_AT,
            },
            ["notificationChannel"]: {
                key: "notificationChannel",
                label: intl.formatMessage(messages.columnNotificationChannel),
                getTextContent: (item) => formatCellValue(item.notificationChannelTitle),
                width: DEFAULT_COLUMN_WIDTHS.NOTIFICATION_CHANNEL,
            },
            ["menu"]: {
                renderMenu: (item, closeDropdown) => {
                    const canManage = canManageAutomation(item);
                    const canPause = canPauseAutomation(item);
                    const canResume = canResumeAutomation(item);
                    const canTrigger = canTriggerAutomation(item);
                    const canUnsubscribe = canUnsubscribeFromAutomation(item);
                    return (
                        <AutomationMenu
                            item={item}
                            editAutomation={editAutomation}
                            deleteAutomation={deleteAutomation}
                            unsubscribeFromAutomation={unsubscribeFromAutomation}
                            pauseAutomation={pauseAutomation}
                            resumeAutomation={resumeAutomation}
                            triggerAutomation={triggerAutomation}
                            setPendingAction={setPendingAction}
                            workspace={workspace!}
                            canManage={canManage}
                            canUnsubscribe={canUnsubscribe}
                            canPause={canPause}
                            canResume={canResume}
                            canTrigger={canTrigger}
                            closeDropdown={closeDropdown}
                            automationsType={automationsType}
                        />
                    );
                },
                getAccessibilityConfig: (item) => ({
                    ariaLabel: intl.formatMessage(messages.menuLabel, { title: item.title }),
                }),
            },
        }),
        [
            intl,
            type,
            getDashboardHref,
            getWidgetHref,
            workspace,
            timezone,
            canManageAutomation,
            canUnsubscribeFromAutomation,
            editAutomation,
            deleteAutomation,
            unsubscribeFromAutomation,
            pauseAutomation,
            resumeAutomation,
            triggerAutomation,
            setPendingAction,
            canPauseAutomation,
            canResumeAutomation,
            canTriggerAutomation,
            automationsType,
            isSmall,
            loadDashboardLayout,
        ],
    );

    const columnDefinitionsFull = useMemo(() => {
        return selectedColumnDefinitions.map((columnDef) => {
            const selectedColumn = allColumns[columnDef.name];
            return {
                ...selectedColumn,
                width: columnDef.width ?? selectedColumn?.width,
                minWidth: columnDef.minWidth,
            };
        });
    }, [allColumns, selectedColumnDefinitions]);

    const { columns: columnDefinitionsTransformed, ref: containerRef } = useAsyncTableResponsiveColumns(
        columnDefinitionsFull,
        enableBulkActions,
    );

    const columnDefinitions = isMobileView ? columnDefinitionsTransformed : columnDefinitionsFull;

    const includeAutomationResult = useMemo(() => {
        return selectedColumnDefinitions.some(
            (columnDef) => columnDef.name === "lastRun" || columnDef.name === "lastRunStatus",
        );
    }, [selectedColumnDefinitions]);

    return { columnDefinitions, includeAutomationResult, containerRef };
};
