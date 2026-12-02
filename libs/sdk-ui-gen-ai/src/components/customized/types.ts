// (C) 2024-2026 GoodData Corporation

import {
    type AriaAttributes,
    type ComponentType,
    type KeyboardEvent,
    type MouseEvent,
    type ReactNode,
} from "react";

import {
    type IChatConversationVisualisationContent,
    type IChatKdaDefinition,
    type IChatSuggestion,
    type IUserWorkspaceSettings,
} from "@gooddata/sdk-backend-spi";
import {
    type GenAIChatEffort,
    type IColorPalette,
    type IExecutionConfig,
    type ISeparators,
} from "@gooddata/sdk-model";
import { type GoodDataSdkError, type IDrillEvent } from "@gooddata/sdk-ui";
import { type IDashboardKeyDriverCombinationItem } from "@gooddata/sdk-ui-dashboard";
import {
    type ISlotProps,
    type IUiMenuGroupItemProps,
    type IUiMenuInteractiveItemProps,
    type IUiMenuInteractiveItemWrapperProps,
    type IUiMenuItem,
} from "@gooddata/sdk-ui-kit";

import {
    type GenAIAgent,
    type IChatConversationErrorContent,
    type IChatConversationLocal,
    type IChatConversationLocalItem,
    type IChatConversationMultipartLocalPart,
    type TextContentObject,
} from "../../model.js";
import { type IWhatIfRenderableScenario } from "../../whatIf/whatIfMapping.js";
import { type IChatMessagesGroup } from "../utils/groupUtility.js";

/**
 * Properties for the LandingScreen slot.
 * @public
 */
export type IGenAIAssistantLandingScreenProps = {
    /**
     * Whether the chat is in fullscreen mode.
     */
    isFullscreen?: boolean;
    /**
     * Whether the chat is in big screen mode (greater or equal to md)
     */
    isBigScreen?: boolean;
    /**
     * Whether the chat is in small screen mode (less than md)
     */
    isSmallScreen?: boolean;
};

/**
 * Properties for the Disclaimer slot.
 * @public
 */
export type IGenAIAssistantDisclaimerProps = Record<string, never>;

/**
 * Properties for the SendButton slot.
 * @public
 */
export type IGenAIAssistantSendButtonProps = {
    /**
     * Whether sending is disabled, including when the input is empty or the assistant is busy.
     */
    isDisabled: boolean;
    /**
     * Always false when this slot is rendered. During response generation, the built-in Stop control
     * replaces the SendButton slot; this property does not report generation state.
     */
    isInProgress: boolean;
    /**
     * Sends the current input. Does nothing while sending is disabled or agent selection is loading.
     */
    onClick: () => void;
};

/**
 * Properties for the AgentItem slot.
 * @public
 */
export type IGenAIAssistantAgentItemProps = {
    /**
     * The agent to render.
     */
    agent: GenAIAgent;
    /**
     * Whether the agent is currently selected.
     */
    isSelected: boolean;
    /**
     * Props to pass to the underlying UiMenuInteractiveItemWrapper.
     */
    menuItemProps?: IUiMenuInteractiveItemWrapperProps;
    /**
     * The content to render inside the item.
     */
    Content?: ComponentType<IUiMenuInteractiveItemProps>;
};

/**
 * Properties for the ConversationItem slot.
 * @alpha
 */
export type IGenAIAssistantConversationItemProps = {
    /**
     * The conversation represented by the item.
     */
    conversation: IChatConversationLocal;
    /**
     * Props to pass to the underlying UiMenuInteractiveItemWrapper.
     */
    menuItemProps: IUiMenuInteractiveItemWrapperProps;
};

/**
 * Properties for the ConversationDrawerHeader slot.
 * @alpha
 */
export type IGenAIAssistantConversationDrawerHeaderProps = {
    /**
     * Title displayed in the conversations drawer header.
     */
    title: string;
};

