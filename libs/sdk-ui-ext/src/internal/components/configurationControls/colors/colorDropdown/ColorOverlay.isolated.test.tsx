// (C) 2019-2026 GoodData Corporation

import { createElement } from "react";

import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { Overlay } from "@gooddata/sdk-ui-kit";
import { _cloneDeep } from "@gooddata/util";

import { ColorOverlay, DropdownVersionType, type IColorOverlayProps } from "./ColorOverlay.js";

// Mock the Overlay component
vi.mock("@gooddata/sdk-ui-kit", async () => {
    const actual = await vi.importActual("@gooddata/sdk-ui-kit");
    return {
        ...actual,
        Overlay: vi.fn((props) => {
            return createElement("div", { "aria-label": "mocked-overlay" }, props.children);
        }),
    };
});

const defaultProps: IColorOverlayProps = {
    alignTo: "#somestyle",
    dropdownVersion: DropdownVersionType.ColorPalette,
    onClose: () => {},
};

function createComponent(customProps: Partial<IColorOverlayProps> = {}) {
    const props: IColorOverlayProps = { ..._cloneDeep(defaultProps), ...customProps };
    return render(<ColorOverlay {...props} />);
}

describe("ColorOverlay", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should render ColorOverlay control", () => {
        createComponent();
        expect(screen.getByLabelText("Color overlay content")).not.toBeNull();
    });

    it("ColorOverlay should be aligned to top left or bottom left", () => {
        createComponent();

        const expectAlignPoints = [
            {
                align: "bl tl",
                offset: {
                    x: 0,
                    y: 2,
                },
            },
            {
                align: "tl bl",
                offset: {
                    x: 0,
                    y: 2,
                },
            },
        ];

        expect(Overlay).toHaveBeenCalledWith(
            expect.objectContaining({ alignPoints: expectAlignPoints, alignTo: defaultProps.alignTo }),
            undefined,
        );
    });

    it("ColorOverlay should be aligned to center left or bottom left", () => {
        createComponent({ dropdownVersion: DropdownVersionType.ColorPicker });

        const expectAlignPoints = [
            {
                align: "cr cl",
                offset: {
                    x: 5,
                    y: 0,
                },
            },
            {
                align: "br bl",
                offset: {
                    x: 5,
                    y: 100,
                },
            },
            {
                align: "br bl",
                offset: {
                    x: 5,
                    y: 0,
                },
            },
        ];

        expect(Overlay).toHaveBeenCalledWith(
            expect.objectContaining({ alignPoints: expectAlignPoints, alignTo: defaultProps.alignTo }),
            undefined,
        );
    });
});
