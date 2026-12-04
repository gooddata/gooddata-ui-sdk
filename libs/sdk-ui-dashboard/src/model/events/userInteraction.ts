// (C) 2021-2026 GoodData Corporation

import {
    type AccessGranularPermission,
    type DashboardAttachmentType,
    type IAlertTriggerMode,
    type INotificationChannelMetadataObjectBase,
    type ShareStatus,
    type WidgetAttachmentType,
} from "@gooddata/sdk-model";

import { type DashboardEventBody, type IDashboardEvent } from "./base.js";
import { eventGuard } from "./util.js";

/**
 * @beta
 */
export interface IUserInteractionPayloadWithDataBase<TType extends string, TData extends object> {
    interaction: TType;
    data: TData;
}

/**
 * @beta
 */
export type KpiAlertDialogOpenedPayload = IUserInteractionPayloadWithDataBase<
    "kpiAlertDialogOpened",
    {
        alreadyHasAlert: boolean;
    }
>;

/**
 * @beta
 */
export type DescriptionTooltipOpenedFrom = "kpi" | "widget" | "insight";
/**
 * @beta
 */
export type DescriptionTooltipOpenedType = "inherit" | "custom";
/**
 * @beta
 */
export type DescriptionTooltipOpenedData = {
    from: DescriptionTooltipOpenedFrom;
    type: DescriptionTooltipOpenedType;
    description?: string;
};
/**
 * @beta
 */
export type DescriptionTooltipOpenedPayload = IUserInteractionPayloadWithDataBase<
    "descriptionTooltipOpened",
    DescriptionTooltipOpenedData
>;

/**
 * @beta
 */
export type ShareDialogInteractionType =
    | "SHARE_DIALOG_OPENED"
    | "SHARE_DIALOG_CLOSED"
    | "SHARE_DIALOG_SAVED"
    | "SHARE_DIALOG_PERMISSIONS_DROPDOWN_OPENED"
    | "SHARE_DIALOG_PERMISSIONS_CHANGED"
    | "SHARE_DIALOG_GRANTEE_REMOVED"
    | "SHARE_DIALOG_GRANTEE_ADDED"
    | "SHARE_DIALOG_AVAILABLE_GRANTEE_LIST_OPENED";

/**
 * @beta
 */
export type ShareDialogInteractionData = {
    type: ShareDialogInteractionType;
    flowId: string;
    currentUserPermission: AccessGranularPermission;
    isCurrentUserWorkspaceManager: boolean;
    isSharedObjectLocked: boolean;
    sharedObjectStatus: ShareStatus;
    isCurrentUserSelfUpdating?: boolean;
    isExistingGrantee?: boolean;
    granteeType?: "user" | "group";
    granteeEffectivePermission?: AccessGranularPermission;
    granteeUpdatedPermission?: AccessGranularPermission;
    numberOfAvailableGrantees?: number;
};

/**
 * @beta
 */
export type ShareDialogInteractionPayload = IUserInteractionPayloadWithDataBase<
    "shareDialogInteraction",
    ShareDialogInteractionData
>;

/**
 * @beta
 */
export type AttributeFilterInteractionType =
    | "attributeFilterTitleResetClicked"
    | "attributeFilterConfigurationOpened"
    | "attributeFilterClearIrrelevantValuesClicked"
    | "attributeFilterShowAllValuesClicked"
    | "attributeFilterLimitAddButtonClicked"
    | "attributeFilterLimitAddParentFilterOptionClicked"
    | "attributeFilterLimitAddMetricOptionClicked"
    | "attributeFilterLimitParentFilterClicked"
    | "attributeFilterLimitDependentDateFilterClicked"
    | "attributeFilterLimitMetricClicked"
    | "attributeFilterLimitFactMetricClicked"
    | "attributeFilterLimitAttributeMetricClicked"
    | "attributeFilterLimitRemoveParentFilterClicked"
    | "attributeFilterLimitRemoveDependentDateFilterClicked"
    | "attributeFilterLimitRemoveMetricClicked";

/**
 * @beta
 */
export type AttributeHierarchiesInteractionType =
    | "attributeHierarchyDrillDownSelected"
    | "attributeHierarchyDrillDownCreateClicked"
    | "attributeHierarchyAddAttributeClicked"
    | "attributeHierarchyCreateClicked";

/**
 * @beta
 */
export type VisualizationSwitcherInteractionType =
    | "visualizationSwitcherSwitched"
    | "visualizationSwitcherRemoved"
    | "visualizationSwitcherOrderChanged"
    | "visualizationSwitcherVisualizationDetailOpened"
    | "visualizationSwitcherVisualizationAdded";

/**
 * @beta
 */
export type NestedLayoutInteractionType =
    | "nestedLayoutDirectionColumn"
    | "nestedLayoutDirectionRow"
    | "nestedLayoutRemoved"
    | "nestedLayoutHeaderEnabled"
    | "nestedLayoutHeaderDisabled"
    | "nestedLayoutDirectionConfigurationOpened"
    | "nestedLayoutDirectionConfigurationClosed";

/**
 * @alpha
 */
