// (C) 2019-2026 GoodData Corporation

import { type ReactNode, useCallback, useRef, useState } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { type DashboardAttachmentType } from "@gooddata/sdk-model";
import { Message } from "@gooddata/sdk-ui-kit";

import { AUTOMATION_ATTACHMENTS_GROUP_LABEL_ID } from "../../../../../constants/automations.js";
import { type IScheduledEmailDialogDashboardAttachmentsProps } from "../../../types.js";

import { partitionAttachments } from "./attachmentFormats.js";
import { AttachmentsList } from "./AttachmentsList.js";
import { AttachmentsSelect } from "./AttachmentsSelect.js";
import { AttachmentsWrapper } from "./AttachmentsWrapper.js";

const ALL_DASHBOARD_ATTACHMENTS: DashboardAttachmentType[] = ["PDF", "PDF_SLIDES", "PPTX", "XLSX"];
const SLIDE_DASHBOARD_ATTACHMENTS: DashboardAttachmentType[] = ["PDF_SLIDES", "PPTX"];
const TABULAR_DASHBOARD_ATTACHMENTS: DashboardAttachmentType[] = ["XLSX"];

export function DashboardAttachments({
    dashboardFilters,
    isCrossFiltering,
    onDashboardAttachmentsChange,
    selectedAttachments,
    xlsxSettings,
    onXlsxSettingsChange,
    isSlidesExportEnabled,
    isTabularExportEnabled = true,
    exportTemplates,
    slidesTemplateIds,
    onSlidesTemplateIdChange,
}: IScheduledEmailDialogDashboardAttachmentsProps) {
    const intl = useIntl();

    const {
        available: availableAttachments,
        visibleSelected: visibleSelectedAttachments,
        buildNextSelection,
    } = partitionAttachments({
        all: ALL_DASHBOARD_ATTACHMENTS,
        selected: selectedAttachments,
        excluded: isSlidesExportEnabled ? [] : SLIDE_DASHBOARD_ATTACHMENTS,
        notOffered: isTabularExportEnabled ? [] : TABULAR_DASHBOARD_ATTACHMENTS,
    });
    const attachmentListRef = useRef<HTMLDivElement>(null);
    const addButtonRef = useRef<HTMLButtonElement | null>(null);
    const [announcement, setAnnouncement] = useState("");

    const handleDashboardAttachmentSelectionSave = (formats: DashboardAttachmentType[]) => {
        onDashboardAttachmentsChange(formats, dashboardFilters);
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

    const handleDelete = (attachment: DashboardAttachmentType) => {
        const newAttachments = selectedAttachments.filter((att) => att !== attachment);
        onDashboardAttachmentsChange(newAttachments, dashboardFilters);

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

    const handleChange = (attachments: { type: DashboardAttachmentType; selected: boolean }[]) => {
        const formats = attachments
            .filter((attachment) => attachment.selected)
            .map((attachment) => attachment.type);
        handleDashboardAttachmentSelectionSave(buildNextSelection(formats));
        // Focus add button after state update causes remount (returnFocusTo ref becomes stale)
        requestAnimationFrame(() => {
            addButtonRef.current?.focus();
        });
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
                        mode="dashboard"
                        exportTemplates={exportTemplates}
                        slidesTemplateIds={slidesTemplateIds}
                        onSlidesTemplateIdChange={onSlidesTemplateIdChange}
                    />
                    <AttachmentsSelect<DashboardAttachmentType>
                        attachments={availableAttachments.map((format) => ({
                            type: format,
                            selected: selectedAttachments.includes(format),
                        }))}
                        onChange={handleChange}
                        mode="dashboard"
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
                    {isCrossFiltering && selectedAttachments.length > 0 ? (
                        <Message type="progress" className="gd-attachment-list-message">
                            <FormattedMessage
                                id="dialogs.schedule.management.attachments.message"
                                values={{
                                    strong: (chunks: ReactNode) => <strong>{chunks}</strong>,
                                }}
                            />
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
