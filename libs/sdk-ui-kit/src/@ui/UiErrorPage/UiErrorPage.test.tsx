// (C) 2026 GoodData Corporation

import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { UiErrorPage } from "./UiErrorPage.js";

describe("UiErrorPage", () => {
    it("titles the page with a level-2 heading by default", () => {
        render(<UiErrorPage title="Not found" />);

        expect(screen.getByRole("heading", { level: 2, name: "Not found" })).toBeTruthy();
    });

    it("titles the page with a level-1 heading when asked to", () => {
        render(<UiErrorPage title="Not found" titleLevel="h1" />);

        expect(screen.getByRole("heading", { level: 1, name: "Not found" })).toBeTruthy();
        expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    });
});
