// (C) 2026 GoodData Corporation

import { type ReactElement, type ReactNode, useEffect, useRef, useState } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { useAutoupdateRef } from "@gooddata/sdk-ui";
import { Message, useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { AUTOMATION_ATTACHMENTS_GROUP_LABEL_ID } from "../../../../../constants/automations.js";
import {
    type IScheduledEmailDialogAttachmentChange,
    type IScheduledEmailDialogAttachmentsProps,
} from "../../../types.js";

import { AddAttachmentButton } from "./AddAttachmentButton.js";
import { AttachmentPill } from "./AttachmentPill.js";

// A screen reader drops a polite message that changes while focus moves, so announce after the focus move.
const ANNOUNCEMENT_DELAY = 500;

const countFiles = (attachments: IScheduledEmailDialogAttachmentsProps["attachments"]) =>
    attachments.reduce((count, attachment) => count + attachment.formats.length, 0);

/**
 * The attachments of a scheduled export as one pill per object, labelled with the number of files, and the
 * button that adds objects when the field offers some.
 */
export function AttachmentPills({
    attachments,
    onAttachmentChange,
    onAttachmentRemove,
    exportTemplates,
    isCrossFiltering,
    attachmentOptionGroups,
    onAttachmentsSelect,
    inheritedCsvDelimiter,
}: IScheduledEmailDialogAttachmentsProps): ReactElement {
    const intl = useIntl();
    const listRef = useRef<HTMLUListElement>(null);
    const warningRef = useRef<HTMLDivElement>(null);
    const [announcement, setAnnouncement] = useState("");
    const announcementTimeoutRef = useRef<number | undefined>(undefined);
    const addButtonId = useIdPrefixed("attachment-add");
    const warningId = useIdPrefixed("attachment-warning");
    const canAdd = !!attachmentOptionGroups && !!onAttachmentsSelect;

    const fileCount = countFiles(attachments);
    const fileCountRef = useAutoupdateRef(fileCount);
    const hasDashboard = attachments.some((attachment) => attachment.type === "dashboard");

    useEffect(() => () => window.clearTimeout(announcementTimeoutRef.current), []);

    const announce = (message: string | (() => string)) => {
        window.clearTimeout(announcementTimeoutRef.current);
        setAnnouncement("");
        announcementTimeoutRef.current = window.setTimeout(
            () => setAnnouncement(typeof message === "function" ? message() : message),
            ANNOUNCEMENT_DELAY,
        );
    };

    const handleChange = (attachmentId: string, change: IScheduledEmailDialogAttachmentChange) => {
        const attachment = attachments.find(({ id }) => id === attachmentId);
        if (!attachment) {
            return;
        }
        onAttachmentChange(attachmentId, change);
        announce(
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
        announce(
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
            } else if (canAdd) {
                document.getElementById(addButtonId)?.focus();
            } else {
                warningRef.current?.focus();
            }
        });
    };

    const handleSelect = (attachmentIds: string[]) => {
        const offeredIds = new Set(
            (attachmentOptionGroups ?? []).flatMap(({ options }) =>
                options.filter(({ disabledReason }) => !disabledReason).map(({ id }) => id),
            ),
        );
        const added = attachmentIds.filter(
            (id) => offeredIds.has(id) && !attachments.some((attachment) => attachment.id === id),
        );
        const removed = attachments.filter(({ id }) => offeredIds.has(id) && !attachmentIds.includes(id));
        onAttachmentsSelect?.(attachmentIds);
        // an added widget can copy several formats, so the files are counted once the schedule has them
        announce(() =>
            intl.formatMessage(
                { id: "scheduledEmail.attachments.announcement.selected" },
                { added: added.length, removed: removed.length, count: fileCountRef.current },
            ),
        );
    };

    const addButton =
        attachmentOptionGroups && onAttachmentsSelect ? (
            <AddAttachmentButton
                id={addButtonId}
                groups={attachmentOptionGroups}
                attachmentIds={attachments.map(({ id }) => id)}
                onSelect={handleSelect}
                describedById={attachments.length === 0 ? warningId : undefined}
            />
        ) : null;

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
                                        inheritedCsvDelimiter={inheritedCsvDelimiter}
                                        onChange={(change) => handleChange(attachment.id, change)}
                                        onRemove={() => handleRemove(attachment.id)}
                                    />
                                </li>
                            ))}
                        </ul>
                    ) : null}
                    {addButton}
                    {attachments.length === 0 ? (
                        <div
                            className="gd-attachment-list-message s-attachments-empty-warning"
                            id={warningId}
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
                    ) : null}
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
