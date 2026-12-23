// (C) 2026 GoodData Corporation

import { type ReactNode, useLayoutEffect, useState } from "react";

import { FloatingPortal } from "@floating-ui/react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "@gooddata/sdk-ui";

import { useContainingOverlayZIndex } from "../../Overlay/OverlayContext.js";
import { UiButton } from "../UiButton/UiButton.js";

import { UiDialogBody } from "./UiDialogBody.js";
import { UiDialogHeader } from "./UiDialogHeader.js";
import { type IUiModalDialogProps, UiModalDialog } from "./UiModalDialog.js";

function RemountedInLayoutEffect() {
    const [ready, setReady] = useState(false);
    useLayoutEffect(() => setReady(true), []);
    return <UiButton key={String(ready)} label="remounted" />;
}

describe("UiModalDialog", () => {
    it("does not render when isOpen is false", () => {
        render(
            <UiModalDialog isOpen={false} onClose={() => {}}>
                <div>content</div>
            </UiModalDialog>,
        );
        expect(screen.queryByText("content")).not.toBeInTheDocument();
    });

    it("renders its content when open", () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <div>content</div>
            </UiModalDialog>,
        );
        expect(screen.getByText("content")).toBeInTheDocument();
    });

    it("provides its z-index to its content as the containing overlay z-index", () => {
        function Probe() {
            return <span data-testid="probe">{String(useContainingOverlayZIndex())}</span>;
        }
        render(
            <UiModalDialog isOpen onClose={vi.fn()}>
                <Probe />
            </UiModalDialog>,
        );

        const zIndex = Number(screen.getByTestId("probe").textContent);
        expect(zIndex).toBeGreaterThan(0);
        expect(screen.getByTestId("probe").closest("[style*='z-index']")).toHaveStyle({ zIndex });
    });

    it("sets the width inline with the content sizing", () => {
        render(
            <UiModalDialog isOpen width={480} onClose={() => {}}>
                <div>content</div>
            </UiModalDialog>,
        );

        const card = screen.getByRole("dialog");
        expect(card.style.width).toBe("480px");
        expect(card).not.toHaveClass("gd-ui-kit-modal-dialog__card--isResponsive");
    });

    it("gives the width to the stylesheet with the responsive sizing", () => {
        render(
            <UiModalDialog isOpen width={480} sizing="responsive" onClose={() => {}}>
                <div>content</div>
            </UiModalDialog>,
        );

        const card = screen.getByRole("dialog");
        expect(card.style.width).toBe("");
        expect(card.style.getPropertyValue("--modal-dialog-width")).toBe("480px");
        expect(card).toHaveClass("gd-ui-kit-modal-dialog__card--isResponsive");
    });

    it("ignores the responsive sizing when fullscreen", () => {
        render(
            <UiModalDialog isOpen isFullscreen sizing="responsive" onClose={() => {}}>
                <div>content</div>
            </UiModalDialog>,
        );

        const card = screen.getByRole("dialog");
        expect(card.style.getPropertyValue("--modal-dialog-width")).toBe("");
        expect(card).not.toHaveClass("gd-ui-kit-modal-dialog__card--isResponsive");
    });

    it("portals the content out of the caller's DOM subtree", () => {
        const { container } = render(
            <UiModalDialog isOpen onClose={() => {}}>
                <div>content</div>
            </UiModalDialog>,
        );
        expect(container.textContent).toBe("");
    });

    it("calls onClose when Escape is pressed inside the dialog", () => {
        const onClose = vi.fn();
        render(
            <UiModalDialog isOpen onClose={onClose}>
                <button>content</button>
            </UiModalDialog>,
        );
        fireEvent.keyDown(screen.getByText("content"), { key: "Escape" });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("does not call onClose when Escape comes from a nested floating-ui portal", () => {
        const onClose = vi.fn();
        render(
            <UiModalDialog isOpen onClose={onClose}>
                <div>content</div>
                <FloatingPortal>
                    <button>popup-option</button>
                </FloatingPortal>
            </UiModalDialog>,
        );
        // React-bubbles through the modal's card onKeyDown, but DOM target sits
        // in a sibling [data-floating-ui-portal]; the card's contains check
        // must keep onClose silent so the inner popover handles its own dismiss.
        fireEvent.keyDown(screen.getByText("popup-option"), { key: "Escape" });
        expect(onClose).not.toHaveBeenCalled();
    });

    it("keeps the dialog open when the backdrop is pressed", () => {
        const onClose = vi.fn();
        render(
            <UiModalDialog isOpen onClose={onClose} dataTestId="modal">
                <div>content</div>
            </UiModalDialog>,
        );
        fireEvent.mouseDown(screen.getByTestId("modal"));
        expect(onClose).not.toHaveBeenCalled();
    });

    it("prevents the focus change of a backdrop press but not of a press inside the card", () => {
        render(
            <UiModalDialog isOpen onClose={() => {}} dataTestId="modal">
                <input aria-label="name" />
            </UiModalDialog>,
        );
        expect(fireEvent.mouseDown(screen.getByTestId("modal"))).toBe(false);
        expect(fireEvent.mouseDown(screen.getByLabelText("name"))).toBe(true);
    });

    it("calls onClose when the backdrop is pressed and closeOnOutsideClick is set", () => {
        const onClose = vi.fn();
        render(
            <UiModalDialog isOpen onClose={onClose} closeOnOutsideClick dataTestId="modal">
                <div>content</div>
            </UiModalDialog>,
        );
        fireEvent.mouseDown(screen.getByTestId("modal"));
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("focuses the autofocus target when present", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <button>first</button>
                <button autoFocus>second</button>
            </UiModalDialog>,
        );
        await waitFor(() => expect(screen.getByText("second")).toHaveFocus());
    });

    it("starts focus on a first button that remounts in a layout effect", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <RemountedInLayoutEffect />
                <UiButton label="second" />
            </UiModalDialog>,
        );
        await waitFor(() => expect(screen.getByRole("button", { name: "remounted" })).toHaveFocus());
    });

    it("starts focus on the first enabled element when the first one is disabled", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <UiButton label="disabled" isDisabled />
                <UiButton label="enabled" />
            </UiModalDialog>,
        );
        await waitFor(() => expect(screen.getByRole("button", { name: "enabled" })).toHaveFocus());
    });

    it("starts focus on the first enabled element over a disabled one that comes first in tab order", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <UiButton label="enabled" />
                <UiButton label="disabled" isDisabled tabIndex={1} />
            </UiModalDialog>,
        );
        await waitFor(() => expect(screen.getByRole("button", { name: "enabled" })).toHaveFocus());
    });

    it("starts focus on the card when every button is disabled", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <UiButton label="disabled" isDisabled />
            </UiModalDialog>,
        );
        await waitFor(() => expect(screen.getByRole("dialog")).toHaveFocus());
    });

    it("does not start focus on a disabled autofocus target", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <UiButton label="first" />
                <UiButton label="disabled" isDisabled autoFocus />
            </UiModalDialog>,
        );
        await waitFor(() => expect(screen.getByRole("button", { name: "first" })).toHaveFocus());
    });

    it("focuses the first focusable element without an autofocus target", async () => {
        render(
            <UiModalDialog isOpen onClose={() => {}}>
                <button>first</button>
                <button>second</button>
            </UiModalDialog>,
        );
        await waitFor(() => expect(screen.getByText("first")).toHaveFocus());
    });

    it("returns the focus to the element that opened it when it closes", async () => {
        function Opener() {
            const [isOpen, setIsOpen] = useState(false);
            return (
                <>
                    <button onClick={() => setIsOpen(true)}>open</button>
                    <UiModalDialog isOpen={isOpen} onClose={() => setIsOpen(false)}>
                        <button>first</button>
                        <button autoFocus onClick={() => setIsOpen(false)}>
                            keep
                        </button>
                    </UiModalDialog>
                </>
            );
        }
        render(<Opener />);
        const opener = screen.getByText("open");
        opener.focus();
        fireEvent.click(opener);
        await waitFor(() => expect(screen.getByText("keep")).toHaveFocus());

        fireEvent.click(screen.getByText("keep"));

        expect(screen.queryByText("keep")).not.toBeInTheDocument();
        await waitFor(() => expect(opener).toHaveFocus());
    });

    it("returns the focus to the opener of the previous dialog when a chained dialog closes", async () => {
        function Chain() {
            const [state, setState] = useState<"none" | "main" | "add">("none");
            return (
                <>
                    <button onClick={() => setState("main")}>open</button>
                    <UiModalDialog isOpen={state === "main"} onClose={() => setState("none")}>
                        <button onClick={() => setState("add")}>add</button>
                    </UiModalDialog>
                    <UiModalDialog isOpen={state === "add"} onClose={() => setState("none")}>
                        <button>grantee</button>
                    </UiModalDialog>
                </>
            );
        }
        render(<Chain />);
        const opener = screen.getByText("open");
        opener.focus();
        fireEvent.click(opener);
        await waitFor(() => expect(screen.getByText("add")).toHaveFocus());
        screen.getByText("add").focus();
        fireEvent.click(screen.getByText("add"));
        await waitFor(() => expect(screen.getByText("grantee")).toHaveFocus());

        fireEvent.keyDown(screen.getByText("grantee"), { key: "Escape" });

        await waitFor(() => expect(screen.queryByText("grantee")).not.toBeInTheDocument());
        await waitFor(() => expect(opener).toHaveFocus());
    });

    it("keeps the actual opener of the previous dialog when several controls share its aria-controls", async () => {
        function Chain() {
            const [state, setState] = useState<"none" | "main" | "add">("none");
            return (
                <>
                    <button aria-controls="main">other</button>
                    <button aria-controls="main" onClick={() => setState("main")}>
                        open
                    </button>
                    <UiModalDialog id="main" isOpen={state === "main"} onClose={() => setState("none")}>
                        <button onClick={() => setState("add")}>add</button>
                    </UiModalDialog>
                    <UiModalDialog isOpen={state === "add"} onClose={() => setState("none")}>
                        <button>grantee</button>
                    </UiModalDialog>
                </>
            );
        }
        render(<Chain />);
        const opener = screen.getByText("open");
        opener.focus();
        fireEvent.click(opener);
        await waitFor(() => expect(screen.getByText("add")).toHaveFocus());
        screen.getByText("add").focus();
        fireEvent.click(screen.getByText("add"));
        await waitFor(() => expect(screen.getByText("grantee")).toHaveFocus());

        fireEvent.keyDown(screen.getByText("grantee"), { key: "Escape" });

        await waitFor(() => expect(screen.queryByText("grantee")).not.toBeInTheDocument());
        await waitFor(() => expect(opener).toHaveFocus());
    });

    it("returns the focus to the menu trigger when the menu item that opened it is removed", async () => {
        function MenuOpener() {
            const [menuOpen, setMenuOpen] = useState(false);
            const [dialogOpen, setDialogOpen] = useState(false);
            return (
                <>
                    <button
                        aria-controls={menuOpen ? "menu-popup" : undefined}
                        onClick={() => setMenuOpen(true)}
                    >
                        trigger
                    </button>
                    {menuOpen ? (
                        <div id="menu-popup">
                            <button
                                onClick={() => {
                                    setMenuOpen(false);
                                    setDialogOpen(true);
                                }}
                            >
                                item
                            </button>
                        </div>
                    ) : null}
                    <UiModalDialog isOpen={dialogOpen} onClose={() => setDialogOpen(false)}>
                        <button>inside</button>
                    </UiModalDialog>
                </>
            );
        }
        render(<MenuOpener />);
        const trigger = screen.getByText("trigger");
        trigger.focus();
        fireEvent.click(trigger);
        screen.getByText("item").focus();
        fireEvent.click(screen.getByText("item"));
        await waitFor(() => expect(screen.getByText("inside")).toHaveFocus());

        fireEvent.keyDown(screen.getByText("inside"), { key: "Escape" });

        await waitFor(() => expect(screen.queryByText("inside")).not.toBeInTheDocument());
        await waitFor(() => expect(trigger).toHaveFocus());
    });

    it("opens when the controls of two panels reference each other", async () => {
        function Cyclic() {
            const [dialogOpen, setDialogOpen] = useState(false);
            return (
                <>
                    <div id="step-a">
                        <button aria-controls="step-b">next</button>
                        <button onClick={() => setDialogOpen(true)}>delete</button>
                    </div>
                    <div id="step-b">
                        <button aria-controls="step-a">back</button>
                    </div>
                    <UiModalDialog isOpen={dialogOpen} onClose={() => setDialogOpen(false)}>
                        <button>inside</button>
                    </UiModalDialog>
                </>
            );
        }
        render(<Cyclic />);
        const del = screen.getByText("delete");
        del.focus();
        fireEvent.click(del);
        await waitFor(() => expect(screen.getByText("inside")).toHaveFocus());

        fireEvent.keyDown(screen.getByText("inside"), { key: "Escape" });

        await waitFor(() => expect(screen.queryByText("inside")).not.toBeInTheDocument());
        await waitFor(() => expect(del).toHaveFocus());
    });
});

