// (C) 2019-2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { IntlWrapper } from "../../../localization/IntlWrapper.js";

import { type IResizeOverlayProps, ResizeOverlay } from "./ResizeOverlay.js";

const defaultProps: IResizeOverlayProps = {
    isResizingColumnOrRow: false,
    isActive: false,
    reachedWidthLimit: "none",
    reachedHeightLimit: "none",
};

function createComponent(customProps: Partial<IResizeOverlayProps> = {}) {
    const props = { ...defaultProps, ...customProps };
    return render(
        <IntlWrapper>
            <ResizeOverlay {...props} />
        </IntlWrapper>,
    );
}

describe("ResizeOverlay", () => {
    it("should render nothing when not isResizingColumnOrRow", () => {
        const { container } = createComponent();

        expect(container.querySelector(".gd-resize-overlay")).not.toBeInTheDocument();
    });

    it("should render overlay when isResizingColumn", () => {
        const { container } = createComponent({ isResizingColumnOrRow: true });

        expect(container.querySelector(".gd-resize-overlay")).toBeInTheDocument();
    });

    it("should render overlay with width error description when in error state", () => {
        createComponent({
            isResizingColumnOrRow: true,
            isActive: true,
            reachedWidthLimit: "min",
        });
        expect(screen.getByText("Widget is at the minimal width")).toBeInTheDocument();
    });

    it("should render overlay with height error description when in error state", () => {
        createComponent({
            isResizingColumnOrRow: true,
            isActive: true,
            reachedHeightLimit: "max",
        });
        expect(screen.getByText("Widget is at the maximal height")).toBeInTheDocument();
    });
});
