// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it, vi } from "vitest";

import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { TigerWorkspaceSettings } from "./index.js";

describe("TigerWorkspaceSettings.getFormatLocale", () => {
    const authCall = vi.fn() as unknown as TigerAuthenticatedCallGuard;
    const mockOwnSettings = (data: unknown[]) =>
        vi
            .spyOn(TigerWorkspaceSettings.prototype as any, "getSettingByType")
            .mockResolvedValue({ data: { data } });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("returns the format locale stored on the workspace", async () => {
        const spy = mockOwnSettings([{ attributes: { content: { value: "en-GB" } } }]);

        const locale = await new TigerWorkspaceSettings(authCall, "ws-1").getFormatLocale();

        expect(spy).toHaveBeenCalledWith("FORMAT_LOCALE");
        expect(locale).toBe("en-GB");
    });

    it("returns undefined when the workspace has no format locale", async () => {
        mockOwnSettings([]);

        expect(await new TigerWorkspaceSettings(authCall, "ws-1").getFormatLocale()).toBeUndefined();
    });

    it("returns undefined for an empty format locale", async () => {
        mockOwnSettings([{ attributes: { content: { value: "" } } }]);

        expect(await new TigerWorkspaceSettings(authCall, "ws-1").getFormatLocale()).toBeUndefined();
    });
});