function renderDialog(children: ReactNode, accessibilityConfig?: IUiModalDialogProps["accessibilityConfig"]) {
    render(
        <IntlProvider locale={DEFAULT_LANGUAGE} messages={DEFAULT_MESSAGES[DEFAULT_LANGUAGE]}>
            <UiModalDialog isOpen onClose={() => {}} accessibilityConfig={accessibilityConfig}>
                {children}
            </UiModalDialog>
        </IntlProvider>,
    );
    return screen.getByRole("dialog");
}

describe("UiModalDialog accessible name", () => {
    it("is named by the UiDialogHeader title", () => {
        expect(renderDialog(<UiDialogHeader title="Settings" />)).toHaveAccessibleName("Settings");
    });

    it("has no aria-labelledby without a UiDialogHeader", () => {
        expect(renderDialog(<h2>Own heading</h2>)).not.toHaveAttribute("aria-labelledby");
    });

    it("drops the aria-labelledby when the UiDialogHeader unmounts", () => {
        function SwitchableHeader() {
            const [hasHeader, setHasHeader] = useState(true);
            return hasHeader ? (
                <>
                    <UiDialogHeader title="Settings" />
                    <button onClick={() => setHasHeader(false)}>hide</button>
                </>
            ) : null;
        }
        const dialog = renderDialog(<SwitchableHeader />);
        fireEvent.click(screen.getByRole("button", { name: "hide" }));
        expect(dialog).not.toHaveAttribute("aria-labelledby");
    });

    it("keeps the consumer ariaLabel without a UiDialogHeader", () => {
        expect(renderDialog(<div>content</div>, { ariaLabel: "Custom" })).toHaveAccessibleName("Custom");
    });

    it("keeps the consumer ariaLabelledBy without a UiDialogHeader", () => {
        const dialog = renderDialog(<h2 id="external-title">External</h2>, {
            ariaLabelledBy: "external-title",
        });
        expect(dialog).toHaveAccessibleName("External");
    });
});

