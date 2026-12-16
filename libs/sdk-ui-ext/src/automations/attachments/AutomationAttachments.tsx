// (C) 2026 GoodData Corporation

import { type MouseEvent, useId, useMemo, useRef, useState } from "react";

import { type IntlShape, type MessageDescriptor, useIntl } from "react-intl";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import { useCancelablePromise, useWorkspace } from "@gooddata/sdk-ui";
import {
    type IconType,
    UiIcon,
    UiPopover,
    UiSkeleton,
    UiTooltip,
    useCloseOnEscape,
    useUiAsyncTableCellControlTabIndex,
} from "@gooddata/sdk-ui-kit";

import { bem } from "../../notificationsPanel/bem.js";
import { messages } from "../messages.js";
import { getWorkspaceId, isAutomationRestricted } from "../utils.js";

import {
    type AutomationAttachmentFormat,
    type AutomationAttachmentKind,
    type IAutomationAttachment,
    type IAutomationAttachmentGroup,
    type IAutomationAttachmentItem,
    getAttachmentFormatExtension,
    getAutomationAttachments,
    getAutomationFilesCount,
    groupAutomationAttachments,
} from "./attachments.js";
import { type AttachmentsDashboardLayoutLoader } from "./useAttachmentsDashboardLayoutLoader.js";

const { b, e } = bem("gd-ui-ext-automation-attachments");

const POPOVER_WIDTH = 280;

const FORMAT_MESSAGES: Record<
    AutomationAttachmentKind,
    Partial<Record<AutomationAttachmentFormat, MessageDescriptor>>
> = {
    dashboard: {
        PDF: messages.attachmentFormatDashboardPdf,
        PDF_SLIDES: messages.attachmentFormatDashboardPdfSlides,
        PPTX: messages.attachmentFormatDashboardPptx,
        XLSX: messages.attachmentFormatDashboardXlsx,
    },
    widget: {
        PNG: messages.attachmentFormatWidgetPng,
        PPTX: messages.attachmentFormatWidgetPptx,
        PDF: messages.attachmentFormatWidgetPdf,
        PDF_TABULAR: messages.attachmentFormatWidgetPdfTabular,
        XLSX: messages.attachmentFormatWidgetXlsx,
        CSV: messages.attachmentFormatWidgetCsv,
        CSV_RAW: messages.attachmentFormatWidgetCsvRaw,
    },
};

const VISUALIZATION_ICONS: Record<string, IconType> = {
    area: "visualizationArea",
    bar: "visualizationBar",
    bubble: "visualizationBubble",
    bullet: "visualizationBullet",
    column: "visualizationColumn",
    combo: "visualizationCombo",
    combo2: "visualizationCombo",
    dependencywheel: "visualizationDependencywheel",
    donut: "visualizationDonut",
    funnel: "visualizationFunnel",
    headline: "visualizationHeadline",
    heatmap: "visualizationHeatmap",
    line: "visualizationLine",
    pie: "visualizationPie",
    pushpin: "visualizationPushpin",
    pushpinnext: "visualizationPushpin",
    pyramid: "visualizationPyramid",
    repeater: "visualizationRepeater",
    sankey: "visualizationSankey",
    scatter: "visualizationScatter",
    table: "visualizationTable",
    tablenext: "visualizationTable",
    treemap: "visualizationTreemap",
    waterfall: "visualizationWaterfall",
    xirr: "visualizationXirr",
};

const getItemIcon = (item: IAutomationAttachmentItem): IconType => {
    if (item.kind === "dashboard") {
        return "dashboard";
    }
    return (item.visualizationType && VISUALIZATION_ICONS[item.visualizationType]) || "visualization";
};

const getFormatName = (
    intl: IntlShape,
    kind: AutomationAttachmentKind,
    format: AutomationAttachmentFormat,
): string => {
    const message = FORMAT_MESSAGES[kind][format];
    return message ? intl.formatMessage(message) : getAttachmentFormatExtension(format);
};

export interface IAutomationAttachmentsProps {
    automation: IAutomationMetadataObject;
    loadDashboardLayout: AttachmentsDashboardLayoutLoader;
}

/**
 * Cell of the Attachments column: the number of files a schedule sends, opening a read-only list of them.
 */
export function AutomationAttachments({ automation, loadDashboardLayout }: IAutomationAttachmentsProps) {
    const intl = useIntl();
    const tabIndex = useUiAsyncTableCellControlTabIndex();
    const [isOpen, setIsOpen] = useState(false);
    const returnFocusRef = useRef<HTMLElement | null>(null);
    const count = getAutomationFilesCount(automation);

    if (count === 0) {
        return null;
    }
    if (isAutomationRestricted(automation)) {
        return <span className={e("count")}>{count}</span>;
    }

    // In a table the count is not a tab stop while rows are browsed, so focus then returns to the table.
    const rememberFocus = (event: MouseEvent<HTMLButtonElement>) => {
        const button = event.currentTarget;
        const grid = button.closest<HTMLElement>("[role='grid']");
        returnFocusRef.current = grid && button.tabIndex < 0 ? grid : button;
    };

    // The list is rendered in a portal, yet its clicks bubble through React to the row and would open the schedule.
    const stopClicksFromList = (event: MouseEvent<HTMLSpanElement>) => {
        if (!event.currentTarget.contains(event.target as Node)) {
            event.stopPropagation();
        }
    };

    return (
        <span className={b()} onClick={stopClicksFromList}>
            <UiPopover
                width={POPOVER_WIDTH}
                title={intl.formatMessage(messages.attachmentsPopoverTitle, { count })}
                closeVisible
                closeText={intl.formatMessage(messages.attachmentsPopoverClose)}
                contentPadding="none"
                enableFocusTrap
                returnFocusTo={returnFocusRef}
                onOpen={() => setIsOpen(true)}
                onClose={() => setIsOpen(false)}
                anchor={
                    <button
                        type="button"
                        className={e("trigger", { active: isOpen })}
                        tabIndex={tabIndex}
                        aria-label={intl.formatMessage(messages.attachmentsCountLabel, { count })}
                        aria-expanded={isOpen}
                        data-testid="automation-attachments-count"
                        onClick={rememberFocus}
                    >
                        {count}
                    </button>
                }
                content={() => (
                    <AutomationAttachmentsList
                        automation={automation}
                        loadDashboardLayout={loadDashboardLayout}
                    />
                )}
            />
        </span>
    );
}

