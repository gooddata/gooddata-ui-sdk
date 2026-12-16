// (C) 2026 GoodData Corporation

import { useStopResponse } from "../components/hooks/useStopResponse.js";

/**
 * Hook to retrieve a function that stops the running answer of the current conversation, the same
 * as the Stop button of the assistant. The function does nothing when no answer runs.
 *
 * @remarks
 * This hook must be used within a GenAiStore component.
 *
 * @alpha
 */
export function useGenAiStopResponse(): () => void {
    return useStopResponse().stopResponse;
}
