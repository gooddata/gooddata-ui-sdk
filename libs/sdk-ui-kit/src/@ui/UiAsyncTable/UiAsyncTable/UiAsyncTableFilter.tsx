// (C) 2025-2026 GoodData Corporation

import { useCallback, useEffect, useMemo, useState } from "react";

import { FormattedMessage, useIntl } from "react-intl";

import { useDebouncedState } from "@gooddata/sdk-ui";

import { ContentDivider } from "../../../Dialog/ContentDivider.js";
import { Dropdown } from "../../../Dropdown/Dropdown.js";
import { DEFAULT_ITEM_HEIGHT, DropdownList } from "../../../Dropdown/DropdownList.js";
import { Message } from "../../../Messages/Message.js";
import { UiButton } from "../../UiButton/UiButton.js";
import { UiChip } from "../../UiChip/UiChip.js";
import { UiAutofocus } from "../../UiFocusManager/UiAutofocus.js";
import { e } from "../asyncTableBem.js";
import { messages } from "../locales.js";
import { type IUiAsyncTableFilterOption, type IUiAsyncTableFilterProps } from "../types.js";

import {
    FILTER_ALL_OPTION_DIVIDER_HEIGHT,
    FILTER_CHIP_MAX_WIDTH,
    FILTER_OPTION_ALL_VALUE,
    SCROLLBAR_WIDTH,
} from "./constants.js";
import { UiAsyncTableDropdownItem } from "./UiAsyncTableDropdownItem.js";
import { getFilterDropdownId, getFilterOptionsMap } from "./utils.js";

/**
 * @internal
 */
