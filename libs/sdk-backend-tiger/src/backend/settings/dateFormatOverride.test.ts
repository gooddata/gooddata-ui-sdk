// (C) 2026 GoodData Corporation

import { afterEach, describe, expect, it, vi } from "vitest";

import { type TigerAuthenticatedCallGuard } from "../../types/index.js";
import { TigerWorkspaceSettings } from "../workspace/settings/index.js";

describe("TigerWorkspaceSettings.getDateFormatOverride", () => {
    const authCall = vi.fn() as unknown as TigerAuthenticatedCallGuard;
    const mockOwnSettings = (data: unknown[]) =>
        vi
            .spyOn(TigerWorkspaceSettings.prototype as any, "getSettingByType")
            .mockResolvedValue({ data: { data } });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("returns the custom date format stored on the workspace", async () => {
        const spy = mockOwnSettings([{ attributes: { content: { formats: { DAY: "d MMM yyyy" } } } }]);

        const override = await new TigerWorkspaceSettings(authCall, "ws-1").getDateFormatOverride();

        expect(spy).toHaveBeenCalledWith("DATE_FORMAT_OVERRIDE");
        expect(override).toEqual({ formats: { DAY: "d MMM yyyy" } });
    });

    it("returns undefined when the workspace has no custom date format", async () => {
        mockOwnSettings([]);

        expect(await new TigerWorkspaceSettings(authCall, "ws-1").getDateFormatOverride()).toBeUndefined();
    });
});
