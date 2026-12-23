// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import { type DashboardContext } from "../../types/commonTypes.js";

import { getInsightIdentifiersReplacements } from "./resolveDrillToCustomUrl.js";

describe("getInsightIdentifiersReplacements", () => {
    it("URL-encodes identifiers that can hold reserved characters", () => {
        const ctx = {
            workspace: "w/s",
            clientId: "javascript:alert(1)",
            dataProductId: "p#q",
        } as DashboardContext;
        const gen = getInsightIdentifiersReplacements("{widget_id}", idRef("widget"), ctx);
        gen.next(); // select(selectDashboardId)
        gen.next("x y"); // select(selectAnalyticalWidgetByRef)
        gen.next({ identifier: "a/b?c#d&e", insight: idRef("i") } as any); // select(selectInsightByRef)
        const replacements = gen.next({
            insight: { identifier: "ins&ight" },
        } as any).value as any[];
        const byPlaceholder = Object.fromEntries(replacements.map((r) => [r.toBeReplaced, r.replacement]));

        expect(byPlaceholder["{widget_id}"]).toBe("a%2Fb%3Fc%23d%26e");
        expect(byPlaceholder["{dashboard_id}"]).toBe("x%20y");
        expect(byPlaceholder["{workspace_id}"]).toBe("w%2Fs");
        expect(byPlaceholder["{client_id}"]).toBe("javascript%3Aalert(1)");
        expect(byPlaceholder["{data_product_id}"]).toBe("p%23q");
    });
});
