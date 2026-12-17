// (C) 2026 GoodData Corporation

import { FloatingPortal } from "@floating-ui/react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createPortal } from "react-dom";
import { describe, expect, it, vi } from "vitest";

import { UiDropdown } from "../UiDropdown/UiDropdown.js";
import { UiModalDialog } from "../UiModalDialog/UiModalDialog.js";
import { UiPopover } from "../UiPopover/UiPopover.js";

import { UiFocusTrap } from "./UiFocusTrap.js";
import { defaultFocusCheckFn } from "./utils.js";

describe("UiFocusTrap", () => {
    it("cycles Tab through its own content", () => {
        render(
            <UiFocusTrap>
                <button>first</button>
                <button>last</button>
            </UiFocusTrap>,
        );
        const last = screen.getByText("last");
        last.focus();

        const notPrevented = fireEvent.keyDown(last, { key: "Tab", code: "Tab" });

        expect(notPrevented).toBe(false);
        expect(screen.getByText("first")).toHaveFocus();
    });

    it("stops on a disabled button at its start and wraps around it", () => {
        render(
            <UiFocusTrap>
                <button aria-disabled="true">disabled first</button>
                <button>last</button>
            </UiFocusTrap>,
        );
        const disabledFirst = screen.getByText("disabled first");
        const last = screen.getByText("last");
        last.focus();

        fireEvent.keyDown(last, { key: "Tab", code: "Tab" });
        expect(disabledFirst).toHaveFocus();

        fireEvent.keyDown(disabledFirst, { key: "Tab", code: "Tab", shiftKey: true });
        expect(last).toHaveFocus();
    });

    it("keeps focus that an element hands over to its own child", () => {
        render(
            <UiFocusTrap focusCheckFn={defaultFocusCheckFn}>
                <button>first</button>
                <div tabIndex={0} onFocus={(e) => e.currentTarget.querySelector("span")?.focus()}>
                    <span tabIndex={-1}>chart column</span>
                </div>
                <button>last</button>
            </UiFocusTrap>,
        );
        const first = screen.getByText("first");
        first.focus();

        fireEvent.keyDown(first, { key: "Tab", code: "Tab" });

        expect(screen.getByText("chart column")).toHaveFocus();
    });

    it.each([
        ["in the dialog", "in modal"],
        ["in a menu the dialog portals out of its card", "in modal menu"],
    ])("leaves Tab pressed %s to a modal dialog opened from the trapped content", (_, label) => {
        render(
            <UiFocusTrap>
                <button>trapped</button>
                <UiModalDialog isOpen onClose={() => {}}>
                    <button>in modal</button>
                    <FloatingPortal>
                        <button>in modal menu</button>
                    </FloatingPortal>
                </UiModalDialog>
            </UiFocusTrap>,
        );
        const pressed = screen.getByText(label);
        pressed.focus();

        fireEvent.keyDown(pressed, { key: "Tab", code: "Tab" });

        expect(screen.getByText("trapped")).not.toHaveFocus();
    });

    it("keeps Tab pressed in a portaled popup that is not a modal inside the trap", () => {
        render(
            <UiFocusTrap>
                <button>trapped</button>
                {createPortal(<button>in popup</button>, document.body)}
            </UiFocusTrap>,
        );
        const inPopup = screen.getByText("in popup");
        inPopup.focus();

        const notPrevented = fireEvent.keyDown(inPopup, { key: "Tab", code: "Tab" });

        expect(notPrevented).toBe(false);
        expect(screen.getByText("trapped")).toHaveFocus();
    });

    it("lets Tab move through the content of a popover opened from the trapped content", async () => {
        render(
            <UiFocusTrap>
                <button>trapped</button>
                <UiPopover
                    isOpen
                    anchor={<button>open popover</button>}
                    content={() => (
                        <>
                            <button>item 1</button>
                            <button>item 2</button>
                        </>
                    )}
                />
            </UiFocusTrap>,
        );
        const item1 = await screen.findByText("item 1");
        item1.focus();

        const notPrevented = fireEvent.keyDown(item1, { key: "Tab", code: "Tab" });

        // the trap must neither take over Tab nor pull focus back to its own content
        expect(notPrevented).toBe(true);
        expect(screen.getByText("trapped")).not.toHaveFocus();
    });

    describe("with an uncontrolled popover", () => {
        const renderTrap = async () => {
            render(
                <UiFocusTrap>
                    <button>trapped</button>
                    <UiPopover
                        anchor={<button>open popover</button>}
                        content={() => (
                            <>
                                <button>item 1</button>
                                <button>item 2</button>
                            </>
                        )}
                    />
                    <button>after</button>
                </UiFocusTrap>,
            );
            fireEvent.click(screen.getByText("open popover"));
            await screen.findByText("item 2");
        };

        it("returns Tab from the last item of a popover to the trapped content after its anchor", async () => {
            await renderTrap();
            const item2 = screen.getByText("item 2");
            item2.focus();

            const notPrevented = fireEvent.keyDown(item2, { key: "Tab", code: "Tab" });

            expect(notPrevented).toBe(false);
            expect(screen.getByText("after")).toHaveFocus();
            await waitFor(() => expect(screen.queryByText("item 2")).not.toBeInTheDocument());
        });

        it("returns Shift+Tab from the first item of a popover to the trapped content before its anchor", async () => {
            await renderTrap();
            const item1 = screen.getByText("item 1");
            item1.focus();

            const notPrevented = fireEvent.keyDown(item1, { key: "Tab", code: "Tab", shiftKey: true });

            expect(notPrevented).toBe(false);
            expect(screen.getByText("trapped")).toHaveFocus();
        });

        it.each([
            ["Tab from the last item", "item 2", false, "after"],
            ["Shift+Tab from the first item", "item 1", true, "trapped"],
        ])(
            "moves %s of a popover past its anchor without focusing the anchor",
            async (_, from, shiftKey, to) => {
                await renderTrap();
                const anchorFocus = vi.fn();
                screen.getByText("open popover").addEventListener("focus", anchorFocus);
                const item = screen.getByText(from);
                item.focus();

                fireEvent.keyDown(item, { key: "Tab", code: "Tab", shiftKey });

                expect(screen.getByText(to)).toHaveFocus();
                await waitFor(() => expect(screen.queryByText(from)).not.toBeInTheDocument());
                expect(anchorFocus).not.toHaveBeenCalled();
                expect(screen.getByText(to)).toHaveFocus();
            },
        );

        it("keeps the trap open after Escape in a popover and returns focus to its anchor", async () => {
            await renderTrap();
            const item1 = screen.getByText("item 1");
            item1.focus();

            fireEvent.keyDown(item1, { key: "Escape", code: "Escape" });

            await waitFor(() => expect(screen.queryByText("item 1")).not.toBeInTheDocument());
            expect(screen.getByText("open popover")).toHaveFocus();

            const after = screen.getByText("after");
            after.focus();
            fireEvent.keyDown(after, { key: "Tab", code: "Tab" });
            expect(screen.getByText("trapped")).toHaveFocus();
        });
    });

    it("returns Tab out of a popover in a modal dialog to the popover anchor", async () => {
        render(
            <UiFocusTrap>
                <button>trapped</button>
                <UiModalDialog isOpen onClose={() => {}}>
                    <UiPopover
                        anchor={<button>open popover</button>}
                        content={() => <button>item 1</button>}
                    />
                </UiModalDialog>
            </UiFocusTrap>,
        );
        fireEvent.click(screen.getByText("open popover"));
        const item1 = await screen.findByText("item 1");
        item1.focus();

        fireEvent.keyDown(item1, { key: "Tab", code: "Tab" });

        expect(screen.getByText("open popover")).toHaveFocus();
    });

    it.each([
        ["Tab from the last item", "item 2", false, "item 1"],
        ["Shift+Tab from the first item", "item 1", true, "item 2"],
    ])("keeps %s inside a trapped popover in a modal dialog", async (_, from, shiftKey, to) => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <UiPopover
                    enableFocusTrap
                    anchor={<button>open popover</button>}
                    content={() => (
                        <>
                            <button>item 1</button>
                            <button>item 2</button>
                        </>
                    )}
                />
            </UiModalDialog>,
        );
        fireEvent.click(screen.getByText("open popover"));
        const item = await screen.findByText(from);
        item.focus();

        const notPrevented = fireEvent.keyDown(item, { key: "Tab", code: "Tab", shiftKey });

        expect(notPrevented).toBe(false);
        expect(screen.getByText(to)).toHaveFocus();
    });

    it("moves Tab out of a popover in a trap inside a modal dialog past the anchor", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <UiFocusTrap>
                    <UiPopover
                        anchor={<button>open popover</button>}
                        content={() => <button>item 1</button>}
                    />
                    <button>after</button>
                </UiFocusTrap>
            </UiModalDialog>,
        );
        fireEvent.click(screen.getByText("open popover"));
        const item1 = await screen.findByText("item 1");
        item1.focus();
        const anchorFocus = vi.fn();
        screen.getByText("open popover").addEventListener("focus", anchorFocus);

        fireEvent.keyDown(item1, { key: "Tab", code: "Tab" });

        expect(screen.getByText("after")).toHaveFocus();
        expect(anchorFocus).not.toHaveBeenCalled();
    });

    it("moves Tab out of an untrapped dropdown past its button without focusing the button", async () => {
        render(
            <UiFocusTrap>
                <UiDropdown
                    openOnInit
                    enableFocusTrap={false}
                    returnFocusTo="dropdown-button"
                    renderButton={({ ref, toggleDropdown }) => (
                        <button id="dropdown-button" ref={ref as never} onClick={toggleDropdown}>
                            open dropdown
                        </button>
                    )}
                    renderBody={() => <button>option</button>}
                />
                <button>after</button>
            </UiFocusTrap>,
        );
        const buttonFocus = vi.fn();
        screen.getByText("open dropdown").addEventListener("focus", buttonFocus);
        const option = await screen.findByText("option");
        option.focus();

        fireEvent.keyDown(option, { key: "Tab", code: "Tab" });

        expect(screen.getByText("after")).toHaveFocus();
        expect(buttonFocus).not.toHaveBeenCalled();
    });

    it("keeps the capture key handler of a custom root", () => {
        const onKeyDownCapture = vi.fn();
        render(
            <UiFocusTrap root={<div onKeyDownCapture={onKeyDownCapture} />}>
                <button>first</button>
            </UiFocusTrap>,
        );

        fireEvent.keyDown(screen.getByText("first"), { key: "Escape", code: "Escape" });

        expect(onKeyDownCapture).toHaveBeenCalledTimes(1);
    });

    describe("with a popover whose Tab could leave the trap", () => {
        it("pulls focus back when the browser moves Tab out of a radio group at the popover end", async () => {
            render(
                <>
                    <UiFocusTrap>
                        <button>trapped</button>
                        <UiPopover
                            isOpen
                            anchor={<button>open popover</button>}
                            content={() => (
                                <>
                                    <input type="radio" name="g" aria-label="r1" defaultChecked />
                                    <input type="radio" name="g" aria-label="r2" />
                                    <input type="radio" name="g" aria-label="r3" />
                                </>
                            )}
                        />
                    </UiFocusTrap>
                    <button>outside</button>
                </>,
            );
            const r1 = await screen.findByLabelText("r1");
            r1.focus();

            const notPrevented = fireEvent.keyDown(r1, { key: "Tab", code: "Tab" });
            // happy-dom does not run the browser's default Tab move: the browser skips r2 and r3
            expect(notPrevented).toBe(true);
            screen.getByText("outside").focus();

            expect(screen.getByText("trapped")).toHaveFocus();
        });

        it("pulls focus back when the browser moves Tab out of the document at the popover end", async () => {
            render(
                <UiFocusTrap>
                    <button>trapped</button>
                    <UiPopover
                        isOpen
                        anchor={<button>open popover</button>}
                        content={() => (
                            <>
                                <input type="radio" name="g2" aria-label="q1" defaultChecked />
                                <input type="radio" name="g2" aria-label="q2" />
                            </>
                        )}
                    />
                </UiFocusTrap>,
            );
            const q1 = await screen.findByLabelText("q1");
            q1.focus();

            fireEvent.keyDown(q1, { key: "Tab", code: "Tab" });
            // the browser moves focus to its own UI: no focusin fires, nothing in the page has focus
            (document.activeElement as HTMLElement).blur();

            await waitFor(() => expect(screen.getByText("trapped")).toHaveFocus());
        });

        it("keeps focus in the trap on Tab from a tabindex=-1 item after the last tabbable", async () => {
            render(
                <UiFocusTrap>
                    <button>trapped</button>
                    <UiPopover
                        isOpen
                        anchor={<button>open popover</button>}
                        content={() => (
                            <>
                                <button>item 1</button>
                                <button tabIndex={-1}>item 2</button>
                            </>
                        )}
                    />
                </UiFocusTrap>,
            );
            const item2 = await screen.findByText("item 2");
            item2.focus();

            const notPrevented = fireEvent.keyDown(item2, { key: "Tab", code: "Tab" });

            expect(notPrevented).toBe(false);
            expect(screen.getByText("trapped")).toHaveFocus();
        });

        it("keeps focus in the trap on an edge Tab of a controlled popover that stays open", async () => {
            render(
                <UiFocusTrap>
                    <button>trapped</button>
                    <UiPopover
                        isOpen
                        anchor={<button>open popover</button>}
                        content={() => (
                            <>
                                <button>item 1</button>
                                <button>item 2</button>
                            </>
                        )}
                    />
                </UiFocusTrap>,
            );
            const item2 = await screen.findByText("item 2");
            item2.focus();

            const notPrevented = fireEvent.keyDown(item2, { key: "Tab", code: "Tab" });

            expect(notPrevented).toBe(false);
            expect(screen.getByText("trapped")).toHaveFocus();
        });

        it("keeps focus in the trap on Tab from content portaled out of the popover", async () => {
            render(
                <UiFocusTrap>
                    <button>trapped</button>
                    <UiPopover
                        isOpen
                        anchor={<button>open popover</button>}
                        content={() => (
                            <>
                                <button>item 1</button>
                                {createPortal(<button>nested</button>, document.body)}
                            </>
                        )}
                    />
                </UiFocusTrap>,
            );
            const nested = await screen.findByText("nested");
            nested.focus();

            const notPrevented = fireEvent.keyDown(nested, { key: "Tab", code: "Tab" });

            expect(notPrevented).toBe(false);
            expect(screen.getByText("trapped")).toHaveFocus();
        });
    });
});
