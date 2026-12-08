// (C) 2026 GoodData Corporation

import { type ReactElement, type ReactNode, useRef, useState } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { Message } from "@gooddata/sdk-ui-kit";

import { AUTOMATION_ATTACHMENTS_GROUP_LABEL_ID } from "../../../../../constants/automations.js";
import {
    type IScheduledEmailDialogAttachmentChange,
    type IScheduledEmailDialogAttachmentsProps,
} from "../../../types.js";

import { AttachmentPill } from "./AttachmentPill.js";

const countFiles = (attachments: IScheduledEmailDialogAttachmentsProps["attachments"]) =>
    attachments.reduce((count, attachment) => count + attachment.formats.length, 0);

/**
 * The attachments of a scheduled export as one pill per object, labelled with the number of files.
 */
export function AttachmentPills({
    attachments,
    onAttachmentChange,
    onAttachmentRemove,
    exportTemplates,
    isCrossFiltering,
}: IScheduledEmailDialogAttachmentsProps): ReactElement {
    const intl = useIntl();
    const listRef = useRef<HTMLUListElement>(null);
    const warningRef = useRef<HTMLDivElement>(null);
    const [announcement, setAnnouncement] = useState("");

    const fileCount = countFiles(attachments);
    const hasDashboard = attachments.some((attachment) => attachment.type === "dashboard");

    const handleChange = (attachmentId: string, change: IScheduledEmailDialogAttachmentChange) => {
        const attachment = attachments.find(({ id }) => id === attachmentId);
        if (!attachment) {
            return;
        }
        onAttachmentChange(attachmentId, change);
        setAnnouncement(
            intl.formatMessage(
                { id: "scheduledEmail.attachments.announcement.changed" },
                {
                    title: attachment.title,
                    count: fileCount - attachment.formats.length + change.formats.length,
                },
            ),
        );
    };

    const handleRemove = (attachmentId: string) => {
        const index = attachments.findIndex(({ id }) => id === attachmentId);
        if (index < 0) {
            return;
        }
        const attachment = attachments[index];
        const focusTarget = attachments[index + 1] ?? attachments[index - 1];
        onAttachmentRemove(attachmentId);
        setAnnouncement(
            intl.formatMessage(
                { id: "scheduledEmail.attachments.announcement.removed" },
                { title: attachment.title, count: fileCount - attachment.formats.length },
            ),
        );
        requestAnimationFrame(() => {
            if (focusTarget) {
                const items = Array.from(listRef.current?.children ?? []) as HTMLElement[];
                items
                    .find((item) => item.dataset["attachmentId"] === focusTarget.id)
                    ?.querySelector("button")
                    ?.focus();
            } else {
                warningRef.current?.focus();
            }
        });
    };

    return (
        <>
            <fieldset className="gd-input-component gd-notifications-channels-attachments s-notifications-channels-attachments">
                <div className="gd-label" id={AUTOMATION_ATTACHMENTS_GROUP_LABEL_ID}>
                    {fileCount > 0 ? (
                        <FormattedMessage
                            id="dialogs.schedule.email.attachments.labelWithCount"
                            values={{ count: fileCount }}
                        />
                    ) : (
                        <FormattedMessage id="dialogs.schedule.email.attachments.label" />
                    )}
                </div>
                <div className="gd-attachment-list">
                    {attachments.length > 0 ? (
                        <ul
                            className="gd-attachment-pills"
                            aria-labelledby={AUTOMATION_ATTACHMENTS_GROUP_LABEL_ID}
                            ref={listRef}
                        >
                            {attachments.map((attachment) => (
                                <li
                                    key={attachment.id}
                                    className="gd-attachment-pills__item"
                                    data-attachment-id={attachment.id}
                                >
                                    <AttachmentPill
                                        attachment={attachment}
                                        exportTemplates={exportTemplates}
                                        onChange={(change) => handleChange(attachment.id, change)}
                                        onRemove={() => handleRemove(attachment.id)}
                                    />
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div
                            className="gd-attachment-list-message s-attachments-empty-warning"
                            ref={warningRef}
                            tabIndex={-1}
                            role="alert"
                        >
                            <Message type="warning">
                                <FormattedMessage
                                    id="scheduledEmail.attachments.warning.noAttachmentsSelected"
                                    values={{ strong: (chunks: ReactNode) => <strong>{chunks}</strong> }}
                                />
                            </Message>
                        </div>
                    )}
                    {isCrossFiltering && hasDashboard ? (
                        <Message type="progress" className="gd-attachment-list-message">
                            <FormattedMessage
                                id="dialogs.schedule.management.attachments.message"
                                values={{ strong: (chunks: ReactNode) => <strong>{chunks}</strong> }}
                            />
                        </Message>
                    ) : null}
                </div>
            </fieldset>
            <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
                {announcement}
            </div>
        </>
    );
}
