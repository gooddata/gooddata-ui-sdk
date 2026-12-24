// (C) 2025-2026 GoodData Corporation

import { CronExpressionParser } from "cron-parser";
import { type IntlShape } from "react-intl";

import {
    type IAlertAnomalyDetectionGranularity,
    type IAlertAnomalyDetectionSensitivity,
    type IAlertComparisonOperator,
    type IAlertRelativeArithmeticOperator,
    type IAlertRelativeOperator,
    type IAutomationMetadataObject,
    type IAutomationRecipient,
    type IExportDefinitionMetadataObject,
    type NotificationChannelDestinationType,
    isExportDefinitionVisualizationObjectRequestPayload,
} from "@gooddata/sdk-model";
import {
    ErrorCodes,
    type IDashboardUrlNotificationChannel,
    buildAutomationUrl,
    convertError,
    navigate,
    resolveDashboardUrlTemplate,
} from "@gooddata/sdk-ui";

import { ARITHMETIC_OPERATORS, COMPARISON_OPERATORS, RELATIVE_OPERATORS } from "./constants.js";
import { messages } from "./messages.js";
import { type AutomationsType } from "./types.js";

export const getWorkspaceId = (
    automation: IAutomationMetadataObject,
    fallbackWorkspaceId: string | undefined,
) => {
    return automation.workspace?.id ?? fallbackWorkspaceId;
};

export const getNotificationChannelLink = (
    automation: IAutomationMetadataObject,
): IDashboardUrlNotificationChannel => ({
    customDashboardUrl: automation.notificationChannelCustomDashboardUrl,
    dashboardLinkVisibility: automation.notificationChannelDashboardLinkVisibility,
});

/**
 * Target for a row's dashboard link.
 *
 * @remarks
 * Only the link built from the notification channel's custom dashboard URL leaves this application, so
 * only it opens in a new tab. A GoodData link stays in place, and so does a link that a host application
 * builds with its own `dashboardUrlBuilder`, which it may well want to handle itself.
 *
 * The href is compared against the template's result instead of being flagged at the source, because the
 * builder returns a bare string and is a public extension point; the comparison keeps the knowledge here,
 * where the channel and the ids already are.
 *
 * @internal
 */
export const getDashboardLinkTarget = (
    href: string | undefined,
    automation: IAutomationMetadataObject,
    workspaceId: string | undefined,
): "_blank" | undefined => {
    const template = automation.notificationChannelCustomDashboardUrl;
    const dashboardId = automation.dashboard?.id;

    if (!href || !template || !workspaceId || !dashboardId) {
        return undefined;
    }

    return href === resolveDashboardUrlTemplate(template, workspaceId, dashboardId, automation.id)
        ? "_blank"
        : undefined;
};

/**
 * Whether the automation references objects the current user may not read. Such an automation is locked
 * and cannot be opened for editing.
 *
 * @internal
 */
export const isAutomationRestricted = (automation: IAutomationMetadataObject): boolean =>
    !!automation.unavailable?.some((reference) => reference.reason === "forbidden");

/**
 * Whether a destination of each type delivers anything to the automation's recipients. An Amazon S3
 * or SFTP destination writes to a bucket or a server and sends its recipients nothing. The backend runs
 * such an export for its creator even when no recipient is left, so unsubscribing would not stop it.
 */
const DELIVERS_TO_RECIPIENTS: Record<NotificationChannelDestinationType, boolean> = {
    smtp: true,
    webhook: true,
    inPlatform: true,
    s3: false,
    sftp: false,
};

/**
 * Whether the automation's destination delivers anything to its recipients. An automation whose
 * destination type is not known delivers to them.
 *
 * @internal
 */
export const deliversToRecipients = (automation: IAutomationMetadataObject): boolean => {
    const destinationType = automation.notificationChannelDestinationType;
    return destinationType === undefined || DELIVERS_TO_RECIPIENTS[destinationType];
};

export const defaultEditAutomation = (
    automation: IAutomationMetadataObject,
    workspaceId: string | undefined,
    dashboardId: string | undefined,
) => {
    const targetWorkspaceId = getWorkspaceId(automation, workspaceId);
    navigate(
        buildAutomationUrl({
            workspaceId: targetWorkspaceId,
            dashboardId,
            automationId: automation.id,
        }),
    );
};

const trimString = (value: string | undefined): string | undefined => {
    const trimmed = value?.trim();
    return trimmed || undefined;
};

export const getRecipientName = (recipient: IAutomationRecipient): string =>
    trimString(recipient.name) ||
    ("email" in recipient ? trimString(recipient.email) : undefined) ||
    trimString(recipient.id) ||
    "";

export const getNextRunFromCron = (cron: string | undefined) => {
    if (!cron) {
        return undefined;
    }
    return CronExpressionParser.parse(cron).next().toDate().toISOString();
};

