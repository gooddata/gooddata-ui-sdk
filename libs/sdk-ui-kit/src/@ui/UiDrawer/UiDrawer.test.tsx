// (C) 2026 GoodData Corporation

import { useState } from "react";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { portalRootAttributes } from "../@utils/portalRoot.js";
import { UiModalOwnerProvider, modalOwnerAttributes } from "../UiFocusManager/UiModalOwner.js";
import { UiModalDialog } from "../UiModalDialog/UiModalDialog.js";
import { type IUiPopoverProps, UiPopover } from "../UiPopover/UiPopover.js";

import { UiDrawer } from "./UiDrawer.js";

function Drawer({ showCloseButton, refocusKey }: { showCloseButton: boolean; refocusKey: number }) {
    return (
        <UiDrawer
            open
            transition={{ duration: 0 }}
            showCloseButton={showCloseButton}
            refocusKey={refocusKey}
            header={<button type="button">Header action</button>}
        >
            <p>Text only</p>
        </UiDrawer>
    );
}

describe("UiDrawer", () => {
    it("refocuses the drawer content, header included, after the close button is hidden", async () => {
        const { rerender } = render(<Drawer showCloseButton refocusKey={0} />);
        await waitFor(() => expect(screen.getByRole("button", { name: "Close" })).toHaveFocus());

        rerender(<Drawer showCloseButton={false} refocusKey={1} />);

        await waitFor(() => expect(screen.getByRole("button", { name: "Header action" })).toHaveFocus());
    });

    it("takes focus when opened from a modal that owns it", async () => {
        function ModalWithDrawer({ drawer }: { drawer: boolean }) {
            const [modal, setModal] = useState<HTMLDivElement | null>(null);
            return (
                <div
                    ref={setModal}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Dialog"
                    {...modalOwnerAttributes}
                >
                    <UiModalOwnerProvider modal={modal}>
                        <button type="button">Open drawer</button>
                        <UiDrawer open={drawer} transition={{ duration: 0 }}>
                            <p>Text only</p>
                        </UiDrawer>
                    </UiModalOwnerProvider>
                </div>
            );
        }
        const { rerender } = render(<ModalWithDrawer drawer={false} />);
        screen.getByRole("button", { name: "Open drawer" }).focus();

        rerender(<ModalWithDrawer drawer />);

        await waitFor(() => expect(screen.getByRole("button", { name: "Close" })).toHaveFocus());
    });

    describe("with a popover", () => {
        const onEscapeKey = vi.fn();
        const onClickOutside = vi.fn();

        function DrawerWithPopover({
            popoverProps,
            after = true,
            inPortalRoot = false,
        }: {
            popoverProps?: Partial<IUiPopoverProps>;
            after?: boolean;
            inPortalRoot?: boolean;
        }) {
            const popover = (
                <UiPopover
                    anchor={<button type="button">open popover</button>}
                    content={() => (
                        <>
                            <button type="button">item 1</button>
                            <button type="button">item 2</button>
                        </>
                    )}
                    {...popoverProps}
                />
            );
            return (
                <UiDrawer
                    open
                    transition={{ duration: 0 }}
                    accessibilityConfig={{ ariaLabel: "Drawer" }}
                    onEscapeKey={onEscapeKey}
                    onClickOutside={onClickOutside}
                >
                    <button type="button">before</button>
                    {inPortalRoot ? (
                        <div data-testid="portal-root" {...portalRootAttributes}>
                            {popover}
                        </div>
                    ) : (
                        popover
                    )}
                    {after ? <button type="button">after</button> : null}
                </UiDrawer>
            );
        }

        const openPopover = async () => {
            await waitFor(() => expect(screen.getByRole("button", { name: "Close" })).toHaveFocus());
            fireEvent.click(screen.getByText("open popover"));
            return screen.findByText("item 1");
        };

        it("renders a popover without a portal root of its anchor in the body", async () => {
            render(<DrawerWithPopover />);

            const item = await openPopover();

            expect(screen.getByRole("dialog", { name: "Drawer" })).not.toContainElement(item);
            expect(item.closest("[data-floating-ui-portal]")?.parentElement).toBe(document.body);
        });

        it("renders the popover in the closest portal root of its anchor", async () => {
            render(<DrawerWithPopover inPortalRoot />);

            const item = await openPopover();

            expect(screen.getByTestId("portal-root")).toContainElement(item);
        });

        it.each([
            ["Tab from the last item", "item 2", false, "after"],
            ["Shift+Tab from the first item", "item 1", true, "before"],
        ])(
            "moves %s of a popover in the portal root of its anchor past the anchor",
            async (_, from, shiftKey, to) => {
                render(<DrawerWithPopover inPortalRoot />);
                await openPopover();
                const anchorFocus = vi.fn();
                screen.getByText("open popover").addEventListener("focus", anchorFocus);
                const item = screen.getByText(from);
                item.focus();

                fireEvent.keyDown(item, { key: "Tab", code: "Tab", shiftKey });

                expect(screen.getByText(to)).toHaveFocus();
                await waitFor(() => expect(screen.queryByText(from)).not.toBeInTheDocument());
                expect(anchorFocus).not.toHaveBeenCalled();
            },
        );

        it("renders a popover of a modal dialog opened from the drawer outside the drawer", async () => {
            render(
                <UiDrawer open transition={{ duration: 0 }} accessibilityConfig={{ ariaLabel: "Drawer" }}>
                    <UiModalDialog isOpen onClose={() => {}}>
                        <UiPopover
                            anchor={<button type="button">open popover</button>}
                            content={() => <button type="button">item 1</button>}
                        />
                    </UiModalDialog>
                </UiDrawer>,
            );
            fireEvent.click(screen.getByText("open popover"));

            const item = await screen.findByText("item 1");

            const drawer = screen.getByRole("dialog", { name: "Drawer", hidden: true });
            expect(drawer).not.toContainElement(item);
        });

        it("moves Tab out of the popover past its anchor and not into the popover", async () => {
            render(<DrawerWithPopover after={false} />);
            await openPopover();
            const anchorFocus = vi.fn();
            screen.getByText("open popover").addEventListener("focus", anchorFocus);
            const item2 = screen.getByText("item 2");
            item2.focus();

            fireEvent.keyDown(item2, { key: "Tab", code: "Tab" });

            expect(screen.getByRole("button", { name: "Close" })).toHaveFocus();
            await waitFor(() => expect(screen.queryByText("item 1")).not.toBeInTheDocument());
            expect(anchorFocus).not.toHaveBeenCalled();
        });

        it("moves Shift+Tab out of the popover to the element before its anchor", async () => {
            render(<DrawerWithPopover />);
            await openPopover();
            const item1 = screen.getByText("item 1");
            item1.focus();

            fireEvent.keyDown(item1, { key: "Tab", code: "Tab", shiftKey: true });

            expect(screen.getByText("before")).toHaveFocus();
        });

        it("leaves Tab between popover items to the browser", async () => {
            render(<DrawerWithPopover />);
            const item1 = await openPopover();
            item1.focus();

            const notPrevented = fireEvent.keyDown(item1, { key: "Tab", code: "Tab" });

            expect(notPrevented).toBe(true);
        });

        it.each([
            ["item 1", "item 2"],
            ["item 2", "item 1"],
        ])("moves Tab from %s to %s in a popover with a focus trap", async (from, to) => {
            render(<DrawerWithPopover popoverProps={{ enableFocusTrap: true }} />);
            await openPopover();
            const item = screen.getByText(from);
            item.focus();

            const notPrevented = fireEvent.keyDown(item, { key: "Tab", code: "Tab" });

            expect(notPrevented).toBe(false);
            expect(screen.getByText(to)).toHaveFocus();
        });

        it("closes only the popover on Escape and returns focus to its anchor", async () => {
            onEscapeKey.mockClear();
            render(<DrawerWithPopover />);
            const item1 = await openPopover();
            item1.focus();

            fireEvent.keyDown(item1, { key: "Escape", code: "Escape" });

            await waitFor(() => expect(screen.queryByText("item 1")).not.toBeInTheDocument());
            expect(screen.getByText("open popover")).toHaveFocus();
            expect(onEscapeKey).not.toHaveBeenCalled();
        });

        it("does not treat a click in the popover as a click outside the drawer", async () => {
            onClickOutside.mockClear();
            render(<DrawerWithPopover />);
            const item1 = await openPopover();

            fireEvent.mouseDown(item1);
            fireEvent.click(item1);

            expect(onClickOutside).not.toHaveBeenCalled();
            expect(screen.getByText("item 1")).toBeInTheDocument();
        });
    });
});
