// (C) 2026 GoodData Corporation

import { type KeyboardEvent, type ReactElement, type ReactNode } from "react";

import { useIntl } from "react-intl";

import { type IExportTemplate } from "@gooddata/sdk-model";
import {
    Dropdown,
    type IAlignPoint,
    UiChip,
    UiTooltip,
    isActionKey,
    useIdPrefixed,
} from "@gooddata/sdk-ui-kit";

import {
    type IScheduledEmailDialogAttachment,
    type IScheduledEmailDialogAttachmentChange,
} from "../../../types.js";

import { AttachmentFormatsPopover, getFormatCheckboxId } from "./AttachmentFormatsPopover.js";
import {
    getAttachmentFormatLabel,
    getAttachmentIcon,
    getAttachmentTag,
    getAttachmentTypeName,
} from "./attachmentPillLabels.js";

const PILL_MAX_WIDTH = 245;

const ALIGN_POINTS: IAlignPoint[] = [
    { align: "bl tl", offset: { x: 0, y: 4 } },
    { align: "tl bl", offset: { x: 0, y: -4 } },
];

export interface IAttachmentPillProps {
    attachment: IScheduledEmailDialogAttachment;
    exportTemplates?: IExportTemplate[];
    inheritedCsvDelimiter?: string;
    onChange: (change: IScheduledEmailDialogAttachmentChange) => void;
    onRemove: () => void;
}

/**
 * One attachment of a scheduled export: the object, the tag of its formats and ×. The pill opens the
 * Formats popover of the attachment.
 */
export function AttachmentPill({
    attachment,
    exportTemplates,
    inheritedCsvDelimiter,
    onChange,
    onRemove,
}: IAttachmentPillProps): ReactElement {
    const intl = useIntl();
    const idPrefix = useIdPrefixed("attachment-formats");
    const { title, visibleFormats, selectableFormats, formats } = attachment;
    const formatLabels = visibleFormats.map((format) =>
        getAttachmentFormatLabel(intl, attachment.type, format),
    );
    const hiddenFormatLabels = formats
        .filter((format) => !visibleFormats.includes(format))
        .map((format) => getAttachmentFormatLabel(intl, attachment.type, format));
    const visibleLabel = intl.formatMessage(
        { id: "scheduledEmail.attachments.pill.ariaLabel" },
        {
            title,
            type: getAttachmentTypeName(intl, attachment),
            count: formatLabels.length,
            formats: formatLabels.join(", "),
        },
    );
    const pillLabel = hiddenFormatLabels.length
        ? `${visibleLabel}. ${intl.formatMessage(
              { id: "scheduledEmail.attachments.pill.ariaLabel.hiddenFormats" },
              { formats: hiddenFormatLabels.join(", ") },
          )}`
        : visibleLabel;
    const firstCheckedFormat =
        selectableFormats.find((format) => formats.includes(format)) ?? selectableFormats[0];
    const testId = `attachment-pill-${attachment.type}`;

    return (
        <Dropdown
            closeOnParentScroll
            closeOnEscape
            autofocusOnOpen
            initialFocus={firstCheckedFormat ? getFormatCheckboxId(idPrefix, firstCheckedFormat) : undefined}
            alignPoints={ALIGN_POINTS}
            ensureVisibility
            accessibilityConfig={{ popupRole: "dialog" }}
            renderButton={({ isOpen, toggleDropdown, accessibilityConfig }) => (
                <UiChip
                    label={title}
                    tag={getAttachmentTag(visibleFormats)}
                    iconBefore={getAttachmentIcon(attachment)}
                    iconColor="complementary-6"
                    isActive={isOpen}
                    isDeletable
                    isFixedWidth={false}
                    maxWidth={PILL_MAX_WIDTH}
                    onClick={() => toggleDropdown()}
                    onDelete={onRemove}
                    onDeleteKeyDown={(event: KeyboardEvent) => {
                        if (isActionKey(event)) {
                            event.stopPropagation();
                        }
                    }}
                    dataTestId={testId}
                    accessibilityConfig={{
                        ...accessibilityConfig,
                        popupType: "dialog",
                        ariaLabel: pillLabel,
                        deleteAriaLabel: intl.formatMessage(
                            { id: "scheduledEmail.attachments.pill.remove" },
                            { title },
                        ),
                    }}
                    renderChipContent={(content: ReactNode) => (
                        <UiTooltip
                            arrowPlacement="top-start"
                            triggerBy={["hover", "focus"]}
                            closeOnAnchorClick
                            disabled={isOpen}
                            accessibilityHidden
                            anchor={content}
                            anchorWrapperStyles={{ display: "flex", height: "100%", minWidth: 0 }}
                            content={
                                <div className="gd-attachment-pill-tooltip">
                                    <div>{title}</div>
                                    {formatLabels.map((label) => (
                                        <div key={label}>{label}</div>
                                    ))}
                                </div>
                            }
                        />
                    )}
                />
            )}
            renderBody={({ closeDropdown, ariaAttributes }) => (
                <AttachmentFormatsPopover
                    attachment={attachment}
                    exportTemplates={exportTemplates}
                    inheritedCsvDelimiter={inheritedCsvDelimiter}
                    idPrefix={idPrefix}
                    ariaAttributes={{ id: ariaAttributes.id }}
                    onApply={(change) => {
                        onChange(change);
                        closeDropdown();
                    }}
                    onClose={closeDropdown}
                />
            )}
        />
    );
}
