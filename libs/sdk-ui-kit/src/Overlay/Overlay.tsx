// (C) 2020-2026 GoodData Corporation

import {
    type CSSProperties,
    Component,
    type ContextType,
    type ReactElement,
    type MouseEvent as ReactMouseEvent,
    createRef,
} from "react";

import cx from "classnames";
import { bindAll, pick } from "lodash-es";
import { flushSync } from "react-dom";
import isReactEqual from "react-fast-compare";
import { Portal } from "react-portal";
import { v4 as uuid } from "uuid";

import { _debounce, _isEqual } from "@gooddata/util";

import { isClickInsideOwnSubtree } from "../@ui/hooks/useCloseOnOutsideClick.js";
import { type Alignment, type OverlayPositionType, type SameAsTargetPosition } from "../typings/overlay.js";
import { type IAlignPoint } from "../typings/positioning.js";
import { drawnElementRegion, elementRegion, isFixedPosition } from "../utils/domUtilities.js";
import { GOODSTRAP_DRAG_EVENT } from "../utils/drag.js";
import { DEFAULT_ALIGN_POINTS, getOptimalAlignment, getOverlayStyles } from "../utils/overlay.js";
import { GOODSTRAP_SCROLLED_EVENT } from "../utils/scroll.js";

import { OverlayParentScrollAligner } from "./OverlayAlignOnParentScroll.js";
import { FALLBACK_OVERLAY_Z_INDEX, OverlayContext, OverlayZIndexContext } from "./OverlayContext.js";
import { type IOverlayProps, type IOverlayState } from "./typings.js";

const events = [
    {
        name: "click",
        handler: "closeOnOutsideClick",
        target: typeof document === "undefined" ? null : document,
    },
    {
        name: "mousedown",
        handler: "onDocumentMouseDown",
        target: typeof document === "undefined" ? null : document,
        requiredProp: "closeOnOutsideClick",
    },
    { name: GOODSTRAP_SCROLLED_EVENT, handler: "closeOnParentScroll" },
    { name: GOODSTRAP_DRAG_EVENT, handler: "closeOnMouseDrag" },
    { name: "keydown", handler: "closeOnEscape" },
];

const eventProps = events.map((event) => event.handler);
const ALIGN_TIMEOUT_MS = 10;
const INIT_STATE_ALIGN = -500;

export const POSITION_SAME_AS_TARGET = "sameAsTarget";
const OVERLAY_CONTENT_CLASS = "gd-overlay-content";
const VISIBLE_PART_TOLERANCE = 0.01;

function exceedsThreshold(firstNumber: number | undefined, secondNumber: number | undefined) {
    return (
        (firstNumber === undefined && secondNumber !== undefined) ||
        (firstNumber !== undefined && secondNumber === undefined) ||
        Math.abs((firstNumber ?? 0) - (secondNumber ?? 0)) > 2
    );
}

function alignExceedsThreshold(firstAlignment: Alignment, secondAlignment: Alignment) {
    return (
        exceedsThreshold(firstAlignment.top, secondAlignment.top) ||
        exceedsThreshold(firstAlignment.left, secondAlignment.left) ||
        exceedsThreshold(firstAlignment.right, secondAlignment.right) ||
        exceedsThreshold(firstAlignment.width, secondAlignment.width) ||
        exceedsThreshold(firstAlignment.height, secondAlignment.height)
    );
}

/**
 * Stops React synthetic event propagation but re-dispatches native events
 * to document and documentElement so that:
 * - Other Overlays can detect outside clicks and close themselves
 * - Libraries listening on document / document.documentElement (e.g. for drag/scroll
 *   release tracking) still receive the events
 */
const stopPropagation = (e: ReactMouseEvent<HTMLDivElement, MouseEvent>): void => {
    e.stopPropagation();
    const evt = new MouseEvent(e.nativeEvent.type, e.nativeEvent);
    Object.defineProperty(evt, "target", { value: e.nativeEvent.target, enumerable: true });
    document.dispatchEvent(evt);
    document.documentElement.dispatchEvent(evt);
};

const getEventPath = (e: Partial<Event>): readonly EventTarget[] =>
    typeof e.composedPath === "function" ? e.composedPath() : [];

