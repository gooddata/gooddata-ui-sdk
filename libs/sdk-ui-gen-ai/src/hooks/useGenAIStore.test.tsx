// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";

import { type GenAIAssistantMode } from "../components/ConfigContext.js";
import { setFullscreenAction } from "../store/chatWindow/chatWindowSlice.js";
import { type ChatEvent } from "../store/events.js";

import { useGenAIStore } from "./useGenAIStore.js";

const backend = {
    workspace: () => ({
        styling: () => ({ getColorPalette: () => Promise.resolve([]) }),
        settings: () => ({ getSettingsForCurrentUser: () => Promise.resolve({}) }),
    }),
} as unknown as IAnalyticalBackend;

function setup(mode?: GenAIAssistantMode) {
    const onModeChange = vi.fn<(mode: GenAIAssistantMode) => void>();
    const eventHandlers = [
        {
            eval: (event: ChatEvent) => event.type === "onModeChange",
            handler: (event: ChatEvent) => event.type === "onModeChange" && onModeChange(event.mode),
        },
    ];
    const hook = renderHook(
        ({ workspace }: { workspace: string }) => useGenAIStore(backend, workspace, { eventHandlers, mode }),
        { initialProps: { workspace: "first" } },
    );

    return { hook, onModeChange };
}

describe("useGenAIStore mode tracking", () => {
    it("reports an expansion again after a new store replaces an expanded one", () => {
        const { hook, onModeChange } = setup();
        hook.result.current.dispatch(setFullscreenAction({ isFullscreen: true }));
        onModeChange.mockClear();

        hook.rerender({ workspace: "second" });
        hook.result.current.dispatch(setFullscreenAction({ isFullscreen: true }));

        expect(onModeChange).toHaveBeenCalledExactlyOnceWith("fullscreen");
    });

    it("applies the mode prop to a new store without a report", () => {
        const { hook, onModeChange } = setup("fullscreen");

        hook.rerender({ workspace: "second" });

        expect(hook.result.current.getState().chatWindow.isFullscreen).toBe(true);
        expect(onModeChange).not.toHaveBeenCalled();
    });
});
