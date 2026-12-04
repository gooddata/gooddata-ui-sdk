// (C) 2025-2026 GoodData Corporation

import { useCallback, useEffect, useRef, useState } from "react";

import { useCombineRefs } from "@gooddata/sdk-ui";
import { type EmptyObject } from "@gooddata/util";

import { ScopedIdStore, useScopedIdStoreValue } from "../../hooks/useScopedId.js";
import { UiTabsBem } from "../bem.js";
import { getTypedUiTabsContextStore } from "../context.js";
import { type IUiTab, type IUiTabComponentProps } from "../types.js";
import { useTabsKeyboardNavigation } from "../useTabsKeyboardNavigation.js";

/**
 * @internal
 */
export function DefaultUiTabsContainer<
    TTabProps extends Record<any, any> = EmptyObject,
    TTabActionProps extends Record<any, any> = EmptyObject,
>(_props: IUiTabComponentProps<"Container", TTabProps, TTabActionProps>) {
    const store = getTypedUiTabsContextStore<TTabProps, TTabActionProps>();
    const {
        Tab,
        accessibilityConfig,
        size,
        tabs,
        selectedTabId,
        onTabSelect,
        onTabDoubleClick,
        containerRef: resizeContainerRef,
        AllTabs,
        disableBottomBorder,
        isOverflowing,
    } = store.useContextStoreValues([
        "Tab",
        "accessibilityConfig",
        "size",
        "tabs",
        "selectedTabId",
        "onTabSelect",
        "onTabDoubleClick",
        "containerRef",
        "AllTabs",
        "disableBottomBorder",
        "isOverflowing",
    ]);

    const handleSelectTab = useCallback(
        (tab: IUiTab<TTabProps, TTabActionProps>) => {
            onTabSelect(tab);
        },
        [onTabSelect],
    );

    const selectedIndex = Math.max(
        0,
        tabs.findIndex((t) => t.id === selectedTabId),
    );
    const { onKeyDown, focusedItem, focusedIndex, setFocusedIndex } = useTabsKeyboardNavigation({
        items: tabs,
        onSelect: handleSelectTab,
        focusedIndex: selectedIndex,
    });

    const [isFocusWithin, setIsFocusWithin] = useState(false);
    const tabStopItem = isFocusWithin ? focusedItem : tabs[selectedIndex];

    const scopedIdStoreValue = useScopedIdStoreValue<IUiTab<TTabProps, TTabActionProps> | undefined>(
        (item) => item?.id ?? "",
    );
    const focusedTabId = focusedItem
        ? (focusedItem.tabId ?? scopedIdStoreValue.makeId({ item: focusedItem, specifier: "tab" }))
        : "";

    const focusedItemContainerId = scopedIdStoreValue.makeId({
        item: focusedItem,
        specifier: "tab-scroll-target",
    });
    const selectedItemContainerId = scopedIdStoreValue.makeId({
        item: tabs[selectedIndex],
        specifier: "tab-scroll-target",
    });

    const focusContainerRef = useRef<HTMLElement>(null);

    useEffect(() => {
        const container = focusContainerRef.current;
        const isFocusInFocusedTab = container?.children[focusedIndex]?.contains(document.activeElement);

        if (container?.contains(document.activeElement) && !isFocusInFocusedTab) {
            document.getElementById(focusedTabId)?.focus();
            document
                .getElementById(focusedItemContainerId)
                ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
        }
    }, [focusedIndex, focusedTabId, focusedItemContainerId]);

    useEffect(() => {
        document
            .getElementById(selectedItemContainerId)
            ?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
    }, [selectedItemContainerId, selectedIndex, isOverflowing]);

    return (
        <div
            className={UiTabsBem.b({
                size: size ?? "medium",
                overflow: true,
                "disable-border": disableBottomBorder ?? false,
            })}
        >
            <div
                className={UiTabsBem.e("container")}
                ref={useCombineRefs(resizeContainerRef, focusContainerRef)}
                onKeyDown={onKeyDown}
                onFocus={(event) => {
                    setIsFocusWithin(true);
                    const index = Array.from(event.currentTarget.children).findIndex((tabElement) =>
                        tabElement.contains(event.target),
                    );
                    if (index >= 0) {
                        setFocusedIndex(index);
                    }
                }}
                onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                        setIsFocusWithin(false);
                    }
                }}
                id={scopedIdStoreValue.containerId}
                tabIndex={-1}
                aria-label={accessibilityConfig?.ariaLabel}
                aria-labelledby={accessibilityConfig?.ariaLabelledBy}
                aria-describedby={accessibilityConfig?.ariaDescribedBy}
                aria-expanded={accessibilityConfig?.ariaExpanded}
                role={accessibilityConfig?.role}
            >
                <ScopedIdStore value={scopedIdStoreValue}>
                    {tabs.map((tab) => {
                        const isSelected = selectedTabId === tab.id;
                        const onSelect = () => onTabSelect(tab);
                        const onDoubleClick = () => onTabDoubleClick?.(tab);
                        const isFocused = tabStopItem === tab;

                        return (
                            <Tab
                                key={tab.id}
                                tab={tab}
                                isSelected={isSelected}
                                isFocused={isFocused}
                                onSelect={onSelect}
                                onDoubleClick={onDoubleClick}
                            />
                        );
                    })}
                </ScopedIdStore>
            </div>

            <AllTabs />
        </div>
    );
}