describe("UiModalDialog accessible description", () => {
    it("is described by the UiDialogBody", () => {
        expect(renderDialog(<UiDialogBody>Delete it?</UiDialogBody>)).toHaveAccessibleDescription(
            "Delete it?",
        );
    });

    it("has no aria-describedby when the body is not a description", () => {
        const dialog = renderDialog(<UiDialogBody isDescription={false}>A form</UiDialogBody>);
        expect(dialog).not.toHaveAttribute("aria-describedby");
    });

    it("renders a non-describing body with the same element and classes, without the id", () => {
        renderDialog(
            <>
                <UiDialogBody>Describing</UiDialogBody>
                <UiDialogBody isDescription={false}>Plain</UiDialogBody>
            </>,
        );
        const describing = screen.getByText("Describing");
        const plain = screen.getByText("Plain");
        expect(plain.tagName).toBe(describing.tagName);
        expect(plain.className).toBe(describing.className);
        expect(describing).toHaveAttribute("id");
        expect(plain).not.toHaveAttribute("id");
    });

    it("is described by the consumer ariaDescribedBy instead of a describing body", () => {
        const dialog = renderDialog(
            <>
                <p id="intro">Short intro</p>
                <UiDialogBody>Whole body</UiDialogBody>
            </>,
            { ariaDescribedBy: "intro" },
        );
        expect(dialog).toHaveAccessibleDescription("Short intro");
    });
});
