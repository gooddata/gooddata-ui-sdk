// (C) 2024-2026 GoodData Corporation

import { call, fork, getContext, takeEvery, takeLatest, takeLeading } from "redux-saga/effects";

import {
    initContextObjectsAction,
    loadContextObjectsNextPageAction,
    loadDataAction,
    setContextObjectsSearchAction,
    setOpenAction,
} from "../chatWindow/chatWindowSlice.js";
import {
    clearThreadAction,
    dashboardSavedAction,
    deleteConversationAction,
    evaluateMessageCompleteAction,
    evaluateMessageUpdateAction,
    loadThreadAction,
    newMessageAction,
    pinConversationAction,
    publisherDocumentSavedAction,
    renameConversationAction,
    saveVisualisationRenderStatusAction,
    saveVisualizationAction,
    saveVisualizationSuccessAction,
    setCurrentConversationAction,
    setUserFeedback,
    setVerboseAction,
} from "../messages/messagesSlice.js";

import { type IGenAIConversationLoader, onReadOnlyThreadLoad } from "./conversationReadOnly.js";
import { onConversationActivity } from "./conversationSession.js";
import { loadAgents, loadAgentsInternal } from "./loadAgents.js";
import { loadCatalogItems, loadCatalogItemsInternal } from "./loadCatalogItems.js";
import { loadColorPalette } from "./loadColorPalette.js";
import {
    initContextObjects,
    loadContextObjectsNextPage,
    reloadContextObjects,
} from "./loadContextObjects.js";
import { loadLlmProvider } from "./loadLlmProvider.js";
import { loadSettings } from "./loadSettings.js";
import { onChatOpenSync } from "./onChatOpenSync.js";
import { onConversationDelete } from "./onConversationDelete.js";
import { onConversationPin } from "./onConversationPin.js";
import { onConversationRename } from "./onConversationRename.js";
import { onDashboardSaved } from "./onDashboardSaved.js";
import { onEvent } from "./onEvent.js";
import { onPublisherDocumentSaved } from "./onPublisherDocumentSaved.js";
import { onThreadClear } from "./onThreadClear.js";
import { onThreadLoad } from "./onThreadLoad.js";
import { onUserFeedback } from "./onUserFeedback.js";
import { onUserMessageUpdate } from "./onUserMessageUpdate.js";
import { onVerboseStore } from "./onVerboseStore.js";
import { onVisualisationRender } from "./onVisualisationRender.js";
import { onVisualizationSave } from "./onVisualizationSave.js";
import { onVisualizationSuccessSave } from "./onVisualizationSuccessSave.js";
import { watchConversationEvaluations } from "./watchConversationEvaluations.js";

/**
 * One saga to rule them all.
 * @internal
 */
export function* rootSaga() {
    const conversationLoader: IGenAIConversationLoader | undefined = yield getContext("conversationLoader");
    // A read-only conversation comes from its loader, not from the user's own conversations.
    yield takeLatest(loadThreadAction.type, conversationLoader ? onReadOnlyThreadLoad : onThreadLoad);
    yield takeLatest(clearThreadAction.type, onThreadClear);
    // Re-sync the active conversation with the backend when the chat is (re)opened so that
    // a conversation started/switched on another host micro-frontend is reflected without reload.
    yield takeLatest(setOpenAction.type, onChatOpenSync);
    yield fork(watchConversationEvaluations);
    //messages API
    yield takeEvery(setUserFeedback.type, onUserFeedback);
    yield takeEvery(saveVisualizationAction.type, onVisualizationSave);
    yield takeEvery(saveVisualizationSuccessAction.type, onVisualizationSuccessSave);
    yield takeEvery(dashboardSavedAction.type, onDashboardSaved);
    yield takeEvery(publisherDocumentSavedAction.type, onPublisherDocumentSaved);
    yield takeEvery(saveVisualisationRenderStatusAction.type, onVisualisationRender);
    //conversations API
    yield takeEvery(pinConversationAction.type, onConversationPin);
    yield takeEvery(renameConversationAction.type, onConversationRename);
    yield takeEvery(deleteConversationAction.type, onConversationDelete);
    yield takeEvery(evaluateMessageUpdateAction.type, onUserMessageUpdate);
    //context chooser
    yield takeLeading(initContextObjectsAction.type, initContextObjects);
    yield takeEvery(loadContextObjectsNextPageAction.type, loadContextObjectsNextPage);
    yield takeLatest(setContextObjectsSearchAction.type, reloadContextObjects);
    //others
    yield takeEvery(setVerboseAction.type, onVerboseStore);
    yield takeEvery(
        [newMessageAction.type, evaluateMessageCompleteAction.type, setCurrentConversationAction.type],
        onConversationActivity,
    );
    yield takeLatest([setOpenAction.type, loadDataAction.type], loadLlmProvider);
    yield takeLeading(setOpenAction.type, loadAgents);
    yield takeLeading(setOpenAction.type, loadCatalogItems);
    yield takeLeading(loadDataAction.type, loadAgentsInternal);
    yield takeLeading(loadDataAction.type, loadCatalogItemsInternal);
    yield fork(onEvent);
    //load data
    yield call(loadColorPalette);
    yield call(loadSettings);
}
