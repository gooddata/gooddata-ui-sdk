// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import * as sass from "sass";
import { describe, expect, it, vi } from "vitest";

import { Overlay } from "../../Overlay/Overlay.js";
import { OverlayControllerProvider } from "../../Overlay/OverlayContext.js";
import { OverlayController } from "../../Overlay/OverlayController.js";
import { portalRootAttributes } from "../@utils/portalRoot.js";
import { UiPopover } from "../UiPopover/UiPopover.js";

import { UiTooltip } from "./UiTooltip.js";

const MODIFIER = "gd-ui-kit-tooltip--defaultMaxWidth";
const SCSS_FILE = resolve(dirname(fileURLToPath(import.meta.url)), "UiTooltip.scss");

function renderTooltip(props: Partial<Parameters<typeof UiTooltip>[0]> = {}) {
    render(<UiTooltip isOpen anchor={<button>anchor</button>} content="content" {...props} />);
    return screen.getByRole(props.accessibilityConfig?.role ?? "tooltip");
}

function getZIndex(element: HTMLElement | null) {
    return Number(element?.style.zIndex);
}

describe("UiTooltip", () => {
    it("caps the width when the caller sets none", () => {
        expect(renderTooltip()).toHaveClass(MODIFIER);
    });

    it("drops the cap for an explicit pixel width", () => {
        const tooltip = renderTooltip({ width: 480 });
        expect(tooltip).not.toHaveClass(MODIFIER);
        expect(tooltip).toHaveStyle({ width: "480px" });
    });

    it("drops the cap for a width matching the anchor", () => {
        expect(renderTooltip({ width: "same-as-anchor" })).not.toHaveClass(MODIFIER);
    });

    it("drops the cap for popovers, which size themselves", () => {
        expect(renderTooltip({ behaviour: "popover" })).not.toHaveClass(MODIFIER);
    });

    it("dismisses a focus-triggered tooltip on the first Escape without closing its container", async () => {
        const onContainerEscape = vi.fn();
        render(
            <div
                role="dialog"
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        onContainerEscape();
                    }
                }}
            >
                <UiTooltip
                    triggerBy={["focus"]}
                    anchor={<button>anchor</button>}
                    content="content"
                    id="tooltip-id"
                />
            </div>,
        );

        const button = screen.getByRole("button", { name: "anchor" });
        await userEvent.tab();
        expect(button).toHaveFocus();
        expect(await screen.findByRole("tooltip")).toBeInTheDocument();

        await userEvent.keyboard("{Escape}");
        expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
        expect(onContainerEscape).not.toHaveBeenCalled();
        expect(button).toHaveFocus();

        await userEvent.keyboard("{Escape}");
        expect(onContainerEscape).toHaveBeenCalledTimes(1);
    });

    it("lets a handler inside the anchor take Escape before the tooltip", async () => {
        const onAnchorEscape = vi.fn();
        render(
            <UiTooltip
                triggerBy={["focus"]}
                anchor={
                    <button
                        onKeyDown={(event) => {
                            if (event.key === "Escape") {
                                event.stopPropagation();
                                onAnchorEscape();
                            }
                        }}
                    >
                        anchor
                    </button>
                }
                content="content"
            />,
        );

        await userEvent.tab();
        expect(await screen.findByRole("tooltip")).toBeInTheDocument();

        await userEvent.keyboard("{Escape}");
        expect(onAnchorEscape).toHaveBeenCalledTimes(1);
    });

    it("lets Escape reach the container when a controlled tooltip is open", async () => {
        const onContainerEscape = vi.fn();
        render(
            <div
                onKeyDown={(event) => {
                    if (event.key === "Escape") {
                        onContainerEscape();
                    }
                }}
            >
                <UiTooltip isOpen anchor={<button>anchor</button>} content="content" />
            </div>,
        );

        screen.getByRole("button", { name: "anchor" }).focus();
        await userEvent.keyboard("{Escape}");
        expect(onContainerEscape).toHaveBeenCalledTimes(1);
    });

    describe("stacking", () => {
        function Page({
            controller,
            isTooltipOpen,
            isOverlayOpen,
        }: {
            controller: OverlayController;
            isTooltipOpen: boolean;
            isOverlayOpen: boolean;
        }) {
            return (
                <OverlayControllerProvider overlayController={controller}>
                    <UiTooltip isOpen={isTooltipOpen} anchor={<span>anchor</span>} content="tooltip" />
                    {isOverlayOpen ? <Overlay className="s-overlay">overlay</Overlay> : null}
                </OverlayControllerProvider>
            );
        }

        function getOverlayZIndex() {
            return getZIndex(document.querySelector<HTMLElement>(".s-overlay"));
        }

        it("opens above an overlay opened while it was closed", () => {
            const controller = OverlayController.getInstance(7000);

            const { rerender } = render(
                <Page controller={controller} isTooltipOpen={false} isOverlayOpen={false} />,
            );
            rerender(<Page controller={controller} isTooltipOpen={false} isOverlayOpen />);
            rerender(<Page controller={controller} isTooltipOpen isOverlayOpen />);

            expect(getZIndex(screen.getByRole("tooltip"))).toBeGreaterThan(getOverlayZIndex());
        });

        it("takes no stacking slot while closed", () => {
            const controller = OverlayController.getInstance(7000);
            const { rerender, unmount } = render(
                <Page controller={controller} isTooltipOpen={false} isOverlayOpen={false} />,
            );
            rerender(<Page controller={controller} isTooltipOpen={false} isOverlayOpen />);
            const withClosedTooltip = getOverlayZIndex();
            unmount();

            render(
                <OverlayControllerProvider overlayController={OverlayController.getInstance(7000)}>
                    <Overlay className="s-overlay">overlay</Overlay>
                </OverlayControllerProvider>,
            );

            expect(withClosedTooltip).toBe(getOverlayZIndex());
        });
    });

    it("shows every portal node in a portal root as display: contents, a nested one too", async () => {
        const style = document.createElement("style");
        style.textContent = sass.compile(SCSS_FILE).css;
        document.head.appendChild(style);
        try {
            render(
                <div {...portalRootAttributes}>
                    <UiPopover
                        anchor={<button type="button">open popover</button>}
                        content={() => <UiTooltip isOpen anchor={<span>anchor</span>} content="content" />}
                    />
                </div>,
            );
            fireEvent.click(screen.getByText("open popover"));
            await screen.findAllByText("content");

            const portalNodes = Array.from(document.querySelectorAll("[data-floating-ui-portal]"));

            expect(portalNodes).toHaveLength(2);
            portalNodes.forEach((node) => expect(getComputedStyle(node).display).toBe("contents"));
        } finally {
            style.remove();
        }
    });
});
