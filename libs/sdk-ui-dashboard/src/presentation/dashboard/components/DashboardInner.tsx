// (C) 2022-2026 GoodData Corporation

import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import cx from "classnames";
import { defineMessages, useIntl } from "react-intl";

import {
    OverlayController,
    OverlayControllerProvider,
    ToastsCenter,
    ToastsCenterContextProvider,
    UiResizableSidebarProvider,
} from "@gooddata/sdk-ui-kit";

import { useDashboardSelector } from "../../../model/react/DashboardStoreProvider.js";
import { useDashboardAutomations } from "../../../model/react/useDashboardAutomations/useDashboardAutomations.js";
import { selectAccessibleDashboardsLoaded } from "../../../model/store/accessibleDashboards/accessibleDashboardsSelectors.js";
import { selectCatalogIsLoaded } from "../../../model/store/catalog/catalogSelectors.js";
import { selectLocale, selectSettings } from "../../../model/store/config/configSelectors.js";
import { selectIsInEditMode } from "../../../model/store/renderMode/renderModeSelectors.js";
import { selectDashboardDensity, selectInsightEditorTarget } from "../../../model/store/ui/uiSelectors.js";
import {
    DASHBOARD_HEADER_OVERLAYS_Z_INDEX,
    DASHBOARD_TOASTS_OVERLAY_Z_INDEX,
} from "../../constants/zIndex.js";
import { DeleteDropZone } from "../../dragAndDrop/DeleteDropZone.js";
import { FilterDeleteOverlay } from "../../dragAndDrop/FilterDeleteOverlay.js";
import { useDashboardDragScroll } from "../../dragAndDrop/useDashboardDragScroll.js";
import { WrapCreatePanelItemWithDrag } from "../../dragAndDrop/WrapCreatePanelItemWithDrag.js";
import { WrapInsightListItemWithDrag } from "../../dragAndDrop/WrapInsightListItemWithDrag.js";
import { DragLayerComponent as FlexibleDragLayerComponent } from "../../flexibleLayout/dragAndDrop/DragLayer.js";
import { InsightEditorOverlay } from "../../insightEditor/InsightEditorOverlay.js";
import { InsightEditorPermissionsProvider } from "../../insightEditor/InsightEditorPermissionsContext.js";
import { IntlWrapper } from "../../localization/IntlWrapper.js";
import { Toolbar } from "../../toolbar/Toolbar.js";
import { DashboardContent } from "../DashboardContent.js";
import { DashboardHeader } from "../DashboardHeader/DashboardHeader.js";
import { DashboardSidebar } from "../DashboardSidebar/DashboardSidebar.js";
import { RenderModeAwareDashboardSidebar } from "../DashboardSidebar/RenderModeAwareDashboardSidebar.js";
import { useResizableSidebarState } from "../DashboardSidebar/useResizableSidebarState.js";
import { type IDashboardProps, type IKeyboardNavigationConfigItem } from "../types.js";

import { DashboardContentScrollContainer } from "./DashboardContentScrollContainer.js";
import { DashboardInteractionLock } from "./DashboardInteractionLock.js";
import { DashboardScreenSizeProvider } from "./DashboardScreenSizeContext.js";

const overlayController = OverlayController.getInstance(DASHBOARD_HEADER_OVERLAYS_Z_INDEX);
const toastsOverlayController = OverlayController.getInstance(DASHBOARD_TOASTS_OVERLAY_Z_INDEX);

const messages = defineMessages({
    contentRegionLabel: { id: "dashboard.content.region" },
});

interface IDashboardContentRegionProps {
    className: string;
    navigationConfig?: IKeyboardNavigationConfigItem;
    children?: ReactNode;
}

/**
 * The dashboard is embedded in host applications that may already provide the page's `main` landmark,
 * so the content area is exposed as a named region (a labelled `section`) to avoid nested `main` landmarks.
 * It is always labelled, so it stays a landmark even when the embedder does not configure keyboard navigation.
 */
function DashboardContentRegion({ className, navigationConfig, children }: IDashboardContentRegionProps) {
    const intl = useIntl();
    // A blank label would leave the section unnamed, and an unnamed section is not a region landmark.
    const ariaLabel = navigationConfig?.ariaLabel?.trim()
        ? navigationConfig.ariaLabel
        : intl.formatMessage(messages.contentRegionLabel);

    return (
        <section
            className={className}
            id={navigationConfig?.targetElementId}
            tabIndex={navigationConfig?.tabIndex}
            aria-label={ariaLabel}
        >
            {children}
        </section>
    );
}

