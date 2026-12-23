// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";
import { ToastsCenterContextProvider, UiIcon } from "@gooddata/sdk-ui-kit";

import { InternalIntlWrapper } from "../../internal/utils/internalIntlProvider.js";

import { AutomationIcon } from "./AutomationIcon.js";

const automation = {
    id: "a1",
    type: "automation",
    title: "Weekly export",
    created: "2026-01-01 10:00",
    schedule: { cron: "0 0 * * *" },
    lastRun: { status: "FAILED", errorMessage: "Boom", traceId: "trace-1" },
} as unknown as IAutomationMetadataObject;

const wrapper = ({ children }: { children?: ReactNode }) => (
    <InternalIntlWrapper>
        <ToastsCenterContextProvider skipAutomaticMessageRendering>{children}</ToastsCenterContextProvider>
    </InternalIntlWrapper>
);

describe("AutomationIcon tooltip trigger", () => {
    it("renders the details trigger as a named button with a decorative icon", () => {
        const { container } = render(
            <AutomationIcon type="automationDetails" automation={automation} timezone="UTC" />,
            { wrapper },
        );

        const trigger = screen.getByRole("button", { name: "Show details" });
        expect(trigger.tagName).toBe("BUTTON");
        expect(trigger.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
        expect(container.querySelectorAll("button")).toHaveLength(1);
    });

    it("renders the failed trigger as a named button", () => {
        render(<AutomationIcon type="FAILED" automation={automation} />, { wrapper });

        expect(screen.getByRole("button", { name: "Show failure details" })).toBeInTheDocument();
    });

    it("puts a decorative error icon before the failure tooltip title", async () => {
        const errorIcon = render(<UiIcon type="crossCircle" />).container.querySelector("svg");
        render(<AutomationIcon type="FAILED" automation={automation} />, { wrapper });

        await act(async () => {
            screen.getByRole("button", { name: "Show failure details" }).focus();
        });
        fireEvent.focus(screen.getByRole("button", { name: "Show failure details" }));

        const titles = await screen.findAllByText("Export failed");
        const icons = titles.map((title) => title.querySelector("svg")).filter((icon) => icon !== null);
        expect(icons.length).toBeGreaterThan(0);
        icons.forEach((icon) => {
            expect(icon).toHaveClass("gd-ui-kit-icon--color-error");
            expect(icon.innerHTML).toBe(errorIcon?.innerHTML);
            expect(icon).toHaveAttribute("aria-hidden", "true");
        });
    });

    it("leaves the details tooltip title without an icon", async () => {
        render(<AutomationIcon type="automationDetails" automation={automation} timezone="UTC" />, {
            wrapper,
        });

        await act(async () => {
            screen.getByRole("button", { name: "Show details" }).focus();
        });
        fireEvent.focus(screen.getByRole("button", { name: "Show details" }));

        const titles = await screen.findAllByText("Weekly export");
        titles.forEach((title) => {
            expect(title.querySelector("svg")).toBeNull();
        });
    });

    it("does not add a hidden focusable copy of the tooltip actions for screen readers", async () => {
        render(<AutomationIcon type="FAILED" automation={automation} />, { wrapper });

        await act(async () => {
            screen.getByRole("button", { name: "Show failure details" }).focus();
        });
        fireEvent.focus(screen.getByRole("button", { name: "Show failure details" }));
        await screen.findAllByText("Boom");

        const screenReaderCopy = document.querySelector(".sr-only");
        expect(screenReaderCopy).toHaveTextContent("Boom");
        expect(screenReaderCopy?.querySelectorAll("button, [tabindex]")).toHaveLength(0);
    });

    it("opens the tooltip content when the trigger receives keyboard focus", async () => {
        render(<AutomationIcon type="automationDetails" automation={automation} timezone="UTC" />, {
            wrapper,
        });

        expect(screen.queryByText("Weekly export")).not.toBeInTheDocument();

        await act(async () => {
            screen.getByRole("button", { name: "Show details" }).focus();
        });
        fireEvent.focus(screen.getByRole("button", { name: "Show details" }));

        expect((await screen.findAllByText("Weekly export")).length).toBeGreaterThan(0);
    });
});

describe("AutomationIcon trace ID copy button", () => {
    const announcingWrapper = ({ children }: { children?: ReactNode }) => (
        <InternalIntlWrapper>
            <ToastsCenterContextProvider>{children}</ToastsCenterContextProvider>
        </InternalIntlWrapper>
    );
    const originalClipboard = Object.getOwnPropertyDescriptor(navigator, "clipboard");

    afterEach(() => {
        cleanup();
        if (originalClipboard) {
            Object.defineProperty(navigator, "clipboard", originalClipboard);
        } else {
            Reflect.deleteProperty(navigator, "clipboard");
        }
    });

    const openTooltip = async () => {
        render(<AutomationIcon type="FAILED" automation={automation} />, { wrapper: announcingWrapper });
        await act(async () => {
            screen.getByRole("button", { name: "Show failure details" }).focus();
        });
        fireEvent.focus(screen.getByRole("button", { name: "Show failure details" }));
        await screen.findAllByText("Boom");
    };

    it("gives the copy trace ID button an accessible name", async () => {
        await openTooltip();

        expect(await screen.findByRole("button", { name: "Copy trace ID" })).toBeInTheDocument();
    });

    it("announces the copy in a status region", async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
        await openTooltip();

        await userEvent.click(await screen.findByRole("button", { name: "Copy trace ID" }));

        expect(writeText).toHaveBeenCalledWith("trace-1");
        expect(await screen.findByRole("status")).toHaveTextContent(/Trace ID copied to clipboard/);
    });
});
