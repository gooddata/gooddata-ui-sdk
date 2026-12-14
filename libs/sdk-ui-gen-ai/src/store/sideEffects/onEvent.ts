// (C) 2024-2026 GoodData Corporation

import { call, getContext, select, takeEvery } from "redux-saga/effects";

import { type GenAIChatRoutingUseCase } from "@gooddata/sdk-model";

import { type GenAIAssistantMode } from "../../components/ConfigContext.js";
import {
    type GenAIAgent,
    type IChatConversationErrorContent,
    type IChatConversationLocal,
    type IChatConversationLocalContent,
    type IChatConversationLocalItem,
    type IChatConversationMultipartLocalPart,
} from "../../model.js";
import {
    copyToClipboardAction,
    onDefinitionReceivedAction,
    setAmbientUserContextAction,
    setFullscreenAction,
    setOpenAction,
    setUserContextAction,
} from "../chatWindow/chatWindowSlice.js";
import {
    type ChatAssistantMessageEvent,
    type ChatClarificationQuestion,
    type EventDispatcher,
} from "../events.js";
import { setIsOpened } from "../localStorage.js";
import {
    agentsSelector,
    conversationByIdOrLocalIdSelector,
    conversationMessagesByIdSelector,
    conversationMessagesSelector,
    conversationSelector,
    threadIdSelector,
} from "../messages/messagesSelectors.js";
import {
    clearThreadAction,
    deleteConversationAction,
    deleteConversationFailureAction,
    deleteConversationSuccessAction,
    evaluateMessageCompleteAction,
    evaluateMessageStreamingAction,
    filledFormAction,
    loadConversationSuccessAction,
    newMessageAction,
    pinConversationFailureAction,
    pinConversationSuccessAction,
    renameConversationAction,
    renameConversationFailureAction,
    renameConversationSuccessAction,
    saveVisualizationErrorAction,
    saveVisualizationSuccessAction,
    setCurrentConversationAction,
    setSelectedAgentAction,
    setUserFeedback,
    setUserFeedbackError,
    startNewConversationAction,
    visualizationErrorAction,
} from "../messages/messagesSlice.js";
import { type OptionsDispatcher } from "../options.js";

import { convertToChatClarificationAnswers } from "./converters/toChatClarificationAnswers.js";
import { convertToChatClarificationQuestions } from "./converters/toChatClarificationQuestions.js";
import { waitForAgentsLoad } from "./loadAgents.js";

export function* onEvent() {
    yield takeEvery(setOpenAction.type, onSetOpen);
    yield takeEvery(setFullscreenAction.type, onFullscreenChanged);
    yield takeEvery(setSelectedAgentAction.type, onSelectedAgentChanged);
    yield takeEvery(loadConversationSuccessAction.type, onThreadLoaded);
    yield takeEvery(clearThreadAction.type, onClearThread);
    yield takeEvery(newMessageAction.type, onNewMessage);
    yield takeEvery(evaluateMessageStreamingAction.type, onEvaluateMessageStreaming);
    yield takeEvery(evaluateMessageCompleteAction.type, onEvaluateMessageComplete);
    yield takeEvery(filledFormAction.type, onClarificationQuestionsAnswered);
    yield takeEvery(setUserFeedback.type, onUserFeedback);
    yield takeEvery(setUserFeedbackError.type, onUserFeedbackError);
    yield takeEvery(visualizationErrorAction.type, onVisualizationError);
    yield takeEvery(saveVisualizationErrorAction.type, onSaveVisualizationError);
    yield takeEvery(saveVisualizationSuccessAction.type, onSaveVisualizationSuccess);
    yield takeEvery(onDefinitionReceivedAction.type, onDefinitionReceived);
    yield takeEvery(copyToClipboardAction.type, onCopyToClipboard);
    yield takeEvery(pinConversationSuccessAction.type, onConversationPinUpdated);
    yield takeEvery(pinConversationFailureAction.type, onConversationPinError);
    yield takeEvery(deleteConversationAction.type, onConversationDelete);
    yield takeEvery(deleteConversationSuccessAction.type, onConversationDeletedSuccess);
    yield takeEvery(deleteConversationFailureAction.type, onConversationDeletedError);
    yield takeEvery(renameConversationAction.type, onConversationRename);
    yield takeEvery(renameConversationSuccessAction.type, onConversationRenamedSuccess);
    yield takeEvery(renameConversationFailureAction.type, onConversationRenamedError);
    yield takeEvery(setCurrentConversationAction.type, onConversationChanged);
    yield takeEvery(loadConversationSuccessAction.type, onConversationLoaded);
    yield takeEvery(startNewConversationAction.type, onNewConversationStarted);
    yield takeEvery(setAmbientUserContextAction.type, onAmbientUserContextChanged);
    yield takeEvery(setUserContextAction.type, onUserContextChanged);
}

