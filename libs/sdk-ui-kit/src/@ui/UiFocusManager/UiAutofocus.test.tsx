// (C) 2026 GoodData Corporation

import { useState } from "react";

import { act, render, screen, waitFor } from "@testing-library/react";
import { createPortal } from "react-dom";
import { describe, expect, it } from "vitest";

import { type IUiAutofocusOptions, UiAutofocus } from "./UiAutofocus.js";
import { UiModalOwnerProvider, modalOwnerAttributes } from "./UiModalOwner.js";

interface IHarnessProps {
    active: boolean;
    area?: boolean;
    modal?: boolean;
    modalFirst?: boolean;
}

function Harness({ active, area = true, modal = false, modalFirst = false }: IHarnessProps) {
    return (
        <>
            {modal && modalFirst ? (
                <div role="dialog" aria-modal="true" aria-label="Dialog">
                    <button type="button">in dialog</button>
                </div>
            ) : null}
            <button type="button">outside</button>
            {area ? (
                <UiAutofocus active={active}>
                    <button type="button">inside</button>
                </UiAutofocus>
            ) : null}
            {modal && !modalFirst ? (
                <div role="dialog" aria-modal="true" aria-label="Dialog">
                    <button type="button">in dialog</button>
                </div>
            ) : null}
        </>
    );
}

const settle = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
    });

