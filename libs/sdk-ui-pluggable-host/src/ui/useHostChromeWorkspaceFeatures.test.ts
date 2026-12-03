// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { type PluggableApplicationRegistryItem } from "@gooddata/sdk-model";
import { type EmbeddingMode, type IPlatformContext } from "@gooddata/sdk-pluggable-application-model";

import { useHostChromeWorkspaceFeatures } from "./useHostChromeWorkspaceFeatures.js";

const APPS: PluggableApplicationRegistryItem[] = [];
const PATHNAME = "/workspace/ws1/dashboards";

function context(currentWorkspaceId: string): IPlatformContext {
    const userSettings = {
        userId: "test-user",
        locale: "en-US",
        separators: { thousand: ",", decimal: "." },
    };
    return {
        version: "1.0",
        auth: { type: "contextDeferred" as const },
        user: {
            login: "test@example.com",
            ref: { identifier: "test-user", type: "user" },
        },
        userSettings,
        settings: userSettings,
        whiteLabeling: undefined,
        embeddingMode: "none" as EmbeddingMode,
        currentWorkspaceId,
    };
}

describe("useHostChromeWorkspaceFeatures", () => {
    it("keeps the search object types when a new context leaves their inputs unchanged", () => {
        const { result, rerender } = renderHook(
            ({ ctx }) => useHostChromeWorkspaceFeatures(APPS, ctx, PATHNAME),
            { initialProps: { ctx: context("ws1") } },
        );
        const first = result.current;

        rerender({ ctx: context("ws1") });

        expect(result.current).not.toBe(first);
        expect(result.current.searchObjectTypes).toBe(first.searchObjectTypes);
    });
});
