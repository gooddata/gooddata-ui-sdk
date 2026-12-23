// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type ISettings } from "@gooddata/sdk-model";

import { type IDrillToCustomUrl } from "../../commands/drill.js";
import { type DashboardContext } from "../../types/commonTypes.js";

import { assertSafeDrillUrl, isSafeDrillUrl } from "./assertSafeDrillUrl.js";

const ctx = {} as DashboardContext;
const cmd = { type: "GDC.DASH/CMD.DRILL.DRILL_TO_CUSTOM_URL", correlationId: "c" } as IDrillToCustomUrl;

describe("assertSafeDrillUrl", () => {
    it.each([["file:///etc/passwd"], [""]])(
        "should reject %j (only https, http, mailto and tel are allowed)",
        (url) => {
            expect(() => assertSafeDrillUrl(ctx, cmd, url)).toThrow();
        },
    );

    it.each([["https://example.com"], ["/relative/path"]])("should accept %j", (url) => {
        expect(() => assertSafeDrillUrl(ctx, cmd, url)).not.toThrow();
    });

    describe("with the additionalDrillUrlSchemes setting", () => {
        it("should reject a custom scheme without the setting", () => {
            expect(isSafeDrillUrl("pca://listen/x")).toBe(false);
            expect(isSafeDrillUrl("pca://listen/x", {})).toBe(false);
        });

        it("should accept the scheme that the organization adds", () => {
            const settings: ISettings = { additionalDrillUrlSchemes: { schemes: ["pca"] } };
            expect(isSafeDrillUrl("pca://listen/x", settings)).toBe(true);
        });
    });
});
