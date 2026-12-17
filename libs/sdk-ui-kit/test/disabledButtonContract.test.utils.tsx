// (C) 2026 GoodData Corporation

import { type FormEvent, type ReactElement } from "react";

import { screen } from "@testing-library/react";
import { type UserEvent } from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { UiTooltip } from "../src/@ui/UiTooltip/UiTooltip.js";

import { render } from "./render.js";

export interface IDisabledButtonContractProps {
    isDisabled?: boolean;
    isSubmit: boolean;
    onClick: () => void;
}

type EnabledAriaDisabled = "never" | "follows-prop" | "always";

const enabledAriaDisabledValues: Record<
    EnabledAriaDisabled,
    { explicitFalse: "false" | null; omitted: "false" | null }
> = {
    never: { explicitFalse: null, omitted: null },
    "follows-prop": { explicitFalse: "false", omitted: null },
    always: { explicitFalse: "false", omitted: "false" },
};

export interface IDisabledButtonContractOptions {
    renderButton: (props: IDisabledButtonContractProps) => ReactElement;
    /** False for an element that never submits a form: not a button, or type="button". */
    canSubmit?: boolean;
    /** True for a component with a tooltip of its own, which another tooltip must not wrap. */
    hasOwnTooltip?: boolean;
    /** True for a component whose disabled click still reaches its ancestors, see useDisabledButton. */
    propagatesDisabledClick?: boolean;
    disabledClassName?: string;
    /**
     * aria-disabled while enabled: "never" renders none, "follows-prop" renders "false" only when
     * isDisabled is passed as false, "always" renders "false" even when isDisabled is omitted.
     */
    enabledAriaDisabled: EnabledAriaDisabled;
}

export function expectUnavailable(element: HTMLElement): void {
    expect(element).toHaveAttribute("aria-disabled", "true");
    expect(element).not.toHaveAttribute("disabled");
}

export function expectAvailable(element: HTMLElement): void {
    expect(element).not.toHaveAttribute("aria-disabled", "true");
    expect(element).not.toHaveAttribute("disabled");
}

const activations = [
    ["click", (user: UserEvent, button: HTMLElement) => user.click(button)],
    ["Enter", (user: UserEvent) => user.keyboard("{Enter}")],
    ["Space", (user: UserEvent) => user.keyboard(" ")],
] as const;

export function describeDisabledButtonContract(
    name: string,
    {
        renderButton,
        canSubmit = true,
        hasOwnTooltip = false,
        propagatesDisabledClick = false,
        disabledClassName,
        enabledAriaDisabled,
    }: IDisabledButtonContractOptions,
): void {
    const renderInForm = (isDisabled: boolean) => {
        const onSubmit = vi.fn((event: FormEvent<HTMLFormElement>) => event.preventDefault());
        const result = render(
            <form onSubmit={onSubmit}>
                <input aria-label="Field" />
                {renderButton({ isDisabled, isSubmit: true, onClick: () => {} })}
            </form>,
        );
        return { ...result, onSubmit };
    };

    describe(`${name} as a disabled button`, () => {
        const activateEachWay = async (isDisabled: boolean) => {
            for (const [activation, activate] of activations) {
                const onClick = vi.fn();
                const { user, unmount } = render(renderButton({ isDisabled, isSubmit: false, onClick }));
                const button = screen.getByRole("button");

                button.focus();
                await activate(user, button);

                expect(onClick, activation).toHaveBeenCalledTimes(isDisabled ? 0 : 1);
                unmount();
            }
        };

        it("is activated by click, Enter and Space while enabled", () => activateEachWay(false));

        it("is not activated by click, Enter or Space while disabled", () => activateEachWay(true));

        it("is announced as available while enabled", () => {
            render(renderButton({ isDisabled: false, isSubmit: false, onClick: () => {} }));

            expectAvailable(screen.getByRole("button"));
        });

        const { explicitFalse, omitted } = enabledAriaDisabledValues[enabledAriaDisabled];
        it.each([
            { input: "isDisabled={false}", isDisabled: false, expected: explicitFalse },
            { input: "isDisabled omitted", isDisabled: undefined, expected: omitted },
        ])("renders aria-disabled $expected on an enabled button with $input", ({ isDisabled, expected }) => {
            render(renderButton({ isDisabled, isSubmit: false, onClick: () => {} }));

            expect(screen.getByRole("button").getAttribute("aria-disabled")).toBe(expected);
        });

        it("is announced as unavailable by aria-disabled alone while disabled", () => {
            render(renderButton({ isDisabled: true, isSubmit: false, onClick: () => {} }));

            expectUnavailable(screen.getByRole("button"));
        });

        if (disabledClassName) {
            it.each([
                ["enabled", false],
                ["disabled", true],
            ])("carries the disabled look class only while disabled: %s", (_, isDisabled) => {
                render(renderButton({ isDisabled, isSubmit: false, onClick: () => {} }));

                expect(screen.getByRole("button").classList.contains(disabledClassName)).toBe(isDisabled);
            });
        }

        it("stays in the tab order while disabled", async () => {
            const { user } = render(
                <>
                    <input aria-label="Before" />
                    {renderButton({ isDisabled: true, isSubmit: false, onClick: () => {} })}
                </>,
            );
            const button = screen.getByRole("button");

            await user.click(screen.getByRole("textbox"));
            await user.tab();

            expect(document.activeElement).toBe(button);
            expect(button.getAttribute("tabindex")).toBe("0");
        });

        const clickInParent = async () => {
            const onParentClick = vi.fn();
            const { user } = render(
                // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
                <div onClick={onParentClick}>
                    {renderButton({ isDisabled: true, isSubmit: false, onClick: () => {} })}
                </div>,
            );

            await user.click(screen.getByRole("button"));

            return onParentClick;
        };

        if (propagatesDisabledClick) {
            it("passes its click to its ancestors while disabled", async () => {
                expect(await clickInParent()).toHaveBeenCalledTimes(1);
            });
        } else {
            it("keeps its click from its ancestors while disabled", async () => {
                expect(await clickInParent()).not.toHaveBeenCalled();
            });
        }

        if (!hasOwnTooltip) {
            it("shows a tooltip around it on keyboard focus and on hover while disabled", async () => {
                const { user } = render(
                    <>
                        <input aria-label="Before" />
                        <UiTooltip
                            anchor={renderButton({ isDisabled: true, isSubmit: false, onClick: () => {} })}
                            content="Why it is disabled"
                            triggerBy={["hover", "focus"]}
                        />
                    </>,
                );
                const button = screen.getByRole("button");

                await user.click(screen.getByRole("textbox"));
                await user.tab();
                expect((await screen.findByRole("tooltip")).textContent).toBe("Why it is disabled");

                await user.keyboard("{Escape}");
                expect(screen.queryByRole("tooltip")).toBeNull();
                expect(document.activeElement).toBe(button);

                await user.click(screen.getByRole("textbox"));
                await user.hover(button);
                expect((await screen.findByRole("tooltip")).textContent).toBe("Why it is disabled");
            });
        }

        if (canSubmit) {
            const submitEachWay = async (isDisabled: boolean) => {
                const { user, onSubmit } = renderInForm(isDisabled);

                await user.type(screen.getByRole("textbox"), "x{Enter}");
                await user.click(screen.getByRole("button"));

                expect(onSubmit).toHaveBeenCalledTimes(isDisabled ? 0 : 2);
            };

            it("submits its form on Enter in a field and on click while enabled", () => submitEachWay(false));

            it("does not submit its form on Enter in a field or on click while disabled", () =>
                submitEachWay(true));
        }
    });
}
