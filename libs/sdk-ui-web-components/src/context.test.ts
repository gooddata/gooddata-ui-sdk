// (C) 2022-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";

import { getContext, getContextSnapshot, setContext } from "./context.js";

describe("context", () => {
    const mockContext = { backend: dummyBackend(), workspaceId: "test" };
    const replacementContext = { backend: dummyBackend(), workspaceId: "replacement" };

    it("should allow subscribing to the context before it is set", async () => {
        const contextPromise = getContext();
        setContext(mockContext);

        await expect(contextPromise).resolves.toBe(mockContext);
    });

    it("should allow subscribing to the context after it is set", async () => {
        setContext(mockContext);
        const contextPromise = getContext();

        await expect(contextPromise).resolves.toEqual(mockContext);
    });

    it("should expose the latest context snapshot after replacement", async () => {
        setContext(mockContext);
        setContext(replacementContext);

        expect(getContextSnapshot()).toEqual(replacementContext);
    });

    it("should resolve getContext to the latest context for later subscribers", async () => {
        setContext(mockContext);
        setContext(replacementContext);

        await expect(getContext()).resolves.toEqual(replacementContext);
    });
});
