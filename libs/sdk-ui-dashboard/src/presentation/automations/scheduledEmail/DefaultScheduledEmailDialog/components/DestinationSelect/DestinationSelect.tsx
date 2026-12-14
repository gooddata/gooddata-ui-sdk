// (C) 2024-2026 GoodData Corporation

import { type KeyboardEvent, type MutableRefObject, useEffect, useMemo } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import {
    type INotificationChannelIdentifier,
    type INotificationChannelMetadataObject,
} from "@gooddata/sdk-model";
import { createInvalidDatapoint, createInvalidNode, useValidationContextValue } from "@gooddata/sdk-ui";
import {
    Dropdown,
    DropdownButton,
    Hyperlink,
    type IUiListboxInteractiveItem,
    type OverlayPositionType,
    SingleSelectListItem,
    UiListbox,
    useIdPrefixed,
} from "@gooddata/sdk-ui-kit";

import { getNotificationChannelTitle } from "../../../../../../model/store/notificationChannels/notificationChannelTitle.js";
import { ALERTS_AND_EXPORTS_SETTINGS_URL } from "../../../../../constants/automations.js";
import { DEFAULT_DROPDOWN_ALIGN_POINTS } from "../../constants.js";

const DROPDOWN_WIDTH = 199;

interface IDestinationItem {
    id: string;
    title: string;
}

interface IDestinationSelectProps {
    notificationChannels: INotificationChannelIdentifier[] | INotificationChannelMetadataObject[];
    selectedItemId: string | undefined;
    isNotificationChannelDeleted?: boolean;
    onChange: (selectedItemId: string) => void;
    closeOnParentScroll?: boolean;
    overlayPositionType?: OverlayPositionType;
}