const getWidgetExportDefinition = (
    automation: IAutomationMetadataObject,
): IExportDefinitionMetadataObject | undefined =>
    automation.exportDefinitions?.find((definition) =>
        isExportDefinitionVisualizationObjectRequestPayload(definition.requestPayload),
    );

export const getWidgetId = (automation: IAutomationMetadataObject, type: AutomationsType): string => {
    if (type === "schedule") {
        const payload = getWidgetExportDefinition(automation)?.requestPayload;
        return isExportDefinitionVisualizationObjectRequestPayload(payload)
            ? (payload.content.widget ?? "")
            : "";
    }
    return automation?.metadata?.widget ?? "";
};

export const getWidgetName = (automation: IAutomationMetadataObject, type: AutomationsType): string => {
    if (type === "schedule") {
        return getWidgetExportDefinition(automation)?.title ?? "";
    }
    return automation?.details?.widgetName ?? "";
};

export const isRequestHeaderTooLargeError = (error: unknown): boolean => {
    const sdkError = convertError(error);
    if (sdkError.getMessage() === ErrorCodes.HEADERS_TOO_LARGE) {
        return true;
    }
    return error instanceof Error && error.message === ErrorCodes.HEADERS_TOO_LARGE;
};

/**
 * @internal
 */
export const getComparisonOperatorTitle = (operator: IAlertComparisonOperator, intl: IntlShape): string => {
    const titleByOperator: Record<IAlertComparisonOperator, string> = {
        [COMPARISON_OPERATORS.COMPARISON_OPERATOR_LESS_THAN]: messages.comparisonOperatorLessThan.id,
        [COMPARISON_OPERATORS.COMPARISON_OPERATOR_LESS_THAN_OR_EQUAL_TO]:
            messages.comparisonOperatorLessThanOrEquals.id,
        [COMPARISON_OPERATORS.COMPARISON_OPERATOR_GREATER_THAN]: messages.comparisonOperatorGreaterThan.id,
        [COMPARISON_OPERATORS.COMPARISON_OPERATOR_GREATER_THAN_OR_EQUAL_TO]:
            messages.comparisonOperatorGreaterThanOrEquals.id,
    };

    return intl.formatMessage({ id: titleByOperator[operator] });
};

export function getAnomalyDetectionOperatorTitle(
    title: string,
    _sensitivity: IAlertAnomalyDetectionSensitivity,
    _granularity: IAlertAnomalyDetectionGranularity,
    intl: IntlShape,
): string {
    return [title, intl.formatMessage({ id: messages.anomalyDetectionOperator.id })].join(" ");
}

/**
 * @internal
 */
export const getRelativeOperatorTitle = (
    operator: IAlertRelativeOperator,
    art: IAlertRelativeArithmeticOperator,
    intl: IntlShape,
): string => {
    const titleByOperator: Record<`${IAlertRelativeArithmeticOperator}.${IAlertRelativeOperator}`, string> = {
        [`${ARITHMETIC_OPERATORS.ARITHMETIC_OPERATOR_CHANGE}.${RELATIVE_OPERATORS.RELATIVE_OPERATOR_INCREASE_BY}` as const]:
            messages.comparisonOperatorChangeIncreasesBy.id,
        [`${ARITHMETIC_OPERATORS.ARITHMETIC_OPERATOR_CHANGE}.${RELATIVE_OPERATORS.RELATIVE_OPERATOR_DECREASE_BY}` as const]:
            messages.comparisonOperatorChangeDecreasesBy.id,
        [`${ARITHMETIC_OPERATORS.ARITHMETIC_OPERATOR_CHANGE}.${RELATIVE_OPERATORS.RELATIVE_OPERATOR_CHANGES_BY}` as const]:
            messages.comparisonOperatorChangeChangesBy.id,
        [`${ARITHMETIC_OPERATORS.ARITHMETIC_OPERATOR_DIFFERENCE}.${RELATIVE_OPERATORS.RELATIVE_OPERATOR_INCREASE_BY}` as const]:
            messages.comparisonOperatorDifferenceIncreasesBy.id,
        [`${ARITHMETIC_OPERATORS.ARITHMETIC_OPERATOR_DIFFERENCE}.${RELATIVE_OPERATORS.RELATIVE_OPERATOR_DECREASE_BY}` as const]:
            messages.comparisonOperatorDifferenceDecreasesBy.id,
        [`${ARITHMETIC_OPERATORS.ARITHMETIC_OPERATOR_DIFFERENCE}.${RELATIVE_OPERATORS.RELATIVE_OPERATOR_CHANGES_BY}` as const]:
            messages.comparisonOperatorDifferenceChangesBy.id,
    };

    return intl.formatMessage({ id: titleByOperator[`${art}.${operator}`] });
};
