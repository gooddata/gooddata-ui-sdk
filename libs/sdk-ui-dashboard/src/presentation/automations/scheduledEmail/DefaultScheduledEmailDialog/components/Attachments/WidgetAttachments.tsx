// (C) 2019-2026 GoodData Corporation

import { useCallback, useRef, useState } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { type WidgetAttachmentType } from "@gooddata/sdk-model";
import { Message } from "@gooddata/sdk-ui-kit";

import { AUTOMATION_ATTACHMENTS_GROUP_LABEL_ID } from "../../../../../constants/automations.js";
import { type IScheduledEmailDialogWidgetAttachmentsProps } from "../../../types.js";

import { getWidgetAttachmentRestrictions, partitionAttachments } from "./attachmentFormats.js";
import { AttachmentsList } from "./AttachmentsList.js";
import { AttachmentsSelect } from "./AttachmentsSelect.js";
import { AttachmentsWrapper } from "./AttachmentsWrapper.js";

const ALL_WIDGET_ATTACHMENTS: WidgetAttachmentType[] = [
    "PNG",
    "PPTX",
    "PDF",
    "PDF_TABULAR",
    "XLSX",
    "CSV",
    "CSV_RAW",
];

export function WidgetAttachments({
    selectedAttachments,
    onWidgetAttachmentsChange,
    xlsxSettings,
    onXlsxSettingsChange,
    pdfSettings,
    onPdfSettingsChange,
    csvSettings,
    onCsvSettingsChange,
    csvRawSettings,
    onCsvRawSettingsChange,
    isSlidesExportEnabled,
    isAccessibilityModeEnabled,
    isRawExportEnabled = true,
    isTabularExportEnabled = true,
    isTabularPdfSupported = true,
    isDataExportSupported = true,
    exportTemplates,
    slidesTemplateIds,
    onSlidesTemplateIdChange,
}: IScheduledEmailDialogWidgetAttachmentsProps) {
    const intl = useIntl();

    const {
        available: availableAttachments,
        visibleSelected: visibleSelectedAttachments,
        buildNextSelection,
    } = partitionAttachments({
        all: ALL_WIDGET_ATTACHMENTS,
        selected: selectedAttachments,
        ...getWidgetAttachmentRestrictions({
            isSlidesExportEnabled,
            isAccessibilityModeEnabled,
            isRawExportEnabled,
            isTabularExportEnabled,
            isTabularPdfSupported,
            isDataExportSupported,
        }),
    });
    const attachmentListRef = useRef<HTMLDivElement>(null);
    const addButtonRef = useRef<HTMLButtonElement | null>(null);
    const [announcement, setAnnouncement] = useState("");

    const handleWidgetAttachmentSelectionSave = (formats: WidgetAttachmentType[]) => {
        onWidgetAttachmentsChange(formats);
    };

    const focusAttachmentGroup = useCallback(() => {
        requestAnimationFrame(() => {
            if (attachmentListRef.current) {
                attachmentListRef.current.tabIndex = 0;
                attachmentListRef.current.focus();
            }
        });
    }, []);

    const makeAttachmentGroupUnfocusable = useCallback(() => {
        requestAnimationFrame(() => {
            if (attachmentListRef.current) {
                attachmentListRef.current.removeAttribute("tabindex");
            }
        });
    }, []);

    const handleDelete = (attachment: WidgetAttachmentType) => {
        const newAttachments = selectedAttachments.filter((att) => att !== attachment);
        onWidgetAttachmentsChange(newAttachments);

        setTimeout(() => {
            setAnnouncement(
                intl.formatMessage(
                    { id: "dialogs.schedule.management.attachments.removed" },
                    { format: attachment },
                ),
            );
        });

        // Hidden formats are preserved, but only visible chips can receive focus.
        if (visibleSelectedAttachments.some((att) => att !== attachment)) {
            focusAttachmentGroup();
        } else {
            requestAnimationFrame(() => {
                addButtonRef.current?.focus();
            });
        }
    };

    const handleChange = (attachments: { type: WidgetAttachmentType; selected: boolean }[]) => {
        const formats = attachments
            .filter((attachment) => attachment.selected)
            .map((attachment) => attachment.type);
        handleWidgetAttachmentSelectionSave(buildNextSelection(formats));
        // Focus add button after state update causes remount (returnFocusTo ref becomes stale)
        requestAnimationFrame(() => {
            addButtonRef.current?.focus();
        });
        // Scroll the attachment list into view after change
        if (attachmentListRef.current) {
            setTimeout(() => {
                attachmentListRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }, 100);
        }
    };

    return (
        <>
            <AttachmentsWrapper key={selectedAttachments.join()}>
                <div
                    className="gd-attachment-list"
                    role="group"
                    aria-labelledby={AUTOMATION_ATTACHMENTS_GROUP_LABEL_ID}
                    ref={attachmentListRef}
                    onBlur={makeAttachmentGroupUnfocusable}
                >
                    <AttachmentsList
                        attachments={visibleSelectedAttachments}
                        onDelete={handleDelete}
                        xlsxSettings={xlsxSettings}
                        onXlsxSettingsChange={onXlsxSettingsChange}
                        pdfSettings={pdfSettings}
                        onPdfSettingsChange={onPdfSettingsChange}
                        csvSettings={csvSettings}
                        onCsvSettingsChange={onCsvSettingsChange}
                        csvRawSettings={csvRawSettings}
                        onCsvRawSettingsChange={onCsvRawSettingsChange}
                        mode="widget"
                        exportTemplates={exportTemplates}
                        slidesTemplateIds={slidesTemplateIds}
                        onSlidesTemplateIdChange={onSlidesTemplateIdChange}
                    />
                    <AttachmentsSelect<WidgetAttachmentType>
                        attachments={availableAttachments.map((format) => ({
                            type: format,
                            selected: selectedAttachments.includes(format),
                        }))}
                        onChange={handleChange}
                        mode="widget"
                        onAddButtonRef={(ref) => {
                            addButtonRef.current = ref;
                        }}
                    />
                    {visibleSelectedAttachments.length === 0 && selectedAttachments.length > 0 ? (
                        <Message
                            type="progress"
                            className="gd-attachment-list-message"
                            accessibilityConfig={{ role: "status" }}
                        >
                            <FormattedMessage id="scheduledEmail.attachments.noVisibleAttachments" />
                        </Message>
                    ) : null}
                </div>
            </AttachmentsWrapper>
            <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
                {announcement}
            </div>
        </>
    );
}
