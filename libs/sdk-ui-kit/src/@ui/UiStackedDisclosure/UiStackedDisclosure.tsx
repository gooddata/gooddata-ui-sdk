// (C) 2026 GoodData Corporation

import {
    type CSSProperties,
    Children,
    type ReactNode,
    isValidElement,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from "react";

import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { accessibilityConfigToAttributes } from "../../typings/utilities.js";
import { getFocusableElements } from "../../utils/domUtilities.js";

import { ExpandPill } from "./ExpandPill.js";
import { b, e } from "./stackedDisclosureBem.js";

function syncInert(element: HTMLElement, isInert: boolean, focusFallback: HTMLElement | null) {
    // An inert element cannot keep the focus. The browser then moves the focus to the body.
    if (isInert && element.contains(document.activeElement)) {
        focusFallback?.focus();
    }
    element.toggleAttribute("inert", isInert);
}

function focusFirstItem(element: HTMLElement) {
    getFocusableElements(element).firstElement?.focus();
}

/**
 * @internal
 */
export interface IUiStackedDisclosureAccessibilityConfig extends IAccessibilityConfigBase {
    /**
     * Accessible name of the control while the list is collapsed. Defaults to `expandLabel`.
     */
    expandAriaLabel?: string;
    /**
     * Accessible name of the control while the list is expanded. Defaults to `collapseLabel`.
     */
    collapseAriaLabel?: string;
}

/**
 * @internal
 */
export interface IUiStackedDisclosureProps {
    children: ReactNode;
    /**
     * Number of items that stay visible while the list is collapsed. Defaults to 1.
     */
    visibleCount?: number;
    /**
     * Controlled state. Omit it to let the component keep the state.
     */
    isExpanded?: boolean;
    defaultExpanded?: boolean;
    onExpandedChange?: (isExpanded: boolean) => void;
    expandLabel: string;
    collapseLabel: string;
    /**
     * Removes the top corner radius, for a surface attached below another surface.
     */
    isDocked?: boolean;
    /**
     * The component does not react to input. The items render their own loading state.
     */
    isLoading?: boolean;
    accessibilityConfig?: IUiStackedDisclosureAccessibilityConfig;
    dataTestId?: string;
}

/**
 * @internal
 */
export function UiStackedDisclosure({
    children,
    visibleCount = 1,
    isExpanded: isExpandedProp,
    defaultExpanded = false,
    onExpandedChange,
    expandLabel,
    collapseLabel,
    isDocked = false,
    isLoading = false,
    accessibilityConfig,
    dataTestId,
}: IUiStackedDisclosureProps) {
    const faceId = useId();
    const moreRef = useRef<HTMLDivElement | null>(null);
    const toggleRef = useRef<HTMLButtonElement | null>(null);
    const focusOnExpandRef = useRef(false);
    const [isExpandedState, setIsExpandedState] = useState(defaultExpanded);
    const isExpanded = isExpandedProp ?? isExpandedState;

    const items = Children.toArray(children);
    const visibleItems = items.slice(0, visibleCount);
    const hiddenItems = items.slice(visibleCount);
    const hasHiddenItems = hiddenItems.length > 0;

    const { expandAriaLabel, collapseAriaLabel, ...regionAccessibilityConfig } = accessibilityConfig ?? {};

    // Runs after each render. A controlled parent that rejects the change keeps the attribute.
    useLayoutEffect(() => {
        const more = moreRef.current;
        if (more) {
            syncInert(more, !isExpanded, toggleRef.current);
            if (isExpanded && focusOnExpandRef.current) {
                focusFirstItem(more);
            }
        }
        focusOnExpandRef.current = false;
    });

    const onToggle = () => {
        const next = !isExpanded;
        focusOnExpandRef.current = next;
        setIsExpandedState(next);
        onExpandedChange?.(next);
    };

    return (
        <div
            className={b({ isExpanded, isDocked, isLoading, hasHiddenItems })}
            role="group"
            aria-busy={isLoading || undefined}
            data-testid={dataTestId}
            {...accessibilityConfigToAttributes(regionAccessibilityConfig)}
        >
            <div className={e("face")} id={faceId}>
                <div className={e("visible")}>{visibleItems}</div>
                {hasHiddenItems ? (
                    <div className={e("more")} ref={moreRef}>
                        <div className={e("more-clip")}>
                            <div className={e("list")}>
                                {hiddenItems.map((item, index) => (
                                    <div
                                        key={isValidElement(item) && item.key !== null ? item.key : index}
                                        className={e("item")}
                                        style={{ "--item-index": index } as CSSProperties}
                                    >
                                        {item}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
            {hasHiddenItems ? (
                <>
                    <span className={e("layers")} aria-hidden="true">
                        <span className={e("layer")} />
                        <span className={e("layer")} />
                    </span>
                    <ExpandPill
                        isExpanded={isExpanded}
                        label={isExpanded ? collapseLabel : expandLabel}
                        ariaLabel={isExpanded ? collapseAriaLabel : expandAriaLabel}
                        controlsId={faceId}
                        isLoading={isLoading}
                        onToggle={onToggle}
                        buttonRef={toggleRef}
                        dataTestId={dataTestId ? `${dataTestId}-toggle` : undefined}
                    />
                </>
            ) : null}
        </div>
    );
}
