// (C) 2026 GoodData Corporation

import { Fragment, type ReactElement, type RefObject, useMemo, useState } from "react";

import cx from "classnames";
import { FormattedMessage, useIntl } from "react-intl";

import {
    Button,
    ContentDivider,
    UiIcon,
    UiSearchResultsAnnouncement,
    UiTextInput,
    UiTooltip,
} from "@gooddata/sdk-ui-kit";

import {
    type IScheduledEmailDialogAttachmentOption,
    type IScheduledEmailDialogAttachmentOptionGroup,
} from "../../../../contexts/ScheduledEmailDialogContext.js";
import { SCHEDULING_DISABLED_REASON_MESSAGES } from "../../../../shared/utils/schedulingDisabledReasonMessages.js";

import { getAttachmentIcon } from "./attachmentPillLabels.js";

/**
 * The picker shows its search field when it lists more items than this.
 */
const SEARCH_THRESHOLD = 7;

export interface IAttachmentPickerProps {
    groups: IScheduledEmailDialogAttachmentOptionGroup[];
    /**
     * Ids of the attachments the schedule sends; the picker opens with them checked.
     */
    attachmentIds: string[];
    /**
     * Prefix of the element ids of the picker; see {@link getAttachmentPickerOptionId}.
     */
    idPrefix: string;
    /**
     * Ref of the search field, which shows when {@link isAttachmentPickerSearchShown}.
     */
    searchInputRef?: RefObject<HTMLInputElement | null>;
    /**
     * Attributes of the popover's dialog element given by its dropdown.
     */
    ariaAttributes?: { id: string };
    onApply: (attachmentIds: string[]) => void;
    onClose: () => void;
}

/**
 * Id of the checkbox of the option at the given index, counted over all groups.
 */
export function getAttachmentPickerOptionId(idPrefix: string, index: number): string {
    return `${idPrefix}-option-${index}`;
}

/**
 * Whether the picker shows its search field: when it lists more than seven items.
 */
export function isAttachmentPickerSearchShown(groups: IScheduledEmailDialogAttachmentOptionGroup[]): boolean {
    return groups.reduce((count, group) => count + group.options.length, 0) > SEARCH_THRESHOLD;
}

/**
 * The popover that lists the dashboard and its widgets, to choose the objects the schedule sends. The
 * selection applies to the schedule only by Add.
 */
export function AttachmentPicker({
    groups,
    attachmentIds,
    idPrefix,
    searchInputRef,
    ariaAttributes,
    onApply,
    onClose,
}: IAttachmentPickerProps): ReactElement {
    const intl = useIntl();
    const options = useMemo(() => groups.flatMap((group) => group.options), [groups]);
    const initialChecked = useMemo(
        () => options.filter(({ id }) => attachmentIds.includes(id)).map(({ id }) => id),
        [options, attachmentIds],
    );
    const [checked, setChecked] = useState<string[]>(initialChecked);
    const [query, setQuery] = useState("");
    const [selectionAnnouncement, setSelectionAnnouncement] = useState("");

    const showSearch = isAttachmentPickerSearchShown(groups);
    const needle = query.trim().toLowerCase();
    const visibleGroups = groups
        .map((group) => ({
            group,
            options: needle
                ? group.options.filter(({ title }) => title.toLowerCase().includes(needle))
                : group.options,
        }))
        .filter(({ options }) => options.length > 0);
    const visibleOptions = visibleGroups.flatMap(({ options }) => options);

    const isDirty =
        checked.length !== initialChecked.length || checked.some((id) => !initialChecked.includes(id));

    const toggle = (option: IScheduledEmailDialogAttachmentOption) => {
        const next = checked.includes(option.id)
            ? checked.filter((id) => id !== option.id)
            : options.filter(({ id }) => id === option.id || checked.includes(id)).map(({ id }) => id);
        setChecked(next);
        setSelectionAnnouncement(
            intl.formatMessage({ id: "scheduledEmail.attachments.picker.selected" }, { count: next.length }),
        );
    };

    const titleId = `${idPrefix}-title`;

    return (
        <div
            {...ariaAttributes}
            className="gd-attachment-settings-dropdown gd-attachment-picker s-attachment-picker"
            role="dialog"
            aria-labelledby={titleId}
        >
            <h3 className="gd-list-title" id={titleId}>
                <FormattedMessage id="scheduledEmail.attachments.picker.title" />
            </h3>
            <span className="gd-close-button">
                <Button
                    className="gd-button-link gd-button-icon-only gd-icon-cross s-dialog-close-button"
                    value=""
                    onClick={onClose}
                    accessibilityConfig={{ ariaLabel: intl.formatMessage({ id: "close" }) }}
                />
            </span>
            {showSearch ? (
                <div className="gd-attachment-picker__search">
                    <UiTextInput
                        inputRef={searchInputRef}
                        type="search"
                        size="small"
                        iconBefore="search"
                        value={query}
                        onChange={setQuery}
                        placeholder={intl.formatMessage({ id: "scheduledEmail.attachments.picker.search" })}
                        accessibilityConfig={{
                            ariaLabel: intl.formatMessage({
                                id: "scheduledEmail.attachments.picker.search.ariaLabel",
                            }),
                        }}
                        onIconAfter={
                            query
                                ? {
                                      icon: "cross",
                                      onClick: () => setQuery(""),
                                      ariaLabel: intl.formatMessage({
                                          id: "scheduledEmail.attachments.picker.search.clear",
                                      }),
                                  }
                                : undefined
                        }
                        dataTestId="attachment-picker-search"
                    />
                    <UiSearchResultsAnnouncement
                        totalResults={needle ? visibleOptions.length : undefined}
                        resultValues={visibleOptions.map(({ title }) => title)}
                    />
                </div>
            ) : null}
            <div className="gd-attachment-picker__list">
                {visibleGroups.length > 0 ? (
                    visibleGroups.map(({ group, options: groupOptions }, groupIndex) => (
                        <Fragment
                            key={
                                group.type === "dashboard"
                                    ? "dashboard"
                                    : `widgets-${group.tabId ?? groupIndex}`
                            }
                        >
                            {groupIndex > 0 && visibleGroups[groupIndex - 1].group.type === "dashboard" ? (
                                <ContentDivider className="gd-attachment-picker__divider" />
                            ) : null}
                            <AttachmentPickerGroup
                                group={group}
                                options={groupOptions}
                                headingId={`${idPrefix}-group-${groupIndex}`}
                                getCheckboxId={(option) =>
                                    getAttachmentPickerOptionId(idPrefix, options.indexOf(option))
                                }
                                checked={checked}
                                onToggle={toggle}
                            />
                        </Fragment>
                    ))
                ) : (
                    <div className="gd-attachment-picker__no-match s-attachment-picker-no-match">
                        <FormattedMessage id="scheduledEmail.attachments.picker.noMatch" />
                    </div>
                )}
            </div>
            <div className="sr-only" aria-live="polite" aria-atomic="true" role="status">
                {selectionAnnouncement}
            </div>
            <ContentDivider className="gd-divider-without-margin" />
            <div className="gd-attachment-settings-dropdown-footer">
                <Button
                    value={intl.formatMessage({ id: "cancel" })}
                    className="gd-button-secondary"
                    onClick={onClose}
                />
                <Button
                    value={intl.formatMessage({ id: "scheduledEmail.attachments.picker.add" })}
                    className="gd-button-action s-attachment-picker-add"
                    onClick={() => onApply(checked)}
                    disabled={!isDirty}
                />
            </div>
        </div>
    );
}

