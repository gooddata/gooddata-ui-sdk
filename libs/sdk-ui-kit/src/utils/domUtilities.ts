// (C) 2020-2026 GoodData Corporation

import { type KeyboardEvent } from "react";

import { CONFIRM_DIALOG_BASE_ID } from "../Dialog/elementId.js";
import { type IRegion } from "../typings/domUtilities.js";
import { type NavigationDirection } from "../typings/navigation.js";

import { elementScale } from "./elementScale.js";

/**
 * Removes the element specified from the DOM
 */
export const removeFromDom = (element: HTMLElement | null): void => {
    if (element?.parentNode) {
        element.parentNode.removeChild(element);
    }
};

interface IRegionOfRectOptions {
    element: HTMLElement;
    boundingRect: DOMRect;
    ignoreScrollOffsets?: boolean;
    windowObject?: Window;
}

const regionOfRect = ({
    element,
    boundingRect,
    ignoreScrollOffsets,
    windowObject = window,
}: IRegionOfRectOptions): IRegion => {
    const offsetLeft = (ignoreScrollOffsets ? 0 : windowObject.pageXOffset) + boundingRect.left;
    const offsetTop = (ignoreScrollOffsets ? 0 : windowObject.pageYOffset) + boundingRect.top;
    const width = element.offsetWidth || boundingRect.width;
    const height = element.offsetHeight || boundingRect.height;

    return {
        left: offsetLeft,
        top: offsetTop,
        width,
        height,
        bottom: offsetTop + height,
        right: offsetLeft + width,
    };
};

/**
 * Returns bounding rectangle of specified elements
 * in local (relative to offset parent of element)
 * coordinate space
 *
 * @param element - element to get the region for
 * @param ignoreScrollOffsets - whether to ignore scrollOffsets
 * @param windowObject - use for unit test only
 * @returns Bounding rectangle
 */
export const region = (element: HTMLElement, ignoreScrollOffsets?: boolean, windowObject = window): IRegion =>
    regionOfRect({
        element,
        boundingRect: element.getBoundingClientRect(),
        ignoreScrollOffsets,
        windowObject,
    });

/**
 * Returns a value indicating whether the element
 * specified is mounted to the DOM
 */
const isInDom = (element: any) => {
    let elem = element;
    while (elem) {
        if (elem === document) {
            return true;
        }
        elem = elem.parentNode;
    }
    return false;
};

/**
 * Returns a value indicating whether the element
 * specified is fixed position
 * or is contained in fixed position element
 */
export const isFixedPosition = (element: HTMLElement | string): boolean => {
    let elem = typeof element === "string" ? (document.querySelector(element) as HTMLElement) : element;

    if (!elem) {
        return true;
    }

    while (elem) {
        if (elem.style?.position === "fixed") {
            return true;
        }
        elem = elem.parentNode as HTMLElement;
    }

    return false;
};

/**
 * Returns bounding rectangle of specified elements
 * in local (relative to offset parent of element)
 * coordinate space
 */
export const elementRegion = (
    elementOrSelector: HTMLElement | string,
    getRegionBasedOnPosition?: boolean,
): IRegion => {
    const elem =
        typeof elementOrSelector === "string"
            ? (document.querySelector(elementOrSelector) as HTMLElement)
            : elementOrSelector;

    if (!elem) {
        return {} as IRegion;
    }

    if (isInDom(elem)) {
        // If element is contained within DOM, we can simply measure it as is
        return region(elem, getRegionBasedOnPosition && isFixedPosition(elem));
    }

    // In case the element is not yet in DOM
    // we have to append it first to be able to measure it.
    // Since we don't want to overwrite any CSS properties previously defined
    // on element, we have to back the old CSS properties up.
    const originalCss = {
        position: elem.style.position,
        visibility: elem.style.visibility,
    };

    // Append the element to DOM and ensure its not visible neither it causes
    // document reflow
    elem.style.position = "absolute";
    elem.style.visibility = "hidden";
    document.body.appendChild(elem);

    // Measure the element now
    const reg = region(elem);

    // Restore previous state as much as possible
    removeFromDom(elem);
    elem.style.position = originalCss.position;
    elem.style.visibility = originalCss.visibility;

    return reg;
};

/**
 * Returns the region the element covers on screen: as {@link elementRegion}, but with the size the
 * element is drawn at, which differs from its layout size when a CSS transform scales it.
 */
