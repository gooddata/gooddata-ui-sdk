// (C) 2024-2026 GoodData Corporation

import { type Task } from "redux-saga";
import { call, fork, select, take } from "redux-saga/effects";

import { type IChatConversationLocal } from "../../model.js";
import { conversationSelector } from "../messages/messagesSelectors.js";
import { newMessageAction, stopResponseAction } from "../messages/messagesSlice.js";

import { type ConversationEvaluation, onStopResponse } from "./onStopResponse.js";
import { onUserMessage } from "./onUserMessage.js";

export function* watchConversationEvaluations() {
    const evaluations = new Map<string, ConversationEvaluation>();
    while (true) {
        const action: ReturnType<typeof newMessageAction> | ReturnType<typeof stopResponseAction> =
            yield take([newMessageAction.type, stopResponseAction.type]);
        // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
        if (stopResponseAction.match(action)) {
            const evaluation = evaluations.get(action.payload.conversationLocalId);
            if (evaluation) {
                // Preparation keeps ownership until the new backend thread is persisted locally.
                if (!evaluation.preparingConversation) {
                    evaluations.delete(action.payload.conversationLocalId);
                }
                yield fork(onStopResponse, evaluation);
            }
        } else {
            const conversation: IChatConversationLocal | undefined = yield select(conversationSelector);
            if (!conversation || evaluations.has(conversation.localId)) {
                continue;
            }
            const evaluation: ConversationEvaluation = {
                backendConversationId: conversation.id || undefined,
                preparingConversation: !conversation.id,
            };
            evaluations.set(conversation.localId, evaluation);
            const task: Task = yield fork(function* () {
                try {
                    yield call(onUserMessage, action, evaluation);
                } finally {
                    if (evaluations.get(conversation.localId) === evaluation) {
                        evaluations.delete(conversation.localId);
                    }
                }
            });
            evaluation.task = task;
        }
    }
}