/**
 * Properties for the ConversationHeader slot.
 * @alpha
 */
export type IGenAIAssistantConversationHeaderProps = {
    /**
     * Identifier of the conversations list.
     */
    id: string;
    /**
     * Conversations list items.
     */
    listItems: IUiMenuItem[];
};

/**
 * Properties for the ConversationFooter slot.
 * @alpha
 */
export type IGenAIAssistantConversationFooterProps = {
    /**
     * Identifier of the conversations list.
     */
    id: string;
    /**
     * Conversations list items.
     */
    listItems: IUiMenuItem[];
};

/**
 * Properties for the ConversationDateGrouping slot.
 * @alpha
 */
export type IGenAIAssistantConversationDateGroupingProps = {
    /**
     * Props to pass to the underlying UiMenuGroupItem component.
     */
    menuGroupItemProps: IUiMenuGroupItemProps;
};

/**
 * Properties for the ConversationRenameDialog slot.
 * @alpha
 */
export type IGenAIAssistantConversationRenameDialogProps = {
    /**
     * The conversation to be renamed.
     */
    conversation: IChatConversationLocal;
    /**
     * Callback invoked when the conversation rename is confirmed.
     */
    onRename: (name: string) => void;
    /**
     * Callback invoked when the dialog is closed or cancelled.
     */
    onClose: () => void;
    /**
     * Optional custom title for the dialog.
     */
    title?: string;
    /**
     * Optional custom label for the input field.
     */
    label?: string;
    /**
     * Optional custom text for the submit button.
     */
    submitButtonText?: string;
    /**
     * Optional custom text for the cancel button.
     */
    cancelButtonText?: string;
};

/**
 * Properties for the ConversationDeleteDialog slot.
 * @alpha
 */
export type IGenAIAssistantConversationDeleteDialogProps = {
    /**
     * The conversation to be deleted.
     */
    conversation: IChatConversationLocal;
    /**
     * Callback invoked when the conversation deletion is confirmed.
     */
    onDelete: () => void;
    /**
     * Callback invoked when the dialog is closed or cancelled.
     */
    onClose: () => void;
    /**
     * Optional custom title for the dialog.
     */
    title?: string;
    /**
     * Optional custom body/message for the dialog.
     * Name is cleared conversation name
     */
    body?: (props: { name: string }) => ReactNode;
    /**
     * Optional custom text for the submit button.
     */
    submitButtonText?: string;
    /**
     * Optional custom text for the cancel button.
     */
    cancelButtonText?: string;
};

/**
 * Properties for the UserMessage slot.
 * @alpha
 */
export type IGenAIAssistantUserMessageProps = {
    /**
     * The message to render.
     */
    message: IChatConversationLocalItem;
    /**
     * The groups of messages in the conversation.
     */
    groups: IChatMessagesGroup[];
    /**
     * Whether the message is the last one in the conversation.
     */
    isLast?: boolean;
};

/**
 * Properties for the AssistantMessage slot.
 * @alpha
 */
export type IGenAIAssistantAssistantMessageProps = {
    /**
     * The message to render.
     */
    message: IChatConversationLocalItem;
    /**
     * The groups of messages in the conversation.
     */
    groups: IChatMessagesGroup[];
    /**
     * Whether the message is the last one in the conversation.
     */
    isLast?: boolean;
};

/**
 * Properties for the MessageTextContent slot.
 * @alpha
 */
export type IGenAIAssistantMessageTextContentProps = {
    /**
     * The text to render.
     */
    text: string;
    /**
     * Whether to render Markdown formatting. False for user messages, true for assistant messages.
     * Reference chips are rendered in both modes. Defaults to true.
     */
    useMarkdown?: boolean;
    /**
     * The objects to render as links in the text.
     */
    objects: TextContentObject[];
    /**
     * Whether the message is still loading.
     */
    isLoading?: boolean;
};

/**
 * Properties for the MessageErrorContent slot.
 * @alpha
 */
