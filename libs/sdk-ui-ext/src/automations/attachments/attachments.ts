// (C) 2026 GoodData Corporation

import { type IUnavailableDashboardReference, layoutWidgets } from "@gooddata/sdk-backend-spi";
import {
    type DashboardAttachmentType,
    type IAutomationMetadataObject,
    type IDashboard,
    type IDashboardLayout,
    type IInsight,
    type IInsightWidget,
    type ObjRef,
    type WidgetAttachmentType,
    insightId,
    insightRef,
    insightVisualizationType,
    isExportDefinitionDashboardRequestPayload,
    isExportDefinitionVisualizationObjectRequestPayload,
    isIdentifierRef,
    isInsightWidget,
    isVisualizationSwitcherWidget,
    objRefToString,
} from "@gooddata/sdk-model";

import { getExportDefinitionObjectKey } from "./exportDefinitionObjectKey.js";

export type AutomationAttachmentKind = "dashboard" | "widget";

export type AutomationAttachmentFormat = DashboardAttachmentType | WidgetAttachmentType;

/**
 * One object (the dashboard or a widget) that an automation sends, with every format it is sent in.
 */
export interface IAutomationAttachment {
    kind: AutomationAttachmentKind;
    id: string;
    title: string;
    formats: AutomationAttachmentFormat[];
    insightId?: string;
}

export interface IAutomationAttachmentItem extends IAutomationAttachment {
    visualizationType?: string;
    /**
     * The user may not read the visualization of this widget, so the list must not name it.
     */
    isRestricted: boolean;
}

export interface IAutomationAttachmentGroup {
    kind: "dashboard" | "widgets" | "tab";
    id: string;
    title?: string;
    items: IAutomationAttachmentItem[];
}

export interface IAttachmentsDashboardTab {
    id: string;
    title: string;
    widgetIds: string[];
}

/**
 * The parts of a dashboard that place and describe its widgets in the attachments list.
 */
export interface IAttachmentsDashboardLayout {
    tabs: IAttachmentsDashboardTab[];
    /**
     * Chart types by widget id.
     */
    widgetVisualizationTypes: Record<string, string>;
    /**
     * Chart types by insight id, for an export that is stored without its widget.
     */
    visualizationTypes: Record<string, string>;
    /**
     * Widgets whose visualization the current user may not read.
     */
    restrictedWidgetIds: string[];
    /**
     * Identifiers of the visualizations the current user may not read, for an export that is stored without its widget.
     */
    restrictedInsightIds: string[];
    /**
     * Widget titles by widget id, for an export that is stored without a title and a file name.
     */
    widgetTitles?: Record<string, string>;
}

const FORMAT_ORDER: Record<AutomationAttachmentKind, AutomationAttachmentFormat[]> = {
    dashboard: ["PDF", "PDF_SLIDES", "PPTX", "XLSX"],
    widget: ["PNG", "PPTX", "PDF", "PDF_TABULAR", "XLSX", "CSV", "CSV_RAW", "HTML"],
};

const FORMAT_EXTENSIONS: Record<AutomationAttachmentFormat, string> = {
    PDF: "pdf",
    PDF_SLIDES: "pdf",
    PDF_TABULAR: "pdf",
    PPTX: "pptx",
    XLSX: "xlsx",
    CSV: "csv",
    CSV_RAW: "csv",
    PNG: "png",
    HTML: "html",
};

export const getAttachmentFormatExtension = (format: AutomationAttachmentFormat): string =>
    `.${FORMAT_EXTENSIONS[format] ?? String(format).toLowerCase()}`;

/**
 * Number of files the automation sends: one per format of each object.
 */
export const getAutomationFilesCount = (automation: IAutomationMetadataObject): number =>
    automation.exportDefinitions?.length ?? 0;

const sortFormats = (
    kind: AutomationAttachmentKind,
    formats: AutomationAttachmentFormat[],
): AutomationAttachmentFormat[] => {
    const order = FORMAT_ORDER[kind];
    const rank = (format: AutomationAttachmentFormat) => {
        const index = order.indexOf(format);
        return index === -1 ? order.length : index;
    };
    return [...formats].sort((a, b) => rank(a) - rank(b));
};