/**
 * @internal
 */
export class Overlay<T = HTMLElement> extends Component<IOverlayProps<T>, IOverlayState> {
    public static defaultProps: Partial<IOverlayProps<any>> = {
        alignPoints: DEFAULT_ALIGN_POINTS,
        alignTo: "body",
        children: false,
        className: "",
        containerClassName: "",
        positionType: "absolute",

        resizeObserverThreshold: 1,

        ignoreClicksOn: [],
        ignoreClicksOnByClass: [],

        ensureVisibility: false,

        shouldCloseOnClick: () => true,

        onClick: stopPropagation,
        onMouseOver: stopPropagation,
        onMouseUp: stopPropagation,
        onAlign: () => {},
        onClose: () => {},
    };

    private readonly id: string;
    private overlayRef = createRef<HTMLDivElement>();
    private containerRef = createRef<HTMLSpanElement>();
    private resizeHandler = _debounce(() => {
        this.realign();
    }, 100);
    private portalNode: HTMLDivElement | null = null;
    private isComponentMounted: boolean;
    private clickedInside: boolean;
    private alignmentTimeoutId: number;
    static override contextType = OverlayContext;
    declare context: ContextType<typeof OverlayContext>;
    private observer: ResizeObserver | undefined;
    private lockedAlignPoints: IAlignPoint[] | undefined;
    private bottomFromTarget = 0;

    constructor(props: IOverlayProps<T>) {
        super(props);

        this.state = {
            alignment: {
                align: props.alignPoints?.[0]?.align ?? "cc cc",
                left: INIT_STATE_ALIGN,
                top: INIT_STATE_ALIGN,
                right: 0,
                width: 0,
                height: 0,
            },
            visiblePart: 0,
            observedHeight: 0,
        };

        this.observer = this.createResizeObserver();

        this.isComponentMounted = false;
        this.clickedInside = false;
        this.alignmentTimeoutId = 0;
        this.id = props.id ?? uuid();

        bindAll(
            this,
            events.map((event) => event.handler),
        );

        this.createPortalNode();
    }

    public override UNSAFE_componentWillMount(): void {
        // reserve the zIndex via the context as soon as possible so that Overlays in the children get higher zIndex
        this.context?.addOverlay(this.id);
    }

    public override componentDidMount(): void {
        this.isComponentMounted = true;
        afterOverlayOpened();

        window.addEventListener("resize", this.resizeHandler);

        if (this.overlayRef.current) {
            this.observer?.observe(this.overlayRef.current);
        }

        this.addListeners(this.props);

        this.alignWithTimeout();
    }

    public override UNSAFE_componentWillReceiveProps(nextProps: IOverlayProps<T>): void {
        if (!_isEqual(pick(this.props, eventProps), pick(nextProps, eventProps))) {
            this.removeListeners(this.props);
            this.addListeners(nextProps);
        }
    }

    public override shouldComponentUpdate(nextProps: IOverlayProps<T>, nextState: IOverlayState): boolean {
        const propsChanged = !isReactEqual(this.props, nextProps);
        const positionChanged = !_isEqual(this.state.alignment, nextState.alignment);
        const visibilityChanged =
            Math.abs(this.state.visiblePart - nextState.visiblePart) > VISIBLE_PART_TOLERANCE;

        return propsChanged || positionChanged || visibilityChanged;
    }

    public override componentDidUpdate(): void {
        this.alignWithTimeout();
    }

    public override componentWillUnmount(): void {
        this.isComponentMounted = false;

        this.clearAlignmentTimeout();

        window.removeEventListener("resize", this.resizeHandler);

        this.observer?.disconnect();

        this.removeListeners(this.props);

        this.removePortalNodeAfterAllTreeUnmount();

        this.context?.removeOverlay(this.id);

        afterOverlayClosed();
    }

