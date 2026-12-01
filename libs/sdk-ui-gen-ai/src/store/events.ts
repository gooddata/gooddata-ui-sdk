// (C) 2024-2026 GoodData Corporation

import {
    type IAlertProposal,
    type IChatConversation,
    type IChatConversationVisualisationContent,
} from "@gooddata/sdk-backend-spi";
import { type AgentCustomSkill, type IGenAIUserContext } from "@gooddata/sdk-model";
import { type IAiAssistantDefinitionReceivedPayload } from "@gooddata/sdk-pluggable-application-model";
import { type SdkErrorType } from "@gooddata/sdk-ui";

import { type GenAIAssistantMode } from "../components/ConfigContext.js";
import {
    type GenAIAgent,
    type IChatConversationErrorContent,
    type IChatConversationLocal,
    type TextContentObject,
} from "../model.js";

/**
 * A common event definition for the Chat component.
 * @public
 */
export type BaseEvent = {
    threadId?: string;
};

/**
 * A chat window opened event.
 * @public
 */
export type ChatOpenedEvent = BaseEvent & {
    type: "chatOpened";
};

/**
 * Type guard for the ChatOpenedEvent.
 * @public
 */
export const isChatOpenedEvent = (event: ChatEvent): event is ChatOpenedEvent => {
    return event.type === "chatOpened";
};

/**
 * A chat window closed event.
 * @public
 */
export type ChatClosedEvent = BaseEvent & {
    type: "chatClosed";
};

/**
 * Type guard for the ChatClosedEvent.
 * @public
 */
export const isChatClosedEvent = (event: ChatEvent): event is ChatClosedEvent => {
    return event.type === "chatClosed";
};

/**
 * A chat conversation clearing event.
 * @public
 */
export type ChatResetEvent = BaseEvent & {
    type: "chatReset";
};

/**
 * Type guard for the ChatResetEvent.
 * @public
 */
export const isChatResetEvent = (event: ChatEvent): event is ChatResetEvent => {
    return event.type === "chatReset";
};

/**
 * A chat conversation pinned state change event.
 * @public
 */
export type ChatConversationPinnedEvent = BaseEvent & {
    type: "chatConversationPinned";
    conversation: IChatConversationLocal;
    pinned: boolean;
};

/**
 * Type guard for the ChatConversationPinnedEvent.
 * @public
 */
export const isChatConversationPinnedEvent = (event: ChatEvent): event is ChatConversationPinnedEvent => {
    return event.type === "chatConversationPinned";
};

/**
 * A chat conversation pinned state change error event.
 * @public
 */
export type ChatConversationPinErrorEvent = BaseEvent & {
    type: "chatConversationPinError";
    conversation: IChatConversationLocal;
    error: Error;
};

/**
 * Type guard for the ChatConversationPinnedEvent.
 * @public
 */
export const isChatConversationPinErrorEvent = (event: ChatEvent): event is ChatConversationPinErrorEvent => {
    return event.type === "chatConversationPinError";
};

/**
 * A chat conversation deleted event.
 * @public
 */
export type ChatConversationDeleteEvent = BaseEvent & {
    type: "chatConversationDelete";
    conversation: IChatConversation;
};

/**
 * Type guard for the ChatConversationDeletedEvent.
 * @public
 */
export const isChatConversationDeleteEvent = (event: ChatEvent): event is ChatConversationDeleteEvent => {
    return event.type === "chatConversationDelete";
};

/**
 * A chat conversation deleted success event.
 * @public
 */
export type ChatConversationDeletedSuccessEvent = BaseEvent & {
    type: "chatConversationDeletedSuccess";
    conversation: IChatConversation;
};

/**
 * Type guard for the ChatConversationDeletedEvent.
 * @public
 */
export const isChatConversationDeletedSuccessEvent = (
    event: ChatEvent,
): event is ChatConversationDeletedSuccessEvent => {
    return event.type === "chatConversationDeletedSuccess";
};

/**
 * A chat conversation deleted error event.
 * @public
 */
export type ChatConversationDeletedErrorEvent = BaseEvent & {
    type: "chatConversationDeletedError";
    conversation: IChatConversation;
    error: Error;
};

/**
 * Type guard for the ChatConversationDeletedEvent.
 * @public
 */
export const isChatConversationDeletedErrorEvent = (
    event: ChatEvent,
): event is ChatConversationDeletedErrorEvent => {
    return event.type === "chatConversationDeletedError";
};

/**
 * A chat conversation rename event.
 * @public
 */
export type ChatConversationRenameEvent = BaseEvent & {
    type: "chatConversationRename";
    conversation: IChatConversationLocal;
    title: string;
};

/**
 * Type guard for the ChatConversationRenameEvent.
 * @public
 */