const nonBlank = (value: string | undefined): string | undefined => (value?.trim() ? value : undefined);

export const getAutomationAttachments = (automation: IAutomationMetadataObject): IAutomationAttachment[] => {
    const attachments = new Map<string, IAutomationAttachment>();

    const add = (
        key: string,
        attachment: Omit<IAutomationAttachment, "formats">,
        format: AutomationAttachmentFormat,
    ) => {
        const existing = attachments.get(key);
        if (existing) {
            existing.formats.push(format);
        } else {
            attachments.set(key, { ...attachment, formats: [format] });
        }
    };

    automation.exportDefinitions?.forEach((definition) => {
        const payload = definition.requestPayload;
        if (isExportDefinitionDashboardRequestPayload(payload)) {
            const id = payload.content.dashboard;
            const title =
                nonBlank(automation.dashboard?.id === id ? automation.dashboard.title : undefined) ??
                nonBlank(definition.title) ??
                nonBlank(payload.fileName) ??
                "";
            add(getExportDefinitionObjectKey(definition), { kind: "dashboard", id, title }, payload.format);
        } else if (isExportDefinitionVisualizationObjectRequestPayload(payload)) {
            const { widget, visualizationObject } = payload.content;
            add(
                getExportDefinitionObjectKey(definition),
                {
                    kind: "widget",
                    id: widget || visualizationObject || definition.id,
                    title: nonBlank(definition.title) ?? nonBlank(payload.fileName) ?? "",
                    insightId: visualizationObject,
                },
                payload.format,
            );
        }
    });

    return Array.from(attachments.values()).map((attachment) => ({
        ...attachment,
        formats: sortFormats(attachment.kind, attachment.formats),
    }));
};

interface ILayoutWidget {
    id: string;
    title?: string;
    insight?: ObjRef;
}

const toLayoutWidget = (widget: IInsightWidget): ILayoutWidget => ({
    id: widget.identifier,
    title: widget.title,
    insight: widget.insight,
});

const collectWidgets = (layout: IDashboardLayout | undefined): ILayoutWidget[] => {
    if (!layout) {
        return [];
    }
    return layoutWidgets(layout).flatMap((widget) => {
        if (isVisualizationSwitcherWidget(widget)) {
            return [
                { id: widget.identifier, title: widget.title },
                ...widget.visualizations.map(toLayoutWidget),
            ];
        }
        return isInsightWidget(widget) ? [toLayoutWidget(widget)] : [];
    });
};

export const getAttachmentsDashboardLayout = (
    dashboard: Pick<IDashboard, "tabs" | "layout">,
    insights: IInsight[],
    unavailable: IUnavailableDashboardReference[] = [],
): IAttachmentsDashboardLayout => {
    const tabWidgets = dashboard.tabs?.length
        ? dashboard.tabs.map((tab) => ({
              id: tab.localIdentifier,
              title: tab.title,
              widgets: collectWidgets(tab.layout),
          }))
        : [{ id: "", title: "", widgets: collectWidgets(dashboard.layout) }];

    const tabs: IAttachmentsDashboardTab[] = tabWidgets.map(({ id, title, widgets }) => ({
        id,
        title,
        widgetIds: widgets.map((widget) => widget.id),
    }));

    const visualizationTypes: Record<string, string> = {};
    const typesByInsightRef = new Map<string, string>();
    insights.forEach((insight) => {
        const type = insightVisualizationType(insight);
        visualizationTypes[insightId(insight)] = type;
        typesByInsightRef.set(objRefToString(insightRef(insight)), type);
    });

    const widgetVisualizationTypes: Record<string, string> = {};
    tabWidgets.forEach(({ widgets }) => {
        widgets.forEach(({ id, insight }) => {
            const type = insight && typesByInsightRef.get(objRefToString(insight));
            if (type) {
                widgetVisualizationTypes[id] = type;
            }
        });
    });

    const widgetTitles: Record<string, string> = {};
    tabWidgets.forEach(({ widgets }) => {
        widgets.forEach(({ id, title }) => {
            if (nonBlank(title)) {
                widgetTitles[id] = title!;
            }
        });
    });

    const forbidden = unavailable.filter((entry) => entry.type === "insight" && entry.reason === "forbidden");
    const forbiddenRefs = new Set(forbidden.map((entry) => objRefToString(entry.ref)));
    const restrictedInsightIds = forbidden.flatMap((entry) =>
        isIdentifierRef(entry.ref) ? [entry.ref.identifier] : [],
    );
    const restrictedWidgetIds = tabWidgets.flatMap(({ widgets }) =>
        widgets
            .filter(({ insight }) => insight && forbiddenRefs.has(objRefToString(insight)))
            .map(({ id }) => id),
    );

    return {
        tabs,
        widgetVisualizationTypes,
        visualizationTypes,
        restrictedWidgetIds,
        restrictedInsightIds,
        widgetTitles,
    };
};

