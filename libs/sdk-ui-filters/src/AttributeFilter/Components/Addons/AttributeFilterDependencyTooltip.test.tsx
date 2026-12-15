// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AttributeFilterDependencyTooltip } from "./AttributeFilterDependencyTooltip.js";

describe("AttributeFilterDependencyTooltip", () => {
    it("hides the dependency icon from assistive technology", () => {
        const { container } = render(<AttributeFilterDependencyTooltip tooltipContent="Linked" />);
        const icon = container.querySelector("svg");
        expect(icon).toHaveAttribute("aria-hidden", "true");
        expect(icon).not.toHaveAttribute("aria-label");
    });
});
