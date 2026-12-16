// (C) 2019-2026 GoodData Corporation

import { type ComponentType, type KeyboardEvent, type ReactNode, type Ref } from "react";

import {
    type DashboardAttachmentType,
    type FilterContextItem,
    type IAutomationMetadataObjectDefinition,
    type IExportDefinitionVisualizationObjectSettings,
    type IExportTemplate,
    type IdentifierRef,
    type ObjRef,
    type ParameterValue,
    type WeekStart,
    type WidgetAttachmentType,
} from "@gooddata/sdk-model";
import { type ISlotProps } from "@gooddata/sdk-ui-kit";

import { type IAutomationFiltersTab } from "../../../model/store/filtering/types.js";
import { type IScheduledEmailDialogAttachmentOptionGroup } from "../contexts/ScheduledEmailDialogContext.js";
import {
    type IAutomationParameter,
    type IAvailableAutomationParameter,
} from "../shared/automationFilters/automationParameters.js";
import {
    type IAutomationDialogActionBarProps,
    type IAutomationDialogDestinationProps,
    type IAutomationDialogFiltersProps,
    type IAutomationDialogHeaderProps,
    type IAutomationDialogRecipientsProps,
} from "../shared/slots/types.js";
import {
    type IAutomationDialogCallbacks,
    type IAutomationManagementDialogCallbacks,
} from "../shared/types.js";

///
/// Component props
///

/**
 * Props of the scheduled-email create/edit dialog, accepted by `ScheduledEmailDialogComponent`.
 *
 * Extends {@link IAutomationDialogCallbacks} — the dialog carries no data props; it reads its
 * data from `useScheduledEmailDialogContext()` instead.
 *
 * @beta
 */
export interface IScheduledEmailDialogProps extends IAutomationDialogCallbacks {
    /**
     * Callback to be called, when user goes back to the scheduled email management dialog.
     */
    onBack?: () => void;
}

/**
 * Props of the default scheduled email dialog's header region (the title input row).
 *
 * @beta
 */
export interface IScheduledEmailDialogHeaderProps extends IAutomationDialogHeaderProps {
    /**
     * Called on key-down inside the title input.
     */
    onTitleKeyDown: (event: KeyboardEvent) => void;

    /**
     * Called when the header's back button is pressed.
     */
    onBack?: () => void;
}

/**
 * The exact props the default dialog renders its header with, including the dialog's
 * initial-focus ref.
 *
 * @beta
 */
export type ScheduledEmailDialogHeaderDefaultProps = IScheduledEmailDialogHeaderProps & {
    ref?: Ref<HTMLInputElement>;
};

/**
 * Props of the default scheduled email dialog's filters region (the Filters tab content).
 *
 * @remarks
 * The region is bimodal: whenever `filtersByTab` is present with more than one tab, the by-tab
 * members (`filtersByTab` and the `*ByTab` parameter family) drive rendering and the flat
 * handlers are unused; otherwise the flat members drive it and the by-tab members are unused.
 * `defaultProps` always carries both families so a wrap stays faithful in either mode.
 *
 * @beta
 */
export interface IScheduledEmailDialogFiltersProps extends IAutomationDialogFiltersProps {
    /**
     * Whether the schedule stores its own filters instead of using the latest saved dashboard
     * filters.
     */
    storeFilters: boolean;

    /**
     * Toggles filter (and parameter) persistence. The current filters must be passed back —
     * flat mode as `(value, selectedFilters, undefined)`, by-tab mode as
     * `(value, undefined, editedFiltersByTab)`; calling it with the value alone leaves the
     * draft's export definitions out of sync with the toggle.
     */
    onStoreFiltersChange: (
        value: boolean,
        filters?: FilterContextItem[],
        filtersByTab?: Record<string, FilterContextItem[]>,
    ) => void;

    /**
     * Whether the schedule targets the whole dashboard (shows the store-filters checkbox)
     * rather than a single widget.
     */
    isDashboardAutomation: boolean;

    /**
     * Filters structured per dashboard tab; when present with more than one tab, the region
     * renders in by-tab mode.
     */
    filtersByTab?: IAutomationFiltersTab[];

    /**
     * Edited filter selection per tab.
     */
    editedFiltersByTab?: Record<string, FilterContextItem[]>;

    /**
     * Replaces a tab's filter selection with the complete updated record.
     */
    onFiltersByTabChange?: (filtersByTab: Record<string, FilterContextItem[]>) => void;

    /**
     * Parameter chips per tab (by-tab mode).
     */
    parametersByTab?: Record<string, IAutomationParameter[]>;

    /**
     * Addable workspace parameters per tab (by-tab mode).
     */
    availableParametersByTab?: Record<string, IAvailableAutomationParameter[]>;

