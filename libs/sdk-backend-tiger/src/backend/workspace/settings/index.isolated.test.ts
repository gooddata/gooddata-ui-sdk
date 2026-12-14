// (C) 2026 GoodData Corporation

import { type AxiosResponse } from "axios";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { type JsonApiWorkspaceSettingOutList } from "@gooddata/api-client-tiger";
import * as api from "@gooddata/api-client-tiger/endpoints/entitiesObjects";

import { type TigerAuthenticatedCallGuard } from "../../../types/index.js";

import { TigerWorkspaceSettings } from "./index.js";

vi.mock("@gooddata/api-client-tiger/endpoints/entitiesObjects", () => ({
    EntitiesApi_CreateEntityWorkspaceSettings: vi.fn(),
    EntitiesApi_DeleteEntityWorkspaceSettings: vi.fn(),
    EntitiesApi_GetAllEntitiesWorkspaceSettings: vi.fn(),
    EntitiesApi_GetEntityWorkspaces: vi.fn(),
    EntitiesApi_UpdateEntityWorkspaceSettings: vi.fn(),
}));
vi.mock("../../settings/responseCacheCoherence.js", () => ({
    invalidateSettingsResponses: vi.fn(),
    trackSettingsResponse: vi.fn(),
}));

function settingsResponse(contents: unknown[]) {
    return {
        data: {
            data: contents.map((content, index) => ({
                id: `setting-${index}`,
                type: "workspaceSetting",
                attributes: { content },
            })),
        },
    } as AxiosResponse<JsonApiWorkspaceSettingOutList>;
}

describe("TigerWorkspaceSettings conversation retention", () => {
    const mockAuthCall = vi.fn((callback) => callback({ axios: {}, basePath: "" }));
    let service: TigerWorkspaceSettings;

    beforeAll(() => {
        service = new TigerWorkspaceSettings(mockAuthCall as TigerAuthenticatedCallGuard, "workspace");
    });

    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("should return the retention set on the workspace itself", async () => {
        vi.mocked(api.EntitiesApi_GetAllEntitiesWorkspaceSettings).mockResolvedValue(
            settingsResponse([{ value: 30 }]),
        );

        await expect(service.getConversationRetentionDays()).resolves.toBe(30);
        expect(api.EntitiesApi_GetAllEntitiesWorkspaceSettings).toHaveBeenCalledWith({}, "", {
            workspaceId: "workspace",
            origin: "NATIVE",
            filter: "type==CONVERSATION_RETENTION_DAYS",
        });
    });

    it("should return undefined when the workspace inherits the retention", async () => {
        vi.mocked(api.EntitiesApi_GetAllEntitiesWorkspaceSettings).mockResolvedValue(settingsResponse([]));

        await expect(service.getConversationRetentionDays()).resolves.toBeUndefined();
    });

    it("should create the retention when the workspace has none", async () => {
        vi.mocked(api.EntitiesApi_GetAllEntitiesWorkspaceSettings).mockResolvedValue(settingsResponse([]));

        await service.setConversationRetentionDays(0);

        expect(api.EntitiesApi_CreateEntityWorkspaceSettings).toHaveBeenCalledWith(
            {},
            "",
            expect.objectContaining({
                workspaceId: "workspace",
                jsonApiWorkspaceSettingPostOptionalIdDocument: {
                    data: expect.objectContaining({
                        attributes: { type: "CONVERSATION_RETENTION_DAYS", content: { value: 0 } },
                    }),
                },
            }),
        );
    });

    it("should delete the retention set on the workspace", async () => {
        vi.mocked(api.EntitiesApi_GetAllEntitiesWorkspaceSettings).mockResolvedValue(
            settingsResponse([{ value: 30 }]),
        );

        await service.deleteConversationRetentionDays();

        expect(api.EntitiesApi_DeleteEntityWorkspaceSettings).toHaveBeenCalledWith({}, "", {
            workspaceId: "workspace",
            objectId: "setting-0",
        });
    });
});
