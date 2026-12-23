// (C) 2026 GoodData Corporation

import { createRef } from "react";

import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { UiActionRow } from "./UiActionRow.js";

describe("UiActionRow", () => {
    it("renders a button with the title and the description in the stacked layout", () => {
        const onClick = vi.fn<() => void>();
        render(<UiActionRow title="Spot unusual months" description="Any anomalies?" onClick={onClick} />);

        const button = screen.getByRole("button", { name: "Spot unusual months" });
        expect(button).toHaveAccessibleDescription("Any anomalies?");

        fireEvent.click(button);
        expect(onClick).toHaveBeenCalledTimes(1);
    });

    it("renders the meta and the trailing label, and no description, in the inline layout", () => {
        render(
            <UiActionRow
                layout="inline"
                title="Why did profit drop?"
                description="Not shown"
                meta="Answer ready"
                trailingLabel="Continue"
                onClick={() => {}}
            />,
        );

        const button = screen.getByRole("button", { name: "Why did profit drop?" });
        expect(button).toHaveAccessibleDescription("Answer ready Continue");
        expect(button).not.toHaveTextContent("Not shown");
    });

    it("renders a link when href is set", () => {
        render(<UiActionRow title="Docs" href="https://example.com" target="_blank" />);

        const link = screen.getByRole("link", { name: "Docs" });
        expect(link).toHaveAttribute("href", "https://example.com");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });

    it("has no control and is busy while it loads", () => {
        const onClick = vi.fn<() => void>();
        render(<UiActionRow title="Docs" href="/docs" onClick={onClick} isLoading dataTestId="row" />);

        expect(screen.queryByRole("link")).not.toBeInTheDocument();
        expect(screen.queryByRole("button")).not.toBeInTheDocument();
        const row = screen.getByTestId("row");
        expect(row).toHaveAttribute("aria-busy", "true");

        fireEvent.click(row);
        expect(onClick).not.toHaveBeenCalled();
    });

    it("forwards the ref to the control", () => {
        const ref = createRef<HTMLButtonElement | HTMLAnchorElement>();
        render(<UiActionRow ref={ref} title="Row" onClick={() => {}} />);

        expect(ref.current).toBe(screen.getByRole("button"));
    });

    it("applies the accessibility config", () => {
        render(<UiActionRow title="Row" onClick={() => {}} accessibilityConfig={{ ariaLabel: "Custom" }} />);

        expect(screen.getByRole("button", { name: "Custom" })).toBeInTheDocument();
    });

    it.each([
        ["button", { onClick: vi.fn() }],
        ["link", { href: "/docs" }],
    ] as const)(
        "gives the %s an explicit tabindex, which WebKit needs for Tab to reach it",
        (role, props) => {
            render(<UiActionRow title="Docs" {...props} />);

            expect(screen.getByRole(role)).toHaveAttribute("tabindex", "0");
        },
    );
});