export const isChatConversationRenameEvent = (event: ChatEvent): event is ChatConversationRenameEvent => {
    return event.type === "chatConversationRename";
};

/**
 * A chat conversation renamed success event.
 * @public
 */
export type ChatConversationRenamedSuccessEvent = BaseEvent & {
    type: "chatConversationRenamedSuccess";
    conversation: IChatConversationLocal;
    title: string;
};

/**
 * Type guard for the ChatConversationRenamedSuccessEvent.
 * @public
 */
export const isChatConversationRenamedSuccessEvent = (
    event: ChatEvent,
): event is ChatConversationRenamedSuccessEvent => {
    return event.type === "chatConversationRenamedSuccess";
};

/**
 * A chat conversation renamed error event.
 * @public
 */
export type ChatConversationRenamedErrorEvent = BaseEvent & {
    type: "chatConversationRenamedError";
    conversation: IChatConversationLocal;
    title: string;
    error: Error;
};

/**
 * Type guard for the ChatConversationRenamedErrorEvent.
 * @public
 */
export const isChatConversationRenamedErrorEvent = (
    event: ChatEvent,
): event is ChatConversationRenamedErrorEvent => {
    return event.type === "chatConversationRenamedError";
};

/**
 * A chat user message event.
 * @public
 */
export type ChatUserMessageEvent = BaseEvent & {
    type: "chatUserMessage";
    /**
     * Local conversation ID, which remains stable when a new conversation receives its server-side threadId.
     */
    conversationId?: string;
    question: string;
    objects: TextContentObject[];
};

/**
 * Type guard for the ChatUserMessageEvent.
 * @public
 */
export const isChatUserMessageEvent = (event: ChatEvent): event is ChatUserMessageEvent => {
    return event.type === "chatUserMessage";
};

/**
 * An answer submitted for a clarification question.
 *
 * @public
 */
export type ChatClarificationAnswer = {
    /**
     * Zero-based index of the question.
     */
    questionIndex: number;
    /**
     * Text of the question as presented to the user.
     */
    questionText: string;
    /**
     * Selected answer.
     */
    answer: {
        /**
         * Type of the answer.
         */
        type: "singleChoice";
        /**
         * Zero-based index of the selected option.
         */
        optionIndex: number;
        /**
         * Text of the selected option as presented to the user.
         */
        optionText: string;
    };
};

/**
 * A chat user answers event.
 * @public
 */
export type ChatUserAnswersEvent = BaseEvent & {
    type: "chatUserAnswers";
    /**
     * Local conversation ID, which remains stable when a new conversation receives its server-side threadId.
     */
    conversationId?: string;
    interactionId: string;
    answers: ChatClarificationAnswer[];
};

/**
 * Type guard for the ChatUserAnswersEvent.
 * @public
 */
export const isChatUserAnswersEvent = (event: ChatEvent): event is ChatUserAnswersEvent => {
    return event.type === "chatUserAnswers";
};

/**
 * A chat assistant message event.
 * @public
 */
export type ChatAssistantMessageEvent = BaseEvent & {
    type: "chatAssistantMessage";
    /**
     * The originating conversation ID, when known, including before a backend thread is assigned.
     */
    conversationId?: string;
    interactionId?: string;
    useCase: string;
    /**
     * The responding agent, when known.
     */
    agent?: GenAIAgent;
    /**
     * Whether processing was cancelled before the message completed.
     */
    cancelled?: boolean;
    /**
     * Whether this event marks the end of the full assistant response rather than an intermediate message.
     */
    responseCompleted?: boolean;
    /**
     * Structured prompt failure. Authentication failures use code 401 and reason `NOT_AUTHENTICATED`;
     * permission failures retain code 403 and are not treated as expired sessions.
     */
    error?: IChatConversationErrorContent;
    /**
     * Skills activated while processing the message. Reported as soon as the skill item is streamed
     * and may be repeated when that item completes; activation alone does not mean the response has ended.
     */
    skills?: {
        /**
         * Skill identifier.
         */
        name: AgentCustomSkill;
        /**
         * Skill display title.
         */
        title: string;
    }[];
};

/**
 * Type guard for the ChatAssistantMessageEvent.
 * @public
 */
export const isChatAssistantMessageEvent = (event: ChatEvent): event is ChatAssistantMessageEvent => {
    return event.type === "chatAssistantMessage";
};

/**
 * An update to the current reasoning display title during a streamed response.
 *
 * @remarks
 * Carries the same plain-text heading used by the chat's thinking indicator, not the reasoning body.
 * Repeated titles are omitted. An undefined title clears the indicator when a response starts or
 * finishes, including errors and cancellation. Intermediate assistant messages do not clear it.
 *
 * @public
 */
