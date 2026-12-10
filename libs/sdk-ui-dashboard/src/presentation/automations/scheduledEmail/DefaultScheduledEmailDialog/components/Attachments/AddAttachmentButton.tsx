// (C) 2026 GoodData Corporation

import { type ReactElement, useRef } from "react";

import { useIntl } from "react-intl";

import { Dropdown, type IAlignPoint, UiIconButton, UiTooltip, useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { type IScheduledEmailDialogAttachmentOptionGroup } from "../../../../contexts/ScheduledEmailDialogContext.js";

import {
    AttachmentPicker,
    getAttachmentPickerOptionId,
    isAttachmentPickerSearchShown,
} from "./AttachmentPicker.js";

const ALIGN_POINTS: IAlignPoint[] = [
    { align: "bl tl", offset: { x: 0, y: 4 } },
    { align: "tl bl", offset: { x: 0, y: -4 } },
];

export interface IAddAttachmentButtonProps {
    groups: IScheduledEmailDialogAttachmentOptionGroup[];
    attachmentIds: string[];
    onSelect: (attachmentIds: string[]) => void;
    /**
     * Id of the button, to move the focus to it.
     */
    id: string;
    /**
     * Id of the element that describes the button, such as the warning shown without attachments.
     */
    describedById?: string;
}

/**
 * The button that opens the attachment picker.
 */
export function AddAttachmentButton({
    groups,
    attachmentIds,
    onSelect,
    id,
    describedById,
}: IAddAttachmentButtonProps): ReactElement {
    const intl = useIntl();
    const idPrefix = useIdPrefixed("attachment-picker");
    const searchInputRef = useRef<HTMLInputElement>(null);
    const label = intl.formatMessage({ id: "scheduledEmail.attachments.add" });

    return (
        <Dropdown
            closeOnParentScroll
            closeOnEscape
            autofocusOnOpen
            initialFocus={
                isAttachmentPickerSearchShown(groups)
                    ? searchInputRef
                    : getAttachmentPickerOptionId(idPrefix, 0)
            }
            alignPoints={ALIGN_POINTS}
            accessibilityConfig={{ popupRole: "dialog" }}
            renderButton={({ isOpen, toggleDropdown, accessibilityConfig }) => (
                <UiTooltip
                    arrowPlacement="top"
                    triggerBy={["hover", "focus"]}
                    disabled={isOpen}
                    accessibilityHidden
                    content={label}
                    anchor={
                        <UiIconButton
                            id={id}
                            icon="plus"
                            size="small"
                            variant="tertiary"
                            label={label}
                            isActive={isOpen}
                            onClick={() => toggleDropdown()}
                            dataTestId="attachment-add-button"
                            accessibilityConfig={{
                                ...accessibilityConfig,
                                popupType: "dialog",
                                ariaDescribedBy: describedById,
                            }}
                        />
                    }
                />
            )}
            renderBody={({ closeDropdown, ariaAttributes }) => (
                <AttachmentPicker
                    groups={groups}
                    attachmentIds={attachmentIds}
                    idPrefix={idPrefix}
                    searchInputRef={searchInputRef}
                    ariaAttributes={{ id: ariaAttributes.id }}
                    onApply={(selected) => {
                        onSelect(selected);
                        closeDropdown();
                    }}
                    onClose={closeDropdown}
                />
            )}
        />
    );
}
