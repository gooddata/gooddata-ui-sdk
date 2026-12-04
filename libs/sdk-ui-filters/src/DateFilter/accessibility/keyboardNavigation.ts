// (C) 2025-2026 GoodData Corporation

import { type KeyboardEvent, type MutableRefObject } from "react";

import { getFocusableElements, makeLinearKeyboardNavigation } from "@gooddata/sdk-ui-kit";

/**
 * @internal
 */
enum ActiveElementRole {
    OPTION = "option",
    TAB = "tab",
}

/**
 * Configuration for Date filter keyboard navigation handler
 * @internal
 */
interface IDateFilterKeyboardNavigationConfig {
    /** Reference to the date filter container element */
    dateFilterContainerRef: MutableRefObject<HTMLDivElement | null>;
    /** Reference to the date filter body element */
    dateFilterBodyRef: MutableRefObject<HTMLDivElement | null>;
    /** Optional callback to close the dropdown */
    closeDropdown?: () => void;
}

/**
 * Configuration for granularity tabs keyboard navigation handler
 * @internal
 */
interface IGranularityTabsKeyboardNavigationConfig {
    /** Reference to the granularity tabs element */
    tabGranularityRef: MutableRefObject<HTMLDivElement | null>;
}

/**
 * Checks if keyboard navigation should be handled for the given element
 * @param ref - Reference to the container element
 * @param activeElement - Currently active HTML element
 * @param role - Role of the active HTML element
 * @returns boolean indicating if keyboard navigation should be handled
 * @internal
 */
const shouldHandleKeyboardNavigation = (
    ref: MutableRefObject<HTMLDivElement | null>,
    activeElement: HTMLElement,
    role: ActiveElementRole,
): boolean => ref.current?.contains(activeElement) === true && activeElement.role === role;

/**
 * Finds the next focusable element in the given direction
 * @param items - Array of focusable elements
 * @param currentIndex - Current element index
 * @param direction - Direction to search (-1 for previous, 1 for next)
 * @returns The next focusable element or undefined if not found
 * @internal
 */
const findNextFocusableElement = (
    items: HTMLElement[],
    currentIndex: number,
    direction: number,
): HTMLElement | undefined => {
    if (items.length === 0) {
        return undefined;
    }
    const nextIndex = (currentIndex + direction + items.length) % items.length;
    return items[nextIndex];
};