    /**
     * Called when a parameter is added in a tab section (by-tab mode).
     */
    onParameterAddByTab?: (tabId: string, ref: IdentifierRef) => void;

    /**
     * Called when a parameter chip's value is edited in a tab section (by-tab mode).
     */
    onParameterChangeByTab?: (tabId: string, ref: IdentifierRef, value: ParameterValue) => void;

    /**
     * Called when a parameter chip is removed in a tab section (by-tab mode).
     */
    onParameterDeleteByTab?: (tabId: string, ref: IdentifierRef) => void;

    /**
     * Whether workspace parameters are enabled; adjusts the store-filters tooltip copy.
     */
    parametersEnabled?: boolean;
}

/**
 * A timezone selection of the schedule dialog's "Time zone" section.
 *
 * `shouldSave` decides whether the value is baked into the export definitions. Values the backend
 * derives itself at run time are displayed but not saved: the Default option of a dashboard
 * schedule (id undefined; persisted dashboard configuration → settings hierarchy) and a widget
 * schedule showing the settings-hierarchy resolution (concrete id). Everything the backend cannot
 * derive is saved: the view-mode override and browser resolution always, the dashboard's stored
 * configuration for widget schedules, and any timezone picked manually in the dropdown.
 *
 * @beta
 */
export interface IScheduleTimezoneSelection {
    /**
     * Selected timezone (IANA ID); undefined represents the Default option.
     */
    id: string | undefined;

    /**
     * Whether the selection is baked into the export definitions or left for the backend to
     * derive at run time.
     */
    shouldSave: boolean;
}

/**
 * Props of the default scheduled email dialog's "Time zone" section (the export-content timezone
 * picker on the General tab; unrelated to the schedule cron timezone).
 *
 * @beta
 */
export interface IScheduledEmailDialogTimezoneProps {
    /**
     * Whether the dialog schedules a single-widget export. Widget schedules always show a concrete
     * resolved timezone — they have no Default option, because the backend cannot derive anything
     * dashboard-scoped for them.
     */
    isWidget: boolean;

    /**
     * Current selection; an undefined id is the Default option (dashboard schedules only).
     */
    selection: IScheduleTimezoneSelection;

    /**
     * Concrete timezone the Default option currently resolves to (display only).
     */
    defaultResolvedTimezone: string | undefined;

    /**
     * Called with the picked timezone; undefined selects the Default option.
     */
    onTimezoneChange: (timezoneId: string | undefined) => void;
}

/**
 * The exact props the default dialog renders its "Time zone" section with.
 *
 * @beta
 */
export type ScheduledEmailDialogTimezoneDefaultProps = IScheduledEmailDialogTimezoneProps;

/**
 * Props of the default scheduled email dialog's destination region.
 *
 * @beta
 */
export interface IScheduledEmailDialogDestinationProps extends IAutomationDialogDestinationProps {
    /**
     * True when the schedule being edited has lost its destination: the backend clears it when somebody
     * deletes the destination. The region then says so and asks for another one.
     */
    isNotificationChannelDeleted?: boolean;
}

/**
 * Props of the default scheduled email dialog's recipients region.
 *
 * @beta
 */
export interface IScheduledEmailDialogRecipientsProps extends IAutomationDialogRecipientsProps {
    /**
     * Submits the dialog from the recipients input. The default dialog always supplies it.
     */
    onKeyDownSubmit: (e: KeyboardEvent) => void;
}

/**
 * Props of the scheduled-export dialog's recurrence field.
 *
 * @beta
 */
export interface IScheduledEmailDialogRecurrenceProps {
    /**
     * First-run date the cron editor is anchored to.
     */
    startDate: Date;
    /**
     * The draft's cron expression.
     */
    cronExpression: string;
    /**
     * Human-readable description of the cron expression, when the draft carries one.
     */
    cronDescription?: string;
    /**
     * Display-only timezone label shown in the occurrence description.
     */
    timezone: string;
    /**
     * Date format used by the first-run date picker.
     */
    dateFormat: string;
    /**
     * Locale of the recurrence editor.
     */
    locale: string;
    /**
     * First day of the week in the date picker.
     */
    weekStart: WeekStart;
    /**
     * Whether the hourly recurrence option is offered.
     */
    allowHourlyRecurrence: boolean;
    /**
     * Hides GoodData-specific copy when white-labeled.
     */
    isWhiteLabeled: boolean;
    /**
     * Closes the recurrence dropdowns when the dialog body scrolls.
     */
    closeDropdownsOnParentScroll: boolean;
    /**
     * Sets the cron expression and first run; `isValid` is the recurrence form's own verdict.
     */
    onChange: (cronExpression: string, startDate: Date | null, isValid: boolean) => void;
    /**
     * Key-down handler; the dialog submits on Enter through it.
     */
    onKeyDownSubmit: (event: KeyboardEvent) => void;
}