export type IGenAIAssistantMessageErrorContentProps = IChatConversationErrorContent & {
    /**
     * Whether the message is still loading.
     */
    isLoading?: boolean;
};

/**
 * Properties for the MessageReasoningContent slot.
 * @alpha
 */
export type IGenAIAssistantMessageReasoningContentProps = {
    /**
     * The summary of the reasoning.
     */
    summary: string;
    /**
     * The objects to render as links in the reasoning.
     */
    objects: TextContentObject[];
    /**
     * Reasoning-group duration in milliseconds, matching the reasoning header. Calculated from
     * the last message timestamps of this group and the preceding group, including grouped tool
     * activity but excluding answer generation. Available during streaming and after reloading
     * conversation history; undefined when the required group timestamps are unavailable.
     */
    durationMs?: number;
    /**
     * The user-selected agent recorded for this message, not an internally routed sub-agent.
     * Undefined when the message does not carry an agent ID; independent of the conversation's
     * current agent selection.
     */
    agent?: {
        /**
         * The agent ID recorded on the message.
         */
        id: string;
        /**
         * The agent's current display name, resolved from the loaded agent list when available.
         */
        name?: string;
    };
    /**
     * Whether the message is still loading.
     */
    isLoading?: boolean;
};

/**
 * Properties for the MessageMultipartContent slot.
 * @alpha
 */
export type IGenAIAssistantMessageMultipartContentProps = {
    /**
     * The message containing the multipart content.
     */
    message: IChatConversationLocalItem;
    /**
     * The parts of the multipart content.
     */
    parts: IChatConversationMultipartLocalPart[];
    /**
     * The references to metadata objects.
     */
    references: TextContentObject[];
    /**
     * Whether the message is the last one in the conversation.
     */
    isLast?: boolean;
};

/**
 * Properties for the ConversationVisualizationContent slot.
 * @alpha
 */
export type IGenAIAssistantConversationVisualizationContentProps = {
    /**
     * The message containing the visualization content.
     */
    message: IChatConversationLocalItem;
    /**
     * The multipart part containing the visualization.
     */
    part: IChatConversationMultipartLocalPart;
    /**
     * The what-if scenario context for this visualization.
     */
    scenario?: IWhatIfRenderableScenario;
    /**
     * The visualization payload to render.
     */
    visualization: NonNullable<IChatConversationVisualisationContent["visualization"]>;
    /**
     * Additional CSS class name.
     */
    className?: string;
    /**
     * Control visibility of the visualization menu items.
     */
    menuItems?: {
        /**
         * Whether the save action is shown in the visualization menu.
         */
        save?: boolean;
        /**
         * Whether the open-in-analyze action is shown in the visualization menu.
         */
        openInAnalyze?: boolean;
        /**
         * Whether the copy-link action is shown in the visualization menu.
         */
        copyLink?: boolean;
    };
    /**
     * Controls whether key driver analysis (explain on charts) is enabled.
     * When undefined, defaults to whether KeyDriverAnalysis is mounted and the enableChangeAnalysis setting is active.
     */
    enableKeyDriverAnalysis?: boolean;
};

/**
 * Properties for the ConversationVisualizationBody slot.
 * @alpha
 */