interface IAttachmentPickerGroupProps {
    group: IScheduledEmailDialogAttachmentOptionGroup;
    options: IScheduledEmailDialogAttachmentOption[];
    headingId: string;
    getCheckboxId: (option: IScheduledEmailDialogAttachmentOption) => string;
    checked: string[];
    onToggle: (option: IScheduledEmailDialogAttachmentOption) => void;
}

function AttachmentPickerGroup({
    group,
    options,
    headingId,
    getCheckboxId,
    checked,
    onToggle,
}: IAttachmentPickerGroupProps) {
    const untitledHeading =
        group.tabId === undefined ? (
            <FormattedMessage id="scheduledEmail.attachments.picker.group.widgets" />
        ) : (
            // a tab without a name reads as in the tab bar
            <FormattedMessage id="dashboard.tabs.default.label" />
        );
    const heading =
        group.type === "dashboard" ? (
            <FormattedMessage id="scheduledEmail.attachments.picker.group.dashboard" />
        ) : (
            (group.tabTitle ?? untitledHeading)
        );

    return (
        <div role="group" aria-labelledby={headingId} className="gd-attachment-picker__group">
            <div className="gd-attachment-picker__group-title" id={headingId}>
                {heading}
            </div>
            <ul className="gd-attachment-picker__options">
                {options.map((option) => (
                    <li key={option.id}>
                        <AttachmentPickerOption
                            option={option}
                            checkboxId={getCheckboxId(option)}
                            isChecked={checked.includes(option.id)}
                            onToggle={() => onToggle(option)}
                        />
                    </li>
                ))}
            </ul>
        </div>
    );
}

interface IAttachmentPickerOptionProps {
    option: IScheduledEmailDialogAttachmentOption;
    checkboxId: string;
    isChecked: boolean;
    onToggle: () => void;
}

function AttachmentPickerOption({ option, checkboxId, isChecked, onToggle }: IAttachmentPickerOptionProps) {
    const intl = useIntl();
    const { disabledReason } = option;
    const reasonId = `${checkboxId}-reason`;
    const reason = disabledReason
        ? intl.formatMessage(SCHEDULING_DISABLED_REASON_MESSAGES[disabledReason])
        : undefined;

    const label = (
        <label
            className={cx("input-checkbox-label gd-attachment-picker__option", {
                "gd-attachment-picker__option--disabled": !!disabledReason,
            })}
            data-testid={`attachment-picker-option-${option.type}`}
        >
            <input
                id={checkboxId}
                type="checkbox"
                className="input-checkbox"
                checked={isChecked}
                aria-disabled={disabledReason ? true : undefined}
                aria-describedby={disabledReason ? reasonId : undefined}
                onClick={(event) => {
                    if (disabledReason) {
                        event.preventDefault();
                    }
                }}
                onChange={() => {
                    if (!disabledReason) {
                        onToggle();
                    }
                }}
            />
            <span className="input-label-text gd-attachment-picker__option-label">
                <UiIcon
                    type={getAttachmentIcon(option)}
                    size={14}
                    color="complementary-6"
                    accessibilityConfig={{ ariaHidden: true }}
                />
                <span className="gd-attachment-picker__option-title">{option.title}</span>
            </span>
        </label>
    );

    if (!reason) {
        return label;
    }
    return (
        <>
            <UiTooltip
                arrowPlacement="left"
                triggerBy={["hover", "focus"]}
                accessibilityHidden
                anchor={label}
                anchorWrapperStyles={{ display: "block", width: "100%" }}
                content={reason}
            />
            <span id={reasonId} className="sr-only">
                {reason}
            </span>
        </>
    );
}