/**
 * Props of the scheduled-export dialog's subject field.
 *
 * @beta
 */
export interface IScheduledEmailDialogSubjectProps {
    /**
     * Dashboard title, used as the subject placeholder (truncated to the title max length).
     */
    dashboardTitle: string;
    /**
     * The export draft; the field renders `details.subject`.
     */
    editedAutomation: IAutomationMetadataObjectDefinition;
    /**
     * Disables submit-on-Enter while the dialog is not submittable.
     */
    isSubmitDisabled?: boolean;
    /**
     * Sets the e-mail subject; `isValid` is the field's own length verdict.
     */
    onChange: (value: string, isValid: boolean) => void;
    /**
     * Called on Enter when submit is not disabled.
     */
    onKeyDownSubmit: () => void;
}

/**
 * Props of the scheduled-export dialog's message field.
 *
 * @beta
 */
export interface IScheduledEmailDialogMessageProps {
    /**
     * The e-mail message text.
     */
    value: string;
    /**
     * Sets the e-mail message; `isValid` is the field's own length verdict.
     */
    onChange: (value: string, isValid: boolean) => void;
}

/**
 * Props of the scheduled-export dialog's evaluation-mode checkbox.
 *
 * @beta
 */
export interface IScheduledEmailDialogEvaluationModeProps {
    /**
     * Whether the evaluation mode is SHARED.
     */
    isShared: boolean;
    /**
     * Switches between a shared and a per-recipient evaluation of the export.
     */
    onChange: (isShared: boolean) => void;
}

/**
 * Props of the scheduled-export dialog's dashboard-attachments field.
 *
 * @beta
 */
export interface IScheduledEmailDialogDashboardAttachmentsProps {
    /**
     * The selected export formats.
     */
    selectedAttachments: DashboardAttachmentType[];
    /**
     * Dashboard filters the export is scoped to; the control passes them back as the second
     * argument of every {@link IScheduledEmailDialogDashboardAttachmentsProps.onDashboardAttachmentsChange}
     * call.
     */
    dashboardFilters?: FilterContextItem[];
    /**
     * When true and at least one attachment is selected, the control shows the notice that
     * exports do not reflect cross-filtering.
     */
    isCrossFiltering: boolean;
    /**
     * Replaces the selected dashboard export formats. Called with the complete new selection and
     * the current {@link IScheduledEmailDialogDashboardAttachmentsProps.dashboardFilters}.
     */
    onDashboardAttachmentsChange: (formats: DashboardAttachmentType[], filters?: FilterContextItem[]) => void;
    /**
     * XLSX export settings shown in the attachment's settings editor.
     */
    xlsxSettings: IExportDefinitionVisualizationObjectSettings;
    /**
     * Sets the XLSX export settings.
     */
    onXlsxSettingsChange: (settings: IExportDefinitionVisualizationObjectSettings) => void;
    /**
     * Whether the slide-based formats (PPTX, PDF slides) are offered; when false they are
     * excluded from the add-attachment options.
     */
    isSlidesExportEnabled: boolean;
    /**
     * Whether the user can export tabular data; when false, the tabular format (XLSX) is not
     * offered. A schedule saved with it keeps it listed, so that it can be removed. Defaults to true.
     */
    isTabularExportEnabled?: boolean;
    /**
     * Export templates offered in the template picker of the slide-based formats.
     */
    exportTemplates?: IExportTemplate[];
    /**
     * The template chosen per slide-based format; undefined where the default template applies.
     */
    slidesTemplateIds?: { PPTX?: string; PDF_SLIDES?: string; PDF?: string };
    /**
     * Sets the export template of one slide-based format.
     */
    onSlidesTemplateIdChange?: (
        templateId: string | undefined,
        format: "PPTX" | "PDF_SLIDES" | "PDF",
    ) => void;
}

/**
 * Props of the scheduled-export dialog's widget-attachments field.
 *
 * @beta
 */
