// (C) 2021-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import { type IWorkspaceDescriptor, UnexpectedResponseError } from "@gooddata/sdk-backend-spi";
import { idRef } from "@gooddata/sdk-model";

import { recordedBackend } from "./index.js";

describe("recordedBackend", () => {
    describe("organization", () => {
        describe("securitySettings", () => {
            const ORGANIZATION_ID = "myOrganizationId";
            const TESTED_URL = "https://gooddata.com";

            describe("isUrlValid", () => {
                it("should return true when custom url validator is not configured", async () => {
                    const isUrlValid = await recordedBackend(ReferenceRecordings.Recordings)
                        .organization(ORGANIZATION_ID)
                        .securitySettings()
                        .isUrlValid(TESTED_URL, "UI_EVENT");

                    expect(isUrlValid).toBe(true);
                });

                it.each([[true], [false]])(
                    "should return %s when custom url validator is configured to return it",
                    async (validatorReturnValue) => {
                        const isUrlValid = await recordedBackend(ReferenceRecordings.Recordings, {
                            securitySettingsUrlValidator: () => validatorReturnValue,
                        })
                            .organization(ORGANIZATION_ID)
                            .securitySettings()
                            .isUrlValid(TESTED_URL, "UI_EVENT");

                        expect(isUrlValid).toBe(validatorReturnValue);
                    },
                );
            });

            describe("scope", () => {
                it("should build expected value when securitySettingsOrganizationScope is not configured", () => {
                    const { scope } = recordedBackend(ReferenceRecordings.Recordings)
                        .organization(ORGANIZATION_ID)
                        .securitySettings();

                    expect(scope).toBe("/gdc/domains/myOrganizationId");
                });

                it("should build expected value when securitySettingsOrganizationScope is configured", () => {
                    const { scope } = recordedBackend(ReferenceRecordings.Recordings, {
                        securitySettingsOrganizationScope: (organizationId) => `#${organizationId}#`,
                    })
                        .organization(ORGANIZATION_ID)
                        .securitySettings();

                    expect(scope).toBe("#myOrganizationId#");
                });
            });
        });
    });

    describe("workspace", () => {
        const WORKSPACE_ID = "workspaceId";

        describe("descriptor", () => {
            it("should return default empty workspace descriptor", async () => {
                const descriptor = await recordedBackend(ReferenceRecordings.Recordings)
                    .workspace(WORKSPACE_ID)
                    .getDescriptor();

                expect(descriptor).toEqual({
                    id: WORKSPACE_ID,
                    title: "",
                    description: "",
                    isDemo: false,
                } as IWorkspaceDescriptor);
            });

            it("should return from partial filled workspace descriptor", async () => {
                const config = {
                    workspaceDescriptor: {
                        title: "Title",
                    },
                };
                const descriptor = await recordedBackend(ReferenceRecordings.Recordings, config)
                    .workspace(WORKSPACE_ID)
                    .getDescriptor();

                expect(descriptor).toEqual({
                    id: WORKSPACE_ID,
                    isDemo: false,
                    description: "",
                    ...config.workspaceDescriptor,
                } as IWorkspaceDescriptor);
            });

            it("should return from filled workspace descriptor", async () => {
                const config = {
                    workspaceDescriptor: {
                        title: "Title",
                        description: "Description",
                        isDemo: true,
                    },
                };
                const descriptor = await recordedBackend(ReferenceRecordings.Recordings, config)
                    .workspace(WORKSPACE_ID)
                    .getDescriptor();

                expect(descriptor).toEqual({
                    id: WORKSPACE_ID,
                    ...config.workspaceDescriptor,
                } as IWorkspaceDescriptor);
            });
        });

        describe("publisherV2", () => {
            const publisher = () =>
                recordedBackend(ReferenceRecordings.Recordings).workspace("ws").publisherV2();

            it.each<[string, () => Promise<unknown>]>([
                ["getPageTemplate", () => publisher().getPageTemplate(idRef("layout", "pageTemplate"))],
                [
                    "getDocumentTemplate",
                    () => publisher().getDocumentTemplate(idRef("template", "documentTemplate")),
                ],
                ["getDocument", () => publisher().getDocument(idRef("doc", "document"))],
            ])("%s rejects with a not found error", async (_, load) => {
                await expect(load()).rejects.toBeInstanceOf(UnexpectedResponseError);
            });
        });

        describe("catalogCollections", () => {
            it("resolves no active view and no available views", async () => {
                const resolution = await recordedBackend(ReferenceRecordings.Recordings)
                    .workspace("ws")
                    .catalogCollections()
                    .resolveCollection(["attribute", "measure"]);

                expect(resolution).toEqual({ availableCollections: [] });
            });
        });
    });
});
