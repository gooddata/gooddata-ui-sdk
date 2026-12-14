// (C) 2024-2026 GoodData Corporation

import { type EnhancedStore, configureStore } from "@reduxjs/toolkit";
import { defaultImport } from "default-import";
import defaultReduxSaga from "redux-saga";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";

import {
    chatWindowSliceName,
    chatWindowSliceReducer,
    getInitialChatWindowState,
} from "./chatWindow/chatWindowSlice.js";
import { type EventDispatcher } from "./events.js";
import { messagesSliceName, messagesSliceReducer } from "./messages/messagesSlice.js";
import { type OptionsDispatcher } from "./options.js";
import { queueActivateConversationMiddleware } from "./queues/queue.activateConversationAction.js";
import { queueMiddleware } from "./queues/queue.newMessage.js";
import { type IGenAIConversationLoader } from "./sideEffects/conversationReadOnly.js";
import { rootSaga } from "./sideEffects/index.js";

// There are known compatibility issues between CommonJS (CJS) and ECMAScript modules (ESM).
// In ESM, default exports of CJS modules are wrapped in default properties instead of being exposed directly.
// https://github.com/microsoft/TypeScript/issues/52086#issuecomment-1385978414
const createSagaMiddleware = defaultImport(defaultReduxSaga);

export type GenAiStore = EnhancedStore<{
    [messagesSliceName]: ReturnType<typeof messagesSliceReducer>;
    [chatWindowSliceName]: ReturnType<typeof chatWindowSliceReducer>;
}> & {
    optionsDispatcher: OptionsDispatcher;
};

export const getStore = (
    backend: IAnalyticalBackend,
    workspace: string,
    eventDispatcher: EventDispatcher,
    optionsDispatcher: OptionsDispatcher,
    isPreview: boolean | undefined,
    allowInteractionIntelligence: boolean | undefined,
    conversationLoader?: IGenAIConversationLoader,
): GenAiStore => {
    const sagaMiddleware = createSagaMiddleware({
        context: {
            backend,
            workspace,
            eventDispatcher,
            optionsDispatcher,
            isPreview,
            conversationLoader,
        },
    });
    const store = configureStore({
        reducer: {
            [messagesSliceName]: messagesSliceReducer,
            [chatWindowSliceName]: chatWindowSliceReducer,
        },
        preloadedState: {
            [chatWindowSliceName]: getInitialChatWindowState({ isPreview, allowInteractionIntelligence }),
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                serializableCheck: {
                    ignoredActionPaths: ["payload.error"],
                },
            })
                .prepend(sagaMiddleware as any)
                .prepend(queueActivateConversationMiddleware)
                .prepend(queueMiddleware),
        devTools: {
            name: "GenAI",
        },
    }) as GenAiStore;

    sagaMiddleware.run(rootSaga);

    // Save optionsDispatcher
    store.optionsDispatcher = optionsDispatcher;

    return store;
};
