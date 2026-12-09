// (C) 2026 GoodData Corporation

import { beforeEach, describe, expect, it, vi } from "vitest";

import * as api from "@gooddata/api-client-tiger/endpoints/entitiesObjects";

import { type TigerAuthenticatedCallGuard } from "../../types/index.js";

import { NotificationChannelsQuery } from "./notificationChannelsQuery.js";

vi.mock("@gooddata/api-client-tiger/endpoints/entitiesObjects", () => ({
    EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers: vi.fn(),
}));

describe("NotificationChannelsQuery", () => {
    const authCall = vi.fn((callback) =>
        callback({ axios: {}, basePath: "" }),
    ) as unknown as TigerAuthenticatedCallGuard;

    beforeEach(() => {
        vi.mocked(api.EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers).mockReset();
        vi.mocked(api.EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers).mockResolvedValue({
            data: { data: [], meta: { page: { totalElements: 0 } } },
        } as any);
    });

    const requestedFilter = () =>
        vi.mocked(api.EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers).mock.calls[0][2].filter;

    it("should request only the supported destination types when no type is given", async () => {
        await new NotificationChannelsQuery(authCall).queryIdentifiers();

        expect(requestedFilter()).toBe(
            "(destinationType==WEBHOOK or destinationType==SMTP or destinationType==DEFAULT_SMTP or destinationType==IN_PLATFORM)",
        );
    });

    it("should request only the given destination types", async () => {
        await new NotificationChannelsQuery(authCall).withTypes(["webhook"]).queryIdentifiers();

        expect(requestedFilter()).toBe("(destinationType==WEBHOOK)");
    });

    it("should request S3 channels only when asked for them", async () => {
        await new NotificationChannelsQuery(authCall).withTypes(["s3"]).queryIdentifiers();

        expect(requestedFilter()).toBe("(destinationType==S3)");
    });
});
