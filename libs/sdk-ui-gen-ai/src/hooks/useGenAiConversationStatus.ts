// (C) 2026 GoodData Corporation

import { useSelector } from "react-redux";

import {
    type GenAiConversationStatus,
    conversationStatusSelector,
} from "../store/messages/messagesSelectors.js";

/**
 * Hook to retrieve the last question of the current conversation and the state of its answer.
 *
 * @alpha
 */
export function useGenAiConversationStatus(): GenAiConversationStatus {
    return useSelector(conversationStatusSelector);
}
