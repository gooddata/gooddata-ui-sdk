// (C) 2026 GoodData Corporation

import { createContext, useContext } from "react";

import type {
    DashboardAttributeFilterConfigMode,
    DashboardDateFilterConfigMode,
    FilterContextItem,
    IAutomationMetadataObject,
    IAutomationMetadataObjectDefinition,
    IDashboardExportParameter,
    IExportTemplate,
    IInsight,
    IInsightWidget,
    INotificationChannelIdentifier,
    INotificationChannelMetadataObject,
    IWidget,
} from "@gooddata/sdk-model";

/**
 * A widget of the dashboard that a scheduled export can send.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachmentWidget {
    /** The insight widget. */
    widget: IInsightWidget;
    /** The widget's insight; undefined when it is not loaded. */
    insight?: IInsight;
    /** Local identifier of the dashboard tab the widget is on. */
    tabId: string;
    /** Whether the widget is on the open tab of the dashboard. */
    isOnActiveTab: boolean;
}

/**
 * Why a widget cannot be added to a scheduled export: an old widget without a local identifier, a
 * custom widget, or a widget whose insight does not allow scheduling.
 *
 * @beta
 */
export type ScheduledEmailDialogAttachmentDisabledReason =
    | "incompatibleWidget"
    | "oldWidget"
    | "disabledOnInsight";

/**
 * An object the attachment picker of a scheduled export lists.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachmentOption {
    /** Id of the attachment the object becomes. */
    id: string;
    /** Whether the object is the dashboard or a widget. */
    type: "dashboard" | "widget";
    /** Title of the dashboard or the widget. */
    title: string;
    /** Visualization type of the widget's insight; undefined for the dashboard and a custom widget. */
    visualizationType?: string;
    /** Why the object cannot be added; undefined when it can. */
    disabledReason?: ScheduledEmailDialogAttachmentDisabledReason;
}

/**
 * A group of the attachment picker: the dashboard, or the widgets of one dashboard tab in layout order.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachmentOptionGroup {
    /** Whether the group holds the dashboard or widgets. */
    type: "dashboard" | "widgets";
    /** Local identifier of the tab of the widgets on a dashboard with tabs; undefined otherwise. */
    tabId?: string;
    /** Name of the tab of the widgets on a dashboard with tabs; undefined otherwise, and for a tab without a name. */
    tabTitle?: string;
    /** The objects of the group. */
    options: IScheduledEmailDialogAttachmentOption[];
}

/**
 * Sub-context for the scheduled-email create/edit dialog.
 *
 * The connector hydrates this from dashboard state and provides the CRUD callbacks; the dialog and its
 * hooks read it instead of reaching into the dashboard store. That direction is enforced by the
 * `no-model-imports-in-clean-scheduled-email` rule in `.dependency-cruiser.js`.
 *
 * @beta
 */