    public override render() {
        // Need stop propagation of events from Portal thats new behavior of react 16
        // https://github.com/facebook/react/issues/11387
        return (
            <span
                data-testid="portal-scroll-anchor"
                className="s-portal-scroll-anchor"
                ref={this.containerRef}
                style={{ display: "none" }}
            >
                <OverlayParentScrollAligner
                    alignOnParentScroll={this.props.alignOnParentScroll}
                    closeOnAnchorHidden={this.props.closeOnAnchorHidden}
                    anchorKey={this.props.alignTo}
                    getAnchor={this.getAlignAnchor}
                    onParentScroll={this.align}
                    onAnchorHidden={this.closeOnAnchorHidden}
                />
                <Portal node={this.portalNode}>
                    {/* Do not prevent onScroll events - see ONE-4189 for details */}
                    <div
                        id={this.id}
                        className={cx(this.props.containerClassName, OVERLAY_CONTENT_CLASS)}
                        onClick={this.props.onClick}
                        onMouseOver={this.props.onMouseOver}
                        onMouseUp={this.props.onMouseUp}
                    >
                        {this.renderMask()}
                        <div
                            ref={this.overlayRef}
                            style={this.getOverlayStyles()}
                            className={this.getOverlayClasses()}
                        >
                            <OverlayZIndexContext.Provider
                                value={this.getZIndex() ?? FALLBACK_OVERLAY_Z_INDEX}
                            >
                                {this.props.children}
                            </OverlayZIndexContext.Provider>
                        </div>
                    </div>
                </Portal>
            </span>
        );
    }

    private realign = (): void => {
        this.lockedAlignPoints = undefined;
        this.align();
    };

    public align = (): void => {
        const { alignPoints, alignTo, positionType } = this.props;
        const overlay = this.overlayRef.current;

        if (!alignPoints || !overlay || !alignTo) {
            return;
        }
        const isSameAsTarget = this.isSameAsTargetPosition(positionType ?? "absolute");
        const targetRegion = drawnElementRegion(alignTo, isSameAsTarget);
        const selfRegion = drawnElementRegion(overlay);
        const optimalAlign = getOptimalAlignment({
            targetRegion,
            selfRegion,
            alignPoints: this.lockedAlignPoints ?? alignPoints,
            ignoreScrollOffsets: isSameAsTarget,
        });
        const alignment = this.props.keepBottomOnResize
            ? this.keepBottomEdge(
                  optimalAlign.alignment,
                  selfRegion.height,
                  targetRegion.top,
                  isSameAsTarget ? isFixedPosition(alignTo) : positionType === "fixed",
              )
            : optimalAlign.alignment;

        // process also if visiblePart is 1 to get dimensions of the overlay
        const shouldApplyConstraints = this.props.ensureVisibility && (optimalAlign.visiblePart ?? 0) > 0;

        const constrainedAlignment = shouldApplyConstraints
            ? this.calculateConstrainedAlignment(alignment, overlay, positionType === "fixed")
            : alignment;

        const visiblePartChanged = this.hasVisiblePartChanged(optimalAlign.visiblePart ?? 0);
        const alignmentChanged = alignExceedsThreshold(this.state.alignment, constrainedAlignment);

        if (alignmentChanged || visiblePartChanged) {
            this.setState(
                (prevState) => ({
                    alignment: alignmentChanged ? constrainedAlignment : prevState.alignment,
                    visiblePart: visiblePartChanged ? (optimalAlign.visiblePart ?? 0) : prevState.visiblePart,
                }),
                () => {
                    const alignmentToReport = alignmentChanged ? constrainedAlignment : alignment;
                    this.props.onAlign?.(alignmentToReport);
                },
            );
        } else {
            this.props.onAlign?.(alignment);
        }
    };

    private keepBottomEdge = (
        alignment: Alignment,
        height: number,
        targetTop: number,
        ignoreScrollOffsets: boolean,
    ): Alignment => {
        if (!this.lockedAlignPoints) {
            this.lockedAlignPoints = this.props.alignPoints?.filter(
                (point) => point.align === alignment.align,
            );
            this.bottomFromTarget = alignment.top + height - targetTop;
        }

        const viewportTop = ignoreScrollOffsets
            ? 0
            : window.visualViewport?.pageTop || window.scrollY || document.documentElement.scrollTop;
        const viewportHeight = window.visualViewport?.height || window.innerHeight;
        const top = Math.max(
            viewportTop,
            Math.min(targetTop + this.bottomFromTarget - height, viewportTop + viewportHeight - height),
        );

        return { ...alignment, top, height };
    };