export type IGenAIAssistantConversationVisualisationProps = {
    /**
     * The message containing the visualization.
     */
    message: IChatConversationLocalItem;
    /**
     * The visualization payload to render.
     */
    visualization: NonNullable<IChatConversationVisualisationContent["visualization"]>;
    /**
     * The color palette for the visualization.
     */
    colorPalette?: IColorPalette;
    /**
     * The number separators for the visualization.
     */
    separators?: ISeparators;
    /**
     * Execution configuration, including any what-if scenario overrides.
     */
    execConfig?: IExecutionConfig;
    /**
     * The workspace settings for the visualization.
     */
    settings?: IUserWorkspaceSettings;
    /**
     * The AG Grid license token for table rendering.
     */
    agGridToken?: string;
    /**
     * Whether the body should render as a table instead of the original visualization.
     * Table mode always uses the default SDK renderer, bypassing the custom body slot.
     */
    isTable?: boolean;
    /**
     * Reports a rendering error to the surrounding content and its menu.
     */
    onVisualisationError?: (error: GoodDataSdkError) => void;
    /**
     * Reports a successful render and clears the surrounding content's current error.
     */
    onVisualisationSuccess?: () => void;
    /**
     * Opens key driver analysis drill options, or clears them when passed null.
     */
    onDrillFired?: (
        data: {
            keyDriverData: IDashboardKeyDriverCombinationItem[];
            event: IDrillEvent;
        } | null,
    ) => void;
    /**
     * Whether drilling is enabled. Defaults to true in the SDK renderer.
     */
    enableDrilling?: boolean;
    /**
     * Whether change analysis is enabled. Defaults to false in the SDK renderer.
     */
    enableChangeAnalysis?: boolean;
    /**
     * Whether second-level date granularities are enabled. Defaults to false in the SDK renderer.
     */
    enableSecondGranularities?: boolean;
    /**
     * Whether accessible chart tooltips are enabled. Defaults to false in the SDK renderer.
     */
    enableAccessibleChartTooltip?: boolean;
};

/**
 * Item of the visualization menu.
 * @alpha
 */
export type IGenAIAssistantVisualizationMenuItem = {
    /**
     * Unique identifier of the item.
     * Built-in items use the ids "button-save", "button-open" and "button-copy".
     */
    id: string;
    /**
     * Title displayed in the menu.
     */
    title: string;
    /**
     * Icon displayed before the title.
     */
    icon?: ReactNode;
    /**
     * Whether the item is disabled.
     */
    isDisabled?: boolean;
    /**
     * Additional ARIA attributes of the item.
     */
    ariaAttributes?: AriaAttributes;
    /**
     * Callback when the item is selected. The menu closes after the callback.
     */
    onSelect: (event: MouseEvent | KeyboardEvent) => void;
};

/**
 * Properties for the VisualizationMenu slot.
 * @alpha
 */
export type IGenAIAssistantVisualizationMenuProps = {
    /**
     * The message containing the visualization content.
     */
    message: IChatConversationLocalItem;
    /**
     * The multipart part containing the visualization.
     */
    part: IChatConversationMultipartLocalPart;
    /**
     * The what-if scenario context for this visualization.
     */
    scenario?: IWhatIfRenderableScenario;
    /**
     * The visualization the menu belongs to.
     */
    visualization: NonNullable<IChatConversationVisualisationContent["visualization"]>;
    /**
     * Items of the menu. The menu button is hidden when the list is empty.
     */
    items: IGenAIAssistantVisualizationMenuItem[];
    /**
     * Whether the visualization is saved in the workspace.
     */
    isVisualizationSaved: boolean;
    /**
     * Whether the menu button is disabled.
     */
    isDisabled?: boolean;
    /**
     * Id of the element that describes the menu button.
     */
    ariaDescribedBy?: string;
};

/**
 * Properties for the ConversationKdaContent slot.
 * @alpha
 */
export type IGenAIAssistantConversationKdaContentProps = {
    /**
     * The key driver analysis definition to render.
     */
    kda: IChatKdaDefinition;
    /**
     * Additional CSS class name.
     */
    className?: string;
    /**
     * Controls whether key driver analysis content is enabled.
     * When undefined, defaults to whether KeyDriverAnalysis is mounted and the enableChangeAnalysis setting is active.
     */
    enableKeyDriverAnalysis?: boolean;
};

/**
 * Properties for the FollowUpButtons slot.
 * @alpha
 */
export type IGenAIAssistantFollowUpButtonsProps = {
    /**
     * The message to render follow up buttons for.
     */
    message: IChatConversationLocalItem;
    /**
     * The suggestions for follow up questions.
     */
    suggestions: IChatSuggestion[];
};

