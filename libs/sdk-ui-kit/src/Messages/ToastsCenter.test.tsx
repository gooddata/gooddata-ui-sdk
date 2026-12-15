// (C) 2025-2026 GoodData Corporation

import { type ReactNode } from "react";

import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { describe, expect, it } from "vitest";

import { ToastsCenterContext, useToastsCenterValue } from "./toasts/context.js";
import { ToastsCenter } from "./toasts/ToastsCenter.js";

const intlMessages = {
    "messages.accessibility.partial.error": "{count} errors",
    "messages.accessibility.partial.warning": "{count} warnings",
    "messages.accessibility.partial.success": "{count} success",
    "messages.accessibility.partial.progress": "{count} in progress",
    "messages.accessibility.label": "There are {count} messages: {partial}",
    "message.accessibility.dismiss.notification": "Dismiss notification",
};

function ProviderHarness(props: { children?: ReactNode }) {
    const value = useToastsCenterValue();
    return <ToastsCenterContext value={value}>{props.children}</ToastsCenterContext>;
}

describe("ToastsCenter", () => {
    it("renders messages sorted by createdAt descending", async () => {
        let api!: ReturnType<typeof useToastsCenterValue>;
        function Capture() {
            api = ToastsCenterContext.useContextStore((c) => c);
            return null;
        }

        render(
            <IntlProvider locale="en-US" messages={intlMessages}>
                <ProviderHarness>
                    <ToastsCenter />
                    <Capture />
                </ProviderHarness>
            </IntlProvider>,
        );

        api.addExistingMessages([
            { id: "a", text: "First", type: "success", createdAt: 1, duration: 0 },
            { id: "b", text: "Second", type: "success", createdAt: 2, duration: 0 },
        ]);

        const region = await screen.findByRole("region", { name: /There are 2 messages/ });
        // Inside region, the first header value should be "Second" (newest)
        const textNodes = Array.from(region.getElementsByClassName("s-message-text-header-value"));
        expect(textNodes[0]).toHaveTextContent("Second");
        expect(textNodes[1]).toHaveTextContent("First");
    });

    it("dismiss button removes the last message and the landmark region with it", async () => {
        let api!: ReturnType<typeof useToastsCenterValue>;
        function Capture() {
            api = ToastsCenterContext.useContextStore((c) => c);
            return null;
        }

        render(
            <IntlProvider locale="en-US" messages={intlMessages}>
                <ProviderHarness>
                    <ToastsCenter />
                    <Capture />
                </ProviderHarness>
            </IntlProvider>,
        );

        api.addExistingMessage({ id: "x", text: "Close me", type: "success", createdAt: 1, duration: 0 });

        const region = await screen.findByRole("region", { name: /There are 1 messages/ });
        const closeBtn = within(region).getByLabelText("Dismiss notification");
        await userEvent.click(closeBtn);

        // An empty landmark region would only be noise for navigating landmarks with a screen reader
        await waitFor(() => expect(screen.queryByRole("region", { hidden: true })).not.toBeInTheDocument());
    });

    it("sr-only status announces the latest message", async () => {
        let api!: ReturnType<typeof useToastsCenterValue>;
        function Capture() {
            api = ToastsCenterContext.useContextStore((c) => c);
            return null;
        }

        const { container } = render(
            <IntlProvider locale="en-US" messages={intlMessages}>
                <ProviderHarness>
                    <ToastsCenter />
                    <Capture />
                </ProviderHarness>
            </IntlProvider>,
        );

        // Add first message
        api.addExistingMessage({ id: "a", text: "Alpha", type: "success", createdAt: 1, duration: 0 });

        // Wait a tick to ensure the first message effect has run
        await new Promise((resolve) => setTimeout(resolve, 0));

        // Add second message - this should trigger the screen reader update
        api.addExistingMessage({ id: "b", text: "Beta", type: "success", createdAt: 2, duration: 0 });

        // Wait for the sr-only status to be updated with the latest message
        await waitFor(() => {
            const srOnly = container.querySelector(".sr-only[role='status']");
            expect(srOnly).not.toBeNull();
            expect(srOnly?.textContent).toContain("Beta");
        });
    });

    it.each([
        ["success", "status"],
        ["error", "alert"],
    ] as const)("reads a %s message with bold text in its %s region", async (type, role) => {
        let api!: ReturnType<typeof useToastsCenterValue>;
        function Capture() {
            api = ToastsCenterContext.useContextStore((c) => c);
            return null;
        }

        const { container } = render(
            <IntlProvider locale="en-US" messages={intlMessages}>
                <ProviderHarness>
                    <ToastsCenter />
                    <Capture />
                </ProviderHarness>
            </IntlProvider>,
        );

        // What a formatted message with a <b> tag and a value gives
        api.addExistingMessage({
            id: "a",
            node: [<strong key="b">Connection failed.</strong>, " ", "NoSuchBucket"],
            type,
            createdAt: Date.now(),
            duration: 0,
        });

        await waitFor(() =>
            expect(container.querySelector(`.sr-only[role='${role}']`)?.textContent).toContain(
                "Connection failed. NoSuchBucket",
            ),
        );
    });

    it.each([
        ["success", "status"],
        ["error", "alert"],
    ] as const)("leaves no copy of a closed %s toast in its %s region", async (type, role) => {
        let api!: ReturnType<typeof useToastsCenterValue>;
        function Capture() {
            api = ToastsCenterContext.useContextStore((c) => c);
            return null;
        }

        const { container } = render(
            <IntlProvider locale="en-US" messages={intlMessages}>
                <ProviderHarness>
                    <ToastsCenter />
                    <Capture />
                </ProviderHarness>
            </IntlProvider>,
        );

        api.addExistingMessage({
            id: "a",
            node: [<strong key="b">Warning:</strong>, ' Parameter "Top N" is out of range.'],
            type,
            createdAt: Date.now(),
            duration: 0,
        });
        await waitFor(() =>
            expect(container.querySelector(`.sr-only[role='${role}']`)?.textContent).toContain(
                'Warning: Parameter "Top N" is out of range.',
            ),
        );

        const region = await screen.findByRole("region", { name: /There are 1 messages/ });
        await userEvent.click(within(region).getByLabelText("Dismiss notification"));

        // A hidden copy is still found by a screen reader user browsing the page and by a test
        await waitFor(() => expect(screen.queryAllByText(/is out of range/)).toHaveLength(0));
    });

    it("never puts the previous message in the region of the next one's type", async () => {
        let api!: ReturnType<typeof useToastsCenterValue>;
        function Capture() {
            api = ToastsCenterContext.useContextStore((c) => c);
            return null;
        }

        const { container } = render(
            <IntlProvider locale="en-US" messages={intlMessages}>
                <ProviderHarness>
                    <ToastsCenter />
                    <Capture />
                </ProviderHarness>
            </IntlProvider>,
        );
        const alertText = () => container.querySelector(".sr-only[role='alert']")?.textContent ?? "";
        const statusText = () => container.querySelector(".sr-only[role='status']")?.textContent ?? "";

        // every state the regions go through, not only the last one
        const alerts: string[] = [];
        const statuses: string[] = [];
        const observer = new MutationObserver(() => {
            alerts.push(alertText());
            statuses.push(statusText());
        });
        observer.observe(container, { childList: true, subtree: true, characterData: true });

        // the first message is not read (see useMessageForScreenReader)
        api.addExistingMessage({ id: "a", text: "Alpha", type: "success", createdAt: 1, duration: 0 });
        await new Promise((resolve) => setTimeout(resolve, 0));

        api.addExistingMessage({ id: "b", text: "Saved", type: "success", createdAt: 2, duration: 0 });
        await waitFor(() => expect(statusText()).toContain("Saved"));

        // success, then an error
        api.addExistingMessage({ id: "c", text: "Failed", type: "error", createdAt: 3, duration: 0 });
        await waitFor(() => expect(alertText()).toContain("Failed"));
        expect(alerts.some((text) => text.includes("Saved"))).toBe(false);

        // an error, then success
        api.addExistingMessage({ id: "d", text: "Saved again", type: "success", createdAt: 4, duration: 0 });
        await waitFor(() => expect(statusText()).toContain("Saved again"));
        expect(statuses.some((text) => text.includes("Failed"))).toBe(false);

        observer.disconnect();
    });
});
