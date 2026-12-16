// (C) 2024-2026 GoodData Corporation

// oxlint-disable no-barrel-files/no-barrel-files

/**
 * This package provides React components for GoodData's GenAI features.
 * @packageDocumentation
 * @beta
 */

export {
    CopilotHandler,
    useCopilotSnapshot,
    createCopilotState,
    transitionCopilot,
    selectCopilotGenerationPending,
    selectCopilotStatus,
    selectCopilotReasoningTitle,
    selectCopilotSource,
    CopilotBuildType,
    type CopilotStatus,
    type CopilotInput,
    type ICopilotTarget,
    type ICopilotContext,
    type ICopilotScope,
    type ICopilotSource,
    type ICopilotApplicationSource,
    type ICopilotInteraction,
    type ICopilotRequest,
    type ICopilotApplication,
    type ICopilotSnapshot,
    type ICopilotRegistration,
    type ICopilotConfiguration,
} from "./copilot.js";
export {
    CopilotInteractionComposing,
    type ICopilotInteractionComposingProps,
} from "./copilot/CopilotInteractionComposing.js";
export {
    CopilotInteractionComposingWithHandler,
    type ICopilotInteractionComposingWithHandlerProps,
} from "./copilot/CopilotInteractionComposingWithHandler.js";
export { useDashboardCopilot, type IUseDashboardCopilotResult } from "./copilot/useDashboardCopilot.js";

export {
    GenAIChat,
    GenAIAssistant,
    type GenAIChatProps,
    type GenAIAssistantProps,
} from "./components/GenAIChat.js";
export { GenAIConversations, type GenAIConversationsProps } from "./components/GenAiConversations.js";
export { GenAiStore, type GenAiStoreProps } from "./components/GenAiStore.js";
export {
    GenAiKeyDriverAnalysis,
    type GenAiKeyDriverAnalysisProps,
} from "./components/GenAiKeyDriverAnalysis.js";
export {
    useDrillKeyDriverAnalysis,
    type IUseDrillKeyDriverAnalysisOptions,
    type IUseDrillKeyDriverAnalysisResult,
} from "./keyDriverAnalysis/useDrillKeyDriverAnalysis.js";
export {
    makeUserItem,
    makeAssistantItem,
    type TextContentObject,
    type IChatConversationLocalContent,
    type IChatConversationLocalItem,
    type IChatConversationErrorContent,
    type IChatConversationMultipartLocalPart,
    type IChatConversationLocal,
    type IChatConversationSystemContent,
    type GenAIAgent,
} from "./model.js";
export {
    type ChatEventHandler,
    type BaseEvent,
    type ChatAssistantMessageEvent,
    type ChatReasoningEvent,
    type ChatUserMessageEvent,
    type ChatClosedEvent,
    type ChatOpenedEvent,
    type ChatResetEvent,
    type ChatFeedbackEvent,
    type ChatFeedbackErrorEvent,
    type ChatEvent,
    type ChatVisualizationErrorEvent,
    type ChatSaveVisualizationErrorEvent,
    type ChatSaveVisualizationSuccessEvent,
    type ChatCopyToClipboardEvent,
    type ChatConversationPinnedEvent,
    type ChatConversationPinErrorEvent,
    type ChatConversationDeleteEvent,
    type ChatConversationDeletedSuccessEvent,
    type ChatConversationDeletedErrorEvent,
    type ChatConversationRenameEvent,
    type ChatConversationRenamedSuccessEvent,
    type ChatConversationRenamedErrorEvent,
    type ChatConversationChangedEvent,
    type ChatDefinitionReceivedEvent,
    type ChatModeChangeEvent,
    type ChatAgentChangeEvent,
    type ChatContextChangeEvent,
    type ChatClarificationAnswer,
    type ChatClarificationQuestion,
    type ChatClarificationQuestionsEvent,
    type ChatUserAnswersEvent,
    isChatAssistantMessageEvent,
    isChatReasoningEvent,
    isChatUserMessageEvent,
    isChatClosedEvent,
    isChatOpenedEvent,
    isChatResetEvent,
    isChatFeedbackEvent,
    isChatFeedbackErrorEvent,
    isChatVisualizationErrorEvent,
    isChatSaveVisualizationErrorEvent,
    isChatSaveVisualizationSuccessEvent,
    isChatCopyToClipboardEvent,
    isChatConversationPinnedEvent,
    isChatConversationPinErrorEvent,
    isChatConversationDeleteEvent,
    isChatConversationDeletedErrorEvent,
    isChatConversationDeletedSuccessEvent,
    isChatConversationRenameEvent,
    isChatConversationRenamedSuccessEvent,
    isChatConversationRenamedErrorEvent,
    isChatConversationChangedEvent,
    isChatDefinitionReceivedEvent,
    isChatModeChangeEvent,
    isChatAgentChangeEvent,
    isChatContextChangeEvent,
    isChatClarificationQuestionsEvent,
    isChatUserAnswersEvent,
} from "./store/events.js";

