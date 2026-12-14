// (C) 2026 GoodData Corporation

import { call, cancelled, getContext, put, race, take } from "redux-saga/effects";

import { type IChatConversationItem } from "@gooddata/sdk-backend-spi";

import {
    cancelAsyncAction,
    loadConversationSuccessAction,
    loadConversationsSuccessAction,
    loadThreadErrorAction,
} from "../messages/messagesSlice.js";
import { createEmptyConversation } from "../utils.js";

import { convertToLocalConversationItems } from "./converters/toLocalConversationItems.js";

/**
 * Loads a stored conversation that is only read, for example another user's conversation
 * that an organization admin reads in AI Hub.
 *
 * @internal
 */
export interface IGenAIConversationLoader {
    /**
     * Returns the items of the conversation in the order they were created.
     */
    loadItems(options: { signal: AbortSignal }): Promise<IChatConversationItem[]>;
}

/**
 * Puts the items of a read-only conversation into the store, in place of the user's own conversations.
 *
 * @internal
 */
export function* onReadOnlyThreadLoad() {
    const loader: IGenAIConversationLoader = yield getContext("conversationLoader");
    try {
        const [items, cancelledLoad]: [IChatConversationItem[], ReturnType<typeof cancelAsyncAction>] =
            yield race([call(loadItems, loader), take(cancelAsyncAction.type)]);
        if (cancelledLoad) {
            return;
        }

        const conversation = createEmptyConversation();
        yield put(loadConversationsSuccessAction({ conversations: [] }));
        yield put(
            loadConversationSuccessAction({
                currentConversation: conversation,
                conversationItems: convertToLocalConversationItems(items),
            }),
        );
    } catch (e) {
        yield put(loadThreadErrorAction({ error: e as Error }));
    }
}

function* loadItems(loader: IGenAIConversationLoader) {
    const controller = new AbortController();
    try {
        const items: IChatConversationItem[] = yield call([loader, loader.loadItems], {
            signal: controller.signal,
        });
        return items;
    } finally {
        const wasCancelled: boolean = yield cancelled();
        if (wasCancelled) {
            controller.abort();
        }
    }
}
