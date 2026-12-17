// (C) 2021-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IWorkspaceDescriptor } from "@gooddata/sdk-backend-spi";
import { idRef } from "@gooddata/sdk-model";

import { dummyBackend } from "./index.js";

describe("dummyBackend", () => {
    describe("workspace", () => {
        const WORKSPACE_ID = "workspaceId";

        describe("genAI", () => {
            it("should report conversation cancellation as unsupported", () => {
                const conversations = dummyBackend().workspace(WORKSPACE_ID).genAI().getChatConversations();

                expect(() => conversations.cancel("backend-conversation-id")).toThrow(
                    "Method not implemented.",
                );
            });
        });

        describe("descriptor", () => {
            it("should return default filled workspace descriptor", async () => {
                const descriptor = await dummyBackend().workspace(WORKSPACE_ID).getDescriptor();

                expect(descriptor).toEqual({
                    id: WORKSPACE_ID,
                    title: "Title",
                    description: "Description",
                    isDemo: false,
                } as IWorkspaceDescriptor);
            });
        });

        describe("measures", () => {
            it("should return created measure", async () => {
                const service = dummyBackend().workspace(WORKSPACE_ID).measures();

                expect(
                    await service.createMeasure({
                        title: "Measure 1",
                        description: "Test",
                        type: "measure",
                        expression: "",
                        format: "",
                    }),
                ).toEqual({
                    deprecated: false,
                    description: "Test",
                    expression: "",
                    format: "",
                    id: "test_metric_id",
                    isLocked: false,
                    production: false,
                    ref: { identifier: "test_metric_id", type: "measure" },
                    title: "Measure 1",
                    type: "measure",
                    unlisted: false,
                    uri: "test_metric_id",
                });
            });

            it("should return updated measure", async () => {
                const service = dummyBackend().workspace(WORKSPACE_ID).measures();

                expect(
                    await service.updateMeasure({
                        id: "test",
                        ref: idRef("", "measure"),
                        uri: "",
                        title: "Measure 1",
                        description: "Test",
                        type: "measure",
                        expression: "",
                        format: "",
                        deprecated: false,
                        isLocked: false,
                        production: false,
                        unlisted: false,
                    }),
                ).toEqual({
                    deprecated: false,
                    description: "Test",
                    expression: "",
                    format: "",
                    id: "test",
                    isLocked: false,
                    production: false,
                    ref: { identifier: "", type: "measure" },
                    title: "Measure 1",
                    type: "measure",
                    unlisted: false,
                    uri: "",
                });
            });

            it("should return delete state", async () => {
                const service = dummyBackend().workspace(WORKSPACE_ID).measures();
                // this is implicitly a not.toThrow assertion, no need for explicit expect calls
                await service.deleteMeasure(idRef("", "measure"));
            });

            it("should return expression tokens", async () => {
                const service = dummyBackend().workspace(WORKSPACE_ID).measures();

                expect(await service.getMeasureExpressionTokens(idRef("", "measure"))).toEqual([]);
            });

            it("should return referencing empty object", async () => {
                const service = dummyBackend().workspace(WORKSPACE_ID).measures();

                expect(await service.getMeasureReferencingObjects(idRef("", "measure"))).toEqual({});
            });
        });

        describe("catalogCollections", () => {
            it("resolves no active view and no available views", async () => {
                const resolution = await dummyBackend()
                    .workspace(WORKSPACE_ID)
                    .catalogCollections()
                    .resolveCollection(["attribute", "measure"]);

                expect(resolution).toEqual({ availableCollections: [] });
            });
        });

        describe("publisherV2", () => {
            it("shares one service per workspace id", () => {
                const backend = dummyBackend();

                expect(backend.workspace(WORKSPACE_ID).publisherV2()).toBe(
                    backend.workspace(WORKSPACE_ID).publisherV2(),
                );
                expect(backend.workspace("otherWorkspaceId").publisherV2()).not.toBe(
                    backend.workspace(WORKSPACE_ID).publisherV2(),
                );
            });
        });
    });
});
