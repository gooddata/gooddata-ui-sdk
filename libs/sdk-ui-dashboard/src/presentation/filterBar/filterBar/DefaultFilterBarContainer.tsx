// (C) 2021-2026 GoodData Corporation

import {
    type FocusEvent,
    type KeyboardEvent,
    type ReactNode,
    type RefObject,
    useCallback,
    useEffect,
    useId,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from "react";

import cx from "classnames";
import { defaultImport } from "default-import";
import { flushSync } from "react-dom";
import { FormattedMessage, defineMessages, useIntl } from "react-intl";
import DefaultMeasure, { type ContentRect } from "react-measure";

import { useCombineRefs } from "@gooddata/sdk-ui";
import {
    Bubble,
    BubbleHoverTrigger,
    Message,
    OverlayAlignOnParentScrollProvider,
    UiButton,
    UiTooltip,
    findFocusableElementOutsideContainer,
    makeHorizontalKeyboardNavigation,
} from "@gooddata/sdk-ui-kit";

import { useDelayedAnnouncement } from "../../../_staging/accessibility/useDelayedAnnouncement.js";
import { applyFilterContextWorkingSelection } from "../../../model/commands/filters.js";
import {
    isDashboardFilterContextSelectionReset,
    isDashboardFilterContextWorkingSelectionApplied,
} from "../../../model/events/filters.js";
import { isDashboardParametersSelectionReset } from "../../../model/events/parameters.js";
import { useDashboardEventsContext } from "../../../model/react/DashboardEventsContext.js";
import { useDashboardDispatch, useDashboardSelector } from "../../../model/react/DashboardStoreProvider.js";
import {
    selectIsApplyFiltersAllAtOnceEnabledAndSet,
    selectLocale,
} from "../../../model/store/config/configSelectors.js";
import { selectIsInEditMode } from "../../../model/store/renderMode/renderModeSelectors.js";
import { selectNamesOfFiltersWithInvalidSelection } from "../../../model/store/tabs/filterContext/filterContextSelectors.js";
import { selectIsWorkingSelectionChanged } from "../../../model/store/tabs/workingSelectionSelectors.js";
import { BulletsBar as FlexibleBulletsBar } from "../../flexibleLayout/dragAndDrop/Resize/BulletsBar.js";
import { IntlWrapper } from "../../localization/IntlWrapper.js";

import { FilterViews } from "./filterViews/FilterViews.js";
import { useFilterBarState } from "./hooks/useFilterBarState.js";
import { useFilterExpansionByDragAndDrop } from "./hooks/useFilterExpansionByDragAndDrop.js";
import { useHideClippedFilters } from "./hooks/useHideClippedFilters.js";
import { type CalculatedRows, getItemsOfHiddenRows, useRowsCalculator } from "./hooks/useRowsCalculator.js";
import { RESET_FILTERS_BUTTON_CLASS_NAME } from "./ResetFiltersButton.js";
import { ShowAllFiltersButton } from "./ShowAllFiltersButton.js";
import { useExecutionTimestampMessage } from "./useExecutionTimestampMessage.js";

// There are known compatibility issues between CommonJS (CJS) and ECMAScript modules (ESM).
// In ESM, default exports of CJS modules are wrapped in default properties instead of being exposed directly.
// https://github.com/microsoft/TypeScript/issues/52086#issuecomment-1385978414
const Measure = defaultImport(DefaultMeasure);

const messages = defineMessages({
    filtersShown: { id: "filterBar.filtersShown" },
    filtersHidden: { id: "filterBar.filtersHidden" },
});

const FOCUSABLE_SELECTOR = 'button, [tabindex]:not([tabindex="-1"])';

function DefaultFilterBarContainerCore({ children }: { children?: ReactNode }) {
    const {
        rows,
        height,
        contentHeight,
        isFilterBarExpanded,
        scrollable,
        setFilterBarExpanded,
        setCalculatedRows,
    } = useFilterBarState();

    const hasMultipleRows = rows.length > 1;

    const dropRef = useFilterExpansionByDragAndDrop(
        hasMultipleRows,
        isFilterBarExpanded,
        setFilterBarExpanded,
    );
    const regionRef = useRef<HTMLDivElement>(null);
    const filtersViewportRef = useRef<HTMLDivElement>(null);
    // Ideally should be also HTMLElement
    const toolbarRef = useRef<Element>(null);
    const toolbarId = useId();
    const wrapperRef = useCombineRefs(dropRef, regionRef);

    const lastFocusedRef = useRef<HTMLElement | null>(null);
    const showAllButtonRef = useRef<HTMLButtonElement>(null);

    // Otherwise the toolbar would send keyboard focus back to the filter that had it before.
    const focusFilter = (filter: HTMLElement, options?: FocusOptions) => {
        lastFocusedRef.current = filter;
        filter.focus(options);
    };

    // The collapsed bar cannot be scrolled, so it would stay on the row the expanded one was scrolled to.
    useLayoutEffect(() => {
        if (!isFilterBarExpanded && filtersViewportRef.current) {
            filtersViewportRef.current.scrollTop = 0;
        }
    }, [isFilterBarExpanded]);

    const [scrollbarWidth, setScrollbarWidth] = useState(0);
    useLayoutEffect(() => {
        const viewport = filtersViewportRef.current;
        setScrollbarWidth(viewport ? viewport.offsetWidth - viewport.clientWidth : 0);
    }, [scrollable, height]);

    useHideClippedFilters({
        clipBox: filtersViewportRef,
        toolbar: toolbarRef,
        isExpanded: isFilterBarExpanded,
        getLastShownFilter: () => getFilterElements(toolbarRef.current).at(-1),
        focusFilter,
        expand: () => setFilterBarExpanded(true),
    });

    const intl = useIntl();
    const [announcement, announce] = useDelayedAnnouncement();

    const toggleFilterBar = (isExpanded: boolean) => {
        const filters = getFiltersOfHiddenRows(toolbarRef.current);
        const hadFocus = document.activeElement === showAllButtonRef.current;
        // Synchronously, so that the filters are already shown when the first of them gets the focus.
        flushSync(() => setFilterBarExpanded(isExpanded));
        if (isExpanded && filters.length > 0) {
            // The bar is still growing: scrolling to the filter would shift the rows inside it.
            focusFilter(filters[0], { preventScroll: true });
        } else if (hadFocus) {
            // The toggle replaces the button element, and the new element does not have the focus.
            showAllButtonRef.current?.focus();
        }
        if (filters.length === 0) {
            return;
        }
        announce(
            intl.formatMessage(isExpanded ? messages.filtersShown : messages.filtersHidden, {
                count: filters.length,
            }),
        );
    };

    const { registerHandler, unregisterHandler } = useDashboardEventsContext();

    // Focus management: Move focus to filter region when apply event occurs
    const moveToFilterRegion = useCallback(() => {
        const filterRegion = regionRef.current;
        if (filterRegion) {
            filterRegion.focus();
        }
    }, []);

    // Focus management: after reset the reset button disappears, so move focus to the first filter
    // (falling back to the filter region) to not lose it to the document body.
    const moveToFirstFilter = useCallback(() => {
        const firstFilter = getFilterElements(toolbarRef.current).find(
            (element) => !isResetFiltersButton(element),
        );
        if (firstFilter) {
            firstFilter.focus();
        } else {
            moveToFilterRegion();
        }
    }, [moveToFilterRegion]);

    // Listen for filter context working selection reset/apply events
    useEffect(() => {
        const applyHandler = {
            eval: (event: any) => isDashboardFilterContextWorkingSelectionApplied(event),
            handler: () => {
                moveToFilterRegion();
            },
        };
        const resetHandler = {
            eval: (event: any) =>
                isDashboardFilterContextSelectionReset(event) || isDashboardParametersSelectionReset(event),
            handler: () => {
                moveToFirstFilter();
            },
        };

        registerHandler(applyHandler);
        registerHandler(resetHandler);
        return () => {
            unregisterHandler(applyHandler);
            unregisterHandler(resetHandler);
        };
    }, [registerHandler, unregisterHandler, moveToFilterRegion, moveToFirstFilter]);

    const isWorkingSelectionChanged = useDashboardSelector(selectIsWorkingSelectionChanged);
    const isApplyAllAtOnceEnabledAndSet = useDashboardSelector(selectIsApplyFiltersAllAtOnceEnabledAndSet);
    const filtersWithInvalidSelection = useDashboardSelector(selectNamesOfFiltersWithInvalidSelection);
    const hasInvalidFilterSelections = filtersWithInvalidSelection.length > 0;
    const isInEditMode = useDashboardSelector(selectIsInEditMode);

    const { showExecutionTimestampMessage, formattedDate, onShowCurrentTimestampDashboard } =
        useExecutionTimestampMessage();
    const dispatch = useDashboardDispatch();

    const applyAllDashboardFilters = useCallback(() => {
        dispatch(applyFilterContextWorkingSelection());
    }, [dispatch]);

    // The configuration is outside the scrollable viewport. It must not cover the scrollbar of the viewport.
    const configurationStyle = useMemo(
        () => ({
            alignItems: isApplyAllAtOnceEnabledAndSet ? "center" : undefined,
            height: contentHeight,
            right: scrollbarWidth,
        }),
        [isApplyAllAtOnceEnabledAndSet, contentHeight, scrollbarWidth],
    );

    const applyDescriptionId = useId();
    const bubbleText = hasInvalidFilterSelections
        ? intl.formatMessage(
              { id: "filterBar.invalidFilterSelection" },
              { names: filtersWithInvalidSelection.join(", ") },
          )
        : intl.formatMessage({ id: "filterBar.applyFilters" });

    return (
        <>
            <div
                className="dash-filters-wrapper s-gd-dashboard-filter-bar"
                role="region"
                aria-label={intl.formatMessage({ id: "filterBar.label" })}
                tabIndex={-1}
                ref={wrapperRef}
            >
                <div
                    ref={filtersViewportRef}
                    style={{ height }}
                    className={cx("dash-filters-visible", {
                        scrollable: scrollable,
                        "s-dash-filters-visible-all": isFilterBarExpanded,
                        "apply-all-at-once": isApplyAllAtOnceEnabledAndSet,
                    })}
                >
                    <AllFiltersContainer
                        toolbarId={toolbarId}
                        toolbarRef={toolbarRef}
                        lastFocusedRef={lastFocusedRef}
                        setCalculatedRows={setCalculatedRows}
                    >
                        <OverlayAlignOnParentScrollProvider enabled={false} closeOnAnchorHidden>
                            {children}
                        </OverlayAlignOnParentScrollProvider>
                    </AllFiltersContainer>
                    <FiltersRows rows={rows} />
                </div>
                <ShowAllFiltersButton
                    isFilterBarExpanded={isFilterBarExpanded}
                    isVisible={rows.length > 1}
                    onToggle={toggleFilterBar}
                    ariaControls={toolbarId}
                    buttonRef={showAllButtonRef}
                />
                {/* After the `Show all` button, so that Tab reaches that button before these controls. */}
                <div className="filter-bar-configuration" style={configurationStyle}>
                    {isApplyAllAtOnceEnabledAndSet && isWorkingSelectionChanged ? (
                        <>
                            <UiTooltip
                                content={bubbleText}
                                triggerBy={["hover", "focus"]}
                                disabled={!bubbleText}
                                accessibilityHidden
                                anchor={
                                    <UiButton
                                        accessibilityConfig={{ ariaDescribedBy: applyDescriptionId }}
                                        label={intl.formatMessage({ id: "apply" })}
                                        variant="primary"
                                        onClick={applyAllDashboardFilters}
                                        isDisabled={hasInvalidFilterSelections}
                                    />
                                }
                            />
                            <span id={applyDescriptionId} className="sr-only">
                                {bubbleText}
                            </span>
                        </>
                    ) : null}
                    <FilterViews />
                </div>
                <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
                    {announcement}
                </div>
                {isInEditMode ? <FlexibleBulletsBar /> : null}
            </div>
            {isWorkingSelectionChanged && isApplyAllAtOnceEnabledAndSet ? (
                <div aria-hidden="true" className="filters-message">
                    <Message type="progress">
                        <FormattedMessage
                            id="filterBar.unappliedFiltersNotification"
                            values={{
                                link: (chunks) => (
                                    <strong>
                                        <BubbleHoverTrigger showDelay={100} hideDelay={0}>
                                            <UiButton
                                                variant="link"
                                                onClick={applyAllDashboardFilters}
                                                label={chunks as unknown as string}
                                                isDisabled={hasInvalidFilterSelections}
                                            />
                                            {hasInvalidFilterSelections ? (
                                                <Bubble>{bubbleText}</Bubble>
                                            ) : null}
                                        </BubbleHoverTrigger>
                                    </strong>
                                ),
                            }}
                        />
                    </Message>
                </div>
            ) : null}
            {showExecutionTimestampMessage ? (
                <div className="filters-message">
                    <Message type="progress">
                        <FormattedMessage
                            id="filterBar.executionTimestampNotificationMessage"
                            values={{
                                bold: (chunks) => <strong>{chunks}</strong>,
                                date: formattedDate,
                            }}
                        />
                        <span className="filters-message-spacer" />
                        <FormattedMessage
                            id="filterBar.executionTimestampNotificationAction"
                            values={{
                                link: (chunks) => <a onClick={onShowCurrentTimestampDashboard}>{chunks}</a>,
                            }}
                        />
                    </Message>
                </div>
            ) : null}
        </>
    );
}

function AllFiltersContainer({
    toolbarId,
    toolbarRef,
    lastFocusedRef,
    setCalculatedRows,
    children,
}: {
    toolbarId: string;
    toolbarRef: RefObject<Element | null>;
    lastFocusedRef: RefObject<HTMLElement | null>;
    setCalculatedRows: (data: CalculatedRows) => void;
    children?: ReactNode;
}) {
    const rowCalculator = useRowsCalculator(toolbarRef);

    const prevDimensions = useRef<ContentRect | null>(null);

    const handleResize = useCallback(
        (dimensions: ContentRect) => {
            const areBoundsEqual = (
                prevBounds: ContentRect["bounds"],
                currentBounds: ContentRect["bounds"],
            ) => {
                return (
                    prevBounds?.width === currentBounds?.width && prevBounds?.height === currentBounds?.height
                );
            };
            // Only call setCalculatedRows when dimensions actually change
            if (
                !prevDimensions.current ||
                !areBoundsEqual(prevDimensions.current.bounds, dimensions.bounds)
            ) {
                setCalculatedRows(rowCalculator(dimensions));
                prevDimensions.current = dimensions;
            }
        },
        [rowCalculator, setCalculatedRows],
    );

    return (
        <Measure
            bounds
            innerRef={(rf) => {
                toolbarRef.current = rf;
            }}
            onResize={handleResize}
        >
            {({ measureRef }) => (
                <MeasuredDiv toolbarId={toolbarId} lastFocusedRef={lastFocusedRef} measureRef={measureRef}>
                    {children}
                </MeasuredDiv>
            )}
        </Measure>
    );
}

function MeasuredDiv({
    toolbarId,
    lastFocusedRef,
    measureRef,
    children,
}: {
    toolbarId: string;
    lastFocusedRef: RefObject<HTMLElement | null>;
    measureRef: (node: Element | null) => void;
    children?: ReactNode;
}) {
    const containerRef = useRef<HTMLDivElement | null>(null);

    const getActiveIndexAndFilterElements = () => {
        const filterElements = getFilterElements(containerRef.current);
        const activeIndex = filterElements.findIndex((el) => el === document.activeElement);
        return { activeIndex, filterElements };
    };

    // Handle arrow/tab key logic
    const horizontalKeyboardNavigation = makeHorizontalKeyboardNavigation({
        onFocusNext: () => {
            const { activeIndex, filterElements } = getActiveIndexAndFilterElements();

            const next = (activeIndex + 1) % filterElements.length;
            filterElements[next]?.focus();
        },
        onFocusPrevious: () => {
            const { activeIndex, filterElements } = getActiveIndexAndFilterElements();
            const prev = (activeIndex - 1 + filterElements.length) % filterElements.length;
            filterElements[prev]?.focus();
        },
        onFocusFirst: () => {
            const { filterElements } = getActiveIndexAndFilterElements();
            filterElements[0]?.focus();
        },
        onFocusLast: () => {
            const { filterElements } = getActiveIndexAndFilterElements();
            filterElements[filterElements.length - 1]?.focus();
        },
        onUnhandledKeyDown(e) {
            if (e.key === "Tab") {
                const { filterElements } = getActiveIndexAndFilterElements();
                // The bar is a toolbar: one Tab stop, items (including the reset button) are reached
                // with the arrow keys, so Tab from any item leaves the bar instead of visiting the others.
                const container = containerRef.current;
                const outside = container
                    ? findFocusableElementOutsideContainer(container, e.shiftKey ? "backward" : "forward")
                    : null;
                if (outside) {
                    e.preventDefault();
                    outside.focus();
                    return;
                }
                // Nothing focusable outside the bar in that direction: move focus to the edge of the
                // bar and let the browser's default Tab take it out of the page content.
                const lastFocused = lastFocusedRef.current;
                if (e.shiftKey) {
                    const first = filterElements[0];
                    first?.focus();
                } else {
                    const last = filterElements.length - 1;
                    filterElements[last]?.focus();
                }
                // The edge is only the way out; the filter the user left from stays remembered.
                lastFocusedRef.current = lastFocused;
            }
        },
    });
    // Don't steal arrow keys from focused editable elements (e.g. inputs in filter
    // dropdowns rendered via portals — events still bubble through the React tree).
    // Use `closest` so we also skip composite controls (combobox/textbox roles, custom
    // numeric inputs, etc.) that wrap a real input deeper in the subtree, and respect
    // a downstream handler that has already dealt with the key.
    const keyboardNavigation = (e: KeyboardEvent) => {
        if (e.defaultPrevented) {
            return;
        }
        const target = e.target as HTMLElement;
        // Keydown bubbling in from portaled dropdowns must not drive the bar's roving focus.
        if (!containerRef.current?.contains(target)) {
            return;
        }
        if (
            target.closest(
                'input, textarea, select, [contenteditable="true"], [role="textbox"], [role="combobox"], [role="searchbox"], [role="spinbutton"]',
            )
        ) {
            return;
        }
        horizontalKeyboardNavigation(e);
    };

    const isTabKeyDown = useRef(false);
    useEffect(() => {
        const markTabKeyDown = (e: globalThis.KeyboardEvent) => {
            if (e.key === "Tab") {
                isTabKeyDown.current = true;
                // The Tab key moves the focus before the next task.
                setTimeout(() => {
                    isTabKeyDown.current = false;
                });
            }
        };
        document.addEventListener("keydown", markTabKeyDown, true);
        return () => document.removeEventListener("keydown", markTabKeyDown, true);
    }, []);

    const getTabStop = useCallback(
        (container: HTMLElement) => {
            const lastFocused = lastFocusedRef.current;
            return lastFocused?.isConnected && !lastFocused.closest("[inert]")
                ? lastFocused
                : getFilterElements(container).find((element) => !isResetFiltersButton(element));
        },
        [lastFocusedRef],
    );

    // Tab from outside the bar would focus the filter next to that side of the bar first.
    // A screen reader would then announce that filter and the filter that holds the Tab stop.
    useEffect(() => {
        const moveTabToTabStop = (e: globalThis.KeyboardEvent) => {
            const container = containerRef.current;
            const active = document.activeElement;
            if (
                e.key !== "Tab" ||
                e.defaultPrevented ||
                e.altKey ||
                e.ctrlKey ||
                e.metaKey ||
                !container ||
                !(active instanceof HTMLElement) ||
                container.contains(active) ||
                // The search below does not look inside the focused element.
                active.querySelector(FOCUSABLE_SELECTOR)
            ) {
                return;
            }
            const next = findFocusableElementOutsideContainer(active, e.shiftKey ? "backward" : "forward");
            const tabStop = getTabStop(container);
            if (next && tabStop && next !== tabStop && container.contains(next)) {
                e.preventDefault();
                tabStop.focus();
            }
        };
        document.addEventListener("keydown", moveTabToTabStop);
        return () => document.removeEventListener("keydown", moveTabToTabStop);
    }, [getTabStop]);

    const restoreLastFocused = (e: FocusEvent<HTMLElement>) => {
        const container = containerRef.current;
        // Focus bubbling in from portaled dropdowns is not focus in the bar.
        if (!container?.contains(e.target)) {
            return;
        }
        const isEntering = !(e.relatedTarget instanceof Node && container.contains(e.relatedTarget));
        const target = getTabStop(container);
        // Only the Tab key is sent to the Tab stop. A mouse click stays on the clicked filter.
        // Focus that a script moves stays too, for example back to the filter of a closed dropdown.
        if (
            isEntering &&
            isTabKeyDown.current &&
            e.target.matches(":focus-visible") &&
            target &&
            target !== e.target
        ) {
            target.focus();
            return;
        }
        lastFocusedRef.current = e.target;
    };

    return (
        <div
            className="dash-filters-all"
            ref={containerRef}
            onKeyDown={keyboardNavigation}
            onFocus={restoreLastFocused}
        >
            {/* role="toolbar" switches NVDA to focus mode; unlabeled — the parent role="region" already announces "Filters" */}
            <div
                id={toolbarId}
                className="dash-filters-toolbar"
                role="toolbar"
                aria-orientation="horizontal"
                ref={measureRef}
            >
                {children}
            </div>
        </div>
    );
}

function getFilterElements(container: Element | null): HTMLElement[] {
    if (!container) {
        return [];
    }
    const elements = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
    // The items hidden in the collapsed bar are inert and cannot take focus.
    return Array.from(elements).filter((element) => !element.closest("[inert]"));
}

/**
 * The filters in the rows below the first one: `Show all` shows them and `Show less` hides them.
 */
function getFiltersOfHiddenRows(toolbar: Element | null): HTMLElement[] {
    const hiddenItems = toolbar ? getItemsOfHiddenRows(toolbar) : [];
    return hiddenItems
        .flatMap((item) => Array.from(item.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)))
        .filter((element) => !isResetFiltersButton(element) && !element.closest(".gd-add-filter-menu"));
}

function isResetFiltersButton(element: HTMLElement): boolean {
    return element.classList.contains(RESET_FILTERS_BUTTON_CLASS_NAME);
}

function FiltersRows({ rows }: { rows: number[] }) {
    return (
        <>
            {rows.length > 1 && (
                <div className="dash-filters-rows">
                    {rows.map((height, index) => (
                        <div className="dash-filters-row" style={{ height }} key={index} />
                    ))}
                </div>
            )}
        </>
    );
}

/**
 * @internal
 */
export function DefaultFilterBarContainer({ children }: { children?: ReactNode }) {
    const locale = useDashboardSelector(selectLocale);

    return (
        <IntlWrapper locale={locale}>
            <DefaultFilterBarContainerCore>{children}</DefaultFilterBarContainerCore>
        </IntlWrapper>
    );
}