export function DestinationSelect({
    notificationChannels,
    selectedItemId,
    isNotificationChannelDeleted,
    onChange,
    closeOnParentScroll,
    overlayPositionType,
}: IDestinationSelectProps) {
    const intl = useIntl();
    // The list keeps the order it is given: the notification channel selectors return it by title, A to Z.
    const items = useMemo(() => {
        return (
            notificationChannels?.map((wh): IDestinationItem => ({
                id: wh.id,
                title: getNotificationChannelTitle(wh),
            })) ?? []
        );
    }, [notificationChannels]);

    const selectedItem = useMemo(() => {
        return items.find((item) => item.id === selectedItemId);
    }, [items, selectedItemId]);

    const accessibilityValue = "schedule.destination";
    const labelId = useIdPrefixed("destinationLabel");
    const missingDestinationId = useIdPrefixed("destinationMissing");
    const deletedDestinationId = useIdPrefixed("destinationDeleted");
    const isEmpty = items.length === 0;
    // Without this the field of a schedule whose destination was deleted is an empty button and the
    // author cannot tell why. With no destination left at all, the empty state below explains the
    // field instead.
    const isSelectedDestinationDeleted = !isEmpty && !!isNotificationChannelDeleted;

    // Registers what is wrong with the destination in the dialog's validation tree, so the blocked
    // submit button references it through its validation-driven aria-describedby. Both cases block
    // submit: the dialog's validity has no destination to save the schedule to either way.
    const { setInvalidDatapoints } = useValidationContextValue(
        createInvalidNode({ id: "DestinationSelect" }),
    );
    useEffect(() => {
        setInvalidDatapoints(() => {
            if (isEmpty) {
                return [
                    createInvalidDatapoint({
                        id: missingDestinationId,
                        message: intl.formatMessage({ id: "dialogs.schedule.email.destination.missing" }),
                    }),
                ];
            }
            if (isSelectedDestinationDeleted) {
                return [
                    createInvalidDatapoint({
                        id: deletedDestinationId,
                        message: intl.formatMessage({ id: "dialogs.schedule.email.destination.deleted" }),
                    }),
                ];
            }
            return [];
        });
    }, [
        isEmpty,
        isSelectedDestinationDeleted,
        missingDestinationId,
        deletedDestinationId,
        intl,
        setInvalidDatapoints,
    ]);

    return (
        <div
            className="gd-input-component gd-destination-field s-gd-notifications-channels-dialog-destination"
            role={isEmpty ? "group" : undefined}
            aria-labelledby={isEmpty ? `${labelId} ${missingDestinationId}` : undefined}
        >
            <label id={labelId} htmlFor={isEmpty ? undefined : accessibilityValue} className="gd-label">
                <FormattedMessage id="dialogs.schedule.email.destination" />
            </label>
            {isEmpty ? (
                <div className="gd-notifications-channels-dialog-destination-empty">
                    <span id={missingDestinationId}>
                        <span className="gd-icon-warning" aria-hidden="true" />
                        <FormattedMessage id="dialogs.schedule.email.destination.missing" />
                    </span>
                    <Hyperlink
                        text={intl.formatMessage({ id: "dialogs.schedule.email.destination.help" })}
                        href={ALERTS_AND_EXPORTS_SETTINGS_URL}
                    />
                </div>
            ) : (
                <div className="gd-notifications-channels-dialog-destination-field">
                    <Dropdown
                        overlayPositionType={overlayPositionType}
                        closeOnParentScroll={closeOnParentScroll}
                        alignPoints={DEFAULT_DROPDOWN_ALIGN_POINTS}
                        className="gd-notifications-channels-dialog-destination s-gd-notifications-channels-dialog-destination"
                        autofocusOnOpen
                        renderButton={({ toggleDropdown, dropdownId, isOpen, buttonRef }) => (
                            <DropdownButton
                                id={accessibilityValue}
                                value={selectedItem?.title}
                                onClick={toggleDropdown}
                                className="gd-notifications-channels-dialog-destination-button"
                                buttonRef={buttonRef as MutableRefObject<HTMLElement>}
                                dropdownId={dropdownId}
                                isOpen={isOpen}
                                accessibilityConfig={{
                                    popupType: "listbox",
                                    ariaDescribedBy: isSelectedDestinationDeleted
                                        ? deletedDestinationId
                                        : undefined,
                                }}
                            />
                        )}
                        renderBody={({ closeDropdown, ariaAttributes }) => {
                            const listboxItems: IUiListboxInteractiveItem<IDestinationItem>[] = items.map(
                                (item) => ({
                                    type: "interactive",
                                    id: item.id,
                                    stringTitle: item.title,
                                    data: item,
                                }),
                            );
                            const handleKeyDown = (e: KeyboardEvent) => {
                                if (e.key !== "Tab") {
                                    return;
                                }

                                closeDropdown();
                            };

                            return (
                                <UiListbox
                                    shouldKeyboardActionStopPropagation
                                    shouldKeyboardActionPreventDefault
                                    dataTestId="s-gd-notifications-channels-dialog-destination-list"
                                    items={listboxItems}
                                    maxWidth={DROPDOWN_WIDTH}
                                    selectedItemId={selectedItemId}
                                    onSelect={(item) => {
                                        onChange(item.id);
                                    }}
                                    onUnhandledKeyDown={handleKeyDown}
                                    onClose={closeDropdown}
                                    ariaAttributes={ariaAttributes}
                                    InteractiveItemComponent={({ item, isSelected, onSelect, isFocused }) => {
                                        return (
                                            <SingleSelectListItem
                                                title={item.stringTitle}
                                                isSelected={isSelected}
                                                isFocused={isFocused}
                                                onClick={onSelect}
                                                className="gd-notifications-channels-dialog-destination-list-item"
                                            />
                                        );
                                    }}
                                />
                            );
                        }}
                    />
                    {isSelectedDestinationDeleted ? (
                        <div
                            id={deletedDestinationId}
                            className="gd-notifications-channels-dialog-destination-deleted"
                        >
                            <FormattedMessage id="dialogs.schedule.email.destination.deleted" />
                        </div>
                    ) : null}
                </div>
            )}
        </div>
    );
}
