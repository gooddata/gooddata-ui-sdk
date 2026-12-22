// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { getUiPagedChecklistSkeletonCount } from "./UiPagedChecklist.js";

describe("getUiPagedChecklistSkeletonCount", () => {
    it("shows a batch before the first page and none when it comes back empty", () => {
        expect(getUiPagedChecklistSkeletonCount(0, true, false, 3)).toBe(6);
        expect(getUiPagedChecklistSkeletonCount(0, false, false, 3)).toBe(0);
    });

    it("shows the expected rows of the next page, and none once paging is done", () => {
        expect(getUiPagedChecklistSkeletonCount(100, false, true, 30)).toBe(30);
        expect(getUiPagedChecklistSkeletonCount(100, false, false, 30)).toBe(0);
    });

    it("keeps one row while a next page exists, so paging does not stop", () => {
        expect(getUiPagedChecklistSkeletonCount(100, false, true, 0)).toBe(1);
        expect(getUiPagedChecklistSkeletonCount(100, false, true, -5)).toBe(1);
    });
});