export interface IScheduledEmailDialogWidgetAttachmentsProps {
    /**
     * The selected export formats.
     */
    selectedAttachments: WidgetAttachmentType[];
    /**
     * Replaces the selected widget export formats with the complete new selection.
     */
    onWidgetAttachmentsChange: (formats: WidgetAttachmentType[]) => void;
    /**
     * XLSX export settings shown in the attachment's settings editor.
     */
    xlsxSettings: IExportDefinitionVisualizationObjectSettings;
    /**
     * Sets the XLSX export settings.
     */
    onXlsxSettingsChange: (settings: IExportDefinitionVisualizationObjectSettings) => void;
    /**
     * Tabular-PDF export settings shown in the attachment's settings editor.
     */
    pdfSettings: IExportDefinitionVisualizationObjectSettings;
    /**
     * Sets the tabular-PDF export settings.
     */
    onPdfSettingsChange: (settings: IExportDefinitionVisualizationObjectSettings) => void;
    /**
     * CSV export settings shown in the attachment's settings editor.
     */
    csvSettings: IExportDefinitionVisualizationObjectSettings;
    /**
     * Sets the CSV export settings.
     */
    onCsvSettingsChange: (settings: IExportDefinitionVisualizationObjectSettings) => void;
    /**
     * Raw-CSV export settings shown in the attachment's settings editor.
     */
    csvRawSettings: IExportDefinitionVisualizationObjectSettings;
    /**
     * Sets the raw-CSV export settings.
     */
    onCsvRawSettingsChange: (settings: IExportDefinitionVisualizationObjectSettings) => void;
    /**
     * CSV delimiter the CSV attachments inherit when they do not set their own; shown next to the
     * "Inherit" option of the delimiter picker.
     */
    inheritedCsvDelimiter?: string;
    /**
     * Whether the slide-based formats (PPTX, PDF) are offered; when false they are excluded
     * from the add-attachment options.
     */
    isSlidesExportEnabled: boolean;
    /**
     * When true, formats without an accessible rendering (PDF_TABULAR) are excluded from the
     * add-attachment options.
     */
    isAccessibilityModeEnabled: boolean;
    /**
     * Whether raw exports are turned on; when false, CSV_RAW is not offered. A schedule saved with
     * it keeps it listed, so that it can be removed. Defaults to true.
     */
    isRawExportEnabled?: boolean;
    /**
     * Whether the user can export tabular data; when false, the tabular formats (PDF_TABULAR, XLSX,
     * CSV, CSV_RAW) are not offered. A schedule saved with them keeps them listed, so that they can
     * be removed. Defaults to true.
     */
    isTabularExportEnabled?: boolean;
    /**
     * Whether the widget's visualization is a table; when false, PDF_TABULAR is not offered. A
     * schedule saved with it keeps it listed, so that it can be removed. Defaults to true.
     */
    isTabularPdfSupported?: boolean;
    /**
     * Whether the widget's visualization supports data export; when false, XLSX, CSV and CSV_RAW
     * are not offered. A schedule saved with them keeps them listed, so that they can be removed.
     * Defaults to true.
     */
    isDataExportSupported?: boolean;
    /**
     * Export templates offered in the template picker of the slide-based formats.
     */
    exportTemplates?: IExportTemplate[];
    /**
     * The template chosen per slide-based format; undefined where the default template applies.
     */
    slidesTemplateIds?: { PPTX?: string; PDF_SLIDES?: string; PDF?: string };
    /**
     * Sets the export template of one slide-based format.
     */
    onSlidesTemplateIdChange?: (
        templateId: string | undefined,
        format: "PPTX" | "PDF_SLIDES" | "PDF",
    ) => void;
}

/**
 * An export format of a scheduled export attachment: a dashboard format or a widget format.
 *
 * @beta
 */
export type ScheduledEmailDialogAttachmentFormat = DashboardAttachmentType | WidgetAttachmentType;

/**
 * Export settings of one attachment, by the format they belong to.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachmentSettings {
    /**
     * Settings of the XLSX export (merge headers, export info).
     */
    XLSX?: IExportDefinitionVisualizationObjectSettings;
    /**
     * Settings of the tabular PDF export (page size, orientation, export info).
     */
    PDF_TABULAR?: IExportDefinitionVisualizationObjectSettings;
    /**
     * Settings of the formatted CSV export (delimiter).
     */
    CSV?: IExportDefinitionVisualizationObjectSettings;
    /**
     * Settings of the raw CSV export (delimiter).
     */
    CSV_RAW?: IExportDefinitionVisualizationObjectSettings;
}

/**
 * Export templates of one attachment, by the slide-based format they belong to; undefined where the
 * default template applies.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachmentTemplateIds {
    /**
     * Template of the slide deck (.pptx) of the dashboard or of the single slide (.pptx) of a widget.
     */
    PPTX?: string;
    /**
     * Template of the slide deck (.pdf) of the dashboard.
     */
    PDF_SLIDES?: string;
    /**
     * Template of the single slide (.pdf) of a widget.
     */
    PDF?: string;
}

