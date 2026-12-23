// (C) 2026 GoodData Corporation

import { createRef } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiActionCard } from "./UiActionCard.js";

describe("UiActionCard", () => {
    it("renders a link named by the title and described by the text when href is set", () => {
        render(<UiActionCard title="Create reports" description="Share them." href="/reports" />);

        const link = screen.getByRole("link", { name: "Create reports" });
        expect(link).toHaveAccessibleDescription("Share them.");
        expect(link).toHaveAttribute("href", "/reports");
        expect(link).not.toHaveAttribute("target");
        expect(screen.getByRole("heading", { level: 3, name: "Create reports" })).toBeInTheDocument();
    });

    it("adds a safe rel to a link that opens a new tab", () => {
        render(<UiActionCard title="Docs" href="https://example.com" target="_blank" />);

        expect(screen.getByRole("link")).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("renders a button named by the title and described by the text when href is not set", () => {
        const onClick = vi.fn<() => void>();
        render(<UiActionCard title="Build a dashboard" description="One sentence." onClick={onClick} />);

        const button = screen.getByRole("button", { name: "Build a dashboard" });
        expect(button).toHaveAccessibleDescription("One sentence.");

        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("names the button by the aria label from the accessibility config", () => {
        render(
            <UiActionCard
                title="Learn more"
                accessibilityConfig={{ ariaLabel: "Learn more about dashboards" }}
                onClick={() => {}}
            />,
        );

        expect(screen.getByRole("button", { name: "Learn more about dashboards" })).toBeInTheDocument();
    });

    it("adds the description from the accessibility config to the description of the card", () => {
        render(
            <>
                <span id="hint">Needs a workspace.</span>
                <UiActionCard
                    title="Embed"
                    description="Use iframes."
                    accessibilityConfig={{ ariaDescribedBy: "hint" }}
                    onClick={() => {}}
                />
            </>,
        );

        expect(screen.getByRole("button")).toHaveAccessibleDescription("Needs a workspace. Use iframes.");
    });

    it("includes the assistive text in the description", () => {
        render(
            <UiActionCard
                title="Embed"
                description="Use iframes."
                assistiveText="Opens the docs in a new tab."
                onClick={() => {}}
            />,
        );

        expect(screen.getByRole("button")).toHaveAccessibleDescription(
            "Use iframes. Opens the docs in a new tab.",
        );
    });

    it("uses the requested heading level", () => {
        render(<UiActionCard title="Monitor" titleLevel="h2" href="/monitor" />);

        expect(screen.getByRole("heading", { level: 2, name: "Monitor" })).toBeInTheDocument();
    });

    it("hides the media from assistive technology", () => {
        render(<UiActionCard title="Agent" href="/agent" media={<img src="picture.svg" alt="Robot" />} />);

        expect(screen.queryByRole("img")).not.toBeInTheDocument();
    });

    it("forwards the ref and the tab index to the control", () => {
        const ref = createRef<HTMLButtonElement | HTMLAnchorElement>();
        render(<UiActionCard ref={ref} title="Agent" tabIndex={-1} onClick={() => {}} />);

        expect(ref.current).toBe(screen.getByRole("button"));
        expect(ref.current).toHaveAttribute("tabindex", "-1");
    });

    it("has no control and is busy while it loads", () => {
        render(<UiActionCard title="Agent" href="/agent" onClick={() => {}} isLoading dataTestId="card" />);

        expect(screen.queryByRole("link")).not.toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        expect(screen.getByTestId("card")).toHaveAttribute("aria-busy", "true");
    });

    it.each([
        ["button", { onClick: vi.fn() }],
        ["link", { href: "/docs" }],
    ] as const)(
        "gives the %s an explicit tabindex, which WebKit needs for Tab to reach it",
        (role, props) => {
            render(<UiActionCard title="Docs" {...props} />);

            expect(screen.getByRole(role)).toHaveAttribute("tabindex", "0");
        },
    );
});
