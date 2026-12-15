// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Hyperlink } from "./Hyperlink.js";

describe("Hyperlink", () => {
    it("opens the link in a new tab without access to the opener or referrer", () => {
        render(<Hyperlink href="https://www.example.com" text="Example" />);

        const link = screen.getByRole("link", { name: "Example" });
        expect(link).toHaveAttribute("target", "_blank");
        expect(link).toHaveAttribute("rel", "noopener noreferrer");
    });
});