// Only CSV exports store the insight; the other formats store the widget id in its place.
const getVisualizationType = (
    attachment: IAutomationAttachment,
    layout: IAttachmentsDashboardLayout | undefined,
): string | undefined =>
    layout?.widgetVisualizationTypes[attachment.id] ??
    (attachment.insightId ? layout?.visualizationTypes[attachment.insightId] : undefined);

const byTitle = (a: IAutomationAttachmentItem, b: IAutomationAttachmentItem) =>
    a.title.localeCompare(b.title);

/**
 * Groups attachments the way the attachment picker lists them: the dashboard first, then the widgets of
 * each tab in tab order and layout order. Without the dashboard layout, the widgets are in one group by name.
 */
export const groupAutomationAttachments = (
    attachments: IAutomationAttachment[],
    layout: IAttachmentsDashboardLayout | undefined,
): IAutomationAttachmentGroup[] => {
    const groups: IAutomationAttachmentGroup[] = [];

    const dashboards = attachments.filter((attachment) => attachment.kind === "dashboard");
    if (dashboards.length > 0) {
        groups.push({
            kind: "dashboard",
            id: "dashboard",
            items: dashboards.map((d) => ({ ...d, isRestricted: false })),
        });
    }

    const widgets: IAutomationAttachmentItem[] = attachments
        .filter((attachment) => attachment.kind === "widget")
        .map((attachment) => ({
            ...attachment,
            title: nonBlank(attachment.title) ?? layout?.widgetTitles?.[attachment.id] ?? attachment.title,
            visualizationType: getVisualizationType(attachment, layout),
            isRestricted:
                !!layout &&
                (layout.restrictedWidgetIds.includes(attachment.id) ||
                    (!!attachment.insightId && layout.restrictedInsightIds.includes(attachment.insightId))),
        }));
    if (widgets.length === 0) {
        return groups;
    }

    const widgetsById = new Map(widgets.map((widget) => [widget.id, widget]));
    const placedIds = new Set<string>();
    const tabGroups = (layout?.tabs ?? []).map((tab) => {
        const items = tab.widgetIds.flatMap((id) => {
            const widget = widgetsById.get(id);
            if (!widget || placedIds.has(id)) {
                return [];
            }
            placedIds.add(id);
            return [widget];
        });
        return { tab, items };
    });
    const unplaced = widgets
        .filter((widget) => !placedIds.has(widget.id))
        .sort((a, b) => Number(a.isRestricted) - Number(b.isRestricted) || byTitle(a, b));

    const hasTabs = (layout?.tabs.length ?? 0) > 1;
    if (hasTabs) {
        tabGroups.forEach(({ tab, items }) => {
            if (items.length > 0) {
                groups.push({ kind: "tab", id: `tab:${tab.id}`, title: tab.title, items });
            }
        });
        if (unplaced.length > 0) {
            groups.push({ kind: "widgets", id: "widgets", items: unplaced });
        }
        return groups;
    }

    groups.push({
        kind: "widgets",
        id: "widgets",
        items: [...tabGroups.flatMap(({ items }) => items), ...unplaced],
    });
    return groups;
};