export type ChatReasoningEvent = BaseEvent & {
    type: "chatReasoning";
    /**
     * Interaction that supplied the title, when available.
     */
    interactionId?: string;
    /**
     * Current display title, or undefined to clear the previous title.
     */
    title?: string;
};

/**
 * Type guard for the ChatReasoningEvent.
 * @public
 */
export const isChatReasoningEvent = (event: ChatEvent): event is ChatReasoningEvent => {
    return event.type === "chatReasoning";
};

/**
 * A chat feedback event.
 * @public
 */
export type ChatFeedbackEvent = BaseEvent & {
    type: "chatFeedback";
    interactionId?: string;
    feedback: "POSITIVE" | "NEGATIVE" | "NONE";
    userTextFeedback?: string;
};

/**
 * Type guard for the ChatFeedbackEvent.
 * @public
 */
export const isChatFeedbackEvent = (event: ChatEvent): event is ChatFeedbackEvent => {
    return event.type === "chatFeedback";
};

/**
 * A chat feedback error event.
 * @public
 */
export type ChatFeedbackErrorEvent = BaseEvent & {
    type: "chatFeedbackError";
    interactionId?: string;
    errorMessage: string;
};

/**
 * Type guard for the ChatFeedbackErrorEvent.
 * @public
 */
export const isChatFeedbackErrorEvent = (event: ChatEvent): event is ChatFeedbackErrorEvent => {
    return event.type === "chatFeedbackError";
};

/**
 * A chat visualization error event.
 * @public
 */
export type ChatVisualizationErrorEvent = BaseEvent & {
    type: "chatVisualizationError";
    errorType: SdkErrorType;
    errorMessage?: string;
};

/**
 * Type guard for the ChatVisualizationErrorEvent.
 * @public
 */
export const isChatVisualizationErrorEvent = (event: ChatEvent): event is ChatVisualizationErrorEvent => {
    return event.type === "chatVisualizationError";
};

/**
 * A chat save visualization error event.
 * @public
 */
export type ChatSaveVisualizationErrorEvent = BaseEvent & {
    type: "chatSaveVisualizationError";
    errorType: string;
    errorMessage?: string;
};

/**
 * Type guard for the ChatVisualizationErrorEvent.
 * @public
 */
export const isChatSaveVisualizationErrorEvent = (
    event: ChatEvent,
): event is ChatSaveVisualizationErrorEvent => {
    return event.type === "chatSaveVisualizationError";
};

/**
 * A chat save visualization success event.
 * @public
 */
export type ChatSaveVisualizationSuccessEvent = BaseEvent & {
    type: "chatSaveVisualizationSuccess";
    savedVisualizationId: string;
};

/**
 * Type guard for the ChatSaveVisualizationSuccessEvent.
 * @public
 */
export const isChatSaveVisualizationSuccessEvent = (
    event: ChatEvent,
): event is ChatSaveVisualizationSuccessEvent => {
    return event.type === "chatSaveVisualizationSuccess";
};

/**
 * A chat copy to clipboard event.
 * @public
 */
export type ChatCopyToClipboardEvent = BaseEvent & {
    type: "chatCopyToClipboard";
    content: string;
};

/**
 * Type guard for the ChatCopyToClipboardEvent.
 * @public
 */
export const isChatCopyToClipboardEvent = (event: ChatEvent): event is ChatCopyToClipboardEvent => {
    return event.type === "chatCopyToClipboard";
};

/**
 * A chat copy to clipboard event.
 * @public
 */
export type ChatConversationChangedEvent = BaseEvent & {
    type: "chatConversationChanged";
    conversation: IChatConversationLocal;
};

/**
 * Type guard for the ChatCopyToClipboardEvent.
 * @public
 */
export const isChatConversationChangedEvent = (event: ChatEvent): event is ChatConversationChangedEvent => {
    return event.type === "chatConversationChanged";
};

/**
 * An event emitted when a definition is received in a live assistant response or replayed from chat history.
 *
 * @remarks
 * The payload fields depend on `definitionType`; not every optional field is populated for every event.
 * The ids, the dashboard draft and the Publisher document drafts are inherited from
 * IAiAssistantDefinitionReceivedPayload, which documents each of them.
 *
 * @public
 */
export type ChatDefinitionReceivedEvent = BaseEvent &
    IAiAssistantDefinitionReceivedPayload & {
        type: "onDefinitionReceived";
        /**
         * Visualization definition, populated when `definitionType` is `visualization`.
         */
        visualization?: NonNullable<IChatConversationVisualisationContent["visualization"]>;
        /**
         * Alert proposal, populated when `definitionType` is `alert`.
         */
        alertProposal?: IAlertProposal;
    };

/**
 * Type guard for the ChatDefinitionReceivedEvent.
 * @public
 */