/**
 * Properties for the FollowUpQuestion slot.
 * @alpha
 */
export type IGenAIAssistantFollowUpQuestionProps = {
    /**
     * The message to render follow up question for.
     */
    message: IChatConversationLocalItem;
    /**
     * The follow up question text.
     */
    question: string;
    /**
     * The references to metadata objects.
     */
    references: TextContentObject[];
};

/**
 * Properties for the Feedback slot.
 * @alpha
 */
export type IGenAIAssistantFeedbackProps = {
    /**
     * The message to render feedback buttons for.
     */
    message: IChatConversationLocalItem;
    /**
     * The groups of messages in the conversation.
     */
    group: IChatMessagesGroup;
    /**
     * Whether the message is the last one in the conversation.
     */
    isLast?: boolean;
    /**
     * Whether the feedback is hidden.
     */
    isHidden?: boolean;
    /**
     * Whether the related message is complete.
     */
    isComplete?: boolean;
};

/**
 * Properties for the AgentChooser slot.
 * @alpha
 */
export type IGenAIAssistantAgentChooserProps = {
    /**
     * The available agents to choose from.
     */
    agents: GenAIAgent[];
    /**
     * The conversations in the chat history.
     */
    conversations?: IChatConversationLocal[];
    /**
     * The agent id associated with the current conversation.
     */
    conversationAgentId?: string;
    /**
     * The currently selected agent id.
     */
    selectedAgentId?: string;
    /**
     * The effective selected agent id, taking into account the current conversation and available agents.
     */
    effectiveSelectedAgentId?: string;
    /**
     * Callback when an agent is selected.
     */
    onSelectAgent: (agentId: string | undefined, options?: { showChangeEvent?: boolean }) => void;
    /**
     * The currently selected reasoning effort.
     */
    selectedEffort?: GenAIChatEffort;
    /**
     * Callback when a reasoning effort is selected.
     */
    onSelectEffort?: (effort: GenAIChatEffort) => void;
    /**
     * Whether the agent chooser is disabled.
     */
    isDisabled?: boolean;
    /**
     * Whether the agent chooser is loading.
     */
    isLoading?: boolean;
};

/**
 * Customizations for the Gen AI assistant.
 * @public
 */
export interface IGenAIAssistantSlots {
    /**
     * Custom React node rendered when no conversation exists yet or user has click
     * on "New conversation" button.
     */
    LandingScreen?: ComponentType<ISlotProps<IGenAIAssistantLandingScreenProps>>;

    /**
     * Custom React component rendered below the input as a disclaimer.
     */
    Disclaimer?: ComponentType<ISlotProps<IGenAIAssistantDisclaimerProps>>;

    /**
     * Custom React component rendered in place of the chat input's send button.
     * During response generation, the built-in Stop control is rendered instead of this slot.
     */
    SendButton?: ComponentType<ISlotProps<IGenAIAssistantSendButtonProps>>;

    /**
     * Custom React component rendered for each agent in the agent chooser dropdown.
     */
    AgentItem?: ComponentType<ISlotProps<IGenAIAssistantAgentItemProps>>;

    /**
     * @alpha
     * Custom React component rendered for each conversation item in the history list.
     */
    ConversationItem?: ComponentType<ISlotProps<IGenAIAssistantConversationItemProps>>;

    /**
     * @alpha
     * Custom React component rendered as the drawer header for conversation history.
     */
    ConversationDrawerHeader?: ComponentType<ISlotProps<IGenAIAssistantConversationDrawerHeaderProps>>;

    /**
     * @alpha
     * Custom React component rendered above each conversation history list section.
     */
    ConversationHeader?: ComponentType<ISlotProps<IGenAIAssistantConversationHeaderProps>>;

