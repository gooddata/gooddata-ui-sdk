// (C) 2026 GoodData Corporation

import { type AxiosResponse } from "axios";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { type JsonApiOrganizationSettingOutList } from "@gooddata/api-client-tiger";
import * as api from "@gooddata/api-client-tiger/endpoints/entitiesObjects";

import { type TigerAuthenticatedCallGuard } from "../../types/index.js";

import { OrganizationSettingsService } from "./settings.js";

vi.mock("@gooddata/api-client-tiger/endpoints/entitiesObjects", () => ({
    EntitiesApi_CreateEntityOrganizationSettings: vi.fn(),
    EntitiesApi_DeleteEntityOrganizationSettings: vi.fn(),
    EntitiesApi_GetAllEntitiesOrganizationSettings: vi.fn(),
    EntitiesApi_UpdateEntityOrganizationSettings: vi.fn(),
}));

function settingsResponse(contents: unknown[]) {
    return {
        data: {
            data: contents.map((content, index) => ({
                id: `setting-${index}`,
                type: "organizationSetting",
                attributes: { content },
            })),
        },
    } as AxiosResponse<JsonApiOrganizationSettingOutList>;
}

describe("OrganizationSettingsService", () => {
    const mockAuthCall = vi.fn((callback) => callback({ axios: {}, basePath: "" }));
    let service: OrganizationSettingsService;

    beforeAll(() => {
        service = new OrganizationSettingsService(mockAuthCall as TigerAuthenticatedCallGuard);
    });

    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe.each([
        ["getMetadataLocale", "METADATA_LOCALE"],
        ["getDataLocale", "DATA_LOCALE"],
    ] as const)("%s", (method, type) => {
        it("should return the locale set on the organization", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([{ value: "de-DE" }]),
            );

            await expect(service[method]()).resolves.toBe("de-DE");
            expect(api.EntitiesApi_GetAllEntitiesOrganizationSettings).toHaveBeenCalledWith({}, "", {
                filter: `type==${type}`,
            });
        });

        it("should return undefined when the organization has no setting", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([]),
            );

            await expect(service[method]()).resolves.toBeUndefined();
        });

        it("should return undefined when the setting has an empty value", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([{ value: "" }]),
            );

            await expect(service[method]()).resolves.toBeUndefined();
        });
    });

    describe("getEmbeddingOrigins", () => {
        function withDefault(response: AxiosResponse<JsonApiOrganizationSettingOutList>, content: unknown) {
            const meta = { default: { type: "EMBEDDING_ORIGINS", content, source: "ENVIRONMENT" } };
            return {
                ...response,
                data: { ...response.data, meta },
            } as AxiosResponse<JsonApiOrganizationSettingOutList>;
        }

        it("should request the default in the listing meta", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([]),
            );

            await service.getEmbeddingOrigins();

            expect(api.EntitiesApi_GetAllEntitiesOrganizationSettings).toHaveBeenCalledWith({}, "", {
                filter: "type==EMBEDDING_ORIGINS",
                metaInclude: ["default"],
            });
        });

        it("should return the origins set on the organization and the default", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                withDefault(settingsResponse([{ origins: ["https://a.example.com", "*"] }]), {
                    origins: ["*"],
                }),
            );

            await expect(service.getEmbeddingOrigins()).resolves.toEqual({
                origins: ["https://a.example.com", "*"],
                defaultOrigins: ["*"],
            });
        });

        it("should return only the default when the organization has no setting", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                withDefault(settingsResponse([]), {
                    origins: ["https://x.example.com", "https://y.example.com"],
                }),
            );

            await expect(service.getEmbeddingOrigins()).resolves.toEqual({
                origins: undefined,
                defaultOrigins: ["https://x.example.com", "https://y.example.com"],
            });
        });

        it("should return an empty list when the organization blocks all origins", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                withDefault(settingsResponse([{ origins: [] }]), { origins: [] }),
            );

            await expect(service.getEmbeddingOrigins()).resolves.toEqual({
                origins: [],
                defaultOrigins: [],
            });
        });

        it("should return no lists when the backend returns no default and the organization has no setting", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([]),
            );

            await expect(service.getEmbeddingOrigins()).resolves.toEqual({
                origins: undefined,
                defaultOrigins: undefined,
            });
        });

        it("should ignore content that is not a list and entries that are not strings", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                withDefault(settingsResponse([{ origins: "https://a.example.com" }]), {
                    origins: ["*", 1, null],
                }),
            );

            await expect(service.getEmbeddingOrigins()).resolves.toEqual({
                origins: undefined,
                defaultOrigins: ["*"],
            });
        });
    });

    describe("setEmbeddingOrigins", () => {
        it("should create the setting when the organization has none", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([]),
            );

            await service.setEmbeddingOrigins(["https://a.example.com"]);

            expect(api.EntitiesApi_CreateEntityOrganizationSettings).toHaveBeenCalledWith(
                {},
                "",
                expect.objectContaining({
                    jsonApiOrganizationSettingInDocument: {
                        data: expect.objectContaining({
                            attributes: {
                                type: "EMBEDDING_ORIGINS",
                                content: { origins: ["https://a.example.com"] },
                            },
                        }),
                    },
                }),
            );
        });

        it("should update the existing setting", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([{ origins: ["*"] }]),
            );

            await service.setEmbeddingOrigins([]);

            expect(api.EntitiesApi_UpdateEntityOrganizationSettings).toHaveBeenCalledWith(
                {},
                "",
                expect.objectContaining({
                    id: "setting-0",
                    jsonApiOrganizationSettingInDocument: {
                        data: expect.objectContaining({
                            attributes: { type: "EMBEDDING_ORIGINS", content: { origins: [] } },
                        }),
                    },
                }),
            );
        });
    });

    describe("setConversationExplorer", () => {
        it("should create the setting when the organization has none", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([]),
            );

            await service.setConversationExplorer(true);

            expect(api.EntitiesApi_GetAllEntitiesOrganizationSettings).toHaveBeenCalledWith(
                {},
                "",
                expect.objectContaining({ filter: "type==CONVERSATION_EXPLORER" }),
            );
            expect(api.EntitiesApi_CreateEntityOrganizationSettings).toHaveBeenCalledWith(
                {},
                "",
                expect.objectContaining({
                    jsonApiOrganizationSettingInDocument: {
                        data: expect.objectContaining({
                            attributes: { type: "CONVERSATION_EXPLORER", content: { value: true } },
                        }),
                    },
                }),
            );
        });

        it("should update the existing setting", async () => {
            vi.mocked(api.EntitiesApi_GetAllEntitiesOrganizationSettings).mockResolvedValue(
                settingsResponse([{ value: true }]),
            );

            await service.setConversationExplorer(false);

            expect(api.EntitiesApi_UpdateEntityOrganizationSettings).toHaveBeenCalledWith(
                {},
                "",
                expect.objectContaining({
                    id: "setting-0",
                    jsonApiOrganizationSettingInDocument: {
                        data: expect.objectContaining({
                            attributes: { type: "CONVERSATION_EXPLORER", content: { value: false } },
                        }),
                    },
                }),
            );
        });
    });
});