function* onConversationPinUpdated({
    payload: { conversation, pinned },
}: ReturnType<typeof pinConversationSuccessAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationPinned",
        threadId,
        conversation,
        pinned,
    });
}

function* onConversationPinError({
    payload: { conversation, error },
}: ReturnType<typeof pinConversationFailureAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationPinError",
        threadId,
        conversation,
        error,
    });
}

function* onConversationDelete({ payload: { conversation } }: ReturnType<typeof deleteConversationAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationDelete",
        threadId,
        conversation,
    });
}

function* onConversationDeletedSuccess({
    payload: { conversation },
}: ReturnType<typeof deleteConversationSuccessAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationDeletedSuccess",
        threadId,
        conversation,
    });
}

function* onConversationDeletedError({
    payload: { conversation, error },
}: ReturnType<typeof deleteConversationFailureAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationDeletedError",
        threadId,
        conversation,
        error,
    });
}

function* onConversationRename({
    payload: { conversation, title },
}: ReturnType<typeof renameConversationAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationRename",
        threadId,
        conversation,
        title,
    });
}

function* onConversationRenamedSuccess({
    payload: { conversation, title },
}: ReturnType<typeof renameConversationSuccessAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationRenamedSuccess",
        threadId,
        conversation,
        title,
    });
}

function* onConversationRenamedError({
    payload: { conversation, title, error },
}: ReturnType<typeof renameConversationFailureAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationRenamedError",
        title: title ?? "",
        threadId,
        conversation,
        error,
    });
}

function* onConversationChanged({
    payload: { conversation },
}: ReturnType<typeof setCurrentConversationAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationChanged",
        threadId,
        conversation,
    });
}

function* onConversationLoaded({
    payload: { currentConversation },
}: ReturnType<typeof loadConversationSuccessAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatConversationChanged",
        threadId,
        conversation: currentConversation,
    });
}

// A new conversation has no thread yet; listeners must not keep the one the user just left.
export function* onNewConversationStarted() {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const conversation: IChatConversationLocal | undefined = yield select(conversationSelector);
    if (!conversation) {
        return;
    }

    eventDispatcher.dispatch({
        type: "chatConversationChanged",
        threadId: undefined,
        conversation,
    });
}

function* onSetOpen({ payload: { isOpen } }: ReturnType<typeof setOpenAction>) {
    setIsOpened(isOpen);

    if (isOpen) {
        // Open event is handled once the chat thread is loaded, so that we have the threadId
        return;
    }

    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatClosed",
        threadId,
    });
}

export function* onFullscreenChanged({ payload: { isFullscreen } }: ReturnType<typeof setFullscreenAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const options: OptionsDispatcher = yield getContext("optionsDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();
    const mode: GenAIAssistantMode = isFullscreen ? "fullscreen" : "docked";

    // The store hook sets the mode prop in the options before it dispatches. That change is not reported.
    if (options.getMode() === mode) {
        return;
    }
    options.setMode(mode);

    eventDispatcher.dispatch({
        type: "onModeChange",
        threadId,
        mode,
    });
}

function* onSelectedAgentChanged({
    payload: { previousAgentId, agentId },
}: ReturnType<typeof setSelectedAgentAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "onSelectedAgentAction",
        threadId,
        previousAgentId,
        agentId,
    });
}

function* onThreadLoaded({ payload: { threadId } }: ReturnType<typeof loadConversationSuccessAction>) {
    // Only emit the chatOpened event when we have a real server-side threadId.
    // The cache-restore dispatch uses an empty threadId and should not trigger telemetry.
    if (!threadId) {
        return;
    }
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");

    eventDispatcher.dispatch({
        type: "chatOpened",
        threadId,
    });
}

function* onClearThread(_action: ReturnType<typeof clearThreadAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatReset",
        threadId,
    });
}