describe("UiAutofocus", () => {
    it("focuses the first focusable element once it is active", async () => {
        render(<Harness active />);

        await waitFor(() => expect(screen.getByText("inside")).toHaveFocus());
    });

    it("skips a disabled button when it picks the first focusable element", async () => {
        render(
            <UiAutofocus active>
                <button type="button" aria-disabled="true">
                    disabled
                </button>
                <button type="button">enabled</button>
            </UiAutofocus>,
        );

        await waitFor(() => expect(screen.getByText("enabled")).toHaveFocus());
    });

    it("does not focus a disabled root when no initialFocus is given", async () => {
        render(
            <UiAutofocus active root={<button type="button" aria-disabled="true" />}>
                disabled root
            </UiAutofocus>,
        );

        await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));

        expect(screen.getByRole("button", { name: "disabled root" })).not.toHaveFocus();
    });

    it("focuses an enabled root", async () => {
        render(
            <UiAutofocus active root={<button type="button" />}>
                enabled root
            </UiAutofocus>,
        );

        await waitFor(() => expect(screen.getByRole("button", { name: "enabled root" })).toHaveFocus());
    });

    it("focuses a disabled initialFocus target", async () => {
        render(
            <UiAutofocus active initialFocus="disabled-target">
                <button type="button">enabled</button>
                <button type="button" id="disabled-target" aria-disabled="true">
                    disabled
                </button>
            </UiAutofocus>,
        );

        await waitFor(() => expect(screen.getByRole("button", { name: "disabled" })).toHaveFocus());
    });

    it("focuses a lone button once it stops being disabled", async () => {
        render(
            <UiAutofocus active>
                <button type="button" aria-disabled="true">
                    lone
                </button>
            </UiAutofocus>,
        );
        const button = screen.getByRole("button", { name: "lone" });
        await act(() => new Promise((resolve) => requestAnimationFrame(resolve)));
        expect(button).not.toHaveFocus();

        button.removeAttribute("aria-disabled");

        await waitFor(() => expect(button).toHaveFocus());
    });

    it("takes focus from an element outside it", async () => {
        const { rerender } = render(<Harness active={false} />);
        screen.getByText("outside").focus();

        rerender(<Harness active />);

        await waitFor(() => expect(screen.getByText("inside")).toHaveFocus());
    });

    it("does not take focus back from a modal dialog that opened before it became active", async () => {
        const { rerender } = render(<Harness active={false} />);
        rerender(<Harness active={false} modal />);
        screen.getByText("in dialog").focus();

        rerender(<Harness active modal />);
        await settle();

        expect(screen.getByText("in dialog")).toHaveFocus();
    });

    it("does not take focus from a modal dialog that mounted together with it", async () => {
        const { rerender } = render(<Harness active={false} modal />);
        screen.getByText("in dialog").focus();

        rerender(<Harness active modal />);
        await settle();

        expect(screen.getByText("in dialog")).toHaveFocus();
    });

    it("takes focus from a trigger inside a modal when it is opened from that modal, such as a dropdown", async () => {
        const { rerender } = render(<Harness active={false} area={false} modal modalFirst />);
        screen.getByText("in dialog").focus();

        rerender(<Harness active modal modalFirst />);

        await waitFor(() => expect(screen.getByText("inside")).toHaveFocus());
    });

    it("does not take focus from a modal dialog that it precedes and that was open before it mounted, such as a background panel", async () => {
        const { rerender } = render(<Harness active={false} area={false} modal />);
        screen.getByText("in dialog").focus();

        rerender(<Harness active modal />);
        await settle();

        expect(screen.getByText("in dialog")).toHaveFocus();
    });

    it.each([["text"], ["search"]])(
        "does not take focus from a %s field that focused itself, such as a dropdown search field",
        async (type) => {
            function FieldHarness({ menu }: { menu: boolean }) {
                return (
                    <>
                        {menu ? (
                            <UiAutofocus>
                                <button type="button">More options</button>
                            </UiAutofocus>
                        ) : null}
                        <input type={type} aria-label="Search" />
                    </>
                );
            }
            const { rerender } = render(<FieldHarness menu={false} />);
            const field = screen.getByLabelText("Search");
            field.focus();

            rerender(<FieldHarness menu />);
            await settle();

            expect(screen.getByLabelText("Search")).toBe(field);
            expect(field).toHaveFocus();
        },
    );

    describe("stealFocusFrom", () => {
        function FieldHarness({
            fieldType = "textarea",
            modal = false,
            ...options
        }: IUiAutofocusOptions & { fieldType?: string; modal?: boolean }) {
            const field = (
                <div className="reply-box">
                    {fieldType === "textarea" ? (
                        <textarea aria-label="Reply" />
                    ) : fieldType === "contenteditable" ? (
                        <div contentEditable role="textbox" aria-label="Reply" />
                    ) : (
                        <input type={fieldType} aria-label="Reply" />
                    )}
                </div>
            );

            return (
                <>
                    <UiAutofocus {...options}>
                        <button type="button">target</button>
                        <button type="button">other target</button>
                    </UiAutofocus>
                    {modal ? (
                        <div role="dialog" aria-modal="true" aria-label="Dialog" {...modalOwnerAttributes}>
                            {field}
                        </div>
                    ) : (
                        field
                    )}
                </>
            );
        }

        it.each(["text", "search", "textarea", "contenteditable"])(
            "takes focus from a %s field within an allowed class selector",
            async (fieldType) => {
                const { rerender } = render(<FieldHarness active={false} fieldType={fieldType} />);
                screen.getByLabelText("Reply").focus();

                rerender(<FieldHarness fieldType={fieldType} stealFocusFrom={[".reply-box"]} />);

                await waitFor(() => expect(screen.getByText("target")).toHaveFocus());
            },
        );

        it("takes focus from a field matching an allowed element selector", async () => {
            const { rerender } = render(<FieldHarness active={false} />);
            screen.getByLabelText("Reply").focus();

            rerender(<FieldHarness stealFocusFrom={["textarea"]} />);

            await waitFor(() => expect(screen.getByText("target")).toHaveFocus());
        });

        it.each([false, true])(
            "takes focus from an allowed DOM element (container: %s)",
            async (container) => {
                const { rerender } = render(<FieldHarness active={false} />);
                const field = screen.getByLabelText("Reply");
                field.focus();

                rerender(<FieldHarness stealFocusFrom={[container ? field.parentElement! : field]} />);

                await waitFor(() => expect(screen.getByText("target")).toHaveFocus());
            },
        );

        it.each([undefined, [], [".unrelated"]])(
            "preserves focus when no source matches (%s)",
            async (sources) => {
                const { rerender } = render(<FieldHarness active={false} />);
                const field = screen.getByLabelText("Reply");
                field.focus();

                rerender(<FieldHarness stealFocusFrom={sources} />);
                await settle();

                expect(field).toHaveFocus();
            },
        );

        it("does not take focus while inactive even when the source matches", async () => {
            render(<FieldHarness active={false} stealFocusFrom={[".reply-box"]} />);
            const field = screen.getByLabelText("Reply");
            field.focus();
            await settle();

            expect(field).toHaveFocus();
        });

        it("preserves focus inside its own area even when the source matches", async () => {
            const { rerender } = render(<FieldHarness active={false} />);
            const button = screen.getByText("other target");
            button.focus();

            rerender(<FieldHarness stealFocusFrom={["button"]} />);
            await settle();

            expect(button).toHaveFocus();
        });

        it("does not take focus from an unrelated modal even when the source matches", async () => {
            const { rerender } = render(<FieldHarness active={false} modal />);
            const field = screen.getByLabelText("Reply");
            field.focus();

            rerender(<FieldHarness modal stealFocusFrom={[".reply-box"]} />);
            await settle();

            expect(field).toHaveFocus();
        });
    });

    describe("with a modal that owns what it renders", () => {
        interface IOwnedHarnessProps {
            menu?: boolean;
            panel?: boolean;
            trailingPanel?: boolean;
            stackedDialog?: boolean;
            wrappedStackedDialog?: boolean;
            portalTarget?: Element;
        }

        function OwnedHarness({
            menu = false,
            panel = false,
            trailingPanel = false,
            stackedDialog = false,
            wrappedStackedDialog = false,
            portalTarget,
        }: IOwnedHarnessProps) {
            const [modal, setModal] = useState<HTMLDivElement | null>(null);
            const menuArea = (
                <UiAutofocus>
                    <button type="button">in menu</button>
                </UiAutofocus>
            );
            return (
                <>
                    {panel ? (
                        <UiAutofocus>
                            <button type="button">in panel</button>
                        </UiAutofocus>
                    ) : null}
                    <div
                        ref={setModal}
                        role="dialog"
                        aria-modal="true"
                        aria-label="Dialog"
                        {...modalOwnerAttributes}
                    >
                        <UiModalOwnerProvider modal={modal}>
                            <button type="button">in dialog</button>
                            {menu && portalTarget ? createPortal(menuArea, portalTarget) : null}
                        </UiModalOwnerProvider>
                    </div>
                    {stackedDialog ? (
                        <div role="dialog" aria-modal="true" aria-label="Stacked" {...modalOwnerAttributes}>
                            <UiAutofocus>
                                <button type="button">in stacked dialog</button>
                            </UiAutofocus>
                        </div>
                    ) : null}
                    {wrappedStackedDialog ? (
                        <UiAutofocus>
                            <div role="dialog" aria-label="Wrapped stacked">
                                <button type="button">in wrapped stacked dialog</button>
                            </div>
                        </UiAutofocus>
                    ) : null}
                    {trailingPanel ? (
                        <UiAutofocus>
                            <button type="button">in trailing panel</button>
                        </UiAutofocus>
                    ) : null}
                </>
            );
        }

        it("does not take focus from it when mounted after it outside any modal, such as a background panel", async () => {
            const { rerender } = render(<OwnedHarness />);
            screen.getByText("in dialog").focus();

            rerender(<OwnedHarness trailingPanel />);
            await settle();

            expect(screen.getByText("in dialog")).toHaveFocus();
        });

        it("takes focus when a dialog opens on top of it, such as a create dialog opened from a list dialog", async () => {
            const { rerender } = render(<OwnedHarness />);
            screen.getByText("in dialog").focus();

            rerender(<OwnedHarness stackedDialog />);

            await waitFor(() => expect(screen.getByText("in stacked dialog")).toHaveFocus());
        });

        it("takes focus when it wraps a non-aria-modal dialog opened on top of it, such as the scheduled export form", async () => {
            const { rerender } = render(<OwnedHarness />);
            screen.getByText("in dialog").focus();

            rerender(<OwnedHarness wrappedStackedDialog />);

            await waitFor(() => expect(screen.getByText("in wrapped stacked dialog")).toHaveFocus());
        });

        it("does not take focus from it when mounted outside it later, such as a background panel", async () => {
            const { rerender } = render(<OwnedHarness />);
            screen.getByText("in dialog").focus();

            rerender(<OwnedHarness panel />);
            await settle();

            expect(screen.getByText("in dialog")).toHaveFocus();
        });

        it("does not take focus from it when mounted outside it in the same render", async () => {
            render(<OwnedHarness panel />);
            screen.getByText("in dialog").focus();
            await settle();

            expect(screen.getByText("in dialog")).toHaveFocus();
        });

        it("takes focus when opened from it into an earlier portal target", async () => {
            const portalTarget = document.createElement("div");
            document.body.prepend(portalTarget);
            const { rerender } = render(<OwnedHarness portalTarget={portalTarget} />);
            screen.getByText("in dialog").focus();

            rerender(<OwnedHarness menu portalTarget={portalTarget} />);

            await waitFor(() => expect(screen.getByText("in menu")).toHaveFocus());
            portalTarget.remove();
        });

        function NestedHarness({ nested = false }: { nested?: boolean }) {
            const [outer, setOuter] = useState<HTMLDivElement | null>(null);
            const [inner, setInner] = useState<HTMLDivElement | null>(null);
            return (
                <div
                    ref={setOuter}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Outer"
                    {...modalOwnerAttributes}
                >
                    <UiModalOwnerProvider modal={outer}>
                        <button type="button">in outer</button>
                        {nested
                            ? createPortal(
                                  <div
                                      ref={setInner}
                                      role="dialog"
                                      aria-modal="true"
                                      aria-label="Inner"
                                      {...modalOwnerAttributes}
                                  >
                                      <UiModalOwnerProvider modal={inner}>
                                          <UiAutofocus>
                                              <button type="button">in nested menu</button>
                                          </UiAutofocus>
                                      </UiModalOwnerProvider>
                                  </div>,
                                  document.body,
                              )
                            : null}
                    </UiModalOwnerProvider>
                </div>
            );
        }

        it("takes focus from an outer modal when it sits in a modal opened from that modal, such as a menu in a drawer opened from a dialog", async () => {
            const { rerender } = render(<NestedHarness />);
            screen.getByText("in outer").focus();

            rerender(<NestedHarness nested />);

            await waitFor(() => expect(screen.getByText("in nested menu")).toHaveFocus());
        });
    });
});
