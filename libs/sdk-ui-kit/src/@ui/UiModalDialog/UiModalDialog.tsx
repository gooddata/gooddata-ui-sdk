// (C) 2026 GoodData Corporation

import {
    type CSSProperties,
    type KeyboardEvent as ReactKeyboardEvent,
    type MouseEvent as ReactMouseEvent,
    type ReactNode,
    type RefObject,
    createContext,
    useCallback,
    useContext,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import {
    FloatingFocusManager,
    FloatingOverlay,
    FloatingPortal,
    useDismiss,
    useFloating,
    useInteractions,
} from "@floating-ui/react";

import { ConditionalScopedThemeProvider } from "@gooddata/sdk-ui-theme-provider";

import { OverlayZIndexContext, useOverlayZIndexWithRegister } from "../../Overlay/OverlayContext.js";
import { type IAccessibilityConfigBase } from "../../typings/accessibility.js";
import { getInitialFocusElement } from "../../utils/domUtilities.js";
import { bem } from "../@utils/bem.js";
import { claimModalEvent, markModalOwnedEvent } from "../UiFocusManager/modalOwnedEvents.js";
import { UiModalOwnerProvider, modalOwnerAttributes } from "../UiFocusManager/UiModalOwner.js";

const { b, e } = bem("gd-ui-kit-modal-dialog");

const markModalKeyDown = (event: ReactKeyboardEvent) => markModalOwnedEvent(event.nativeEvent);
const claimModalKeyDown = (event: ReactKeyboardEvent) => claimModalEvent(event.nativeEvent);

// The backdrop cannot take focus, so a press on it would move focus to <body>,
// out of reach of the card's Escape handler.
const keepFocusOnBackdropPress = (event: ReactMouseEvent) => {
    if (event.target === event.currentTarget) {
        event.preventDefault();
    }
};

interface IUiDialogContext {
    titleId: string;
    descriptionId: string;
    /**
     * Called by `UiDialogBody` from `useLayoutEffect` on mount; returns a
     * cleanup to call on unmount. The modal counts mounted bodies so
     * `aria-describedby` is set when at least one body is rendered and
     * cleared when the last one unmounts.
     */
    registerBody: () => () => void;
    /** Called by useUiDialogTitleId; without a registered title the dialog gets no aria-labelledby. */
    registerTitle: () => () => void;
    /** The size of the header (title and close button) */
    size: UiModalDialogSize;
}

const UiDialogContext = createContext<IUiDialogContext | null>(null);

// A count, not a flag: with two titles or bodies mounted, one unmounting must not drop
// the reference the other still needs.
function usePresenceCount(): [boolean, () => () => void] {
    const [count, setCount] = useState(0);
    const register = useCallback(() => {
        setCount((n) => n + 1);
        return () => setCount((n) => n - 1);
    }, []);
    return [count > 0, register];
}

/**
 * @internal
 */
export function useUiDialogContext(): IUiDialogContext | null {
    return useContext(UiDialogContext);
}

/**
 * The id the dialog's `aria-labelledby` points at. Only a dialog whose content calls this gets the reference.
 *
 * @internal
 */
export function useUiDialogTitleId(): string | undefined {
    const dialogContext = useUiDialogContext();
    const registerTitle = dialogContext?.registerTitle;
    useLayoutEffect(() => registerTitle?.(), [registerTitle]);
    return dialogContext?.titleId;
}

/**
 * The size of the dialog's header: its title and close button.
 *
 * @internal
 */
export type UiModalDialogSize = "default" | "large";

/**
 * How the `width` of the dialog sizes its card.
 *
 * - `content`: `width` is the width of the content. The card adds its padding to it.
 * - `responsive`: `width` is the outer width of the card. In a viewport of 600 px or less,
 *   the card takes the viewport width minus 16 px on each side.
 *
 * @internal
 */
export type UiModalDialogSizing = "content" | "responsive";

/**
 * @internal
 */
export interface IUiModalDialogProps {
    /** Dialog content composed by the caller — typically `UiDialogHeader`,
     *  an optional `UiDialogBody`, and `UiDialogFooter`. */
    children: ReactNode;
    /** Confirmation styling adds a border and emphasizes the title and body. */
    variant?: "default" | "confirmation";
    /** Whether the modal is shown. */
    isOpen: boolean;
    /**
     * Whether a press on the backdrop dismisses the modal. Defaults to `false`
     * so a stray click cannot discard what the user typed; dialogs that hold no
     * user input can opt in.
     */
    closeOnOutsideClick?: boolean;
    /** Fires when the user dismisses via Esc, backdrop press, or `onClose` from inside. */
    onClose: () => void;
    /** Card width in px. Defaults to 540. Ignored when `isFullscreen` is set. */
    width?: number;
    /** How `width` sizes the card. Defaults to `content`. Ignored when `isFullscreen` is set. */
    sizing?: UiModalDialogSizing;
    /** The size of the header: its title and close button. Ignored when `isFullscreen` is set. */
    size?: UiModalDialogSize;
    /** Initial keyboard focus target. Defaults to the first tabbable element. */
    initialFocus?: RefObject<HTMLElement | null>;
    /**
     * Overrides for the dialog landmark's accessible name and description. Usually unnecessary —
     * the landmark auto-wires `aria-labelledby` to the `UiDialogHeader` title and
     * `aria-describedby` to the `UiDialogBody` via context. For headerless dialogs, pass `ariaLabel`;
     * to point at an external title, pass `ariaLabelledBy`. `ariaDescribedBy` replaces the body
     * as the description.
     */
    accessibilityConfig?: Pick<
        IAccessibilityConfigBase,
        "ariaLabel" | "ariaLabelledBy" | "ariaDescribedBy"
    > & {
        /** Use alertdialog for confirmations that require an immediate response. */
        role?: "dialog" | "alertdialog";
    };
    /** Test id forwarded to the overlay element. */
    dataTestId?: string;
    /** Id of the dialog element, e.g. for the `aria-controls` of the button that opens it. */
    id?: string;
    /** Whether the dialog fills the viewport instead of showing as a card, e.g. on mobile. */
    isFullscreen?: boolean;
}

/**
 * Modal dialog — portal, dimmed backdrop, card chrome (radius, shadow, fill,
 * padding), focus management, Esc dismiss, and the dialog landmark
 * (`role="dialog"`, `aria-modal="true"`). Compose `UiDialogHeader`,
 * an optional `UiDialogBody`, and `UiDialogFooter` as children.
 *
 * @internal
 */
export function UiModalDialog({
    children,
    variant,
    isOpen,
    onClose,
    width,
    sizing,
    size,
    initialFocus,
    closeOnOutsideClick,
    accessibilityConfig,
    dataTestId,
    id,
    isFullscreen,
}: IUiModalDialogProps) {
    if (!isOpen) {
        return null;
    }
    return (
        <OpenModalDialog
            variant={variant}
            onClose={onClose}
            width={width}
            sizing={sizing}
            size={size}
            initialFocus={initialFocus}
            closeOnOutsideClick={closeOnOutsideClick}
            accessibilityConfig={accessibilityConfig}
            dataTestId={dataTestId}
            id={id}
            isFullscreen={isFullscreen}
        >
            {children}
        </OpenModalDialog>
    );
}

function getCardStyle(
    width: number,
    isFullscreen: boolean,
    isResponsive: boolean,
): CSSProperties | undefined {
    if (isFullscreen) {
        return undefined;
    }
    // An inline width has priority over the stylesheet. The responsive card gets its width
    // as a variable, so the stylesheet can replace it in a narrow viewport.
    return isResponsive ? ({ "--modal-dialog-width": `${width}px` } as CSSProperties) : { width };
}

const CARD_SELECTOR = ".gd-ui-kit-modal-dialog__card";
const returnTargetsByCard = new WeakMap<Element, HTMLElement[]>();

// The control that opened the popup (e.g. a menu) that contains the element: it has `aria-controls` with the id
// of the popup or of one of its ancestors.
function findPopupTrigger(element: HTMLElement): HTMLElement | null {
    let node: Element | null = element.closest("[id]");
    while (node) {
        const popup = node;
        // A registered dialog card is a boundary: its recorded targets know the real opener.
        if (returnTargetsByCard.has(popup)) {
            return null;
        }
        const trigger = Array.from(document.querySelectorAll<HTMLElement>("[aria-controls]")).find(
            (candidate) =>
                !popup.contains(candidate) &&
                (candidate.getAttribute("aria-controls") ?? "").split(/\s+/).includes(popup.id),
        );
        if (trigger) {
            return trigger;
        }
        node = popup.parentElement?.closest("[id]") ?? null;
    }
    return null;
}

function collectReturnTargets(element: HTMLElement, visited: Set<HTMLElement> = new Set()): HTMLElement[] {
    visited.add(element);
    const trigger = findPopupTrigger(element);
    if (trigger && !visited.has(trigger)) {
        return [element, ...collectReturnTargets(trigger, visited)];
    }
    const card = element.closest(CARD_SELECTOR);
    return [element, ...(card ? (returnTargetsByCard.get(card) ?? []) : [])];
}

/**
 * Inner body — only mounted while the modal is open so the z-index slot is
 * reserved for the open lifetime only. Splitting this out matters because
 * `useOverlayZIndexWithRegister` registers in a mount effect.
 */
function OpenModalDialog({
    children,
    variant = "default",
    onClose,
    width = 540,
    sizing = "content",
    size = "default",
    initialFocus,
    closeOnOutsideClick = false,
    accessibilityConfig,
    dataTestId,
    id,
    isFullscreen = false,
}: {
    children: ReactNode;
    variant?: IUiModalDialogProps["variant"];
    onClose: () => void;
    width?: number;
    sizing?: UiModalDialogSizing;
    size?: UiModalDialogSize;
    initialFocus?: RefObject<HTMLElement | null>;
    closeOnOutsideClick?: boolean;
    accessibilityConfig?: IUiModalDialogProps["accessibilityConfig"];
    dataTestId?: string;
    id?: string;
    isFullscreen?: boolean;
}) {
    const zIndex = useOverlayZIndexWithRegister();
    const titleId = useId();
    const descriptionId = useId();
    const [hasBody, registerBody] = usePresenceCount();
    const [hasTitle, registerTitle] = usePresenceCount();

    const { refs, context } = useFloating({
        open: true,
        onOpenChange: (open) => {
            if (!open) {
                onClose();
            }
        },
    });

    // An [autofocus] target beats the header close icon. floating-ui's default orders by
    // tabIndex, so a disabled button with a positive tabIndex would win. The target is
    // resolved when floating-ui reads it, because children can remount nodes in layout effects.
    const initialFocusTarget = useMemo(
        (): RefObject<HTMLElement | null> => ({
            get current() {
                const card = refs.floating.current;
                return (
                    card?.querySelector<HTMLElement>("[autofocus]") ?? getInitialFocusElement(card) ?? card
                );
            },
        }),
        [refs],
    );
    const [card, setCard] = useState<HTMLElement | null>(null);
    const setFloatingRef = useCallback(
        (node: HTMLElement | null) => {
            refs.setFloating(node);
            setCard(node);
        },
        [refs],
    );

    // The element to return focus to on close. `FloatingFocusManager` notes the focused element in a layout
    // effect, after React has already focused an `autoFocus` child of the card while committing it, so it
    // would note that child and lose the focus to <body> when the card unmounts. The element focused when the
    // dialog first renders is the one that opened it.
    // The list holds fallbacks for an opener that is removed while the dialog is open.
    const [returnFocus] = useState(() => {
        const focused = document.activeElement;
        const targets =
            focused instanceof HTMLElement && focused !== document.body ? collectReturnTargets(focused) : [];
        const ref: RefObject<HTMLElement | null> = {
            get current() {
                return targets.find((target) => target.isConnected) ?? null;
            },
        };
        return { targets, ref };
    });

    // Dialogs opened from inside this one (e.g. a sibling dialog) can fall back to this dialog's opener.
    useEffect(() => {
        if (!card) {
            return undefined;
        }
        returnTargetsByCard.set(card, returnFocus.targets);
        return () => {
            returnTargetsByCard.delete(card);
        };
    }, [card, returnFocus]);

    const dismiss = useDismiss(context, {
        enabled: closeOnOutsideClick,
        outsidePressEvent: "mousedown",
        // Nested kit floating popups (dropdowns, menus, autocomplete listbox)
        // portal their bodies outside our `refs.floating`, so a click on a
        // popup option looks like a backdrop press. Suppress dismiss when
        // the press lands inside any kit floating element (canonical kit
        // marker) or inside another floating-ui portal sibling.
        outsidePress: (event) => {
            const target = event.target as Element | null;
            if (target?.closest("[data-gd-floating-element]")) {
                return false;
            }
            const pressedPortal = target?.closest("[data-floating-ui-portal]");
            const ownPortal = refs.floating.current?.closest("[data-floating-ui-portal]");
            return !(pressedPortal && pressedPortal !== ownPortal);
        },
        // Escape is handled locally on the card (see `onKeyDown` below) so
        // that pressing Escape inside a portaled child popover dismisses the
        // popover only — not the modal underneath. floating-ui's default
        // document-level Escape listener would fire on the modal first.
        escapeKey: false,
    });
    const { getFloatingProps } = useInteractions([dismiss]);

    const onCardKeyDown = useCallback(
        (event: ReactKeyboardEvent<HTMLDivElement>) => {
            if (event.key !== "Escape" || event.defaultPrevented) {
                return;
            }
            // React events bubble through the JSX parent chain, so a keydown
            // inside a portaled child popover still reaches this handler.
            // Only act when the original target sits inside the card's DOM
            // subtree — otherwise the inner popover handles its own dismiss.
            const card = refs.floating.current;
            if (card && event.target instanceof Node && !card.contains(event.target)) {
                return;
            }
            event.stopPropagation();
            onClose();
        },
        [onClose, refs],
    );

    const isResponsive = sizing === "responsive" && !isFullscreen;

    const autoTitleId = hasTitle && !accessibilityConfig?.ariaLabel ? titleId : undefined;
    const ariaLabelledBy = accessibilityConfig?.ariaLabelledBy ?? autoTitleId;
    const ariaDescribedBy = accessibilityConfig?.ariaDescribedBy ?? (hasBody ? descriptionId : undefined);

    const dialogContextValue = useMemo(
        (): IUiDialogContext => ({
            titleId,
            descriptionId,
            registerBody,
            registerTitle,
            size: isFullscreen ? "large" : size,
        }),
        [titleId, descriptionId, registerBody, registerTitle, isFullscreen, size],
    );

    // Nested kit popovers/menus (UiPopover, UiTooltip, dropdowns) portal
    // out of the modal card into sibling `[data-floating-ui-portal]` nodes.
    // FloatingFocusManager defaults to `modal=true`, which treats everything
    // outside `refs.floating` as inaccessible and blocks Tab into those
    // portals. Surface them as inside elements so keyboard navigation can
    // reach the menus while the modal trap remains in effect.
    //
    // Narrow scope: snapshot the portals present at modal mount and treat
    // only later-added portals as nested. Without the snapshot, foreign
    // floating UI mounted elsewhere on the page (toasts, persistent
    // pickers) would be considered inside the trap and Tab could escape
    // the modal.
    const portalsAtMountRef = useRef<Set<Element> | null>(null);
    if (portalsAtMountRef.current === null) {
        portalsAtMountRef.current = new Set(
            Array.from(document.querySelectorAll("[data-floating-ui-portal]")),
        );
    }
    const getInsideElements = useCallback((): Element[] => {
        const snapshot = portalsAtMountRef.current ?? new Set<Element>();
        return Array.from(document.querySelectorAll("[data-floating-ui-portal]")).filter(
            (node) => !snapshot.has(node) && !node.contains(refs.floating.current),
        );
    }, [refs]);

    return (
        <FloatingPortal>
            <ConditionalScopedThemeProvider>
                <FloatingOverlay
                    lockScroll
                    className={b()}
                    data-testid={dataTestId}
                    style={{ zIndex }}
                    // The card, the focus guards and the menus portaled from the card all bubble
                    // through here before reaching a focus trap around the opener.
                    onKeyDown={markModalKeyDown}
                    onKeyDownCapture={claimModalKeyDown}
                    onMouseDown={keepFocusOnBackdropPress}
                >
                    <FloatingFocusManager
                        context={context}
                        initialFocus={initialFocus ?? initialFocusTarget}
                        getInsideElements={getInsideElements}
                        returnFocus={returnFocus.targets.length > 0 ? returnFocus.ref : true}
                    >
                        <div
                            ref={setFloatingRef}
                            id={id}
                            className={e("card", { variant, isFullscreen, isResponsive })}
                            style={getCardStyle(width, isFullscreen, isResponsive)}
                            role={accessibilityConfig?.role ?? "dialog"}
                            aria-modal="true"
                            aria-label={accessibilityConfig?.ariaLabel}
                            aria-labelledby={ariaLabelledBy}
                            aria-describedby={ariaDescribedBy}
                            {...getFloatingProps()}
                            {...modalOwnerAttributes}
                            onKeyDown={onCardKeyDown}
                        >
                            <UiDialogContext.Provider value={dialogContextValue}>
                                <OverlayZIndexContext.Provider value={zIndex}>
                                    <UiModalOwnerProvider modal={card}>{children}</UiModalOwnerProvider>
                                </OverlayZIndexContext.Provider>
                            </UiDialogContext.Provider>
                        </div>
                    </FloatingFocusManager>
                </FloatingOverlay>
            </ConditionalScopedThemeProvider>
        </FloatingPortal>
    );
}