export function* onNewMessage({ payload: message }: ReturnType<typeof newMessageAction>) {
    if (message.role !== "user") {
        return;
    }

    const messageContent = message.content as IChatConversationLocalContent;
    if (messageContent.type !== "text" && messageContent.type !== "clarifyingAnswers") {
        return;
    }

    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const conversation: IChatConversationLocal | undefined = yield select(conversationSelector);
    const threadId: string | undefined = yield selectRightThreadId();

    switch (messageContent.type) {
        case "text":
            eventDispatcher.dispatch({
                type: "chatUserMessage",
                threadId,
                ...(conversation ? { conversationId: conversation.localId } : {}),
                question: messageContent.text,
                objects: messageContent.objects ?? [],
            });
            break;
        case "clarifyingAnswers":
            eventDispatcher.dispatch({
                type: "chatUserAnswers",
                threadId,
                ...(conversation ? { conversationId: conversation.localId } : {}),
                interactionId: messageContent.questionsItemId,
                answers: convertToChatClarificationAnswers(messageContent.answers),
            });
            break;
    }
}

export function* onEvaluateMessageComplete({
    payload: {
        assistantMessageId,
        cancelled,
        conversationId,
        threadId: originatingThreadId,
        responseCompleted,
    },
}: ReturnType<typeof evaluateMessageCompleteAction>) {
    const message: MessageInfo | null = yield call(loadMessage, assistantMessageId, conversationId);

    if (!message?.useCase) {
        return;
    }

    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const conversation: IChatConversationLocal | undefined = conversationId
        ? yield select(conversationByIdOrLocalIdSelector, conversationId)
        : undefined;
    const threadId: string | undefined = originatingThreadId || conversation?.id || undefined;
    const agent: GenAIAgent | undefined = yield call(selectRespondingAgent, message, cancelled);

    eventDispatcher.dispatch({
        type: "chatAssistantMessage",
        interactionId: message.id,
        useCase: message.useCase,
        agent,
        skills: message.skills,
        threadId,
        ...(conversationId ? { conversationId: conversation?.localId || conversationId } : {}),
        ...(cancelled ? { cancelled: true } : {}),
        ...(message.error ? { error: message.error } : {}),
        ...(responseCompleted && !cancelled && message.useCase !== "INVALID"
            ? { responseCompleted: true }
            : {}),
    });
}

export function* onEvaluateMessageStreaming({
    payload: { assistantMessageId, conversationId, threadId: originatingThreadId },
}: ReturnType<typeof evaluateMessageStreamingAction>) {
    const message: MessageInfo | null = yield call(loadMessage, assistantMessageId, conversationId);

    if (!message) {
        return;
    }

    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const conversation: IChatConversationLocal | undefined = conversationId
        ? yield select(conversationByIdOrLocalIdSelector, conversationId)
        : undefined;
    const threadId: string | undefined = originatingThreadId || conversation?.id || undefined;

    if (message.skills?.length) {
        const agent: GenAIAgent | undefined = yield call(selectRespondingAgent, message);
        eventDispatcher.dispatch({
            type: "chatAssistantMessage",
            interactionId: message.id,
            threadId,
            useCase: message.useCase ?? "GENERAL",
            agent,
            skills: message.skills,
        });
        return;
    }

    if (message.clarificationQuestions?.length && !message.filled) {
        eventDispatcher.dispatch({
            type: "chatClarificationQuestions",
            interactionId: message.id,
            threadId,
            questions: message.clarificationQuestions,
        });
    }
}

export function* onClarificationQuestionsAnswered({
    payload: { assistantMessageId, responses },
}: ReturnType<typeof filledFormAction>) {
    const message: MessageInfo | null = yield call(loadMessage, assistantMessageId);

    if (!message?.clarificationQuestions?.length) {
        return;
    }

    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatClarificationQuestions",
        interactionId: message.id,
        threadId,
        questions: message.clarificationQuestions,
        responses,
    });
}

function* onUserFeedback({
    payload: { assistantMessageId, feedback, userTextFeedback },
}: ReturnType<typeof setUserFeedback>) {
    const message: MessageInfo | null = yield call(loadMessage, assistantMessageId);

    if (!message) {
        return;
    }

    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatFeedback",
        interactionId: message.id,
        threadId,
        feedback,
        userTextFeedback,
    });
}

function* onUserFeedbackError({
    payload: { assistantMessageId, error },
}: ReturnType<typeof setUserFeedbackError>) {
    const message: MessageInfo | null = yield call(loadMessage, assistantMessageId);

    if (!message) {
        return;
    }

    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatFeedbackError",
        interactionId: message.id,
        threadId,
        errorMessage: error,
    });
}

function* onVisualizationError({
    payload: { errorMessage, errorType },
}: ReturnType<typeof visualizationErrorAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatVisualizationError",
        threadId,
        errorMessage,
        errorType,
    });
}

