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

    describe("SFTP, which the backend does not know yet", () => {
        it("should answer with no channels when only SFTP is asked for", async () => {
            const result = await new NotificationChannelsQuery(authCall)
                .withTypes(["sftp"])
                .queryIdentifiers();

            expect(result.items).toEqual([]);
            expect(result.totalCount).toBe(0);
            // A request without a type filter would answer with every type instead of none.
            expect(api.EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers).not.toHaveBeenCalled();
        });

        it("should leave SFTP out of a filter that asks for other types too", async () => {
            await new NotificationChannelsQuery(authCall)
                .withTypes(["smtp", "s3", "sftp"])
                .queryIdentifiers();

            expect(requestedFilter()).toBe(
                "(destinationType==SMTP or destinationType==DEFAULT_SMTP or destinationType==S3)",
            );
        });

        it("should keep a title filter out of a request it does not send", async () => {
            const result = await new NotificationChannelsQuery(authCall)
                .withFilter({ title: "Finance" })
                .withTypes(["sftp"])
                .queryIdentifiers();

            expect(result.items).toEqual([]);
            expect(api.EntitiesApi_GetAllEntitiesNotificationChannelIdentifiers).not.toHaveBeenCalled();
        });
    });
});