export const isChatDefinitionReceivedEvent = (event: ChatEvent): event is ChatDefinitionReceivedEvent => {
    return event.type === "onDefinitionReceived";
};

/**
 * A chat mode changed
 * @public
 */
export type ChatModeChangeEvent = BaseEvent & {
    type: "onModeChange";
    mode: GenAIAssistantMode;
};

/**
 * Type guard for the ChatModeChangeEvent.
 * @public
 */
export const isChatModeChangeEvent = (event: ChatEvent): event is ChatModeChangeEvent => {
    return event.type === "onModeChange";
};

/**
 * A chat agent changed
 * @public
 */
export type ChatAgentChangeEvent = BaseEvent & {
    type: "onSelectedAgentAction";
    previousAgentId?: string;
    agentId?: string;
};

/**
 * Type guard for the ChatAgentChangeEvent.
 * @public
 */
export const isChatAgentChangeEvent = (event: ChatEvent): event is ChatAgentChangeEvent => {
    return event.type === "onSelectedAgentAction";
};

/**
 * A chat context change event.
 * @public
 */
export type ChatContextChangeEvent = BaseEvent & {
    type: "onContextChange";
    contextType: "ambient" | "user";
    userContext?: IGenAIUserContext;
    replaceUserContext?: boolean;
};

/**
 * Type guard for the ChatContextChangeEvent.
 * @public
 */
export const isChatContextChangeEvent = (event: ChatEvent): event is ChatContextChangeEvent => {
    return event.type === "onContextChange";
};

/**
 * A clarification question presented by the chat assistant.
 *
 * @public
 */
export type ChatClarificationQuestion = {
    /**
     * Text of the question.
     */
    text: string;
    /**
     * Single-choice control used to answer the question.
     */
    control: {
        /**
         * Type of the clarification control.
         */
        type: "singleChoice";
        /**
         * Options available for the question.
         */
        options: Array<{
            /**
             * Text of the option.
             */
            text: string;
        }>;
    };
};

/**
 * An event emitted when clarification questions are presented, answered, or cancelled.
 *
 * @remarks
 * `responses` is `undefined` when the questions are first presented, contains the selected answers after
 * submission, and is `null` when the user cancels the questions by sending another message.
 *
 * @public
 */
export type ChatClarificationQuestionsEvent = BaseEvent & {
    type: "chatClarificationQuestions";
    interactionId: string;
    questions: ChatClarificationQuestion[];
    responses?: Record<string, string> | null;
};

/**
 * Type guard for the ChatClarificationQuestionsEvent.
 *
 * @public
 */
export const isChatClarificationQuestionsEvent = (
    event: ChatEvent,
): event is ChatClarificationQuestionsEvent => {
    return event.type === "chatClarificationQuestions";
};

/**
 * A union type for all chat events.
 * @public
 */
export type ChatEvent =
    | ChatOpenedEvent
    | ChatClosedEvent
    | ChatResetEvent
    | ChatModeChangeEvent
    | ChatConversationPinnedEvent
    | ChatConversationPinErrorEvent
    | ChatConversationDeleteEvent
    | ChatConversationDeletedSuccessEvent
    | ChatConversationDeletedErrorEvent
    | ChatConversationRenameEvent
    | ChatConversationRenamedSuccessEvent
    | ChatConversationRenamedErrorEvent
    | ChatUserMessageEvent
    | ChatUserAnswersEvent
    | ChatAgentChangeEvent
    | ChatAssistantMessageEvent
    | ChatReasoningEvent
    | ChatFeedbackEvent
    | ChatFeedbackErrorEvent
    | ChatContextChangeEvent
    | ChatCopyToClipboardEvent
    | ChatVisualizationErrorEvent
    | ChatSaveVisualizationErrorEvent
    | ChatSaveVisualizationSuccessEvent
    | ChatConversationChangedEvent
    | ChatDefinitionReceivedEvent
    | ChatClarificationQuestionsEvent;

/**
 * An event handler for the Chat component.
 * @public
 */
export type ChatEventHandler<TEvent extends ChatEvent = any> = {
    /**
     * A guard for a specific event type.
     */
    eval: (event: ChatEvent) => event is TEvent;
    /**
     * Event handler.
     */
    handler: (event: TEvent) => void;
};

/**
 * A dispatcher for chat events.
 * @internal
 */
export class EventDispatcher {
    private handlers: ChatEventHandler[] = [];

    public setHandlers(handlers: ChatEventHandler[]): void {
        this.handlers = handlers;
    }

    public dispatch(event: ChatEvent): void {
        this.handlers.forEach((handler) => {
            if (handler.eval(event)) {
                handler.handler(event);
            }
        });
    }
}
