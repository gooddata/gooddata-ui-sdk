// (C) 2026 GoodData Corporation

import { type KeyboardEvent, useId, useMemo, useRef, useState } from "react";

import { type MessageDescriptor, useIntl } from "react-intl";

import { useDebouncedState } from "@gooddata/sdk-ui";

import {
    commonDialogMessages,
    olpAddGranteeDialogMessages,
    uiGranteeAsyncPickerMessages,
} from "../../locales.js";
import { type IconType } from "../@types/icon.js";
import { bem } from "../@utils/bem.js";
import { type GranteeAvatarKind } from "../UiGranteeAvatar/UiGranteeAvatar.js";
import {
    type IUiPagedChecklistHandle,
    type IUiPagedChecklistList,
    type IUiPagedChecklistTab,
    UiPagedChecklist,
} from "../UiPagedChecklist/UiPagedChecklist.js";
import { useUiCheckedItems } from "../UiPagedChecklist/useUiCheckedItems.js";
import { UiPopover } from "../UiPopover/UiPopover.js";
import { UiTextInput } from "../UiTextInput/UiTextInput.js";

import { type IUiGranteeAsyncOption, type UiGranteeAsyncPageLoader } from "./types.js";
import { useGranteePages } from "./useGranteePages.js";

const { e } = bem("gd-ui-kit-grantee-async-picker");

const SEARCH_DEBOUNCE_MS = 300;
const LIST_HEIGHT = 240;
const STATE_HEIGHT = 90;
// The tabs in order, and what each kind shows.
const KINDS: GranteeAvatarKind[] = ["group", "user"];
const KIND_UI: Record<
    GranteeAvatarKind,
    { label: MessageDescriptor; icon: IconType; noMatch: MessageDescriptor; allHidden: MessageDescriptor }
> = {
    group: {
        label: uiGranteeAsyncPickerMessages.sectionGroups,
        icon: "users",
        noMatch: uiGranteeAsyncPickerMessages.noResultsGroups,
        allHidden: uiGranteeAsyncPickerMessages.allAddedGroups,
    },
    user: {
        label: uiGranteeAsyncPickerMessages.sectionUsers,
        icon: "user",
        noMatch: uiGranteeAsyncPickerMessages.noResultsUsers,
        allHidden: uiGranteeAsyncPickerMessages.allAddedUsers,
    },
};

interface IGranteeSearchPopoverProps {
    loadPage: UiGranteeAsyncPageLoader;
    /** Ids the lists leave out: picked below the field, or hidden by the consumer. */
    hiddenIds: ReadonlySet<string>;
    /** Fires with the checked options when the user confirms with Add. */
    onAdd: (options: IUiGranteeAsyncOption[]) => void;
    /** Accessible name of the search field and of the popover. */
    ariaLabel: string;
}

/**
 * Search field of the grantee picker. Clicking or typing in it opens a popover, as wide as
 * the field, with Groups / Users tabs, a paged list with checkboxes per
 * tab, and Cancel / Add. The field stays the only search input: what the user types in it
 * filters the popover lists, and focus stays in the field while typing.
 */