/**
 * One attachment of a scheduled export: the dashboard or one widget, with the formats sent for it.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachment {
    /**
     * Identifies the attachment in {@link IScheduledEmailDialogAttachmentsProps.onAttachmentChange} and
     * {@link IScheduledEmailDialogAttachmentsProps.onAttachmentRemove}.
     */
    id: string;
    /**
     * Whether the attachment is the dashboard or a widget.
     */
    type: "dashboard" | "widget";
    /**
     * Reference of the widget, which matches the `widget.ref` of its entry in
     * `useScheduledEmailDialogContext().attachmentWidgets`; undefined for the dashboard and for a widget
     * that is not on the dashboard.
     */
    widgetRef?: ObjRef;
    /**
     * Title of the dashboard or the widget.
     */
    title: string;
    /**
     * Visualization type of the widget's insight, for example "table"; undefined for the dashboard
     * and for a widget whose insight is not known.
     */
    visualizationType?: string;
    /**
     * Every format the schedule sends for the object, the hidden ones included.
     */
    formats: ScheduledEmailDialogAttachmentFormat[];
    /**
     * The formats the attachment shows: {@link IScheduledEmailDialogAttachment.formats} without the
     * ones hidden by workspace settings, in the order of {@link IScheduledEmailDialogAttachment.selectableFormats}.
     */
    visibleFormats: ScheduledEmailDialogAttachmentFormat[];
    /**
     * The formats offered for the object, plus the visible saved formats that are no longer offered,
     * so that they can be removed. A widget that is not on the dashboard, or whose insight is not
     * loaded, offers only its saved formats.
     */
    selectableFormats: ScheduledEmailDialogAttachmentFormat[];
    /**
     * Settings of the formats that have them, with their defaults.
     */
    settings: Required<IScheduledEmailDialogAttachmentSettings>;
    /**
     * The export template chosen per slide-based format.
     */
    slidesTemplateIds: IScheduledEmailDialogAttachmentTemplateIds;
}

/**
 * A change of one attachment's formats and settings.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachmentChange {
    /**
     * The complete new selection of formats, the hidden saved ones included.
     */
    formats: ScheduledEmailDialogAttachmentFormat[];
    /**
     * Settings to apply to the formats of the attachment.
     */
    settings?: IScheduledEmailDialogAttachmentSettings;
    /**
     * Export templates to apply to the slide-based formats of the attachment.
     */
    slidesTemplateIds?: IScheduledEmailDialogAttachmentTemplateIds;
}

/**
 * Props of the scheduled-export dialog's attachments field that lists one attachment per object (the
 * dashboard or a widget), each with its own formats and settings.
 *
 * @beta
 */
export interface IScheduledEmailDialogAttachmentsProps {
    /**
     * The attachments, the dashboard first, then the widgets in tab order and layout order.
     */
    attachments: IScheduledEmailDialogAttachment[];
    /**
     * Replaces the formats of one attachment and applies its settings.
     */
    onAttachmentChange: (attachmentId: string, change: IScheduledEmailDialogAttachmentChange) => void;
    /**
     * Removes one attachment with all its formats.
     */
    onAttachmentRemove: (attachmentId: string) => void;
    /**
     * Export templates offered in the template picker of the slide-based formats.
     */
    exportTemplates?: IExportTemplate[];
    /**
     * When true and the dashboard is attached, the field shows the notice that exports do not
     * reflect cross-filtering.
     */
    isCrossFiltering: boolean;
    /**
     * The objects the add button offers: the dashboard group, then the widget groups. Without them the
     * field has no add button.
     */
    attachmentOptionGroups?: IScheduledEmailDialogAttachmentOptionGroup[];
    /**
     * Sets which of the offered objects the schedule sends. A newly selected dashboard is added as
     * Snapshot (.pdf). A new widget copies the formats of the most recently added widget. An offered
     * object left out is removed. Attachments that are not offered stay as they are.
     */
    onAttachmentsSelect?: (attachmentIds: string[]) => void;
    /**
     * CSV delimiter the CSV attachments inherit when they do not set their own; shown next to the
     * "Inherit" option of the delimiter picker.
     */
    inheritedCsvDelimiter?: string;
}

/**
 * Section-level overrides of the default scheduled email dialog.
 *
 * Define slot components at module scope, not inline in a render — an inline component remounts
 * on every render.
 *
 * @beta
 */
export interface IScheduledEmailDialogSlots {
    /**
     * Wraps or replaces the dialog header (the title input row). Must have a stable reference
     * identity — see {@link @gooddata/sdk-ui-kit#ISlotProps}.
     */
    Header?: ComponentType<ISlotProps<ScheduledEmailDialogHeaderDefaultProps>>;