export function UiAsyncTableFilter(props: IUiAsyncTableFilterProps) {
    const intl = useIntl();
    const {
        filteredOptions,
        searchValue,
        isApplyButtonEnabled,
        labelWithSelected,
        setSearchValue,
        onItemClick,
        isItemSelected,
        onApplyFactory,
        onCancelFactory,
    } = useAsyncTableFilterState(props);

    const {
        isMultiSelect,
        isFiltersTooLarge,
        variant,
        isMobileView,
        width,
        label,
        onChipReset,
        buttonProps,
    } = props;
    const isSmall = variant === "small";

    const triggerMaxWidth = useMemo(() => {
        if (isSmall && isMobileView && width) {
            return width - SCROLLBAR_WIDTH;
        }
        return isSmall ? FILTER_CHIP_MAX_WIDTH : undefined;
    }, [isSmall, isMobileView, width]);

    const getItemHeight = useCallback(
        (index: number) =>
            isAllOption(filteredOptions[index])
                ? DEFAULT_ITEM_HEIGHT + FILTER_ALL_OPTION_DIVIDER_HEIGHT
                : DEFAULT_ITEM_HEIGHT,
        [filteredOptions],
    );

    const dropdownId = getFilterDropdownId(label);
    const dropdownListId = `${dropdownId}-list`;

    return (
        <div className={e("filter")}>
            <Dropdown
                renderButton={({ toggleDropdown, isOpen }) =>
                    buttonProps ? (
                        <UiButton
                            size="small"
                            variant="secondary"
                            iconAfter="navigateDown"
                            maxWidth={triggerMaxWidth}
                            {...buttonProps}
                            type="button"
                            label={labelWithSelected}
                            onClick={() => toggleDropdown()}
                            isSelected={isOpen}
                            accessibilityConfig={{
                                iconAriaHidden: true,
                                ...buttonProps.accessibilityConfig,
                                ariaExpanded: isOpen,
                                ariaControls: isOpen ? dropdownId : undefined,
                                ariaHaspopup: "dialog",
                            }}
                        />
                    ) : (
                        <UiChip
                            label={labelWithSelected}
                            maxWidth={triggerMaxWidth}
                            isDeletable={!!onChipReset}
                            onDelete={onChipReset}
                            onClick={() => toggleDropdown()}
                            isActive={isOpen}
                            accessibilityConfig={{
                                isExpanded: isOpen,
                                popupId: dropdownId,
                                popupType: "dialog",
                                deleteAriaLabel: onChipReset
                                    ? intl.formatMessage(messages["filterResetAriaLabel"], { label })
                                    : undefined,
                            }}
                        />
                    )
                }
                alignPoints={[{ align: "bl tl" }, { align: "tl bl" }]}
                renderBody={({ closeDropdown }) => (
                    <UiAutofocus>
                        <div role="dialog" id={dropdownId} aria-label={labelWithSelected}>
                            <DropdownList<IUiAsyncTableFilterOption>
                                id={dropdownListId}
                                items={filteredOptions}
                                itemHeightGetter={getItemHeight}
                                renderItem={({ item }) => (
                                    <UiAsyncTableDropdownItem
                                        label={item.label ?? String(item.value)}
                                        secondaryLabel={item.secondaryLabel}
                                        onClick={() => onItemClick(item, closeDropdown)}
                                        isSelected={isItemSelected(item)}
                                        isMultiSelect={isMultiSelect}
                                        isUnderlined={isAllOption(item)}
                                        role="none"
                                    />
                                )}
                                accessibilityConfig={{ role: "listbox", ariaLabel: label }}
                                getItemKey={(item) => String(item.value)}
                                getIsItemSelected={(item) => !!isItemSelected(item)}
                                isSearchCombobox={false}
                                isMultiSelectable={isMultiSelect}
                                searchLabel={intl.formatMessage(messages["filterSearchPlaceholder"])}
                                showSearch
                                searchPlaceholder={intl.formatMessage(messages["filterSearchPlaceholder"])}
                                searchString={searchValue}
                                searchFieldSize="small"
                                onSearch={setSearchValue}
                                onKeyDownSelect={(item) => onItemClick(item, closeDropdown)}
                                // Without it, Enter picks the highlighted option, as Space does.
                                onKeyDownConfirm={isMultiSelect ? onApplyFactory(closeDropdown) : undefined}
                                closeDropdown={closeDropdown}
                            />
                            {isMultiSelect ? (
                                <div className={e("filter-bottom")}>
                                    <ContentDivider className={e("filter-bottom-divider")} />
                                    <div className={e("filter-buttons")}>
                                        <UiButton
                                            label={intl.formatMessage(messages["filterOptionCancel"])}
                                            onClick={onCancelFactory(closeDropdown)}
                                            variant="secondary"
                                            size="small"
                                        />
                                        <UiButton
                                            label={intl.formatMessage(messages["filterOptionApply"])}
                                            onClick={onApplyFactory(closeDropdown)}
                                            variant="primary"
                                            size="small"
                                            isDisabled={!isApplyButtonEnabled}
                                        />
                                    </div>
                                </div>
                            ) : null}
                            {isFiltersTooLarge ? (
                                <div className={e("filter-error")}>
                                    <Message type="error">
                                        <FormattedMessage
                                            id={messages["filterTooLarge"].id}
                                            values={{
                                                strong: (chunks) => <strong>{chunks}</strong>,
                                            }}
                                        />
                                    </Message>
                                </div>
                            ) : null}
                        </div>
                    </UiAutofocus>
                )}
            />
        </div>
    );
}