export function DashboardInner(props: IDashboardProps) {
    const locale = useDashboardSelector(selectLocale);
    const isEditMode = useDashboardSelector(selectIsInEditMode);
    const isCatalogLoaded = useDashboardSelector(selectCatalogIsLoaded);
    const accessibleDashboardsLoaded = useDashboardSelector(selectAccessibleDashboardsLoaded);
    const density = useDashboardSelector(selectDashboardDensity);
    const isInsightEditorOpen = !!useDashboardSelector(selectInsightEditorTarget);
    const settings = useDashboardSelector(selectSettings);
    const enableEnhancedInsightPicker = settings?.enableEnhancedInsightPicker ?? false;
    const enableCanvasScroll = isEditMode && (settings?.enableDashboardCanvasScroll ?? false);

    const headerRef = useRef<HTMLDivElement | null>(null);
    const layoutRef = useRef<HTMLDivElement | null>(null);
    const bottomRef = useRef<HTMLDivElement | null>(null);
    // State-backed so the drag layer re-renders once the resize layer is mounted.
    const [resizeLayer, setResizeLayer] = useState<HTMLDivElement | null>(null);

    const onContentScrollGeometryChange = useCallback((width: number, scrollLeft: number) => {
        headerRef.current?.style.setProperty("--dgd-dashboard-content-width", `${width}px`);
        headerRef.current?.style.setProperty("--dgd-dashboard-content-offset", `${-scrollLeft}px`);
    }, []);

    useEffect(() => {
        if (!enableCanvasScroll) {
            headerRef.current?.style.removeProperty("--dgd-dashboard-content-width");
            headerRef.current?.style.removeProperty("--dgd-dashboard-content-offset");
        }
    }, [enableCanvasScroll]);

    useDashboardDragScroll(layoutRef, headerRef, bottomRef, enableCanvasScroll);
    const { initializeAutomations } = useDashboardAutomations();

    useEffect(() => {
        initializeAutomations();
    }, [initializeAutomations]);

    const DragLayerComponent = FlexibleDragLayerComponent;

    const dashboardContentClassNames = cx("gd-dash-content", {
        "gd-dash-content--density-standard": density === "comfortable",
        "gd-dash-content--density-compact": density === "compact",
    });

    const resizableSidebar = useResizableSidebarState();

    // When the sidebar can be resized or is collapsed (hidden), expose its live width so the
    // sibling content area can subtract it (see `--gd-dashboard-sidebar-width` in sdk-dashboard.scss).
    // Otherwise leave it unset so the content falls back to the static per-breakpoint sidebar width.
    const dashboardsRootStyle =
        resizableSidebar.canResize || resizableSidebar.isCollapsed
            ? ({
                  "--gd-dashboard-sidebar-width": `${resizableSidebar.width}px`,
              } as CSSProperties)
            : undefined;

    const bottomPosition = <div className="gd-dash-bottom-position-pixel" ref={bottomRef} />;
    const dashboardContent = (
        <DashboardInteractionLock>
            <div className="gd-flex-item-stretch dash-section dash-section-kpis" ref={layoutRef}>
                <DashboardScreenSizeProvider>
                    <DashboardContent {...props} />
                </DashboardScreenSizeProvider>
                {enableEnhancedInsightPicker ? <FilterDeleteOverlay /> : null}
            </div>
            {enableCanvasScroll ? null : bottomPosition}
        </DashboardInteractionLock>
    );

    return (
        <IntlWrapper locale={locale}>
            <ToastsCenterContextProvider skipAutomaticMessageRendering>
                <OverlayControllerProvider overlayController={toastsOverlayController}>
                    <ToastsCenter />
                </OverlayControllerProvider>

                <InsightEditorOverlay />

                <InsightEditorPermissionsProvider>
                    {/* we need wrapping element for drag layer and dashboard for proper rendering in flex layout */}
                    <UiResizableSidebarProvider value={resizableSidebar}>
                        <div
                            className={cx("component-root", {
                                "sdk-edit-mode-on": isEditMode,
                                "sdk-view-mode-on": !isEditMode,
                                "catalog-is-loaded": isCatalogLoaded,
                                "accessible-dashboards-loaded": accessibleDashboardsLoaded,
                                "is-insight-editor-open": isInsightEditorOpen,
                            })}
                        >
                            <DragLayerComponent
                                contentRef={layoutRef}
                                resizeLayer={resizeLayer}
                                enableCanvasScroll={enableCanvasScroll}
                            />
                            <div
                                className={cx("gd-dashboards-root gd-flex-container", {
                                    "gd-dashboards-root--floating-toolbar": enableEnhancedInsightPicker,
                                    "gd-dashboards-root--canvas-scroll": enableCanvasScroll,
                                })}
                                style={dashboardsRootStyle}
                            >
                                <DashboardSidebar
                                    DefaultSidebar={RenderModeAwareDashboardSidebar}
                                    DeleteDropZoneComponent={DeleteDropZone}
                                    WrapCreatePanelItemWithDragComponent={WrapCreatePanelItemWithDrag}
                                    WrapInsightListItemWithDragComponent={WrapInsightListItemWithDrag}
                                />
                                <DashboardContentRegion
                                    className={dashboardContentClassNames}
                                    navigationConfig={props.keyboardNavigation?.mainContent}
                                >
                                    {/* gd-dash-header-wrapper-sdk-8-12 style is added because we should keep old styles unchanged to not brake plugins */}
                                    <div
                                        className="gd-dash-header-wrapper gd-dash-header-wrapper-sdk-8-12"
                                        ref={headerRef}
                                    >
                                        {/* Header z-index start at  6000, so we need force all overlays z-indexes start at 6000 to be under header */}
                                        <OverlayControllerProvider overlayController={overlayController}>
                                            <DashboardHeader />
                                        </OverlayControllerProvider>
                                    </div>
                                    {enableCanvasScroll ? (
                                        <>
                                            <DashboardContentScrollContainer
                                                contentRef={layoutRef}
                                                isEditMode={isEditMode}
                                                onScrollGeometryChange={onContentScrollGeometryChange}
                                            >
                                                {dashboardContent}
                                            </DashboardContentScrollContainer>
                                            <div
                                                className="gd-dash-content-resize-layer"
                                                ref={setResizeLayer}
                                            />
                                            {bottomPosition}
                                        </>
                                    ) : (
                                        dashboardContent
                                    )}
                                </DashboardContentRegion>
                            </div>
                            <Toolbar />
                        </div>
                    </UiResizableSidebarProvider>
                </InsightEditorPermissionsProvider>
            </ToastsCenterContextProvider>
        </IntlWrapper>
    );
}
