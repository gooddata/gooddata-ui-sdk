// (C) 2026 GoodData Corporation

import { useLayoutEffect, useMemo, useRef } from "react";

import {
    type ChatEventHandler,
    type ChatModeChangeEvent,
    isChatModeChangeEvent,
} from "../../store/events.js";
import { type GenAIAssistantMode } from "../ConfigContext.js";

export function useEventHandlersWithModeChange(
    eventHandlers: ChatEventHandler[] | undefined,
    onModeChange: ((mode: GenAIAssistantMode) => void) | undefined,
): ChatEventHandler[] | undefined {
    const onModeChangeRef = useRef(onModeChange);
    // The store dispatches mode events from a passive effect of a child. A layout effect runs before it.
    useLayoutEffect(() => {
        onModeChangeRef.current = onModeChange;
    }, [onModeChange]);

    const hasModeChangeHandler = !!onModeChange;

    return useMemo(() => {
        if (!hasModeChangeHandler) {
            return eventHandlers;
        }
        const modeChangeHandler: ChatEventHandler<ChatModeChangeEvent> = {
            eval: isChatModeChangeEvent,
            handler: (event) => onModeChangeRef.current?.(event.mode),
        };
        return [...(eventHandlers ?? []), modeChangeHandler];
    }, [eventHandlers, hasModeChangeHandler]);
}
