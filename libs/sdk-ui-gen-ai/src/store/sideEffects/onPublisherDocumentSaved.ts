// (C) 2026 GoodData Corporation

import { call, getContext, select } from "redux-saga/effects";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";

import type { IChatConversationLocal, IChatConversationLocalItem } from "../../model.js";
import {
    PUBLISHER_DOCUMENT_FORMAT,
    findPublisherDocumentPart,
    publisherDocumentPartFormat,
} from "../../publisherDocumentPart.js";
import {
    conversationByIdOrLocalIdSelector,
    conversationMessagesByIdSelector,
} from "../messages/messagesSelectors.js";
import { type publisherDocumentSavedAction } from "../messages/messagesSlice.js";

export function* onPublisherDocumentSaved({ payload }: ReturnType<typeof publisherDocumentSavedAction>) {
    if (payload.documentRef === undefined) {
        return;
    }

    const conversation: IChatConversationLocal | undefined = yield select(
        conversationByIdOrLocalIdSelector,
        payload.conversationId,
    );
    if (!conversation) {
        return;
    }

    const messages: IChatConversationLocalItem[] = yield select(
        conversationMessagesByIdSelector,
        conversation.localId,
    );
    const content = messages.find((message) => message.id === payload.itemId)?.content;
    const part =
        content?.type === "multipart"
            ? findPublisherDocumentPart(content.parts, payload.documentRef)
            : undefined;
    const format = payload.format ?? (part ? publisherDocumentPartFormat(part) : PUBLISHER_DOCUMENT_FORMAT);

    const backend: IAnalyticalBackend = yield getContext("backend");
    const workspace: string = yield getContext("workspace");
    const isPreview: boolean | undefined = yield getContext("isPreview");

    try {
        const thread = backend
            .workspace(workspace)
            .genAI()
            .getChatConversations({ isPreview })
            .getConversationThread(conversation.id);

        // As a saved dashboard does: else gen-ai offers the charts as new again (GDAI-2380).
        for (const { originalInsightId, savedInsightId } of payload.savedInsights ?? []) {
            try {
                yield call(thread.resaveVisualisation.bind(thread), originalInsightId, savedInsightId);
            } catch (error) {
                console.error("Failed to notify GenAI about the saved visualization", error);
            }
        }

        yield call(
            thread.resavePublisherDocument.bind(thread),
            payload.documentRef,
            payload.savedDocumentId,
            {
                format,
            },
        );
    } catch (error) {
        console.error("Failed to notify GenAI about the saved publisher document", error);
    }
}
