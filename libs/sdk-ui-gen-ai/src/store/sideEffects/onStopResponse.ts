// (C) 2026 GoodData Corporation

import { type Task } from "redux-saga";
import { call, cancel, fork, getContext } from "redux-saga/effects";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";

export type ConversationEvaluation = {
    task?: Task;
    backendConversationId?: string;
    preparingConversation?: boolean;
    stopRequested?: boolean;
};

export function* onStopResponse(evaluation: ConversationEvaluation) {
    // Persist the newly created thread before Stop can discard its preparation result.
    if (evaluation.preparingConversation) {
        evaluation.stopRequested = true;
        return;
    }
    // Capture before cancellation runs finalizers or the selected conversation changes.
    const backendConversationId = evaluation.backendConversationId;
    if (!evaluation.task?.isRunning()) {
        return;
    }
    yield cancel(evaluation.task);
    if (backendConversationId) {
        // The hook is independent of evaluation/reader cleanup and never blocks local submission.
        yield fork(cancelBackendConversation, backendConversationId);
    }
}

function* cancelBackendConversation(conversationId: string) {
    try {
        const backend: IAnalyticalBackend = yield getContext("backend");
        const workspace: string = yield getContext("workspace");
        const isPreview: boolean | undefined = yield getContext("isPreview");
        const api = backend.workspace(workspace).genAI().getChatConversations({ isPreview });
        yield call([api, api.cancel], conversationId);
    } catch (error) {
        // A failed placeholder hook must not turn a locally stopped response into an error.
        console.error("Failed to cancel backend conversation", error);
    }
}
