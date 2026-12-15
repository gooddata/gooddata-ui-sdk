// (C) 2007-2026 GoodData Corporation

import { type ReactNode, useState } from "react";

import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";

import { Input } from "../Form/Input.js";
import { ToastsCenterContextProvider } from "../Messages/toasts/ToastsCenter.js";
import { useToastMessage } from "../Messages/toasts/useToastMessage.js";

import { DialogBase } from "./DialogBase.js";
import { CONFIRM_DIALOG_BASE_ID } from "./elementId.js";
import { type IDialogBaseProps } from "./typings.js";

function renderDialog(options: Partial<IDialogBaseProps>, children?: ReactNode) {
    return render(
        <DialogBase {...options} accessibilityConfig={{ titleElementId: "title" }}>
            <h2 id={"title"}>Accessible title</h2>
            {children ?? "Dialog content"}
        </DialogBase>,
    );
}

describe("Dialog", () => {
    describe("close button", () => {
        it("should not be rendered by default", () => {
            renderDialog({});
            expect(screen.queryByRole("button")).not.toBeInTheDocument();
        });

        it("should be rendered when receiving `displayCloseButton` flag", () => {
            renderDialog({
                displayCloseButton: true,
            });

            expect(screen.getByRole("button")).toBeInTheDocument();
        });
    });

    describe("submit", () => {
        it("should call `onSubmit` when enter is pressed", () => {
            const onSubmit = vi.fn();
            renderDialog(
                {
                    onSubmit,
                },
                <button id={CONFIRM_DIALOG_BASE_ID} data-testid={CONFIRM_DIALOG_BASE_ID} />,
            );

            fireEvent.keyDown(screen.getByTestId(CONFIRM_DIALOG_BASE_ID), {
                key: "Enter",
                keyCode: 13,
                which: 13,
            });

            expect(onSubmit).toHaveBeenCalledTimes(1);
        });

        it.each([
            ["call", true, 1],
            ["not call", false, 0],
        ])(
            'should %s "onSubmit" when submitOnEnterKey is %s',
            (_actionText, submitOnEnterKey, expectedCalledTimes) => {
                const onSubmit = vi.fn();
                renderDialog(
                    {
                        submitOnEnterKey,
                        onSubmit,
                    },
                    <Input key="A123" placeholder="input text" />,
                );

                fireEvent.keyDown(screen.getByPlaceholderText("input text"), {
                    key: "Enter",
                    keyCode: 13,
                    which: 13,
                });

                expect(onSubmit).toHaveBeenCalledTimes(expectedCalledTimes);
            },
        );
    });

    describe("toast announcements", () => {
        function AddToastButton() {
            const { addSuccess } = useToastMessage();
            return (
                <button
                    type={"button"}
                    onClick={() => addSuccess({ id: "metric.saved" }, { values: { name: "Revenue" } })}
                >
                    Save
                </button>
            );
        }

        function renderInToastsContext(isModal: boolean) {
            return render(
                <IntlProvider
                    locale={"en-US"}
                    messages={{ "metric.saved": "Metric ''{name}'' saved." }}
                    onError={() => {}}
                >
                    <ToastsCenterContextProvider>
                        <DialogBase accessibilityConfig={{ title: "Edit metric", isModal }}>
                            <AddToastButton />
                        </DialogBase>
                    </ToastsCenterContextProvider>
                </IntlProvider>,
            );
        }

        it("should announce a toast once when the dialog is not aria-modal", () => {
            renderInToastsContext(false);

            fireEvent.click(screen.getByRole("button", { name: "Save" }));

            const regions = screen
                .getAllByRole("status")
                .filter((region) => region.textContent?.includes("Metric 'Revenue' saved."));
            expect(regions).toHaveLength(1);
            expect(screen.getByRole("dialog")).not.toContainElement(regions[0]);
        });

        it("should announce a toast from inside an aria-modal dialog", () => {
            renderInToastsContext(true);

            const dialog = screen.getByRole("dialog");
            fireEvent.click(screen.getByRole("button", { name: "Save" }));

            const regionInDialog = within(dialog).getByRole("status");
            expect(regionInDialog).toHaveTextContent("Metric 'Revenue' saved.");
        });
    });

    describe("focus on open", () => {
        function renderOverField(options: Partial<IDialogBaseProps>) {
            const { rerender } = render(
                <div className="form">
                    <input type="text" aria-label="Host" />
                </div>,
            );
            screen.getByLabelText("Host").focus();
            rerender(
                <>
                    <div className="form">
                        <input type="text" aria-label="Host" />
                    </div>
                    <DialogBase {...options} accessibilityConfig={{ isModal: true, title: "Confirm" }}>
                        <button type="button">Continue</button>
                    </DialogBase>
                </>,
            );
        }

        it("should keep focus in a text field outside `stealFocusFrom`", async () => {
            renderOverField({});

            await new Promise((resolve) => setTimeout(resolve, 100));
            expect(screen.getByLabelText("Host")).toHaveFocus();
        });

        it("should take focus from a text field in `stealFocusFrom`", async () => {
            renderOverField({ stealFocusFrom: [".form"] });

            await waitFor(() => expect(screen.getByRole("button", { name: "Continue" })).toHaveFocus());
        });
    });

    describe("cancel", () => {
        it("should call `onCancel` when escape is pressed", () => {
            const onCancel = vi.fn();
            renderDialog({
                onCancel,
            });

            fireEvent.keyDown(screen.getByText("Dialog content"), {
                key: "Escape",
                keyCode: 27,
                which: 27,
            });

            expect(onCancel).toHaveBeenCalledTimes(1);
        });
    });

    describe("modality change", () => {
        function Counter() {
            const [count, setCount] = useState(0);
            return (
                <button type={"button"} data-testid={"counter"} onClick={() => setCount((c) => c + 1)}>
                    {count}
                </button>
            );
        }

        function renderWithModality(isModal: boolean) {
            return (
                <DialogBase accessibilityConfig={{ title: "Dialog", isModal }} autofocusOnOpen={false}>
                    <Counter />
                </DialogBase>
            );
        }

        it.each([
            ["modal to non-modal", true],
            ["non-modal to modal", false],
        ])("should keep content mounted when it changes from %s", (_, initialIsModal) => {
            const { rerender } = render(renderWithModality(initialIsModal));
            const counter = screen.getByTestId("counter");
            fireEvent.click(counter);

            rerender(renderWithModality(!initialIsModal));

            expect(screen.getByTestId("counter")).toBe(counter);
            expect(counter).toHaveTextContent("1");
        });
    });
});
