// (C) 2026 GoodData Corporation

import { type ReactElement } from "react";

import { type IScheduledEmailDialogAttachmentsProps } from "../../types.js";

import { AttachmentPills } from "./Attachments/AttachmentPills.js";

/**
 * Default render of the scheduled-export dialog's attachments field that lists one attachment per
 * object (the dashboard or a widget), each with its own formats and settings.
 * Props-driven — reads no context. {@link ScheduledEmailDialogAttachments} renders it with
 * {@link useScheduledEmailDialogAttachmentsProps}.
 *
 * @beta
 */
export function DefaultScheduledEmailDialogAttachments(
    props: IScheduledEmailDialogAttachmentsProps,
): ReactElement {
    return <AttachmentPills {...props} />;
}