    /**
     * Wraps or replaces the Filters tab content (the filter and parameter chips). Must have a
     * stable reference identity — see {@link @gooddata/sdk-ui-kit#ISlotProps}.
     *
     * Renders only in the fully rendered dialog **and only while the Filters tab is selected**:
     * not while the dialog context reports loading, not while the stale-filters confirmation
     * step is shown, and not on the General tab. The dialog opens on the General tab, so the
     * slot is not mounted initially, and it unmounts — losing any local state — on every switch
     * away from the Filters tab.
     *
     * A replacement takes over computing the next filters array: `onFiltersChange` /
     * `onFiltersByTabChange` expect the complete selection, and `onStoreFiltersChange` must be
     * passed the current filters — see {@link IScheduledEmailDialogFiltersProps}.
     */
    Filters?: ComponentType<ISlotProps<IScheduledEmailDialogFiltersProps>>;

    /**
     * Wraps or replaces the "Time zone" section on the General tab. Must have a stable reference
     * identity — see {@link @gooddata/sdk-ui-kit#ISlotProps}.
     *
     * Renders only when the dialog shows the section at all: the dashboard-timezone feature is
     * enabled and the dashboard allows the view-mode timezone override. When the section is
     * hidden, the slot is not rendered either.
     */
    Timezone?: ComponentType<ISlotProps<ScheduledEmailDialogTimezoneDefaultProps>>;

    /**
     * Wraps or replaces the dialog's destination region (the notification-channel select on the
     * General tab). Must have a stable reference identity — see {@link @gooddata/sdk-ui-kit#ISlotProps}.
     *
     * Renders only in the fully rendered dialog **and only while the General tab is selected**:
     * not while the dialog context reports loading, and not while the stale-filters confirmation
     * step is shown. It unmounts — losing any local state — on every switch to the Filters tab.
     */
    Destination?: ComponentType<ISlotProps<IScheduledEmailDialogDestinationProps>>;

    /**
     * Wraps or replaces the dialog's recipients region on the General tab. Must have a stable
     * reference identity — see {@link @gooddata/sdk-ui-kit#ISlotProps}.
     *
     * Renders only in the fully rendered dialog **and only while the General tab is selected**:
     * not while the dialog context reports loading, and not while the stale-filters confirmation
     * step is shown. It unmounts — losing any local state — on every switch to the Filters tab.
     * It is not rendered either while the selected notification channel has no recipients
     * (Amazon S3).
     */
    Recipients?: ComponentType<ISlotProps<IScheduledEmailDialogRecipientsProps>>;

    /**
     * Wraps or replaces the dialog's action bar (the footer row: documentation link, Delete in
     * edit mode, Cancel and the submit button). Must have a stable reference identity — see
     * {@link @gooddata/sdk-ui-kit#ISlotProps}.
     *
     * Renders only in the fully rendered dialog: not while the dialog context reports loading
     * (the loading dialog keeps its own footer), and not while the stale-filters confirmation
     * step is shown. Unlike the Filters and Destination slots it renders on **both** tabs — the
     * footer is tab-independent.
     *
     * A replacement that does not render `Default` loses the submit button's Enter-key detection
     * id (Enter no longer submits), the validation aria wiring, and the default row's ordering.
     * Wraps that render `<Default {...defaultProps} />` keep everything; note the Enter-key path
     * invokes the dialog's own submit handler and disabled state, so `defaultProps` overrides
     * affect the buttons only.
     */
    ActionBar?: ComponentType<ISlotProps<IAutomationDialogActionBarProps>>;
}

/**
 * Props of {@link DefaultScheduledEmailDialog}.
 *
 * @remarks
 * Extends the shared {@link IScheduledEmailDialogProps} with customization only the default implementation
 * supports. Slots render only in the fully rendered dialog: not while the dialog context reports
 * loading, and not while the stale-filters confirmation step is shown. The Filters slot
 * additionally renders only while the Filters tab is selected; the Destination and Recipients
 * slots only while the General tab is — see {@link IScheduledEmailDialogSlots}.
 *
 * @beta
 */
export interface IDefaultScheduledEmailDialogProps extends IScheduledEmailDialogProps {
    /**
     * Section-level overrides. Each slot receives `{ Default, defaultProps }` — `Default` is the region's
     * exported render component ({@link DefaultScheduledEmailDialogHeader} for `Header`, and so on) and `defaultProps` the
     * return of the region's props hook ({@link useScheduledEmailDialogHeaderProps}) — and may render its own content
     * (replace) or `<Default {...defaultProps} />` inside its own markup (wrap).
     *
     * @example
     * The dialog is reached through the `Dashboard` component override; define slot components at
     * module scope (see {@link @gooddata/sdk-ui-kit#ISlotProps}):
     * ```tsx
     * function RecipientsWithNote({ Default, defaultProps }: ISlotProps<IScheduledEmailDialogRecipientsProps>) {
     *     return (
     *         <>
     *             <Default {...defaultProps} />
     *             <Note>External recipients receive a public link.</Note>
     *         </>
     *     );
     * }
     *
     * <Dashboard
     *     ScheduledEmailDialogComponent={(props) => (
     *         <DefaultScheduledEmailDialog {...props} slots={{ Recipients: RecipientsWithNote }} />
     *     )}
     * />;
     * ```
     */
    slots?: IScheduledEmailDialogSlots;