export const drawnElementRegion = (
    elementOrSelector: HTMLElement | string,
    getRegionBasedOnPosition?: boolean,
): IRegion => {
    const elem =
        typeof elementOrSelector === "string"
            ? document.querySelector<HTMLElement>(elementOrSelector)
            : elementOrSelector;
    if (!elem) {
        return {} as IRegion;
    }
    if (!isInDom(elem)) {
        return elementRegion(elem, getRegionBasedOnPosition);
    }
    const boundingRect = elem.getBoundingClientRect();
    const layoutRegion = regionOfRect({
        element: elem,
        boundingRect,
        ignoreScrollOffsets: getRegionBasedOnPosition && isFixedPosition(elem),
    });
    const scale = elementScale(elem, boundingRect);
    if (scale.x === 1 && scale.y === 1) {
        return layoutRegion;
    }
    const width = layoutRegion.width * scale.x;
    const height = layoutRegion.height * scale.y;
    return {
        ...layoutRegion,
        width,
        height,
        right: layoutRegion.left + width,
        bottom: layoutRegion.top + height,
    };
};

export const isElementTextInput = (element: HTMLElement | EventTarget | null | undefined): boolean => {
    if (!element || !("tagName" in element)) {
        return false;
    }

    const { tagName, type } = element as HTMLInputElement;

    const tagNameInLowercase = tagName.toLowerCase();
    const typeInLowercase = type ? type.toLowerCase() : "";

    return (
        tagNameInLowercase === "textarea" ||
        (tagNameInLowercase === "input" && (typeInLowercase === "text" || typeInLowercase === "number")) ||
        // A rich text editor (CodeMirror, for one) puts the caret in a contenteditable host rather
        // than in a form control, and the caret usually sits in a descendant of that host. Read the
        // editability the browser resolved rather than the attribute: it accounts for inheritance and
        // stays false for contenteditable="false", so a read-only editor does not count as text entry.
        (element as HTMLElement).isContentEditable === true
    );
};

/**
 * Checks whether an element matches an allowed focus source or is contained within one.
 * @internal
 */
export const canStealFocusFrom = (
    element: Element | null,
    stealFocusFrom?: readonly (string | HTMLElement)[],
): boolean => {
    return Boolean(
        element &&
        stealFocusFrom?.some((source) =>
            typeof source === "string" ? element.closest(source) : source.contains(element),
        ),
    );
};

export const isElementSubmitButton = (event: KeyboardEvent) => {
    const { id } = event.target as HTMLElement;

    return id === CONFIRM_DIALOG_BASE_ID;
};

/**
 * @internal
 */
export const focusableElementsSelector = [
    // Interactive form elements
    "button:not(:disabled)",
    "input:not(:disabled)",
    "select:not(:disabled)",
    "textarea:not(:disabled)",

    // Links and areas
    "a[href]",
    "area[href]",

    // Custom elements with tabindex
    "[tabindex]:not(:disabled)",

    // Media with controls
    "audio[controls]",
    "video[controls]",

    // Editable content
    '[contenteditable]:not([contenteditable="false"])',
].join(",");

const EDITABLE_KEYWORDS = ["", "true", "plaintext-only"];

/**
 * The state the element's own contenteditable attribute sets, the way the HTML spec reads it: the
 * keywords are case-insensitive, and a missing or unknown value inherits the parent's state.
 */
const getOwnEditableState = (element: Element): "editable" | "notEditable" | "inherit" => {
    const value = element.getAttribute("contenteditable")?.toLowerCase();

    if (value === undefined) {
        return "inherit";
    }
    if (EDITABLE_KEYWORDS.includes(value)) {
        return "editable";
    }
    return value === "false" ? "notEditable" : "inherit";
};

const isEffectivelyEditable = (element: Element | null): boolean => {
    for (let current = element; current; current = current.parentElement) {
        const state = getOwnEditableState(current);

        if (state !== "inherit") {
            return state === "editable";
        }
    }
    return false;
};

/**
 * The outermost editable element: it makes itself editable, inside content that is not. An editable
 * element nested in another one is part of its host's content, not a Tab stop of its own.
 */
const isEditingHost = (element: HTMLElement) =>
    getOwnEditableState(element) === "editable" && !isEffectivelyEditable(element.parentElement);

// Browsers report tabIndex -1 for an editing host without a tabindex attribute, although Tab
// reaches it like an input. Without this, a rich text editor (CodeMirror, for one) drops out of
// every focus trap.
const getTabIndex = (element: HTMLElement) => {
    return isEditingHost(element) && !element.hasAttribute("tabindex") ? 0 : element.tabIndex;
};

const isNotNegativeTabIndex = (element: HTMLElement) => getTabIndex(element) >= 0;

const isVisible = (element: HTMLElement, includeHidden: boolean = false) => {
    // checkVisibility if available (modern browsers)
    if ("checkVisibility" in element) {
        const options = includeHidden
            ? {
                  // does only basic visibility check
              }
            : {
                  // Commented out because it was causing issues with our custom checkboxes since they are hidden by opacity: 0
                  // opacityProperty: true,
                  visibilityProperty: true,
              };

        return element.checkVisibility({
            ...options,
        });
    }
    // offsetParent (hacky fallback for older browsers)
    // offset parent is not defined if some ancestor is hidden
    return (element as any).offsetParent !== null;
};

