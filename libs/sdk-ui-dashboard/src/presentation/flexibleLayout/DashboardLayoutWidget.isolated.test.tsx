// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { DndProvider } from "@evil-internetmann/react-dnd";
import { render } from "@testing-library/react";
import { HTML5Backend } from "react-dnd-html5-backend";
import { describe, expect, it, vi } from "vitest";

import { type IDashboardLayoutItemFacade } from "../../_staging/dashboard/flexibleLayout/facade/interfaces.js";
import { selectSettings } from "../../model/store/config/configSelectors.js";
import { selectInsightsMap } from "../../model/store/insights/insightsSelectors.js";
import { selectIsInEditMode } from "../../model/store/renderMode/renderModeSelectors.js";
import { type ExtendedDashboardWidget } from "../../model/types/layoutTypes.js";

import { DashboardLayoutWidget } from "./DashboardLayoutWidget.js";
import { type IDashboardLayoutWidgetRenderProps } from "./DefaultDashboardLayoutRenderer/interfaces.js";

const renderState = vi.hoisted(() => ({ isInEditMode: true }));

vi.mock("../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardDispatch: () => () => {},
    useDashboardSelector: (selector: unknown) => {
        if (selector === selectIsInEditMode) {
            return renderState.isInEditMode;
        }
        if (selector === selectInsightsMap) {
            return new Map();
        }
        return selector === selectSettings ? {} : undefined;
    },
}));
vi.mock("../../model/react/useIsWidgetRestricted.js", () => ({ useIsWidgetRestricted: () => false }));
vi.mock("../../model/react/useWidgetSelection.js", () => ({
    useWidgetSelection: () => ({ isSelected: false }),
}));
vi.mock("../export/useExportData.js", () => ({ useWidgetExportData: () => undefined }));
vi.mock("../dragAndDrop/draggableWidget/useWidgetDragEndHandler.js", () => ({
    useWidgetDragEndHandler: () => () => {},
}));
vi.mock("../dragAndDrop/LayoutResizeContext.js", () => ({
    useResizeItemStatus: () => ({
        isActive: false,
        isResizingColumnOrRow: false,
        heightLimitReached: false,
        widthLimitReached: false,
    }),
}));
vi.mock("../dashboard/components/DashboardScreenSizeContext.js", () => ({ useScreenSize: () => "xl" }));
vi.mock("../dashboard/components/DashboardItemPathAndSizeContext.js", () => ({
    DashboardItemPathAndSizeProvider: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("../dashboardContexts/DashboardComponentsContext.js", () => ({
    useDashboardComponentsContext: () => ({}),
}));
vi.mock("../widget/widget/DashboardWidget.js", () => ({ DashboardWidget: () => null }));
vi.mock("../../_staging/layout/sizing.js", () => ({
    calculateWidgetMinHeight: () => 0,
    getSizeInfo: () => undefined,
}));
vi.mock("./DefaultDashboardLayoutRenderer/utils/sizing.js", () => ({
    getDashboardLayoutItemHeightForRatioAndScreen: () => undefined,
    getDensityAdjustedMinHeight: () => 0,
}));
vi.mock("./DefaultDashboardLayoutRenderer/useItemWidthValidation.js", () => ({
    useWidthValidation: () => ({ isValid: true, parentWidth: undefined }),
}));
vi.mock("./dragAndDrop/draggableWidget/RowEndHotspot.js", () => ({
    useShouldShowRowEndHotspot: () => ({ enableRowEndHotspot: false }),
}));
vi.mock("./dragAndDrop/draggableWidget/Hotspot.js", () => ({ Hotspot: () => null }));
vi.mock("./dragAndDrop/Resize/HoverDetector.js", () => ({
    HoverDetector: ({ children }: { children: ReactNode }) => children,
}));
vi.mock("./dragAndDrop/Resize/ResizeOverlay.js", () => ({ ResizeOverlay: () => null }));
vi.mock("./dragAndDrop/Resize/WidthResizerHotspot.js", () => ({ WidthResizerHotspot: () => null }));

const widget = {
    type: "insight",
    identifier: "widget",
    ref: { identifier: "widget" },
    uri: "/widget",
    insight: { identifier: "insight" },
} as unknown as ExtendedDashboardWidget;

const itemIndex = [{ sectionIndex: 0, itemIndex: 0 }];
const item = {
    widget: () => widget,
    index: () => itemIndex,
    raw: () => ({ type: "IDashboardLayoutItem", widget, size: { xl: { gridWidth: 6 } } }),
    size: () => ({ xl: { gridWidth: 6 } }),
    sizeForScreen: () => ({ gridWidth: 6 }),
    section: () => ({
        index: () => ({ sectionIndex: 0 }),
        items: () => ({ filter: () => [], count: () => 1 }),
        layout: () => ({ raw: () => ({}), section: () => undefined }),
    }),
} as unknown as IDashboardLayoutItemFacade<ExtendedDashboardWidget>;

function WidgetRenderer({ children }: { children?: ReactNode }) {
    return <div>{children}</div>;
}

function renderWidget() {
    return (
        <DndProvider backend={HTML5Backend}>
            <DashboardLayoutWidget
                item={item}
                DefaultWidgetRenderer={
                    WidgetRenderer as unknown as IDashboardLayoutWidgetRenderProps<ExtendedDashboardWidget>["DefaultWidgetRenderer"]
                }
                getLayoutDimensions={() => new DOMRect()}
                rowIndex={0}
            />
        </DndProvider>
    );
}

describe("DashboardLayoutWidget", () => {
    it("removes the draggable attribute from the widget wrapper when edit mode ends", () => {
        renderState.isInEditMode = true;
        const { container, rerender } = render(renderWidget());
        const wrapper = container.querySelector(".dashboard-widget-draggable-wrapper");
        expect(wrapper).toHaveAttribute("draggable", "true");

        renderState.isInEditMode = false;
        rerender(renderWidget());

        expect(container.querySelector(".dashboard-widget-draggable-wrapper")).toBe(wrapper);
        expect(wrapper).not.toHaveAttribute("draggable");
    });
});