    /**
     * @alpha
     * Custom React component rendered below each conversation history list section.
     */
    ConversationFooter?: ComponentType<ISlotProps<IGenAIAssistantConversationFooterProps>>;

    /**
     * @alpha
     * Custom React component rendered for date grouped conversation sections.
     */
    ConversationDateGrouping?: ComponentType<ISlotProps<IGenAIAssistantConversationDateGroupingProps>>;

    /**
     * @alpha
     * Custom React component rendered as the dialog for renaming a conversation.
     */
    ConversationRenameDialog?: ComponentType<ISlotProps<IGenAIAssistantConversationRenameDialogProps>>;

    /**
     * @alpha
     * Custom React component rendered as the dialog for deleting a conversation.
     */
    ConversationDeleteDialog?: ComponentType<ISlotProps<IGenAIAssistantConversationDeleteDialogProps>>;

    /**
     * @alpha
     * Custom React component rendered for each user message.
     */
    UserMessage?: ComponentType<ISlotProps<IGenAIAssistantUserMessageProps>>;

    /**
     * @alpha
     * Custom React component rendered for each assistant message.
     */
    AssistantMessage?: ComponentType<ISlotProps<IGenAIAssistantAssistantMessageProps>>;

    /**
     * @alpha
     * Custom React component rendered for text content of a message.
     */
    MessageTextContent?: ComponentType<ISlotProps<IGenAIAssistantMessageTextContentProps>>;

    /**
     * @alpha
     * Custom React component rendered for error content of a message.
     */
    MessageErrorContent?: ComponentType<ISlotProps<IGenAIAssistantMessageErrorContentProps>>;

    /**
     * @alpha
     * Custom React component rendered for reasoning content of a message.
     */
    MessageReasoningContent?: ComponentType<ISlotProps<IGenAIAssistantMessageReasoningContentProps>>;

    /**
     * @alpha
     * Custom React component rendered for multipart content of a message.
     */
    MessageMultipartContent?: ComponentType<ISlotProps<IGenAIAssistantMessageMultipartContentProps>>;

    /**
     * @alpha
     * Custom React component rendered for a visualization part in multipart content.
     */
    ConversationVisualizationContent?: ComponentType<
        ISlotProps<IGenAIAssistantConversationVisualizationContentProps>
    >;

    /**
     * Custom React component rendered as the visualization body, preserving the wrapper,
     * title, menu, table toggle, save dialog, and error boundary.
     * Table mode always uses the default SDK renderer instead of this slot.
     * @alpha
     */
    ConversationVisualizationBody?: ComponentType<ISlotProps<IGenAIAssistantConversationVisualisationProps>>;

    /**
     * @alpha
     * Custom React component rendered for the menu of a visualization in multipart content.
     * Change the `items` of `defaultProps` to add, remove or reorder the menu items.
     */
    VisualizationMenu?: ComponentType<ISlotProps<IGenAIAssistantVisualizationMenuProps>>;

    /**
     * @alpha
     * Custom React component rendered for a key driver analysis part in multipart content.
     */
    ConversationKdaContent?: ComponentType<ISlotProps<IGenAIAssistantConversationKdaContentProps>>;

    /**
     * @alpha
     * Custom React component rendered for follow up buttons of a message.
     */
    FollowUpButtons?: ComponentType<ISlotProps<IGenAIAssistantFollowUpButtonsProps>>;

    /**
     * @alpha
     * Custom React component rendered for feedback buttons of a message.
     */
    Feedback?: ComponentType<ISlotProps<IGenAIAssistantFeedbackProps>>;

    /**
     * @alpha
     * Custom React component rendered for follow up question of a message.
     */
    FollowUpQuestion?: ComponentType<ISlotProps<IGenAIAssistantFollowUpQuestionProps>>;

    /**
     * @alpha
     * Custom React component rendered for the agent chooser.
     */
    AgentChooser?: ComponentType<ISlotProps<IGenAIAssistantAgentChooserProps>>;
}