    /**
     * Content rendered as the first child of the dialog's scrollable content area, above the
     * form. Rendered only in the fully rendered dialog: not while the dialog context reports
     * loading, and not while the stale-filters confirmation step is shown. Rendered on both
     * tabs — it is a content-area child, not a tab child.
     */
    topContent?: ReactNode;

    /**
     * Content rendered as the last child of the dialog's scrollable content area, below the
     * form. Same rendering conditions as {@link IDefaultScheduledEmailDialogProps.topContent}.
     * Rendered on both tabs — it is a content-area child, not a tab child.
     */
    bottomContent?: ReactNode;
}

/**
 * Props of {@link ScheduledEmailDialogShell}.
 *
 * @beta
 */
export interface IScheduledEmailDialogShellProps extends Pick<
    IScheduledEmailDialogProps,
    "onCancel" | "onBack" | "onDeleteSuccess" | "onDeleteError"
> {
    /**
     * The dialog's single save — `handleSaveScheduledEmail` of the caller's
     * {@link useSaveScheduledEmailToBackend} instance. Drives the footer's submit button, the Enter key on
     * it, and the header's Enter-to-submit. The shell does not own the save hook, so the caller's own Enter
     * handlers — {@link useScheduledEmailSubmitOnEnter} — share the same instance. Create the hook instance
     * only once the dialog's data has first loaded — the state hooks throw before then.
     */
    onSubmit: () => void;

    /**
     * `isSavingScheduledEmail` of the same instance: disables submit and Delete and shows the footer's
     * progress indicator.
     */
    isSaving: boolean;

    /**
     * `savingErrorMessage` of the same instance; shown as the body's error message, ahead of the form's
     * validation message.
     */
    savingErrorMessage?: string;

    /**
     * Header, action-bar and Filters-tab overrides — the Level 1 slot contract
     * ({@link IScheduledEmailDialogSlots.Header}, {@link IScheduledEmailDialogSlots.ActionBar},
     * {@link IScheduledEmailDialogSlots.Filters}): each slot receives `{ Default, defaultProps }` with the
     * shell's live values. Slot components need a stable reference identity — see
     * {@link @gooddata/sdk-ui-kit#ISlotProps}. `Filters` is ignored when `filtersTabContent` is passed. The
     * General-tab regions have no slot here: place their blocks ({@link ScheduledEmailDialogDestination} and
     * siblings) as children instead.
     */
    slots?: Pick<IScheduledEmailDialogSlots, "Header" | "ActionBar" | "Filters">;

    /**
     * Rendered first inside the dialog's scrollable content area, above the selected tab's content.
     */
    topContent?: ReactNode;

    /**
     * Rendered last inside the scrollable content area, below the selected tab's content.
     */
    bottomContent?: ReactNode;

    /**
     * The General tab's content: the regions and fields, in the caller's order. Rendered only while the
     * General tab is selected; not mounted while `useScheduledEmailDialogContext().isLoading` is true (the
     * shell shows its loading skeleton — on scheduled email the ordinary path while a widget export's
     * filters load) or while the stale-filters confirmation step is shown.
     */
    children?: ReactNode;

    /**
     * The Filters tab's content. Defaults to the dialog's filters region ({@link DefaultScheduledEmailDialogFilters}
     * with {@link useScheduledEmailDialogFiltersProps}, or the `Filters` slot). Rendered only while the Filters
     * tab is selected. An explicit `null` counts as provided and renders an empty Filters tab.
     */
    filtersTabContent?: ReactNode;
}

/**
 * Props of the scheduled-email management dialog, accepted by `ScheduledEmailManagementDialogComponent`.
 *
 * Alias of {@link IAutomationManagementDialogCallbacks} — the dialog carries no data props; it
 * reads its data from `useScheduledEmailManagementDialogContext()` instead.
 *
 * @beta
 */
export type IScheduledEmailManagementDialogProps = IAutomationManagementDialogCallbacks;

///
/// Custom component types
///

/**
 * Type of a replacement for the scheduled-email create/edit dialog — the shape expected by the
 * `ScheduledEmailDialogComponent` dashboard prop.
 *
 * @beta
 */