export function GranteeSearchPopover({ loadPage, hiddenIds, onAdd, ariaLabel }: IGranteeSearchPopoverProps) {
    const intl = useIntl();
    const popoverId = useId();
    const inputRef = useRef<HTMLInputElement | null>(null);
    const checklistRef = useRef<IUiPagedChecklistHandle>(null);

    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<GranteeAvatarKind>("group");
    const [search, setSearch, debouncedSearch, setSearchImmediate] = useDebouncedState(
        "",
        SEARCH_DEBOUNCE_MS,
    );
    const { checked, toggle, clear } = useUiCheckedItems<IUiGranteeAsyncOption>();

    const { tabs, loadNextPage } = useGranteePages(
        loadPage,
        debouncedSearch,
        isOpen && search === debouncedSearch,
        activeTab,
    );

    const open = () => {
        setIsOpen(true);
    };

    const close = () => {
        setIsOpen(false);
        clear();
        setSearchImmediate("");
    };

    const commit = () => {
        onAdd([...checked.values()]);
        close();
    };

    // The popover is portalled, so Tab from the field would skip it. Arrow Down moves to the
    // list, Tab to the first control of the popover; Escape closes only the popover, not the
    // dialog around it.
    const handleFieldKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape" && isOpen) {
            event.preventDefault();
            event.stopPropagation();
            close();
            return;
        }
        if (event.key === "ArrowDown") {
            event.preventDefault();
            if (!isOpen) {
                open();
                return;
            }
            checklistRef.current?.focusList();
            return;
        }
        if (event.key === "Tab" && !event.shiftKey && isOpen) {
            event.preventDefault();
            checklistRef.current?.focusFirstControl();
        }
    };

    const checklistTabs: IUiPagedChecklistTab<GranteeAvatarKind>[] = KINDS.map((kind) => ({
        id: kind,
        label: intl.formatMessage(KIND_UI[kind].label),
        icon: KIND_UI[kind].icon,
        dataTestId: `grantee-search-tab-${kind}`,
    }));

    const tab = tabs[activeTab];
    // Hidden grantees leave the list. Checked rows stay, so they can be unchecked.
    const items = useMemo(() => tab.options.filter((o) => !hiddenIds.has(o.id)), [tab.options, hiddenIds]);
    const list: IUiPagedChecklistList<IUiGranteeAsyncOption> = {
        items,
        fetchedCount: tab.options.length,
        isLoading: tab.status === "idle" || tab.status === "loading",
        isError: tab.status === "error",
        hasNextPage: tab.hasNextPage,
        loadNextPage: () => loadNextPage(activeTab),
        noMatchMessage: intl.formatMessage(KIND_UI[activeTab].noMatch),
        allHiddenMessage: intl.formatMessage(KIND_UI[activeTab].allHidden),
        getItemLabel: (o) => o.name,
        getItemDescription: (o) => o.email,
        isItemChecked: (o) => checked.has(o.id),
        onItemToggle: toggle,
    };

    const placeholder = intl.formatMessage(olpAddGranteeDialogMessages.searchPlaceholder);

    return (
        <UiPopover
            isOpen={isOpen}
            onOpenChange={(next) => (next ? open() : close())}
            width="same-as-anchor"
            contentPadding="none"
            // Focus stays in the field while the user types; the field already carries the
            // combobox semantics, so the wrapper gets no aria-haspopup of its own.
            initialFocus={inputRef}
            returnFocusTo={inputRef}
            anchorAccessibilityConfig={{ ariaHaspopup: false }}
            optimalPlacement={false}
            accessibilityConfig={{ ariaLabel }}
            anchor={
                <div className={e("search", { isOpen })} onClick={open} data-testid="grantee-search-field">
                    <UiTextInput
                        inputRef={inputRef}
                        iconBefore="search"
                        placeholder={placeholder}
                        value={search}
                        onChange={(value) => {
                            setSearch(value);
                            if (!isOpen) {
                                open();
                            }
                        }}
                        onKeyDown={handleFieldKeyDown}
                        accessibilityConfig={{
                            ariaLabel,
                            role: "combobox",
                            ariaHaspopup: "dialog",
                            ariaExpanded: isOpen,
                            ariaControls: isOpen ? popoverId : undefined,
                        }}
                        dataTestId="grantee-search-input"
                    />
                </div>
            }
            content={
                <div id={popoverId} className={e("popover")} data-testid="grantee-search-popover">
                    <UiPagedChecklist
                        ref={checklistRef}
                        tabs={checklistTabs}
                        activeTabId={activeTab}
                        onTabChange={setActiveTab}
                        list={list}
                        listMaxHeight={LIST_HEIGHT}
                        stateHeight={STATE_HEIGHT}
                        errorMessage={intl.formatMessage(uiGranteeAsyncPickerMessages.stateError)}
                        cancelButton={{
                            label: intl.formatMessage(commonDialogMessages.cancel),
                            onClick: close,
                            dataTestId: "grantee-search-cancel",
                        }}
                        addButton={{
                            label: intl.formatMessage(uiGranteeAsyncPickerMessages.pickerAdd),
                            onClick: commit,
                            dataTestId: "grantee-search-add",
                        }}
                        isAddDisabled={checked.size === 0}
                    />
                </div>
            }
        />
    );
}