export type AutomationInteractionType =
    | "scheduledExportInitialized"
    | "scheduledExportCreated"
    | "alertInitialized"
    | "alertCreated";

/**
 * One object a scheduled export sends, with the formats it is sent in.
 *
 * @alpha
 */
export type AutomationInteractionAttachment = {
    object_type: "dashboard" | "widget";
    /**
     * Visualization type of a widget, when its visualization is known.
     */
    visualization_type?: string;
    formats: Array<DashboardAttachmentType | WidgetAttachmentType>;
};

/**
 * @alpha
 */
export type AutomationInteractionData = {
    type: AutomationInteractionType;
    destination_id?: string;
    destination_type?: INotificationChannelMetadataObjectBase["destinationType"];
    automation_id?: string;
    automation_name?: string;
    /**
     * Whether the automation targets a widget or the whole dashboard.
     *
     * @remarks
     * For a created scheduled export, it describes only the first widget the export sends; see
     * `automation_attachments` for every object.
     */
    automation_source?: "dashboard" | "widget";
    /**
     * Visualization type of the widget the automation targets.
     *
     * @remarks
     * For a created scheduled export, it describes only the first widget the export sends; see
     * `automation_attachments` for every object.
     */
    automation_visualization_type?: string;
    /**
     * Objects a created scheduled export sends, one item per object, with the formats of each.
     *
     * @remarks
     * Unlike `automation_source` and `automation_visualization_type`, it covers a scheduled export
     * that sends several widgets, or the dashboard and widgets together.
     */
    automation_attachments?: AutomationInteractionAttachment[];
    filter_context?: "default" | "edited";
    trigger_type?: IAlertTriggerMode;
};

/**
 * @alpha
 */
export type AutomationInteractionPayload = IUserInteractionPayloadWithDataBase<
    "automationInteraction",
    AutomationInteractionData
>;

/**
 * @alpha
 */
export type SavedFilterViewInteractionType = "DIALOG_OPENED";

/**
 * @alpha
 */
export interface ISavedFilterViewInteractionData {
    type: SavedFilterViewInteractionType;
    countOfSavedViews: number;
}

/**
 * @alpha
 */
export type SavedFilterViewInteractionPayload = IUserInteractionPayloadWithDataBase<
    "savedFilterViewInteraction",
    ISavedFilterViewInteractionData
>;

/**
 * @beta
 */
export interface IBareUserInteractionPayload {
    interaction:
        | "kpiAlertDialogClosed"
        | "poweredByGDLogoClicked"
        | "filterContextStateReset"
        | "parametersStateReset"
        | "interactionPanelOpened"
        | "addInteractionClicked"
        | AttributeHierarchiesInteractionType
        | AttributeFilterInteractionType
        | DateFilterInteractionType
        | VisualizationSwitcherInteractionType
        | NestedLayoutInteractionType;
}

/**
 * @beta
 */
export type DateFilterInteractionType = "dateFilterTitleResetClicked" | "dateFilterConfigurationOpened";

/**
 * @beta
 */
export type UserInteractionPayloadWithData =
    | KpiAlertDialogOpenedPayload
    | DescriptionTooltipOpenedPayload
    | ShareDialogInteractionPayload
    | AutomationInteractionPayload
    | SavedFilterViewInteractionPayload;

/**
 * @beta
 */
export type UserInteractionPayload = UserInteractionPayloadWithData | IBareUserInteractionPayload;

/**
 * @beta
 */
export type UserInteractionType = UserInteractionPayload["interaction"];

/**
 * @beta
 */
export type BareUserInteractionType = IBareUserInteractionPayload["interaction"];

/**
 * This event is emitted after the user interaction that cannot be tracked by other existing events
 * is triggered.
 *
 * @beta
 */
export interface IDashboardUserInteractionTriggered extends IDashboardEvent {
    readonly type: "GDC.DASH/EVT.USER_INTERACTION.TRIGGERED";
    readonly payload: UserInteractionPayload;
}

/**
 * Creates the {@link IDashboardUserInteractionTriggered} event body.
 *
 * @param interactionPayloadOrType - interaction payload or a type of user interaction without extra data (for convenience)
 * @param correlationId - specify correlation id to use for this event. this can be used to correlate this event to a command that caused it.
 * @beta
 */
export function userInteractionTriggered(
    interactionPayloadOrType: UserInteractionPayload | BareUserInteractionType,
    correlationId?: string,
): DashboardEventBody<IDashboardUserInteractionTriggered> {
    const payload: UserInteractionPayload =
        typeof interactionPayloadOrType === "string"
            ? { interaction: interactionPayloadOrType }
            : interactionPayloadOrType;

    return {
        type: "GDC.DASH/EVT.USER_INTERACTION.TRIGGERED",
        correlationId,
        payload,
    };
}

/**
 * Tests whether the provided object is an instance of {@link IDashboardUserInteractionTriggered}.
 *
 * @param obj - object to test
 * @beta
 */
export const isDashboardUserInteractionTriggered = eventGuard<IDashboardUserInteractionTriggered>(
    "GDC.DASH/EVT.USER_INTERACTION.TRIGGERED",
);