export type CustomScheduledEmailDialogComponent = ComponentType<IScheduledEmailDialogProps>;

/**
 * Decorates the data the scheduled-email create/edit dialog reads.
 *
 * The dashboard mounts this component between the connector-provided dialog context and the
 * dialog's state model, so the value it re-provides is what both the default dialog and the
 * state seeding read — a wholesale `ScheduledEmailDialogComponent` replacement sees it too.
 * Read the current value with `useScheduledEmailDialogContext()`, decorate the members to
 * adjust, and re-provide via `ScheduledEmailDialogContextProvider`:
 *
 * @example
 * ```tsx
 * function ChannelsDecorator({ children }: { children?: ReactNode }) {
 *     const ctx = useScheduledEmailDialogContext();
 *     const notificationChannels = useMyFilteredChannels(ctx.notificationChannels);
 *     const decorated = useMemo(() => ({ ...ctx, notificationChannels }), [ctx, notificationChannels]);
 *     return (
 *         <ScheduledEmailDialogContextProvider value={decorated}>
 *             {children}
 *         </ScheduledEmailDialogContextProvider>
 *     );
 * }
 * // <Dashboard ScheduledEmailDialogContextDecoratorComponent={ChannelsDecorator} />
 * ```
 *
 * Pass `isLoading` through untouched. On scheduled email the loading state is on the ordinary
 * path — a widget export renders while its filters load — so a decorator that overrides it
 * corrupts the draft seed on every such open, not in an edge case. Define the decorator outside
 * render, or the dialog remounts (and reseeds) on every parent render.
 *
 * The contract: change the data, not what it means — every member keeps its documented meaning.
 * The dialog does not check the decorated value; when you override a member, everything that
 * reads it is your responsibility. Spread the value you read (`{ ...ctx, member }`) so the other
 * members pass through. Wrap functions instead of replacing them. Do not touch members marked as
 * internal machinery.
 *
 * @beta
 */
export type CustomScheduledEmailDialogContextDecoratorComponent = ComponentType<{
    children?: ReactNode;
}>;

/**
 * Type of a replacement for the scheduled-email management dialog — the shape expected by the
 * `ScheduledEmailManagementDialogComponent` dashboard prop.
 *
 * @beta
 */
export type CustomScheduledEmailManagementDialogComponent =
    ComponentType<IScheduledEmailManagementDialogProps>;

/**
 * Decorates the data the scheduled email management dialog reads.
 *
 * The dashboard mounts this component between the connector-provided management dialog context and
 * the resolved management dialog component (default or replacement), so the value it re-provides is
 * what the dialog reads. Read the current value with `useScheduledEmailManagementDialogContext()`,
 * decorate the members to adjust, and re-provide via
 * `ScheduledEmailManagementDialogContextProvider`:
 *
 * @example
 * ```tsx
 * function SchedulesListDecorator({ children }: { children?: ReactNode }) {
 *     const ctx = useScheduledEmailManagementDialogContext();
 *     const { schedules, loading } = useMySelfFetchedSchedules(ctx.automations);
 *     const decorated = useMemo(
 *         () => ({ ...ctx, automations: schedules, isLoading: ctx.isLoading || loading }),
 *         [ctx, schedules, loading],
 *     );
 *     return (
 *         <ScheduledEmailManagementDialogContextProvider value={decorated}>
 *             {children}
 *         </ScheduledEmailManagementDialogContextProvider>
 *     );
 * }
 * // <Dashboard ScheduledEmailManagementDialogContextDecoratorComponent={SchedulesListDecorator} />
 * ```
 *
 * The management dialog has no state seeding — it renders from the context on every change, so a
 * decorator may replace `automations` or extend `isLoading` (as above). Extend `isLoading` only
 * as `ctx.isLoading || yourOwnLoading`, never force it: forced false shows the list before its
 * data arrives, forced true hides it forever. `isLoading` here may also cover a widget-filters
 * load while a widget-scoped create/edit dialog is open — deliberately broader than the alerting
 * management context's automations-only flag. Define the decorator outside render, or the dialog
 * remounts on every parent render.
 *
 * The contract: change the data, not what it means — every member keeps its documented meaning.
 * The dialog does not check the decorated value; when you override a member, everything that
 * reads it is your responsibility. Spread the value you read (`{ ...ctx, member }`) so the other
 * members pass through. Wrap functions instead of replacing them. Do not touch members marked as
 * internal machinery.
 *
 * @beta
 */
export type CustomScheduledEmailManagementDialogContextDecoratorComponent = ComponentType<{
    children?: ReactNode;
}>;