    private calculateConstrainedAlignment = (
        alignment: Alignment,
        overlay: HTMLElement,
        ignoreScrollOffsets: boolean,
    ): Alignment => {
        const overlayRegion = elementRegion(overlay);
        const { width: originalWidth, height: originalHeight } = overlayRegion;

        const viewportWidth = window.visualViewport?.width || window.innerWidth;
        const viewportHeight = window.visualViewport?.height || window.innerHeight;

        const scrollTop = ignoreScrollOffsets
            ? 0
            : window.visualViewport?.pageTop || window.scrollY || document.documentElement.scrollTop;
        const scrollLeft = ignoreScrollOffsets
            ? 0
            : window.visualViewport?.pageLeft || window.scrollX || document.documentElement.scrollLeft;

        // Calculate the minimum allowed dimensions (50% of original)
        const minWidth = originalWidth * 0.5;
        const minHeight = originalHeight * 0.5;

        const constrainedAlignment = { ...alignment };

        if (constrainedAlignment.left < 0 + scrollLeft) {
            constrainedAlignment.left = 0 + scrollLeft;
        }

        if (constrainedAlignment.top < 0 + scrollTop) {
            constrainedAlignment.top = 0 + scrollTop;
        }

        // Step 2: Calculate if the overlay extends beyond viewport
        const rightEdge = constrainedAlignment.left + originalWidth;
        const bottomEdge = constrainedAlignment.top + originalHeight;

        const exceedsRight = rightEdge > scrollLeft + viewportWidth;
        const exceedsBottom = bottomEdge > scrollTop + viewportHeight;

        if (exceedsRight) {
            const availableWidth = scrollLeft + viewportWidth - constrainedAlignment.left;
            const newWidth = Math.max(availableWidth, minWidth);
            constrainedAlignment.width = newWidth;
            constrainedAlignment.right = undefined;
        } else {
            constrainedAlignment.width = originalWidth;
        }

        if (exceedsBottom) {
            const availableHeight = scrollTop + viewportHeight - constrainedAlignment.top;
            const newHeight = Math.max(availableHeight, minHeight);
            constrainedAlignment.height = newHeight;
        } else {
            constrainedAlignment.height = originalHeight;
        }

        return constrainedAlignment;
    };

    private clearAlignmentTimeout = () => {
        if (this.alignmentTimeoutId) {
            window.clearTimeout(this.alignmentTimeoutId);
        }
    };

    private alignWithTimeout = () => {
        this.clearAlignmentTimeout();

        this.alignmentTimeoutId = window.setTimeout(() => {
            this.align();
        }, ALIGN_TIMEOUT_MS);
    };

    private onMaskClick = (e: ReactMouseEvent<HTMLDivElement>) => {
        if (!this.props.closeOnOutsideClick) {
            e.stopPropagation();
        }
    };

