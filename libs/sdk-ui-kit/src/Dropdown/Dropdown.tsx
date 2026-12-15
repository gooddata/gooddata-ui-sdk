// (C) 2007-2026 GoodData Corporation

import {
    type AriaAttributes,
    type AriaRole,
    type KeyboardEvent,
    type MutableRefObject,
    type ReactNode,
    type RefObject,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import cx from "classnames";

import { usePropState } from "@gooddata/sdk-ui";

import { UiFocusManager } from "../@ui/UiFocusManager/UiFocusManager.js";
import { resolveRef } from "../@ui/UiFocusManager/utils.js";
import { type IButtonAccessibilityConfig } from "../Button/typings.js";
import { FullScreenOverlay } from "../Overlay/FullScreenOverlay.js";
import { Overlay } from "../Overlay/Overlay.js";
import { useMediaQuery } from "../responsive/useMediaQuery.js";
import { type Alignment, type OverlayPositionType } from "../typings/overlay.js";
import { type IAlignPoint } from "../typings/positioning.js";
import { isEscapeKey } from "../utils/events.js";
import { useId } from "../utils/useId.js";

import { DropdownButtonKeyboardWrapper } from "./DropdownButtonKeyboardWrapper.js";

const SCROLLBAR_SELECTOR = ".fixedDataTableLayout_main .ScrollbarLayout_main";
const MOBILE_DROPDOWN_ALIGN_POINTS: IAlignPoint[] = [
    {
        align: "tl tl",
    },
];
// this class is used in List component to allow scrolling inside dropdown body when list is present.
export const DROPDOWN_BODY_CLASS = "dropdown-body";

/**
 * Element.matches is only supported via prefix in IE11 and Edge.
 */
function matches(element: Element, selector: string): boolean {
    const matchesImpl = element.matches ?? (element as any).msMatchesSelector;
    return matchesImpl.call(element, selector);
}

/**
 * Prevent the overlay from closing when scrolling and finishing
 * with a cursor position outside of the overlay.
 */
function shouldCloseOnClick(e: Event) {
    const activeElement = document.activeElement ?? (e.target as Element);

    if (!activeElement) {
        return false;
    }

    const hasScrolled = matches(activeElement, SCROLLBAR_SELECTOR);

    return !hasScrolled;
}

/**
 * @internal
 */
export interface IDropdownButtonRenderProps {
    isMobile: boolean;
    isOpen: boolean;
    dropdownId: string;
    buttonRef: MutableRefObject<HTMLElement | null>;
    openDropdown: () => void;
    closeDropdown: () => void;
    toggleDropdown: (desiredState?: unknown) => void;
    /**
     * Props supporting accessibility that can be just passed through to the rendered element
     */
    ariaAttributes: {
        role: AriaRole;
    } & Pick<AriaAttributes, "aria-haspopup" | "aria-expanded" | "aria-controls">;
    /**
     * Props supporting accessibility that can be passed down to a <Button/>
     */
    accessibilityConfig: Pick<
        IButtonAccessibilityConfig,
        | "role"
        | "isExpanded"
        | "popupId"
        | "popupType"
        | "ariaLabel"
        | "ariaDescribedBy"
        | "ariaControls"
        | "ariaExpanded"
        | "ariaHaspopup"
        | "ariaPressed"
    >;
}

/**
 * @internal
 */
export interface IDropdownBodyRenderProps {
    isMobile: boolean;
    closeDropdown: () => void;
    ariaAttributes: Pick<AriaAttributes, "aria-labelledby" | "aria-label"> & {
        role: AriaAttributes["aria-haspopup"] & AriaRole;
        id: string;
    };
}

/**
 * @internal
 */
export interface IDropdownProps {
    renderBody: (props: IDropdownBodyRenderProps) => ReactNode;

    renderButton: (props: IDropdownButtonRenderProps) => ReactNode;

    isOpen?: boolean;
    /**
     * Toggles the open state or sets the state to the desired value.
     * The `desiredState` argument's type includes `unknown` to facilitate ease of use as an event handler (`onClick={onToggle}`)
     * @param desiredState - The desired state. If not provided, the state will be toggled.
     */
    onToggle?: ((desiredState?: boolean) => void) | (() => void);

    openOnInit?: boolean;

    className?: string;

    alignPoints?: IAlignPoint[];

    /** Keeps the overlay inside the viewport. */
    ensureVisibility?: boolean;

    closeOnMouseDrag?: boolean;
    closeOnOutsideClick?: boolean;
    closeOnParentScroll?: boolean;

    ignoreClicksOnByClass?: string[];

    onOpenStateChanged?: (isOpen: boolean) => void;

    /** Reports the align point the Overlay chose whenever it (re)positions the body. */
    onAlign?: (alignment: Alignment) => void;

    overlayPositionType?: OverlayPositionType;
    overlayZIndex?: number;
    /**
     * Element that receives the dropdown body instead of document.body. The dropdown reads it once, when it opens.
     */
    overlayPortalContainer?: HTMLElement | null;

    /**
     * Should the dropdown body be fullscreen on smaller screens? Defaults to true.
     */
    fullscreenOnMobile?: boolean;

    enableEventPropagation?: boolean;
    enableAutoToggle?: boolean;

    closeOnEscape?: boolean;

    autofocusOnOpen?: boolean;
    initialFocus?: RefObject<HTMLElement | null> | string;
    returnFocusTo?: RefObject<HTMLElement | null> | string;

    accessibilityConfig?: {
        triggerRole?: "button" | "combobox";
        popupRole?: "listbox" | "tree" | "grid" | "dialog";
    };

    shouldTrapFocus?: boolean;
}

/**
 * @internal
 */
export function Dropdown({
    isOpen: isOpenProp,
    onToggle,

    className,
    ensureVisibility,

    openOnInit,
    closeOnParentScroll,
    closeOnMouseDrag,
    closeOnOutsideClick = true,

    overlayPositionType,
    alignPoints = [
        {
            align: "bl tl",
        },
    ],

    overlayZIndex,
    overlayPortalContainer,
    ignoreClicksOnByClass = [],

    renderBody,
    renderButton,

    onOpenStateChanged,
    onAlign,

    fullscreenOnMobile = true,
    enableEventPropagation = false,
    enableAutoToggle = true,
    closeOnEscape = false,
    autofocusOnOpen = false,
    initialFocus,
    returnFocusTo,

    accessibilityConfig,

    shouldTrapFocus = true,
}: IDropdownProps) {
    const [isOpen, setIsOpen] = usePropState(isOpenProp ?? openOnInit ?? false);

    const id = useId();
    const dropdownId = `dropdown-${id}`;
    const dropdownButtonId = `dropdown-button-${id}`;

    const buttonWrapperRef = useRef<HTMLElement>(null);
    const _renderButton = (renderProps: IDropdownButtonRenderProps) => (
        <DropdownButtonKeyboardWrapper
            enabled={enableAutoToggle}
            onToggle={renderProps.toggleDropdown}
            closeOnEscape={closeOnEscape}
            isOpen={renderProps.isOpen}
            ref={buttonWrapperRef}
            id={dropdownButtonId}
        >
            {renderButton(renderProps)}
        </DropdownButtonKeyboardWrapper>
    );

    const toggleDropdown = useCallback(
        (desiredState?: unknown): void => {
            if (typeof desiredState === "boolean") {
                if (onToggle) {
                    onToggle(desiredState);
                } else {
                    setIsOpen(desiredState);
                }
            } else {
                if (onToggle) {
                    onToggle();
                } else {
                    setIsOpen((state) => !state);
                }
            }
        },
        [onToggle, setIsOpen],
    );

    const closeDropdown = useCallback((): void => {
        toggleDropdown(false);
    }, [toggleDropdown]);

    const openDropdown = useCallback((): void => {
        toggleDropdown(true);
    }, [toggleDropdown]);

    const mountRef = useRef(false);

    const buttonRef = useRef<HTMLElement | null>(null);

    useEffect(() => {
        if (mountRef.current && onOpenStateChanged) {
            onOpenStateChanged(isOpen);
        }
        return () => {
            mountRef.current = true;
        };
        // oxlint-disable-next-line react-hooks/exhaustive-deps
    }, [isOpen]);
    const renderButtonProps = useMemo<Omit<IDropdownButtonRenderProps, "isMobile" | "buttonRef">>(() => {
        const role = accessibilityConfig?.triggerRole ?? "button";

        return {
            isOpen,
            openDropdown,
            closeDropdown,
            toggleDropdown,
            dropdownId,
            ariaAttributes: {
                role,
                "aria-controls": isOpen ? dropdownId : undefined,
                "aria-expanded": isOpen,
                "aria-haspopup": accessibilityConfig?.popupRole ?? true,
            },
            accessibilityConfig: {
                role,
                popupId: dropdownId,
                isExpanded: isOpen,
                ariaExpanded: isOpen,
                ariaHaspopup: accessibilityConfig?.popupRole ?? true,
                ariaControls: isOpen ? dropdownId : undefined,
            },
        };
    }, [
        accessibilityConfig?.popupRole,
        accessibilityConfig?.triggerRole,
        closeDropdown,
        dropdownId,
        isOpen,
        openDropdown,
        toggleDropdown,
    ]);

    const renderBodyProps = {
        closeDropdown,
        ariaAttributes: {
            id: dropdownId,
            "aria-labelledby": dropdownButtonId,
            role: accessibilityConfig?.popupRole ?? "dialog",
        },
    };

    const handleTabOut = useCallback(() => {
        closeDropdown();
        resolveRef(returnFocusTo)?.focus();
    }, [closeDropdown, returnFocusTo]);

    // Escape must close one layer only. Overlay's own closeOnEscape listens on window,
    // where an ancestor dialog's Escape listener fires too — so handle Escape here in the
    // body and contain it before it leaves the dropdown.
    const handleBodyKeyDown = useCallback(
        (event: KeyboardEvent<HTMLDivElement>) => {
            if (closeOnEscape && isEscapeKey(event)) {
                event.stopPropagation();
                closeDropdown();
            }
        },
        [closeOnEscape, closeDropdown],
    );

    // `.focus()` silently no-ops while the overlay is still `visibility: hidden` awaiting
    // alignment, so re-arm autofocus on the first align. A boolean, not a counter — the
    // overlay realigns after every update, so a per-align value would feed a render loop.
    const [overlayAligned, setOverlayAligned] = useState(false);
    if (!isOpen && overlayAligned) {
        setOverlayAligned(false);
    }
    const handleOverlayAlign = useCallback(
        (alignment: Alignment) => {
            setOverlayAligned(true);
            onAlign?.(alignment);
        },
        [onAlign],
    );

    const isMobileDevice = useMediaQuery("mobileDevice");

    const renderDropdown = isOpen ? (
        fullscreenOnMobile && isMobileDevice ? (
            <FullScreenOverlay
                alignTo="body"
                alignPoints={MOBILE_DROPDOWN_ALIGN_POINTS}
                onAlign={handleOverlayAlign}
                portalContainer={overlayPortalContainer}
            >
                <UiFocusManager
                    tabOutHandler={shouldTrapFocus ? undefined : handleTabOut}
                    enableFocusTrap={shouldTrapFocus}
                    enableAutofocus={autofocusOnOpen ? { initialFocus, refocusKey: overlayAligned } : false}
                    enableReturnFocusOnUnmount={{ returnFocusTo }}
                >
                    <div
                        className="gd-mobile-dropdown-overlay overlay gd-flex-row-container"
                        onKeyDown={handleBodyKeyDown}
                    >
                        <div className="gd-mobile-dropdown-header gd-flex-item">
                            {_renderButton({
                                ...renderButtonProps,
                                isMobile: true,
                                buttonRef: { current: null },
                            })}
                        </div>

                        <div className="gd-mobile-dropdown-content gd-flex-item-stretch gd-flex-row-container">
                            {renderBody({
                                ...renderBodyProps,
                                isMobile: true,
                            })}
                        </div>
                    </div>
                </UiFocusManager>
            </FullScreenOverlay>
        ) : (
            <Overlay
                alignTo={`#${dropdownButtonId}`}
                positionType={overlayPositionType}
                alignPoints={alignPoints}
                ensureVisibility={ensureVisibility}
                closeOnOutsideClick={closeOnOutsideClick}
                closeOnMouseDrag={closeOnMouseDrag}
                closeOnParentScroll={closeOnParentScroll}
                closeOnEscape={closeOnEscape}
                shouldCloseOnClick={shouldCloseOnClick}
                ignoreClicksOnByClass={ignoreClicksOnByClass}
                onAlign={handleOverlayAlign}
                onClose={closeDropdown}
                // Overlay prevents event propagation by default using defaultProps for these
                onClick={enableEventPropagation ? () => {} : undefined}
                onMouseOver={enableEventPropagation ? () => {} : undefined}
                onMouseUp={enableEventPropagation ? () => {} : undefined}
                zIndex={overlayZIndex}
                portalContainer={overlayPortalContainer}
            >
                <UiFocusManager
                    tabOutHandler={shouldTrapFocus ? undefined : handleTabOut}
                    enableFocusTrap={shouldTrapFocus}
                    enableAutofocus={autofocusOnOpen ? { initialFocus, refocusKey: overlayAligned } : false}
                    enableReturnFocusOnUnmount={{ returnFocusTo }}
                >
                    <div className={cx("overlay", DROPDOWN_BODY_CLASS)} onKeyDown={handleBodyKeyDown}>
                        {renderBody({
                            ...renderBodyProps,
                            isMobile: false,
                        })}
                    </div>
                </UiFocusManager>
            </Overlay>
        )
    ) : null;

    return (
        <div className={className}>
            {_renderButton({
                ...renderButtonProps,
                isMobile: false,
                buttonRef,
            })}
            {renderDropdown}
        </div>
    );
}