export function* onSaveVisualizationError({
    payload: { error, conversationId },
}: ReturnType<typeof saveVisualizationErrorAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId(conversationId);

    eventDispatcher.dispatch({
        type: "chatSaveVisualizationError",
        threadId,
        errorMessage: error.message,
        errorType: error.name,
    });
}

export function* onSaveVisualizationSuccess({
    payload: { savedVisualizationId, conversationId },
}: ReturnType<typeof saveVisualizationSuccessAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId(conversationId);

    eventDispatcher.dispatch({
        type: "chatSaveVisualizationSuccess",
        threadId,
        savedVisualizationId,
    });
}

function* onCopyToClipboard({ payload: { content } }: ReturnType<typeof copyToClipboardAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "chatCopyToClipboard",
        threadId,
        content,
    });
}

function* onDefinitionReceived({ payload }: ReturnType<typeof onDefinitionReceivedAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "onDefinitionReceived",
        threadId,
        ...payload,
    });
}

type MessageInfo = {
    id: string;
    localId: string;
    agentId?: string;
    useCase: GenAIChatRoutingUseCase | undefined;
    skills?: ChatAssistantMessageEvent["skills"];
    clarificationQuestions?: ChatClarificationQuestion[];
    filled?: boolean;
    error?: IChatConversationErrorContent;
};

function* selectRespondingAgent(
    message: MessageInfo,
    cancelled = false,
): Generator<unknown, GenAIAgent | undefined> {
    if (!message.agentId) {
        return undefined;
    }

    if (!cancelled && !message.error && message.useCase !== "INVALID") {
        yield call(waitForAgentsLoad);
    }

    const agents: GenAIAgent[] | undefined = yield select(agentsSelector);
    return agents?.find((agent) => agent.id === message.agentId);
}

function* loadMessage(
    assistantMessageId: string,
    conversationId?: string,
): Generator<unknown, MessageInfo | null> {
    const allMessages: IChatConversationLocalItem[] = conversationId
        ? yield select(conversationMessagesByIdSelector, conversationId)
        : yield select(conversationMessagesSelector);
    const message = allMessages.find((m) => m.localId === assistantMessageId);

    return message
        ? {
              id: message.id,
              localId: message.localId,
              agentId: message.agentId,
              useCase: convertMessageTypeTo(message?.content),
              skills: message.content.type === "skillsActivated" ? message.content.skills : undefined,
              clarificationQuestions: convertToChatClarificationQuestions(message.content),
              filled: message.filled,
              error: message.content.type === "error" ? message.content : undefined,
          }
        : null;
}

function convertMessageTypeTo(
    content:
        | IChatConversationLocalItem["content"]
        | IChatConversationLocalContent
        | IChatConversationErrorContent
        | IChatConversationMultipartLocalPart
        | undefined,
): GenAIChatRoutingUseCase {
    switch (content?.type) {
        case "error":
            return "INVALID";
        case "multipart": {
            const cases = content.parts.map((part) => convertMessageTypeTo(part));
            return cases.find((c) => c !== "GENERAL") ?? "GENERAL";
        }
        case "whatIf":
            return "WHAT_IF";
        case "visualization":
            return "CREATE_VISUALIZATION";
        case "kda":
            return "CHANGE_ANALYSIS";
        case "dashboard":
            return "BUILD_DASHBOARD";
        case "alertProposal":
            return "ALERT";
        case "publisherDocument":
        case "publisherDocumentV2":
            return "BUILD_DOCUMENT";
        case "searchResults":
            return "SEARCH_ALL";
        default:
            return "GENERAL";
    }
}

function* onAmbientUserContextChanged({ payload }: ReturnType<typeof setAmbientUserContextAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "onContextChange",
        threadId,
        contextType: "ambient",
        ...payload,
    });
}

function* onUserContextChanged({ payload }: ReturnType<typeof setUserContextAction>) {
    const eventDispatcher: EventDispatcher = yield getContext("eventDispatcher");
    const threadId: string | undefined = yield selectRightThreadId();

    eventDispatcher.dispatch({
        type: "onContextChange",
        threadId,
        contextType: "user",
        ...payload,
    });
}

function* selectRightThreadId(conversationId?: string) {
    if (conversationId) {
        const conversation: IChatConversationLocal | undefined = conversationId
            ? yield select(conversationByIdOrLocalIdSelector, conversationId)
            : undefined;
        return conversation?.id || undefined;
    }
    const conversation: IChatConversationLocal | undefined = yield select(conversationSelector);
    const threadId: string | undefined = conversation
        ? conversation.id || undefined
        : yield select(threadIdSelector);

    return threadId;
}