    // The mask cannot take focus, so a press on it would move focus to <body>,
    // out of reach of the dialog's Escape handler.
    private onMaskMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
        e.preventDefault();
    };

    protected getZIndex(): number | undefined {
        return this.context ? this.context.getZIndex(this.id) : this.props.zIndex;
    }

    public getOverlayStyles = (): CSSProperties => {
        const { alignTo, positionType, keepBottomOnResize } = this.props;
        const { alignment } = this.state;

        const position = this.isSameAsTargetPosition(positionType)
            ? isFixedPosition(alignTo ?? "body")
                ? "fixed"
                : "absolute"
            : positionType;

        // Base styles always applied
        return {
            position,
            left: alignment.left,
            ...(keepBottomOnResize
                ? { top: alignment.top + (alignment.height ?? 0), transform: "translateY(-100%)" }
                : { top: alignment.top }),
            zIndex: this.getZIndex(),
            visibility: this.isAligned() ? undefined : "hidden",
            ...(this.props.ensureVisibility &&
                alignment.width && {
                    width: alignment.width,
                }),
            ...(this.props.ensureVisibility &&
                alignment.height && {
                    height: alignment.height,
                }),
            width: this.props.width,
            maxWidth: this.props.maxWidth,
        };
    };

    private getOverlayClasses = (): string => {
        return cx(this.props.className, this.getAlignClasses(), this.getVisibilityClass(), {
            "overlay-wrapper": true,
        });
    };

    /**
     * Add CSS classes to overlay wrapper, so they can be used
     * for position of arrows and stuff
     */
    private getAlignClasses = (): string => {
        if (!this.isAligned()) {
            return "";
        }
        const align = this.state.alignment.align.split(" ");

        return `target-${align[0]} self-${align[1]}`;
    };

    private getVisibilityClass = (): string => {
        if (!this.isAligned()) {
            return "";
        }

        return this.props.ensureVisibility && this.state.visiblePart < 1 ? "truncated" : "";
    };

    private createPortalNode(): void {
        this.portalNode = document.createElement("div");
        document.body.appendChild(this.portalNode);
    }

    private removePortalNodeAfterAllTreeUnmount(): void {
        setTimeout(() => {
            if (this.portalNode && document.body.contains(this.portalNode)) {
                document.body.removeChild(this.portalNode);
            }
            this.portalNode = null;
        });
    }

    private isSameAsTargetPosition = (
        positionType: OverlayPositionType | undefined,
    ): positionType is SameAsTargetPosition => {
        return positionType === POSITION_SAME_AS_TARGET;
    };

    private closeOnAnchorHidden = (): void => {
        if (this.isComponentMounted) {
            this.props.onClose?.();
        }
    };

    private getAlignAnchor = (): Element | null => {
        const { alignTo } = this.props;
        const anchor = typeof alignTo === "string" ? document.querySelector(alignTo) : alignTo;
        return anchor ?? this.containerRef.current;
    };

    private isEventOnParent = (event: any) => {
        const node = this.containerRef.current;
        const eventNode = event.detail?.node || event.target;
        return eventNode.contains(node);
    };

    private shouldCloseOnClick = (e: Event) => {
        if (!this.isComponentMounted) {
            return false;
        }

        if (!this.isAligned()) {
            return false;
        }

        // an ignored node has been clicked, always keep the overlay open
        if (this.hasClickedOnIgnoredNode(e)) {
            return false;
        }

        // non-ignored node clicked, give shouldCloseOnClick the chance
        // to override closing the dialog
        return this.props.shouldCloseOnClick?.(e) ?? true;
    };

    private hasClickedOnIgnoredNode = (e: any) => {
        if (e.defaultPrevented) {
            // Ignore event if it should be prevented (e.q. by click in child component)
            return true;
        }

        const clickedElement = e.target;
        // React may have re-rendered the target out of the DOM by now; the dispatch path still has it
        const eventPath = getEventPath(e);

        if (this.isElementInChildOverlay(clickedElement, eventPath) || this.clickedInside) {
            return true;
        }

        const ignoredRefElements = [this.overlayRef.current, ...(this.props.ignoreClicksOn ?? [])];
        const clickInsideIgnoredRefElement = ignoredRefElements.some((ref: any) => {
            return ref?.contains(clickedElement) || eventPath.includes(ref);
        });
        if (clickInsideIgnoredRefElement) {
            return true;
        }

        return (this.props.ignoreClicksOnByClass ?? []).some(
            (selector) =>
                clickedElement.closest(selector) ||
                eventPath.some((node) => node instanceof Element && node.matches(selector)),
        );
    };

    private isAligned = () => {
        return this.state.alignment.left !== INIT_STATE_ALIGN && this.state.alignment.top != INIT_STATE_ALIGN;
    };

    // makes assumption that overlays later in the DOM are child overlays
    private isElementInChildOverlay = (element: HTMLElement, eventPath: readonly EventTarget[]) => {
        const overlays = Array.from(document.querySelectorAll(".overlay-wrapper"));
        const thisOverlayIndex = overlays.findIndex((overlay) => overlay === this.overlayRef.current);

        // floating-ui panels portal to <body>, outside every .overlay-wrapper, so plain containment
        // misses a popup anchored inside a child overlay — attribute it through its anchor chain
        return overlays
            .slice(thisOverlayIndex + 1)
            .some((overlay) => isClickInsideOwnSubtree(element, overlay) || eventPath.includes(overlay));
    };

    public onDocumentMouseDown(e: MouseEvent): void {
        const target = e.target instanceof Element ? e.target : null;
        this.clickedInside =
            !!this.overlayRef.current?.contains(target) ||
            isClickInsideOwnSubtree(target, this.overlayRef.current);
        if (this.clickedInside) {
            e.stopPropagation();
        }
    }

    public closeOnParentScroll(e: MouseEvent): void {
        if (!this.isComponentMounted) {
            return;
        }

        if (this.isEventOnParent(e)) {
            this.props.onClose?.();
        }
    }

    public closeOnMouseDrag = (): void => {
        if (!this.isComponentMounted) {
            return;
        }

        this.props.onClose?.();
    };

    public closeOnOutsideClick(e: Event): void {
        if (this.shouldCloseOnClick(e)) {
            this.props.onClose?.();
        }
    }

    public closeOnEscape(e: KeyboardEvent): void {
        /**
         * Keys pressed while an input method composes text (e.g. Japanese) are its own. Safari reports
         * the key that ends the composition after it, with only the keyCode 229 left.
         */
        if (e.isComposing || e.keyCode === 229) {
            return;
        }

        if (this.isComponentMounted && this.props.closeOnEscape && e.key === "Escape") {
            this.props.onClose?.();
        }
    }

    private updateListeners = (method: "add" | "remove", props: IOverlayProps<T>) => {
        type PropKey = keyof IOverlayProps<T>;
        events.forEach((event) => {
            if (props[event.handler as PropKey] || props[event.requiredProp as PropKey]) {
                const handler = (this as Record<string, any>)[event.handler];
                if (handler) {
                    (event.target || window)[`${method}EventListener`](event.name, handler);
                }
            }
        });
    };

    private addListeners = (props: IOverlayProps<T>) => {
        this.updateListeners("add", props);
    };

    private removeListeners = (props: IOverlayProps<T>) => {
        this.updateListeners("remove", props);
    };

    private renderMask = (): false | ReactElement => {
        const styles: CSSProperties = {
            zIndex: this.context ? this.context.getZIndex(this.id) : undefined,
        };
        return this.props.isModal ? (
            <div
                className="modalityPlugin-mask modalityPlugin-mask-visible"
                onClick={this.onMaskClick}
                onMouseDown={this.onMaskMouseDown}
                style={styles}
            />
        ) : (
            false
        );
    };

    private createResizeObserver(): ResizeObserver | undefined {
        // With 100% or more threshold, don't use ResizeObserver
        if ((this.props.resizeObserverThreshold ?? 1) >= 1) {
            return undefined;
        }

        return new ResizeObserver((entries) => {
            const newHeightCandidate = entries[0].contentRect.height;
            const heightDiffersByThreshold =
                Math.abs(this.state.observedHeight - newHeightCandidate) / this.state.observedHeight >
                (this.props.resizeObserverThreshold ?? 1);

            if (heightDiffersByThreshold) {
                if (this.props.keepBottomOnResize) {
                    flushSync(this.align);
                } else {
                    this.resizeHandler();
                }
                this.setState({ observedHeight: newHeightCandidate });
            }
        });
    }

    private hasVisiblePartChanged(nextVisiblePart: number): boolean {
        if (!isFinite(nextVisiblePart)) {
            return false;
        }

        return Math.abs(this.state.visiblePart - nextVisiblePart) > VISIBLE_PART_TOLERANCE;
    }
}

const overlayState = {
    opened: 0,
    body: {},
    html: {},
};
function afterOverlayOpened() {
    if (overlayState.opened === 0) {
        const styles = getOverlayStyles();
        overlayState.html = applyStyles(document.documentElement, styles.html);
        overlayState.body = applyStyles(document.body, styles.body);
    }
    overlayState.opened++;
}

function afterOverlayClosed() {
    overlayState.opened--;
    if (overlayState.opened === 0) {
        applyStyles(document.documentElement, overlayState.html);
        applyStyles(document.body, overlayState.body);
    }
}

function applyStyles(el: HTMLElement, newStyles: Record<string, any>) {
    return Object.keys(newStyles).reduce((prev, key) => {
        const style = el.style as Record<string, any>;
        const oldValue = style[key];
        style[key] = newStyles[key];
        return { ...prev, [key]: oldValue };
    }, {});
}
