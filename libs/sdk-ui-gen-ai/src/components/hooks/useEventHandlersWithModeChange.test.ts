// (C) 2026 GoodData Corporation

import { renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type ChatEvent, type ChatEventHandler, EventDispatcher } from "../../store/events.js";
import { type GenAIAssistantMode } from "../ConfigContext.js";

import { useEventHandlersWithModeChange } from "./useEventHandlersWithModeChange.js";

const modeChange = (mode: GenAIAssistantMode): ChatEvent => ({ type: "onModeChange", mode });

function dispatch(handlers: ChatEventHandler[] | undefined, event: ChatEvent) {
    const dispatcher = new EventDispatcher();
    dispatcher.setHandlers(handlers ?? []);
    dispatcher.dispatch(event);
}

describe("useEventHandlersWithModeChange", () => {
    it("returns the given handlers unchanged without onModeChange", () => {
        const eventHandlers: ChatEventHandler[] = [];
        const { result } = renderHook(() => useEventHandlersWithModeChange(eventHandlers, undefined));

        expect(result.current).toBe(eventHandlers);
    });

    it("calls onModeChange with the mode of a mode change event", () => {
        const onModeChange = vi.fn();
        const { result } = renderHook(() => useEventHandlersWithModeChange(undefined, onModeChange));

        dispatch(result.current, modeChange("fullscreen"));
        dispatch(result.current, { type: "chatOpened" });

        expect(onModeChange.mock.calls).toEqual([["fullscreen"]]);
    });

    it("keeps the given handlers", () => {
        const handler = vi.fn();
        const eventHandlers: ChatEventHandler[] = [{ eval: (_event): _event is ChatEvent => true, handler }];
        const { result } = renderHook(() => useEventHandlersWithModeChange(eventHandlers, vi.fn()));

        dispatch(result.current, modeChange("docked"));

        expect(handler).toHaveBeenCalledTimes(1);
    });

    it("keeps the handler list stable and calls the latest onModeChange", () => {
        const first = vi.fn();
        const second = vi.fn();
        const eventHandlers: ChatEventHandler[] = [];
        const { result, rerender } = renderHook(
            ({ onModeChange }) => useEventHandlersWithModeChange(eventHandlers, onModeChange),
            { initialProps: { onModeChange: first } },
        );
        const initial = result.current;

        rerender({ onModeChange: second });
        dispatch(result.current, modeChange("docked"));

        expect(result.current).toBe(initial);
        expect(first).not.toHaveBeenCalled();
        expect(second).toHaveBeenCalledWith("docked");
    });
});