const isModalDialog = (element: Element) => {
    if (element.tagName !== "DIALOG") {
        return false;
    }
    try {
        return element.matches(":modal");
    } catch {
        // an engine that does not know the selector has no modal dialogs either
        return false;
    }
};

/**
 * An element in an inert subtree cannot take the focus, whatever its tab index says. A modal dialog
 * (opened with showModal) escapes the inertness of its ancestors, so the search stops there; an
 * inert attribute on the dialog itself or inside it still counts.
 */
const isInert = (element: HTMLElement) => {
    for (let current: Element | null = element; current; current = current.parentElement) {
        if (current.hasAttribute("inert")) {
            return true;
        }
        if (isModalDialog(current)) {
            return false;
        }
    }
    return false;
};

const isFocusable = (element: HTMLElement, includeHidden: boolean = false) => {
    return isNotNegativeTabIndex(element) && !isInert(element) && isVisible(element, includeHidden);
};
/**
 * @internal
 * Returns the focusable elements of the given element
 * @param element - the element to get the focusable elements from
 * @param includeHidden - whether to include hidden elements
 * @returns an object containing the focusable elements, the first focusable element, and the last focusable element
 */
export const getFocusableElements = (element?: HTMLElement | null, includeHidden: boolean = false) => {
    const focusableElements = Array.from(
        element?.querySelectorAll<HTMLElement>(focusableElementsSelector) ?? [],
    ).filter((element) => {
        return isFocusable(element, includeHidden);
    });
    const firstElement = focusableElements?.[0];
    const lastElement = focusableElements?.[focusableElements.length - 1];
    return { focusableElements, firstElement, lastElement };
};

/**
 * @internal
 */
export const isAriaDisabled = (element: Element | null | undefined): boolean =>
    element?.getAttribute("aria-disabled") === "true";

/**
 * @internal
 * The first focusable element to give focus to when a container opens. A disabled button can take
 * focus, so Tab reaches it, but it is never where focus starts.
 */
export const getInitialFocusElement = (
    element?: HTMLElement | null,
    includeHidden: boolean = false,
): HTMLElement | undefined =>
    getFocusableElements(element, includeHidden).focusableElements.find(
        (focusable) => !isAriaDisabled(focusable),
    );

/**
 * @internal
 * @param element - the element to test for focusability
 * @param includeHidden - whether to treat hidden elements as focusable
 * @returns whether or not the supplied element is focusable
 */
export const isElementFocusable = (element?: HTMLElement | null, includeHidden: boolean = false) => {
    return element?.matches(focusableElementsSelector) && isFocusable(element, includeHidden);
};

/**
 * @internal
 * @returns whether the browser dropped the focus to the document body, e.g. because the focused element
 * was unmounted
 */
export const isFocusLost = () => !document.activeElement || document.activeElement === document.body;

/**
 * @internal
 * Check a single sibling element for focusable descendants.
 *
 * @param sibling - The sibling element to check
 * @param direction - Direction to determine which focusable element to return
 * @returns The first or last focusable element within the sibling, or null
 */
export const findFocusableElementInSibling = (
    sibling: Element,
    direction: NavigationDirection = "forward",
): HTMLElement | null => {
    const siblingElement = sibling as HTMLElement;

    // Skip hidden elements early - avoid expensive querySelectorAll on hidden subtrees
    // offsetParent is null if element or ancestor is display:none
    if (siblingElement.offsetParent === null && siblingElement !== document.body) {
        return null;
    }

    const { firstElement, lastElement } = getFocusableElements(siblingElement);

    // Use the pre-computed first/last element instead of array access
    return direction === "forward" ? (firstElement ?? null) : (lastElement ?? null);
};

/**
 * @internal
 * Find the next or previous focusable element outside of a given container by traversing up the DOM tree.
 * This is more efficient than querying all focusable elements on the page.
 *
 * @param container - The container to find focusable elements outside of
 * @param direction - 'forward' for next element (Tab), 'backward' for previous element (Shift+Tab)
 * @returns The next/previous focusable element, or null if none found
 */
export const findFocusableElementOutsideContainer = (
    container: HTMLElement,
    direction: NavigationDirection = "forward",
): HTMLElement | null => {
    let currentElement: HTMLElement | null = container;

    // Traverse up the DOM tree
    while (currentElement) {
        // Check siblings one by one (lazy evaluation)
        let sibling =
            direction === "forward"
                ? currentElement.nextElementSibling
                : currentElement.previousElementSibling;

        // Check each sibling immediately instead of collecting all first
        while (sibling) {
            const targetElement = findFocusableElementInSibling(sibling, direction);
            if (targetElement) {
                return targetElement;
            }

            // Move to next/previous sibling
            sibling = direction === "forward" ? sibling.nextElementSibling : sibling.previousElementSibling;
        }

        // Move up to parent and continue searching
        currentElement = currentElement.parentElement;
    }

    return null;
};
