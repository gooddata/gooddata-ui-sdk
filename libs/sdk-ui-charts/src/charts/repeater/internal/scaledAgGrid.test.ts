// (C) 2026 GoodData Corporation

import { ColumnAutoSizeModule, _HorizontalResizeModule } from "ag-grid-community";
import { describe, expect, it } from "vitest";

import { installScaledAgGrid } from "@gooddata/sdk-ui-vis-commons";

describe("installScaledAgGrid with this AG Grid version", () => {
    it("finds the internals it patches", () => {
        expect(installScaledAgGrid([ColumnAutoSizeModule, _HorizontalResizeModule])).toEqual({
            autoWidth: true,
            resize: true,
        });
    });
});
