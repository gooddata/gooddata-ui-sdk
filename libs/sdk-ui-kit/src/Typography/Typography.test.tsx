// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Typography } from "./Typography.js";

describe("Typography", () => {
    it("takes the look of its tag by default", () => {
        render(<Typography tagName="h3">Title</Typography>);
        expect(screen.getByRole("heading", { name: "Title", level: 3 })).toHaveClass(
            "gd-typography",
            "gd-typography--h3",
        );
    });

    it("takes the look of the variant", () => {
        render(
            <Typography tagName="h2" variant="h3">
                Title
            </Typography>,
        );
        const heading = screen.getByRole("heading", { name: "Title", level: 2 });
        expect(heading).toHaveClass("gd-typography--h3");
        expect(heading).not.toHaveClass("gd-typography--h2");
    });
});