export {
    clearThreadAction,
    newMessageAction,
    startNewConversationAction,
    setCurrentConversationAction,
    setSelectedAgentAction,
    setSelectedEffortAction,
    renameConversationAction,
    deleteConversationAction,
    pinConversationAction,
    publisherDocumentSavedAction,
    dashboardSavedAction,
} from "./store/messages/messagesSlice.js";
export {
    setFullscreenAction,
    setUserContextAction,
    setAmbientUserContextAction,
} from "./store/chatWindow/chatWindowSlice.js";
export {
    type LinkHandlerEvent,
    type ExternalLinkHandlerEvent,
    type DashboardProposalOpenEvent,
    isDashboardProposalOpenEvent,
    type GenAIAssistantMode,
    type GenAIAssistantDisplayMode,
    type GenAIAssistantInputVariant,
} from "./components/ConfigContext.js";
export { type IChatMessagesGroup } from "./components/utils/groupUtility.js";
export { useGenAiChatAvailability } from "./hooks/useGenAiChatAvailability.js";
export { useGenAiDispatcher } from "./hooks/useGenAiDispatcher.js";
export {
    useGenAiConversations,
    useGenAiCurrentConversation,
    useGenAiConversationsLoaded,
} from "./hooks/useGenAiSelectors.js";
export { useGenAiConversationStatus } from "./hooks/useGenAiConversationStatus.js";
export { useGenAiStopResponse } from "./hooks/useGenAiStopResponse.js";
export {
    type GenAiConversationStatus,
    type GenAiConversationAnswerStatus,
} from "./store/messages/messagesSelectors.js";

//interaction intelligence

export {
    GenAiInteractionIntelligence,
    type IGenAiInteractionIntelligenceProps,
} from "./components/intelligence/GenAiInteractionIntelligence.js";
export { type InteractionIntelligenceMode } from "./components/intelligence/data/types.js";

//customization

export { DefaultLandingScreen, type LandingScreenProps } from "./components/customized/LandingScreen.js";
export {
    DefaultLandingTitle,
    DefaultLandingTitleAscent,
    type ILandingTitleProps,
} from "./components/customized/LandingTitle.js";
export {
    DefaultLandingQuestion,
    type ILandingQuestionProps,
} from "./components/customized/LandingQuestion.js";
export {
    DefaultLandingQuestions,
    DefaultLandingContainer,
    type ILandingContentProps,
} from "./components/customized/LandingContainer.js";
export { DefaultAgentItem } from "./components/customized/AgentItem.js";
export { DefaultDisclaimer } from "./components/customized/Disclaimer.js";
export { DefaultSendButton } from "./components/customized/SendButton.js";
export {
    type IGenAIAssistantSlots,
    type IGenAIAssistantLandingScreenProps,
    type IGenAIAssistantDisclaimerProps,
    type IGenAIAssistantSendButtonProps,
    type IGenAIAssistantAgentItemProps,
    type IGenAIAssistantConversationItemProps,
    type IGenAIAssistantConversationDrawerHeaderProps,
    type IGenAIAssistantConversationHeaderProps,
    type IGenAIAssistantConversationFooterProps,
    type IGenAIAssistantConversationDateGroupingProps,
    type IGenAIAssistantConversationRenameDialogProps,
    type IGenAIAssistantConversationDeleteDialogProps,
    type IGenAIAssistantUserMessageProps,
    type IGenAIAssistantAssistantMessageProps,
    type IGenAIAssistantMessageTextContentProps,
    type IGenAIAssistantMessageErrorContentProps,
    type IGenAIAssistantMessageReasoningContentProps,
    type IGenAIAssistantMessageMultipartContentProps,
    type IGenAIAssistantFollowUpButtonsProps,
    type IGenAIAssistantFollowUpQuestionProps,
    type IGenAIAssistantFeedbackProps,
    type IGenAIAssistantAgentChooserProps,
    type IGenAIAssistantConversationVisualisationProps,
    type IGenAIAssistantConversationVisualizationContentProps,
    type IGenAIAssistantConversationKdaContentProps,
    type IGenAIAssistantVisualizationMenuProps,
    type IGenAIAssistantVisualizationMenuItem,
} from "./components/customized/types.js";

export { type IWhatIfRenderableScenario } from "./whatIf/whatIfMapping.js";

export { DefaultAssistantMessage } from "./components/customized/AssistantMessage.js";
export { DefaultMessageErrorContent } from "./components/customized/MessageErrorContent.js";
export { DefaultConversationVisualizationBody } from "./components/customized/ConversationVisualizationBody.js";
export { DefaultConversationVisualizationContent } from "./components/customized/ConversationVisualizationContent.js";
export { DefaultVisualizationMenu } from "./components/customized/VisualizationMenu.js";
export { DefaultConversationKdaContent } from "./components/customized/ConversationKdaContent.js";
export { DefaultMessageMultipartContent } from "./components/customized/MessageMultipartContent.js";
export { DefaultMessageReasoningContent } from "./components/customized/MessageReasoningContent.js";
export { DefaultMessageTextContent } from "./components/customized/MessageTextContent.js";
export { DefaultUserMessage } from "./components/customized/UserMessage.js";
export { DefaultConversationItem } from "./components/customized/ConversationItem.js";
export { DefaultConversationDrawerHeader } from "./components/customized/ConversationDrawerHeader.js";
export { DefaultConversationHeader } from "./components/customized/ConversationHeader.js";
export { DefaultConversationFooter } from "./components/customized/ConversationFooter.js";
export { DefaultConversationDateGrouping } from "./components/customized/ConversationDateGrouping.js";
export { DefaultConversationRenameDialog } from "./components/customized/ConversationRenameDialog.js";
export { DefaultConversationDeleteDialog } from "./components/customized/ConversationDeleteDialog.js";
export { DefaultFollowUpButtons } from "./components/customized/FollowUpButtons.js";
export { DefaultFollowUpQuestion } from "./components/customized/FollowUpQuestion.js";
export { DefaultFeedback } from "./components/customized/Feedback.js";
export { DefaultAgentChooser } from "./components/customized/AgentChooser.js";