// Whether `first` precedes `second` in document order and does not contain it.
const isBefore = (first: Node, second: Node): boolean =>
    (first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 &&
    !first.contains(second);

// Cycles Tab focus through the visible focusable elements of the dropdown, wrapping at both ends.
const handleTabNavigation = (
    event: KeyboardEvent,
    dateFilterContainerRef: MutableRefObject<HTMLDivElement | null>,
): void => {
    if (event.key !== "Tab") {
        return;
    }

    event.stopPropagation();
    event.preventDefault();

    const { focusableElements } = getFocusableElements(dateFilterContainerRef.current);

    const active = document.activeElement as HTMLElement;

    // A list box is a single Tab stop (roving tabindex): from any of its options, which may have
    // tabindex -1 after arrow navigation, Tab leaves the whole list box in the given direction.
    const listbox = active?.closest<HTMLElement>("[role='listbox']");
    if (listbox && dateFilterContainerRef.current?.contains(listbox)) {
        const outside = focusableElements.filter((element) => !listbox.contains(element));
        const target = event.shiftKey
            ? outside.filter((element) => isBefore(element, listbox)).pop()
            : outside.find((element) => isBefore(listbox, element));
        (target ?? (event.shiftKey ? outside[outside.length - 1] : outside[0]))?.focus();
        return;
    }

    const currentIndex = focusableElements.indexOf(active);

    if (currentIndex === -1) {
        const direction = event.shiftKey ? focusableElements.length - 1 : 1;
        focusableElements[direction]?.focus();
    } else {
        const direction = event.shiftKey ? -1 : 1;
        const nextIndex = (currentIndex + direction + focusableElements.length) % focusableElements.length;
        focusableElements[nextIndex]?.focus();
    }
};

/**
 * Creates a keyboard event handler for the date filter component
 * @param config - Configuration object containing ref and optional close handler
 * @returns Keyboard event handler function
 * @internal
 */
export const createDateFilterKeyboardHandler =
    ({ dateFilterContainerRef, dateFilterBodyRef, closeDropdown }: IDateFilterKeyboardNavigationConfig) =>
    (event: KeyboardEvent): void => {
        if (!dateFilterBodyRef.current || !dateFilterContainerRef.current) {
            return;
        }

        const items = Array.from(
            dateFilterBodyRef.current.querySelectorAll<HTMLElement>("[role='option']"),
        ).filter((element) => !element.closest("[hidden]"));
        const activeElement = document.activeElement as HTMLElement;

        const keyboardHandler = makeLinearKeyboardNavigation({
            onFocusPrevious: () => {
                if (
                    shouldHandleKeyboardNavigation(dateFilterBodyRef, activeElement, ActiveElementRole.OPTION)
                ) {
                    const currentIndex = Array.from(items).indexOf(document.activeElement as HTMLElement);
                    const previousElement = findNextFocusableElement(items, currentIndex, -1);
                    previousElement?.focus();
                }
            },
            onFocusNext: () => {
                if (
                    shouldHandleKeyboardNavigation(dateFilterBodyRef, activeElement, ActiveElementRole.OPTION)
                ) {
                    const currentIndex = Array.from(items).indexOf(document.activeElement as HTMLElement);
                    const nextElement = findNextFocusableElement(items, currentIndex, 1);
                    nextElement?.focus();
                }
            },
            onFocusFirst: () => {
                if (
                    shouldHandleKeyboardNavigation(dateFilterBodyRef, activeElement, ActiveElementRole.OPTION)
                ) {
                    items[0]?.focus();
                }
            },
            onFocusLast: () => {
                if (
                    shouldHandleKeyboardNavigation(dateFilterBodyRef, activeElement, ActiveElementRole.OPTION)
                ) {
                    items[items.length - 1]?.focus();
                }
            },
            onClose: closeDropdown,
            onUnhandledKeyDown: (event) => {
                if (event.key === "Tab") {
                    handleTabNavigation(event, dateFilterContainerRef);
                }
            },
        });

        keyboardHandler(event);
    };

/**
 * Creates a keyboard event handler for a granularity tabs element, shared by the relative and absolute
 * date filter forms.
 * @param config - Configuration object containing the granularity tabs ref
 * @returns Keyboard event handler function
 * @internal
 */
export const createGranularityTabsKeyboardHandler = ({
    tabGranularityRef,
}: IGranularityTabsKeyboardNavigationConfig) => {
    return (event: KeyboardEvent): void => {
        if (!tabGranularityRef.current) {
            return;
        }

        const items = Array.from(tabGranularityRef.current.querySelectorAll("[tabindex]"));
        const activeElement = document.activeElement as HTMLElement;
        const currentIndex = items.findIndex((item) => item === activeElement);

        const keyboardHandler = makeLinearKeyboardNavigation({
            onFocusNext: () => {
                if (shouldHandleKeyboardNavigation(tabGranularityRef, activeElement, ActiveElementRole.TAB)) {
                    const nextElement =
                        currentIndex === items.length - 1 ? items[0] : items[currentIndex + 1];
                    (nextElement as HTMLElement)?.focus();
                }
            },
            onFocusPrevious: () => {
                if (shouldHandleKeyboardNavigation(tabGranularityRef, activeElement, ActiveElementRole.TAB)) {
                    const previousElement =
                        currentIndex <= 0 ? items[items.length - 1] : items[currentIndex - 1];
                    (previousElement as HTMLElement)?.focus();
                }
            },
            // Under a roving tabindex only the selected tab is focusable, so the first and last tabs come from
            // `items`, like the arrow keys above, not from the focusable elements.
            onFocusFirst: () => {
                if (shouldHandleKeyboardNavigation(tabGranularityRef, activeElement, ActiveElementRole.TAB)) {
                    (items[0] as HTMLElement | undefined)?.focus();
                }
            },
            onFocusLast: () => {
                if (shouldHandleKeyboardNavigation(tabGranularityRef, activeElement, ActiveElementRole.TAB)) {
                    (items[items.length - 1] as HTMLElement | undefined)?.focus();
                }
            },
        });

        keyboardHandler(event);
    };
};

export const submitRelativeDateFilterForm = (
    event: KeyboardEvent,
    canSubmit: boolean,
    withoutApply: boolean,
    submit: () => void,
) => {
    if (event.key === "Enter") {
        const canSubmitForm = canSubmit && document.activeElement instanceof HTMLInputElement;
        if (canSubmitForm && !withoutApply) {
            submit();
        }
    }

    if (event.key !== "Escape") {
        event.stopPropagation();
    }
};
