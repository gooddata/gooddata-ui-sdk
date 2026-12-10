// (C) 2024-2026 GoodData Corporation

import { put } from "redux-saga/effects";

import {
    type IChatConversationContent,
    type IChatConversationMultipartPart,
    isChatConversationAlertProposalContent,
    isChatConversationDashboardContent,
    isChatConversationMultipartContent,
    isChatConversationPublisherDocumentContent,
    isChatConversationPublisherDocumentContentV2,
    isChatConversationVisualisationContent,
} from "@gooddata/sdk-backend-spi";

import { type IChatConversationLocalItem } from "../../model.js";
import { onDefinitionReceivedAction } from "../chatWindow/chatWindowSlice.js";

/**
 * Notify the store that a definition was received.
 * @internal
 */
export function* notifyDefinitionReceived(
    items: IChatConversationLocalItem | IChatConversationLocalItem[],
    conversationId: string,
) {
    const itemsArray = Array.isArray(items) ? items : [items];

    function* processContent(
        item: IChatConversationLocalItem,
        content: IChatConversationMultipartPart | IChatConversationContent,
        interactionId: string,
    ): Generator {
        const multipartContent = content as IChatConversationMultipartPart;
        const normalContent = content as IChatConversationContent;

        if (isChatConversationMultipartContent(normalContent)) {
            for (const part of normalContent.parts) {
                yield* processContent(item, part, interactionId);
            }
        } else if (isChatConversationDashboardContent(multipartContent) && multipartContent.dashboard) {
            yield put(
                onDefinitionReceivedAction({
                    conversationId,
                    interactionId,
                    itemId: item.id,
                    agentId: item.agentId,
                    definitionType: "dashboard",
                    dashboard: multipartContent.dashboard,
                    insights: multipartContent.insights ?? [],
                }),
            );
        } else if (
            isChatConversationPublisherDocumentContent(multipartContent) &&
            multipartContent.publisherDocument
        ) {
            yield put(
                onDefinitionReceivedAction({
                    conversationId,
                    interactionId,
                    itemId: item.id,
                    agentId: item.agentId,
                    definitionType: "publisherDocument",
                    publisherDocument: multipartContent.publisherDocument,
                    documentRef: multipartContent.ref ?? undefined,
                    refines: multipartContent.refines ?? undefined,
                    reworksOpenDocument: multipartContent.reworksOpenDocument === true,
                    baseDocumentId: multipartContent.baseDocumentId ?? undefined,
                }),
            );
        } else if (
            isChatConversationPublisherDocumentContentV2(multipartContent) &&
            multipartContent.publisherDocument
        ) {
            yield put(
                onDefinitionReceivedAction({
                    conversationId,
                    interactionId,
                    itemId: item.id,
                    agentId: item.agentId,
                    definitionType: "publisherDocumentV2",
                    publisherDocumentV2: multipartContent.publisherDocument,
                    insights: multipartContent.insights ?? [],
                    documentRef: multipartContent.ref ?? undefined,
                    refines: multipartContent.refines ?? undefined,
                    reworksOpenDocument: multipartContent.reworksOpenDocument === true,
                    baseDocumentId: multipartContent.baseDocumentId ?? undefined,
                }),
            );
        } else if (
            isChatConversationVisualisationContent(multipartContent) &&
            multipartContent.visualization
        ) {
            yield put(
                onDefinitionReceivedAction({
                    conversationId,
                    interactionId,
                    itemId: item.id,
                    agentId: item.agentId,
                    definitionType: "visualization",
                    visualization: multipartContent.visualization,
                }),
            );
        } else if (
            isChatConversationAlertProposalContent(multipartContent) &&
            multipartContent.alertProposal
        ) {
            yield put(
                onDefinitionReceivedAction({
                    conversationId,
                    interactionId,
                    itemId: item.id,
                    agentId: item.agentId,
                    definitionType: "alert",
                    alertProposal: multipartContent.alertProposal,
                }),
            );
        }
    }

    for (const item of itemsArray) {
        const interactionId = item.responseId;
        yield* processContent(
            item,
            item.content as IChatConversationMultipartPart | IChatConversationContent,
            interactionId,
        );
    }
}
