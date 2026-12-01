// (C) 2026 GoodData Corporation

import { describe, expect, it, vi } from "vitest";

import { clearCaches } from "./clearCaches.js";

const clearInsightViewCachesSpy = vi.fn();

vi.mock("@gooddata/sdk-ui-ext", () => ({
    clearInsightViewCaches: clearInsightViewCachesSpy,
}));

describe("clearCaches", () => {
    it("should clear the insight view caches", async () => {
        await clearCaches();

        expect(clearInsightViewCachesSpy).toHaveBeenCalledTimes(1);
    });
});