function AutomationAttachmentsList({ automation, loadDashboardLayout }: IAutomationAttachmentsProps) {
    const intl = useIntl();
    const workspaceId = getWorkspaceId(automation, useWorkspace());
    const dashboardId = automation.dashboard?.id;
    const attachments = useMemo(() => getAutomationAttachments(automation), [automation]);
    const widgetsCount = attachments.filter((attachment) => attachment.kind === "widget").length;

    const { result: layout, status } = useCancelablePromise(
        {
            promise:
                widgetsCount > 0 && workspaceId && dashboardId
                    ? () => loadDashboardLayout(workspaceId, dashboardId)
                    : null,
            onError: (error) => {
                console.error(error);
            },
        },
        [widgetsCount, workspaceId, dashboardId, loadDashboardLayout],
    );
    const isLoading = status === "loading";

    const groups = useMemo(
        () =>
            groupAutomationAttachments(
                isLoading ? attachments.filter((attachment) => attachment.kind === "dashboard") : attachments,
                layout,
            ),
        [attachments, layout, isLoading],
    );

    return (
        <div className={e("list")} aria-busy={isLoading} data-testid="automation-attachments-list">
            {groups.map((group, index) => (
                <AttachmentsGroup
                    key={group.id}
                    group={group}
                    hasDivider={index > 0 && groups[index - 1].kind === "dashboard"}
                />
            ))}
            {isLoading ? (
                <div className={e("group", { divided: groups.length > 0 })}>
                    <span className="sr-only" role="status">
                        {intl.formatMessage(messages.attachmentsLoading)}
                    </span>
                    <UiSkeleton itemsCount={widgetsCount} itemHeight={14} itemsGap={10} />
                </div>
            ) : null}
        </div>
    );
}

function AttachmentsGroup({ group, hasDivider }: { group: IAutomationAttachmentGroup; hasDivider: boolean }) {
    const intl = useIntl();
    const titleId = useId();
    const title =
        group.kind === "dashboard"
            ? intl.formatMessage(messages.attachmentsGroupDashboard)
            : group.kind === "widgets"
              ? intl.formatMessage(messages.attachmentsGroupWidgets)
              : group.title?.trim()
                ? group.title
                : intl.formatMessage(messages.attachmentsGroupUntitledTab);

    return (
        <div className={e("group", { divided: hasDivider })}>
            <div className={e("group-title")} id={titleId} role="heading" aria-level={3}>
                {title}
            </div>
            <ul className={e("items")} aria-labelledby={titleId}>
                {group.items.map((item) => {
                    const itemTitle = item.isRestricted
                        ? intl.formatMessage(messages.attachmentsRestrictedWidget)
                        : item.title.trim()
                          ? item.title
                          : intl.formatMessage(messages.attachmentsUntitled);
                    return (
                        <li className={e("item")} key={`${item.kind}:${item.id}`}>
                            <UiIcon
                                type={getItemIcon(item)}
                                size={14}
                                color="complementary-6"
                                layout="block"
                            />
                            <span className={e("item-title")} title={itemTitle}>
                                {itemTitle}
                            </span>
                            <AttachmentFormats attachment={item} />
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

function AttachmentFormats({ attachment }: { attachment: IAutomationAttachment }) {
    const intl = useIntl();
    const [tooltip, setTooltip] = useState<"closed" | "open" | "dismissed">("closed");
    // The first Escape closes only the format names, wherever the focus is; the next one reaches the list.
    useCloseOnEscape(tooltip === "open", () => setTooltip("dismissed"), true);
    const { kind, formats } = attachment;

    if (formats.length === 1) {
        return <span className={e("item-formats")}>({getAttachmentFormatExtension(formats[0])})</span>;
    }

    const names = formats.map((format) => getFormatName(intl, kind, format)).join(", ");

    return (
        <UiTooltip
            component="span"
            inlineAnchor
            optimalPlacement
            accessibilityHidden
            triggerBy={["hover", "focus", "click"]}
            disabled={tooltip === "dismissed"}
            onOpen={() => setTooltip("open")}
            onClose={() => setTooltip("closed")}
            anchor={
                <button
                    type="button"
                    className={e("item-formats", { multiple: true })}
                    aria-label={intl.formatMessage(messages.attachmentsFormatsLabel, {
                        count: formats.length,
                        formats: names,
                    })}
                    data-testid="automation-attachments-formats"
                >
                    ({formats.length})
                </button>
            }
            content={names}
        />
    );
}