function useAsyncTableFilterState({
    options,
    selected,
    onItemsSelect,
    isMultiSelect,
    hasAllOption,
    label,
}: IUiAsyncTableFilterProps) {
    const intl = useIntl();
    const [checkedItems, setCheckedItems] = useState<Map<string, IUiAsyncTableFilterOption>>(
        getFilterOptionsMap(selected ?? []),
    );
    const [searchValue, setSearchValue, debouncedSearchValue] = useDebouncedState("", 300);

    useEffect(() => {
        setCheckedItems(getFilterOptionsMap(selected ?? []));
    }, [selected]);

    const filteredOptions = useMemo(() => {
        const searchLowerCased = debouncedSearchValue.toLowerCase();
        const filteredOptions = options.filter((option) =>
            (option.label ?? "").toLowerCase().includes(searchLowerCased),
        );
        const allLabel = intl.formatMessage(messages["filterOptionAll"]);
        // Kept when nothing matches, so a picked value can always be cleared.
        if (hasAllOption && !isMultiSelect) {
            return [{ value: FILTER_OPTION_ALL_VALUE, label: allLabel }, ...filteredOptions];
        }
        if (filteredOptions.length === 0) {
            return filteredOptions;
        }
        if (isMultiSelect) {
            return [
                { value: FILTER_OPTION_ALL_VALUE, label: allLabel, secondaryLabel: `(${options.length})` },
                ...filteredOptions,
            ];
        }
        return filteredOptions;
    }, [options, debouncedSearchValue, isMultiSelect, hasAllOption, intl]);

    const isAllSelected = useMemo(() => {
        return checkedItems.size === options.length;
    }, [checkedItems, options]);

    const onSelectAll = useCallback(() => {
        if (isAllSelected) {
            setCheckedItems(new Map());
        } else {
            setCheckedItems(getFilterOptionsMap(options));
        }
    }, [options, isAllSelected]);

    const onItemClick = useCallback(
        (item: IUiAsyncTableFilterOption, closeDropdown: () => void) => {
            if (isMultiSelect) {
                if (isAllOption(item)) {
                    onSelectAll();
                    return;
                }
                setCheckedItems((prev) => {
                    const newCheckedItems = new Map(prev);
                    if (newCheckedItems.has(item.value)) {
                        newCheckedItems.delete(item.value);
                    } else {
                        newCheckedItems.set(item.value, item);
                    }
                    return newCheckedItems;
                });
            } else {
                onItemsSelect(isAllOption(item) ? [] : [item]);
                closeDropdown();
            }
        },
        [onItemsSelect, isMultiSelect, onSelectAll],
    );

    const isItemSelected = useCallback(
        (item: IUiAsyncTableFilterOption) => {
            if (isMultiSelect) {
                if (isAllOption(item)) {
                    return isAllSelected;
                }
                return checkedItems.has(item.value);
            }
            if (isAllOption(item)) {
                return !selected?.length;
            }
            return selected?.some((selectedItem) => selectedItem.value === item.value);
        },
        [checkedItems, isMultiSelect, isAllSelected, selected],
    );

    // deep comparison of selected and checked items
    const isApplyButtonEnabled = useMemo(() => {
        const selectedValues = new Set(selected?.map((item) => item.value) || []);
        const checkedValues = new Set(checkedItems.keys());

        if (checkedValues.size === 0) {
            return false;
        }

        if (selectedValues.size !== checkedValues.size) {
            return true;
        }

        for (const value of selectedValues) {
            if (!checkedValues.has(value)) {
                return true;
            }
        }

        return false;
    }, [selected, checkedItems]);

    const labelWithSelected = useMemo(() => {
        // A single-select filter with its own "All" option selects nothing for it.
        const isAll =
            hasAllOption && !isMultiSelect ? !selected?.length : selected?.length === options.length;
        let selectedLabels;
        if (isAll) {
            selectedLabels = intl.formatMessage(messages["filterOptionAll"]);
        } else {
            selectedLabels = selected?.map((item) => item.label).join(", ");
        }
        return `${label}: ${selectedLabels}`;
    }, [label, selected, options, hasAllOption, isMultiSelect, intl]);

    const onApplyFactory = useCallback(
        (closeDropdown: () => void) => () => {
            onItemsSelect(Array.from(checkedItems.values()));
            closeDropdown();
        },
        [onItemsSelect, checkedItems],
    );

    const onCancelFactory = useCallback(
        (closeDropdown: () => void) => () => {
            setCheckedItems(getFilterOptionsMap(selected ?? []));
            closeDropdown();
        },
        [selected],
    );

    return {
        filteredOptions,
        searchValue,
        isApplyButtonEnabled,
        labelWithSelected,
        setSearchValue,
        onItemClick,
        isItemSelected,
        onApplyFactory,
        onCancelFactory,
    };
}

function isAllOption(item: IUiAsyncTableFilterOption | undefined) {
    return item?.value === FILTER_OPTION_ALL_VALUE;
}