export interface IScheduledEmailDialogContextValue {
    /** Widget the scheduled export targets; undefined when scheduling an export for a dashboard rather than a widget. */
    widget?: IWidget;
    /** Insight of {@link IScheduledEmailDialogContextValue.widget}; undefined when scheduling for a dashboard. */
    insight?: IInsight;
    /** Title of {@link IScheduledEmailDialogContextValue.widget}; undefined when scheduling for a dashboard. */
    widgetTitle?: string;
    /** Id of the dashboard the scheduled export belongs to. */
    dashboardId?: string;
    /** Dashboard title; used as the subject placeholder. */
    dashboardTitle: string;
    /**
     * Dashboard filters the export will use: the saved filters when editing, otherwise the currently
     * applied dashboard filters with hidden filters resolved.
     */
    dashboardFilters?: FilterContextItem[];
    /**
     * Raw dashboard hidden filters (selectDashboardHiddenFilters). Combined with edited filters via
     * getAppliedDashboardFilters/getAppliedWidgetFilters inside the dialog, mirroring the alerting context.
     */
    hiddenFilters: FilterContextItem[];
    /** Local identifier of the dashboard's common (dashboard-level) date filter, when the automation-available filters include one. */
    commonDateFilterId?: string;
    /**
     * Effective export parameter overrides keyed by tab, scoped to the dialog's widget when present.
     * Hydrated by the connector, so the dialog tree reads no store selector for them.
     */
    exportParametersByTab: Record<string, IDashboardExportParameter[]>;
    /**
     * Organization-level export templates fetched in the connector (replaces the useExportTemplates
     * react hook read in the dialog).
     */
    exportTemplates: IExportTemplate[];
    /** Workspace date format (e.g. "MM/dd/yyyy"); from selectDateFormat. */
    dateFormat: string | undefined;
    /** Whether cross-filtering is active on the dashboard; from selectIsCrossFiltering. */
    isCrossFiltering: boolean;
    /** Effective mode for the common (dashboard-level) date filter. */
    commonDateFilterMode: DashboardDateFilterConfigMode;
    /** Effective mode map for per-dataset date filters (localIdentifier → mode). */
    dateFiltersModeMap: Map<string, DashboardDateFilterConfigMode>;
    /** Effective mode map for attribute filters (localIdentifier → mode). */
    attributeFiltersModeMap: Map<string, DashboardAttributeFilterConfigMode>;
    // CRUD — observer-hook semantics preserved by the dialog; these are the backend calls.
    /** Creates a new scheduled export on the backend. */
    createScheduledEmail(se: IAutomationMetadataObjectDefinition): Promise<IAutomationMetadataObject>;
    /** Saves changes to an existing scheduled export on the backend. */
    saveScheduledEmail(se: IAutomationMetadataObject): Promise<IAutomationMetadataObject>;
    /** Deletes the scheduled export from the backend. */
    deleteScheduledEmail(se: IAutomationMetadataObject): Promise<void>;
    /** The scheduled export being edited; undefined when creating a new one. */
    scheduledExportToEdit?: IAutomationMetadataObject;
    /** Notification channels available as scheduled-export destinations. */
    notificationChannels: INotificationChannelIdentifier[] | INotificationChannelMetadataObject[];
    /**
     * The insight widgets of the dashboard in tab order and layout order. The attachments section of a
     * schedule with several attachments names, orders and adds formats to its widgets with them.
     * Undefined when they are not provided; the section then knows only the dialog's own widget.
     */
    attachmentWidgets?: IScheduledEmailDialogAttachmentWidget[];
    /**
     * The widget groups the attachment picker lists: one group with the widgets of the dashboard in
     * layout order, or on a dashboard with tabs one group per tab, in tab order. Undefined when the
     * dialog offers no picker.
     */
    attachmentWidgetOptionGroups?: IScheduledEmailDialogAttachmentOptionGroup[];
    /** True while the dialog's initial data (automations) is still loading. */
    isLoading: boolean;
}

const ScheduledEmailDialogContext = createContext<IScheduledEmailDialogContextValue | undefined>(undefined);

/**
 * Provides the scheduled-email create/edit dialog context.
 *
 * The dashboard's connector mounts the original value. Exported so a context-decorator
 * component (`CustomScheduledEmailDialogContextDecoratorComponent`) can re-provide a decorated
 * value read from `useScheduledEmailDialogContext()`; it is not a way to run the dialog outside
 * a dashboard.
 *
 * @beta
 */
export const ScheduledEmailDialogContextProvider = ScheduledEmailDialogContext.Provider;

/**
 * Reads the scheduled-email create/edit dialog context.
 *
 * A replacement for the scheduled-email dialog renders inside this context and reads the dialog's widget
 * and insight, the dashboard filter context and export templates it should apply, the scheduled export
 * being edited, the available notification channels, and the create/save/delete callbacks from here.
 *
 * Some members exist to wire internal machinery (`exportParametersByTab`, `commonDateFilterMode`,
 * `dateFiltersModeMap`, `attributeFiltersModeMap`) and are not intended as a customization surface.
 *
 * @beta
 */
export function useScheduledEmailDialogContext(): IScheduledEmailDialogContextValue {
    const ctx = useContext(ScheduledEmailDialogContext);
    if (!ctx) {
        throw new Error(
            "useScheduledEmailDialogContext must be used within ScheduledEmailDialogContextProvider",
        );
    }
    return ctx;
}
