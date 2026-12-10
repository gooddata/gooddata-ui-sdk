---
legacy_path: references/embed_ai_assistant
title: AI Assistant
category: AI & Modules
diataxis_type: reference
api_symbols:
  - "@gooddata/sdk-ui-gen-ai:GenAIAssistant"
  - "@gooddata/sdk-ui-gen-ai:GenAIConversations"
  - "@gooddata/sdk-ui-gen-ai:GenAiStore"
  - "@gooddata/sdk-ui-gen-ai:GenAiKeyDriverAnalysis"
  - "@gooddata/sdk-ui-gen-ai:useDrillKeyDriverAnalysis"
  - "@gooddata/sdk-ui-gen-ai:IUseDrillKeyDriverAnalysisOptions"
  - "@gooddata/sdk-ui-gen-ai:IUseDrillKeyDriverAnalysisResult"
  - "@gooddata/sdk-ui-gen-ai:IGenAIAssistantSlots"
  - "@gooddata/sdk-ui-gen-ai:useGenAiDispatcher"
  - "@gooddata/sdk-ui-gen-ai:GenAiInteractionIntelligence"
  - "@gooddata/sdk-ui-gen-ai:ChatReasoningEvent"
  - "@gooddata/sdk-ui-gen-ai:isChatReasoningEvent"
  - "@gooddata/sdk-ui-gen-ai:useDashboardCopilot"
  - "@gooddata/sdk-ui-gen-ai:IUseDashboardCopilotResult"
  - "@gooddata/sdk-ui-gen-ai:CopilotInteractionComposingWithHandler"
  - "@gooddata/sdk-ui-gen-ai:CopilotHandler"
  - "@gooddata/sdk-ui-gen-ai:DashboardProposalOpenEvent"
  - "@gooddata/sdk-ui-gen-ai:isDashboardProposalOpenEvent"
source_files:
  - src/components/GenAIChat.tsx
  - src/components/GenAiConversations.tsx
  - src/components/GenAiStore.tsx
  - src/hooks/useGenAiDispatcher.ts
  - src/copilot/useDashboardCopilot.ts
  - src/copilot/CopilotInteractionComposingWithHandler.tsx
  - src/copilot/CopilotHandler.ts
related_pages:
  - /docs/ai-modules/ai-assistant-layout
  - /docs/ai-modules/customize-ai-assistant
  - /docs/ai-modules/control-ai-assistant
  - /docs/integrations/web-components/ai-assistant-custom-element
  - /docs/ai-modules/key-driver-analysis
type: docs
description: Components, events, slots, actions, and dashboard copilot integration of the AI Assistant chat in @gooddata/sdk-ui-gen-ai.
ai_generated_body: true
weight: 51
section: AI & Modules
aliases:
  - "../references/embed_ai_assistant/"
  - "../references/embed_ai_assistant/assistant_conversations_integration/"
---

`@gooddata/sdk-ui-gen-ai` embeds the chat of the GoodData AI Assistant in a React application. This page lists its components, events, slots, and actions. For step-by-step tasks, see [Combine the AI Assistant with your app](../ai-assistant-layout/), [Customize the AI Assistant](../customize-ai-assistant/), and [Control the AI Assistant from your code](../control-ai-assistant/).

{{< figure src="/gd-ui/ai-assistant.png" alt="AI Assistant chat with a user question, the assistant's answer with a bar chart of gross profit by product category, follow-up buttons, feedback buttons, and the chat input" >}}

## Prerequisites

The component shows the AI Assistant that your GoodData organization runs; it doesn't set it up. Before you
embed it:

- Turn on and configure the AI Assistant, including which users get the AI Assistant workspace permission. See
  [Configure AI Assistant](https://www.gooddata.ai/docs/cloud/ai/use-ai_assistant/configure-ai-assistant/).
- Connect a language model. See [Configure LLM Providers and Models for AI Assistant](https://www.gooddata.ai/docs/cloud/ai/use-ai_assistant/llm-providers/).
- Decide what data the assistant may send to the model. See [Sharing Data With AI](https://www.gooddata.ai/docs/cloud/ai/use-ai_assistant/data-sharing/).

Which AI features you get depends on your GoodData plan and entitlements. On GoodData.CN, the AI setup differs;
check the GoodData.CN documentation for your version.

## Components

| Component | What it renders |
| --- | --- |
| `GenAIAssistant` | The chat: message history and the input. It fills its parent element and doesn't manage an overlay, so put it in a container of the size you want. |
| `GenAIConversations` | The conversations list, for layouts that show it next to the chat. |
| `GenAiStore` | No UI. Shares one state and dispatcher between the AI Assistant components inside it. |
| `GenAiKeyDriverAnalysis` | The Key Driver Analysis dialog for chat charts and custom chart drill integrations. See [Key Driver Analysis component](#key-driver-analysis-component). |
| `GenAiInteractionIntelligence` | The Interaction Intelligence panel, for custom layouts inside `GenAiStore`. See [Interaction Intelligence](#interaction-intelligence). |
| `CopilotInteractionComposingWithHandler` | Alpha. Wraps a connected dashboard with progress and clarification UI driven by a `CopilotHandler`. See [useDashboardCopilot hook](#usedashboardcopilot-hook). |

The components support theming through the [Theme Provider](../../integrations/embedding/apply-theming/).

## Basic usage

```tsx
import {
    GenAIAssistant,
    ChatUserMessageEvent,
    isChatUserMessageEvent,
    LinkHandlerEvent,
} from "@gooddata/sdk-ui-gen-ai";

// Import required styles
import "@gooddata/sdk-ui-gen-ai/styles/css/main.css";

const App = () => {
    return (
        <div style={{ width: 500, height: 600, display: "flex" }}>
            {/* Wrap the chat UI in a container of desired size */}
            <GenAIAssistant
                // Optionally, add event listeners
                eventHandlers={[
                    {
                        eval: isChatUserMessageEvent,
                        handler: (event: ChatUserMessageEvent) => {
                            console.log(`User message: ${event.question}`);
                        },
                    },
                ]}
                // Optionally, provide links handler
                onLinkClick={(linkClickEvent: LinkHandlerEvent) => {
                    linkClickEvent.preventDefault();
                    console.log(`User click: ${linkClickEvent.itemUrl}`);
                    // For example, when the user asks the assistant to find
                    // a specific dashboard and clicks the result
                }}
                // Optionally, provide dispatcher for sending messages in the chat
                onDispatcher={(dispatch) => {
                    // Save dispatcher and use it to send messages
                }}
            />
        </div>
    );
};
```

## Agents

GoodData Cloud's current assistant is the [Agentic AI Assistant](https://www.gooddata.ai/docs/cloud/ai/use-ai_assistant/); the earlier chat
assistant is deprecated. The component reads your workspace settings and shows what your organization has turned
on, for example several conversations per user and suggested follow-up questions.

An *agent* is one configuration of the assistant: how it communicates, which skills it can use, whether it can
use AI Knowledge, and which user groups get it. Organization administrators create agents in
[AI Hub](https://www.gooddata.ai/docs/cloud/ai/ai-hub/); see [Agents](https://www.gooddata.ai/docs/cloud/ai/agents/). The assistant's skills, such as Key Driver Analysis,
forecasting, anomaly detection, and alerts, are listed in [Agentic Capabilities](https://www.gooddata.ai/docs/cloud/ai/use-ai_assistant/agentic-capabilities/).

When a user has access to more than one agent, the component shows an agent chooser, so they can
[switch agents](https://www.gooddata.ai/docs/cloud/ai/use-ai_assistant/agent-switcher/) in a conversation. You can
[customize the chooser](../customize-ai-assistant/#replace-the-agent-chooser), switch the agent from your code with the
[`setSelectedAgentAction`](#available-actions) action, and follow changes with `ChatAgentChangeEvent`.

## Interaction Intelligence

Interaction Intelligence shows how the assistant arrived at an answer: a timeline of the processing steps behind
one response, grouped into categories you can open for details. When it's on, each answer gets a control that
opens the panel below it.

It's off by default. Both of these must be true for it to show:

- You pass `allowInteractionIntelligence` to `GenAIAssistant` (or to `GenAiStore`).
- The `enableGenAiInteractionIntelligence` setting is on for the workspace.

```tsx
<GenAIAssistant allowInteractionIntelligence />
```

The panel is also exported as `GenAiInteractionIntelligence`, for a custom layout inside `GenAiStore`. It takes
the `responseId` of an assistant response and an `onClose` callback.

{{% alert color="warning" title="Internal prop" %}}
`allowInteractionIntelligence` is marked `@internal` in `@gooddata/sdk-ui-gen-ai`: GoodData's agent builder turns it on, and it isn't part of the public API. It may change in any release.
{{% /alert %}}

## Display mode

Use `mode` to switch the assistant between the compact `docked` layout, intended for a side panel, and the wide `fullscreen` layout, intended for a full-page section.

The assistant always fills its parent element, so `mode` does not resize it - sizing and positioning of the chrome around it stays under your control. What the property changes is the internal layout: in the `fullscreen` mode on large screens, the initial assistant experience is laid out for a wide container, with the suggested questions arranged in a row and the input centered in the available space.

The `ChatModeChangeEvent` (type `onModeChange`) is emitted whenever the display mode changes inside the assistant, so that your application can keep its own chrome in sync. That includes a dispatched `setFullscreenAction` and the expand and minimize control of the chat header when the assistant is embedded in a chat dialog.

Passing a new value through `mode` dispatches `setFullscreenAction` as well, so that change is reported too. A controlled application can still feed the reported value straight back as `mode`: the assistant dispatches only when the prop differs from the last value it applied, so the loop settles after one extra event.

Note that on small screens the fullscreen layout is always used, regardless of `mode`. This forced layout is not reported through the event, as it is not part of the mode your application controls.

For a toggle example, see [Switch between the docked and fullscreen layouts](../ai-assistant-layout/#switch-between-the-docked-and-fullscreen-layouts).

## Events

Pass event handlers in the `eventHandlers` prop of `GenAIAssistant`, `GenAIConversations`, or `GenAiStore`. Each handler complies with this interface:

```ts
export interface ChatEventHandler<TEvent extends ChatEvent = any> {
    /**
     * A guard for a specific event type.
     */
    eval: (event: ChatEvent) => event is TEvent;
    /**
     * Event handler.
     */
    handler: (event: TEvent) => void;
}
```

`@gooddata/sdk-ui-gen-ai` exports a guard for every event the chat UI emits:

| Event name | Guard name | Description |
|------------|------------|-------------|
| `ChatOpenedEvent` | `isChatOpenedEvent` | Chat window was opened |
| `ChatClosedEvent` | `isChatClosedEvent` | Chat window was closed |
| `ChatResetEvent` | `isChatResetEvent` | Chat history was reset |
| `ChatUserMessageEvent` | `isChatUserMessageEvent` | User sent a message |
| `ChatAssistantMessageEvent` | `isChatAssistantMessageEvent` | Assistant responded with a message |
| `ChatReasoningEvent` | `isChatReasoningEvent` | Current reasoning display title changed or cleared |
| `ChatFeedbackEvent` | `isChatFeedbackEvent` | User gave a feedback |
| `ChatFeedbackErrorEvent` | `isChatFeedbackErrorEvent` | Saving the feedback failed |
| `ChatVisualizationErrorEvent` | `isChatVisualizationErrorEvent` | Visualization failed to render |
| `ChatSaveVisualizationErrorEvent` | `isChatSaveVisualizationErrorEvent` | Chat failed to save visualization |
| `ChatSaveVisualizationSuccessEvent` | `isChatSaveVisualizationSuccessEvent` | Chat successfully saved visualization |
| `ChatCopyToClipboardEvent` | `isChatCopyToClipboardEvent` | Chat copy to clipboard event |
| `ChatConversationPinnedEvent` | `isChatConversationPinnedEvent` | Conversation pinned state changed |
| `ChatConversationPinErrorEvent` | `isChatConversationPinErrorEvent` | Conversation pin/unpin failed |
| `ChatConversationDeleteEvent` | `isChatConversationDeleteEvent` | Conversation delete requested |
| `ChatConversationDeletedSuccessEvent` | `isChatConversationDeletedSuccessEvent` | Conversation deleted successfully |
| `ChatConversationDeletedErrorEvent` | `isChatConversationDeletedErrorEvent` | Conversation delete failed |
| `ChatConversationRenameEvent` | `isChatConversationRenameEvent` | Conversation rename requested |
| `ChatConversationRenamedSuccessEvent` | `isChatConversationRenamedSuccessEvent` | Conversation renamed successfully |
| `ChatConversationRenamedErrorEvent` | `isChatConversationRenamedErrorEvent` | Conversation rename failed |
| `ChatConversationChangedEvent` | `isChatConversationChangedEvent` | Active conversation changed |
| `ChatModeChangeEvent` | `isChatModeChangeEvent` | Assistant display mode changed |
| `ChatAgentChangeEvent` | `isChatAgentChangeEvent` | Assistant agent changed |
| `ChatContextChangeEvent` | `isChatContextChangeEvent` | Assistant context changed |
| `ChatDefinitionReceivedEvent` | `isChatDefinitionReceivedEvent` | Dashboard or visualization definition received |
| `ChatClarificationQuestionsEvent` | `isChatClarificationQuestionsEvent` | Clarification questions presented or resolved |
| `ChatUserAnswersEvent` | `isChatUserAnswersEvent` | User submitted clarification answers |

The sections below describe the events with extra properties.

### ChatAssistantMessageEvent

This event is triggered when an assistant message completes. The optional `responseCompleted` property is `true` only for the final message in the full assistant response; it is omitted for intermediate messages. If the response activates any skills, the optional `skills` property holds their identifiers and display titles.

| Property      | Type                                          | Description                                     |
| ------------- | --------------------------------------------- | ----------------------------------------------- |
| type          | `chatAssistantMessage`                        | Event type identifier.                          |
| interactionId | `string`                                      | (Optional) The ID of the assistant interaction. |
| threadId      | `string`                                      | (Optional) The ID of the conversation thread.   |
| useCase       | `string`                                      | The routing use case for the response.          |
| responseCompleted | `boolean`                                  | (Optional) `true` when the full assistant response has completed. |
| skills        | `{ name: AgentCustomSkill; title: string }[]` | (Optional) Skills activated for the response.   |

### ChatReasoningEvent

This event reports the current reasoning display title while the assistant streams a response. It carries the same plain-text heading as the chat's thinking indicator, never the reasoning body. Render `title` as plain text, not Markdown or HTML.

| Property      | Type             | Description                                                    |
| ------------- | ---------------- | -------------------------------------------------------------- |
| type          | `chatReasoning`  | Event type identifier.                                         |
| threadId      | `string`         | (Optional) ID of the conversation thread.                       |
| interactionId | `string`         | (Optional) ID of the interaction that supplied the title.       |
| title         | `string`         | (Optional) Current display title; `undefined` clears the title. |

The assistant emits an update when the title changes and omits repeated titles. Intermediate assistant messages and tool results do not clear the title. At the start and end of a response, including errors and cancellation, it emits `title: undefined` to clear the previous title.

If you keep a status outside the chat, clear it on chat reset or conversation changes. Use `threadId` to ignore late updates from a conversation that is no longer active.

Example usage:

```tsx
import {
    GenAIAssistant,
    type ChatReasoningEvent,
    isChatReasoningEvent,
} from "@gooddata/sdk-ui-gen-ai";

<GenAIAssistant
    eventHandlers={[
        {
            eval: isChatReasoningEvent,
            handler: (event: ChatReasoningEvent) => {
                // An undefined title signals that your status should be cleared.
                console.log("Current reasoning title:", event.title);
            },
        },
    ]}
/>;
```

### ChatDefinitionReceivedEvent

This event is triggered immediately when a message with a visualization or dashboard definition is received from history or from a stream.

| Property       | Type                           | Description                              |
| -------------- | ------------------------------ | ---------------------------------------- |
| type           | `onDefinitionReceived`         | Event type identifier.                   |
| definitionType | "dashboard" \| "visualization" | The type of the received definition.     |
| itemId         | string                         | The ID of the received item.             |
| conversationId | string                         | The ID of the conversation.              |
| interactionId  | string                         | (Optional) The ID of the interaction.    |
| dashboard      | IDashboard                     | (Optional) The dashboard definition.     |
| insights       | IInsight[]                     | (Optional) The visualizations placed on the received dashboard. |
| visualization  | IInsight                       | (Optional) The visualization definition. |

Example usage:

```tsx
<GenAIAssistant
    eventHandlers={[
        {
            eval: isChatDefinitionReceivedEvent,
            handler: (event: ChatDefinitionReceivedEvent) => {
                console.log(`Received ${event.definitionType} definition:`, event.itemId);
                if (event.definitionType === "dashboard") {
                    // handle dashboard definition
                    console.log(event.dashboard);
                }
            },
        },
    ]}
/>
```

### ChatClarificationQuestionsEvent

This event is triggered when the assistant presents clarification questions, and again when the user submits answers or cancels the questions by sending another message.

| Property      | Type                             | Description                                                  |
| ------------- | -------------------------------- | ------------------------------------------------------------ |
| type          | `chatClarificationQuestions`     | Event type identifier.                                       |
| interactionId | `string`                         | ID of the assistant interaction that contains the questions. |
| threadId      | `string`                         | (Optional) ID of the conversation thread.                    |
| questions     | `ChatClarificationQuestion[]`    | Questions with their single-choice options.                  |
| responses     | `Record<string, string> \| null` | (Optional) Answers for the current clarification state.      |

Use `responses` to tell the stages of the clarification flow apart:

- `undefined`: the questions were received and presented, and the user has not responded yet.
- An object: the user submitted the form. A non-empty object holds the answered questions; omitted questions were skipped. An empty object means the user submitted the form and skipped every question.
- `null`: the user skipped the form entirely, for example by sending another message.

Example usage:

```tsx
<GenAIAssistant
    eventHandlers={[
        {
            eval: isChatClarificationQuestionsEvent,
            handler: (event: ChatClarificationQuestionsEvent) => {
                if (event.responses === undefined) {
                    console.log("Clarification questions presented:", event.questions);
                } else if (event.responses === null) {
                    console.log("Clarification questions cancelled");
                } else {
                    console.log("Clarification answers submitted:", event.responses);
                }
            },
        },
    ]}
/>
```

### ChatUserAnswersEvent

This event is triggered when the user submits answers to clarification questions. The `answers` array holds only the answered questions: skipped questions are left out, and the array is empty if the user skips every question.

Clarification answer turns emit `chatUserAnswers` instead of `chatUserMessage`. To count all user turns, handle both event types.

| Property      | Type                        | Description                                                            |
| ------------- | --------------------------- | ---------------------------------------------------------------------- |
| type          | `chatUserAnswers`           | Event type identifier.                                                 |
| threadId      | `string`                    | (Optional) ID of the conversation thread.                              |
| interactionId | `string`                    | ID of the clarification questions interaction these answers belong to. |
| answers       | `ChatClarificationAnswer[]` | Structured answers in the order defined by `questionIndex`.            |

Each `ChatClarificationAnswer` holds the question and the selected option:

| Property           | Type           | Description                                    |
| ------------------ | -------------- | ---------------------------------------------- |
| questionIndex      | `number`       | Zero-based index of the question.              |
| questionText       | `string`       | Question text as presented to the user.        |
| answer.type        | `singleChoice` | Answer type identifier.                        |
| answer.optionIndex | `number`       | Zero-based index of the selected option.       |
| answer.optionText  | `string`       | Selected option text as presented to the user. |

Example usage:

```tsx
<GenAIAssistant
    eventHandlers={[
        {
            eval: isChatUserAnswersEvent,
            handler: (event: ChatUserAnswersEvent) => {
                console.log("Clarification interaction:", event.interactionId);
                event.answers.forEach(({ questionText, answer }) => {
                    console.log(`${questionText}: ${answer.optionText}`);
                });
            },
        },
    ]}
/>
```

### ChatModeChangeEvent

This event is triggered whenever the assistant display mode changes, for example between `"docked"` and `"fullscreen"`.

| Property | Type                 | Description            |
| -------- | -------------------- | ---------------------- |
| type     | `onModeChange`       | Event type identifier. |
| mode     | `GenAIAssistantMode` | The new display mode.  |

Example usage:

```tsx
<GenAIAssistant
    eventHandlers={[
        {
            eval: isChatModeChangeEvent,
            handler: (event: ChatModeChangeEvent) => {
                console.log(`New assistant mode: ${event.mode}`);
            },
        },
    ]}
/>
```

### ChatAgentChangeEvent

This event is triggered whenever the assistant agent changes. Its type string is `onSelectedAgentAction`.

| Property        | Type                    | Description                              |
| --------------- | ----------------------- | ---------------------------------------- |
| type            | `onSelectedAgentAction` | Event type identifier.                   |
| previousAgentId | `string`                | (Optional) The ID of the previous agent. |
| agentId         | `string`                | (Optional) The ID of the new agent.      |

Example usage:

```tsx
<GenAIAssistant
    eventHandlers={[
        {
            eval: isChatAgentChangeEvent,
            handler: (event: ChatAgentChangeEvent) => {
                console.log(`Agent changed from ${event.previousAgentId} to ${event.agentId}`);
            },
        },
    ]}
/>
```

### ChatContextChangeEvent

This event is triggered whenever the assistant context is changed.

| Property           | Type                  | Description                                                 |
| ------------------ | --------------------- | ----------------------------------------------------------- |
| type               | `onContextChange`     | Event type identifier.                                      |
| contextType        | `"ambient" \| "user"` | The type of context that was changed.                       |
| userContext        | `IGenAIUserContext`   | (Optional) The user context that was set.                   |
| replaceUserContext | `boolean`             | (Optional) Whether the user context was replaced or merged. |

Example usage:

```tsx
<GenAIAssistant
    eventHandlers={[
        {
            eval: isChatContextChangeEvent,
            handler: (event: ChatContextChangeEvent) => {
                console.log(`Context changed: ${event.contextType}`);
            },
        },
    ]}
/>
```

## Link clicks

`onLinkClick` handles requests to open GoodData objects or copy their links. It is an event handler, not a control for rendering links. The handler receives a `LinkHandlerEvent` with these properties:

| Property            | Type                                      | Description                                                                                            |
| ------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| type                | "setting" \| "report" \| GenAIObjectType  | Type of the object the user clicked on. For example, "dashboard", "metric" etc.                        |
| id                  | string                                    | The ID of the metadata object                                                                          |
| workspaceId         | string                                    | The ID of the workspace the object belongs to                                                          |
| itemUrl             | string                                    | The URL of the metadata object, if opened in GoodData Web interface                                    |
| newTab              | boolean                                   | Whether the link should be opened in a new tab                                                         |
| action              | "open" \| "copy"                          | Whether the user wants to open the object or copy its link                                             |
| preventDefault      | () => void                                | Prevent default behavior of the link click                                                             |
| section             | "ai"                                      | (Optional) The settings section to open, for `type: "setting"`                                         |
| dashboard           | IDashboard                                | The dashboard definition for a generated proposal; optional on generic catalog links.                  |
| dashboardStatus     | "saved" \| "draft"                        | Requested opening mode for a generated proposal, not its persistence status; optional on generic catalog links. |
| insights            | IInsight[]                                | The referenced visualization definitions for a generated proposal; optional on generic catalog links. |
| visualization       | IInsight                                  | (Optional) The visualization definition, if the clicked item is a visualization.                       |
| visualizationStatus | "saved" \| "draft"                        | (Optional) Whether the visualization is already saved or still a draft generated in the chat.          |

For `action: "copy"`, return the URL that should be copied to the clipboard; if the handler returns `undefined`, nothing is copied. For `action: "open"`, the return value is ignored.

{{% alert color="warning" title="Note" %}}
If `allowNativeLinks` is set to `false` (default), you must implement the `onLinkClick` handler to handle
the GoodData object links in chat messages. Otherwise, those links will not be clickable.
{{% /alert %}}

{{% alert color="warning" title="Dashboard skill" %}}
If you activate the dashboard skill, you must handle `onLinkClick` events with `type: "dashboard"` and
`action: "open"`. Activating the dashboard skill without this handling is not supported, even if the dashboard open
button is hidden or disabled.
{{% /alert %}}

### Dashboard proposal Open event

With `allowNativeLinks={false}` (the default), clicking **Open** on a generated dashboard proposal calls
`onLinkClick` with `type: "dashboard"`, `action: "open"`, `dashboard`, `insights`, and `dashboardStatus`.
Use the public `isDashboardProposalOpenEvent` guard to narrow a `LinkHandlerEvent` to `DashboardProposalOpenEvent`;
unlike generic dashboard links, this event includes all three proposal fields.

`dashboardStatus` describes the requested opening mode: `"draft"` means render the supplied definition for
editing, and `"saved"` means open a persisted dashboard. Proposal cards always request `"draft"`, even when the
button says **Edit** because the proposal was saved previously. Do not infer backend existence from this field.
Generic dashboard links, such as catalog links, may omit the proposal fields entirely.

With `allowNativeLinks={true}`, proposal cards navigate to the native GoodData dashboard editor instead and do
not invoke `onLinkClick`. Leave native links disabled when rendering proposals in your own application.

For example, the following component receives a callback owned by your application's navigation layer:

```tsx
import {
    GenAIAssistant,
    type DashboardProposalOpenEvent,
    isDashboardProposalOpenEvent,
} from "@gooddata/sdk-ui-gen-ai";

export function Assistant({ onOpenProposal }: {
    onOpenProposal: (event: DashboardProposalOpenEvent) => void;
}) {
    return (
        <GenAIAssistant
            allowNativeLinks={false}
            onLinkClick={(event) => {
                if (isDashboardProposalOpenEvent(event)) {
                    event.preventDefault();
                    onOpenProposal(event);
                }
                return event.action === "copy" ? event.itemUrl : undefined;
            }}
        />
    );
}
```

Your application decides where to open the proposal, including whether to honor `newTab`. Pass the event to
your dashboard runtime as `dashboard={event.dashboard}` with explicit `config.aiMode: "active"` and the
referenced insights and plugins in `config.references` (use `{ insights: event.insights, plugins: [] }` for
proposals without plugins). Set `config.initialRenderMode: "edit"` for editing and Save, subject to permissions.
For automatic conversation ID synchronization after Save, handle Open through
`useDashboardCopilot().assistantProps({ onLinkClick })` and keep that hook and its `GenAiStore` mounted.
See [Rendering a proposed dashboard](../ai-assistant-layout/#rendering-a-proposed-dashboard) for the complete
Open → render → Save example. Handling other object links remains application-specific.

### Object-link policy

Set the optional `isLinkEnabled?: (type: GenAIObjectType) => boolean` prop on `GenAIAssistant` or `GenAiStore`
to control which object references are interactive. The built-in answer references and search results use
`metric`, `visualization`, `dashboard`, and `document` from `GenAIObjectType`.

For example, allow only dashboard links, either on one assistant or through a shared store:

```tsx
import { type GenAIObjectType } from "@gooddata/sdk-model";
import { GenAIAssistant, GenAiStore } from "@gooddata/sdk-ui-gen-ai";

const dashboardsOnly = (type: GenAIObjectType) => type === "dashboard";

<GenAIAssistant isLinkEnabled={dashboardsOnly} allowNativeLinks />;

<GenAiStore isLinkEnabled={dashboardsOnly} allowNativeLinks>
    <GenAIAssistant />
</GenAiStore>;
```

Returning `false` renders answer references as plain text and prevents navigation or `onLinkClick` calls
from mouse or keyboard activation. Search results stay visible with a default cursor and no Open/Edit
action; existing row expansion, hover details, and keyboard navigation remain unchanged. Each related
destination is evaluated independently: a disabled parent can have enabled children, and the reverse.

When omitted, the prop inherits the enclosing provider's policy. An explicitly supplied predicate replaces
the inherited policy. With no policy, or a predicate that always returns `true`, existing link behavior is
unchanged. Updating the predicate updates existing references without recreating the store or resetting the
conversation.

Legacy `report` references are normalized to `document` only when calling `isLinkEnabled`.
`onLinkClick` event types and payloads stay unchanged, including `type: "report"`.

The policy is separate from other link and search controls:

- `onLinkClick` handles allowed interactions; omitting it does not make references inactive.
- `allowNativeLinks` enables native browser navigation where supported. Its default is `false`; it does not
  bypass `isLinkEnabled`.
- `objectTypes` filters the object types to search for. `isLinkEnabled` does not filter results.
- Existing permissions and link eligibility still apply. Returning `true` does not grant access or bypass
  authorization.

This client-side policy applies only to built-in answer references and search results, not settings links,
visualization action menus, or custom replacement renderers. It does not change backend behavior.

### External links in answers

To make links to trusted external sites clickable in assistant answers, pass both `allowedExternalLinkPrefixes` and
`onExternalLinkHandler` to `GenAIAssistant`. Only absolute HTTP(S) URLs that start with an allowed prefix become
clickable. Matching uses a case-sensitive string prefix check, not a regular expression. Empty prefixes are ignored.
If either prop is omitted or no prefix matches, the link label remains plain text.

Include a slash after the hostname: `https://docs.example.com/` doesn't match `https://docs.example.com.evil/`.
For a path prefix, `https://docs.example.com/support/` matches `/support/faq` but not `/support-tools`.

When a user clicks an allowed link, `onExternalLinkHandler` receives one `ExternalLinkHandlerEvent` object with the
complete `url`, the first matching `matchedPrefix`, the current `workspaceId`, a `newTab` flag for Meta-click, and a
`preventDefault()` helper. The browser's default navigation proceeds unless the application calls
`preventDefault()` in the handler. This behavior is separate from `onLinkClick` and does not depend on
`allowNativeLinks`.

For example, open links to a trusted documentation site in a new tab:

```tsx
<GenAIAssistant
    allowedExternalLinkPrefixes={["https://docs.example.com/"]}
    onExternalLinkHandler={({ url, newTab, preventDefault }) => {
        if (newTab) {
            preventDefault();
            window.open(url, "_blank", "noopener,noreferrer");
        }
    }}
/>
```

## Key Driver Analysis component

`GenAiKeyDriverAnalysis` is a dialog that runs [Key Driver Analysis](../key-driver-analysis/) ("Explain" on a chart)
on visualizations the assistant generates. When a user asks to explain a data point in the chat, the request goes to
the shared store, and the dialog mounted under that store opens with the analysis.

Mount exactly one dialog next to `GenAIAssistant` inside a shared `GenAiStore`. Supply an authenticated backend
and workspace through `BackendProvider` and `WorkspaceProvider` around both:

```tsx
import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";
import { GenAiStore, GenAIAssistant, GenAiKeyDriverAnalysis } from "@gooddata/sdk-ui-gen-ai";

import "@gooddata/sdk-ui-kit/styles/css/main.css";
import "@gooddata/sdk-ui-gen-ai/styles/css/main.css";

const App = ({ backend, workspace }: { backend: IAnalyticalBackend; workspace: string }) => (
    <BackendProvider backend={backend}>
        <WorkspaceProvider workspace={workspace}>
            <GenAiStore>
                <div style={{ width: 500, height: 600, display: "flex" }}>
                    <GenAIAssistant />
                </div>
                <GenAiKeyDriverAnalysis />
            </GenAiStore>
        </WorkspaceProvider>
    </BackendProvider>
);
```

Import both stylesheets. The UI Kit stylesheet provides the **Explain** menu and dialog styling, including
the dialog frame, background, and backdrop. The GenAI stylesheet alone is not sufficient for this integration.

Explain actions on charts are available when `GenAiKeyDriverAnalysis` is mounted under the active `GenAiStore`;
without it, they are disabled. To turn them on or off explicitly, set `enableKeyDriverAnalysis` on the
`ConversationVisualizationContent` or `ConversationKdaContent` slot (see
[Customize message content](../customize-ai-assistant/#customize-message-content)).

For your own chart, `useDrillKeyDriverAnalysis` returns `{ drillableItems, onDrill, drillMenu }`. Pass the first
two to the chart and render `{drillMenu}` inside its ref-backed wrapper; `drillMenu` is a `ReactNode`, not a
component. The hook owns comparison selection, the positioned overlay, dismissal, expanded-state notification,
building and opening the analysis, and capturing and restoring the original focus. All supported comparisons
are shown, even when there's only one; unsupported or disabled drills are no-ops.

Keep the chart and exactly one dialog under the same `GenAiStore`, with `BackendProvider` and `WorkspaceProvider`
supplying both. Catalog items come from that store, not a hook option. If `filters` is omitted, the hook uses
the insight's filters; if supplied, it must contain the complete effective filters used by the chart. The
application-owned `enabled` flag defaults to `true` but doesn't grant backend permissions or entitlements.
See [Add Explain to a custom chart](../key-driver-analysis/#add-explain-to-a-custom-chart) for the full example
and options, including the required `anchorRef`.

The hook and its exported `IUseDrillKeyDriverAnalysisOptions` and `IUseDrillKeyDriverAnalysisResult` types are
`@beta`. The API targets SDK **11.70.0** (checkout **11.70.0-alpha.0**), not a guarantee of current publication
or a backport. No separate programmatic opener or shared KDA type re-exports are exposed by
`@gooddata/sdk-ui-gen-ai`; shared KDA types remain dashboard-internal. The backend analysis service remains
`@internal` and isn't exposed by this API.

## Slots

Customize parts of the assistant UI by passing components in the `slots` prop of `GenAIAssistant` or `GenAIConversations`. Each slot component receives the `Default` component and its `defaultProps`, so you can wrap the default rendering or replace it. [Customize the AI Assistant](../customize-ai-assistant/) shows an example for every slot.

{{% alert color="warning" title="Alpha API" %}}
The `LandingScreen`, `Disclaimer`, `AgentItem`, and `SendButton` slots are public, as is `DefaultSendButton`.
All other slots, their props types, and all other `Default*` building blocks (including `DefaultLandingScreen`,
`DefaultDisclaimer`, and `DefaultAgentItem`) are `@alpha` in `@gooddata/sdk-ui-gen-ai` and may change or be removed
without a major version bump.
{{% /alert %}}

| Slot name | Stability | Description |
| --- | --- | --- |
| `LandingScreen` | Public | Custom screen rendered before any messages are sent. |
| `Disclaimer` | Public | Custom content rendered below the chat input. |
| `SendButton` | Public | Custom send button with `onClick`, `isDisabled`, and `isInProgress` in `defaultProps`. See [Customize the send button](../customize-ai-assistant/#customize-the-send-button). |
| `AgentItem` | Public | Custom rendering for each agent in the agent chooser. |
| `AgentChooser` | Alpha | Custom rendering for the whole agent chooser component. |
| `ConversationDrawerHeader` | Alpha | Custom rendering for the conversations drawer header. |
| `ConversationHeader` | Alpha | Custom content rendered above each conversation list group. |
| `ConversationFooter` | Alpha | Custom content rendered below each conversation list group. |
| `ConversationDateGrouping` | Alpha | Custom rendering for date grouping rows in conversation history. |
| `ConversationItem` | Alpha | Custom rendering for each conversation in the history list. |
| `ConversationRenameDialog` | Alpha | Custom rendering for the conversation rename confirmation dialog. |
| `ConversationDeleteDialog` | Alpha | Custom rendering for the conversation delete confirmation dialog. |
| `UserMessage` | Alpha | Custom wrapper for user messages. |
| `AssistantMessage` | Alpha | Custom wrapper for assistant messages. |
| `MessageTextContent` | Alpha | Custom rendering for text message content. |
| `MessageErrorContent` | Alpha | Custom rendering for error message content. |
| `MessageReasoningContent` | Alpha | Custom rendering for assistant reasoning content, with optional `durationMs` matching the reasoning header and per-message `agent` identity (id and name when available), during streaming and after history reload. See [Customize message content](../customize-ai-assistant/#customize-message-content). |
| `MessageMultipartContent` | Alpha | Custom rendering for complex messages with multiple parts. |
| `ConversationVisualizationContent` | Alpha | Custom rendering for visualization parts in multipart messages, including visualization menu item visibility. |
| `VisualizationMenu` | Alpha | Custom items of the visualization menu (the `...` button on visualizations in messages). |
| `ConversationKdaContent` | Alpha | Custom rendering for Key Driver Analysis parts in multipart messages. |
| `FollowUpButtons` | Alpha | Custom wrapper for the list of follow-up buttons. |
| `Feedback` | Alpha | Custom rendering for message feedback buttons. |
| `FollowUpQuestion` | Alpha | Custom rendering for an individual follow-up question. |

## Available actions

Dispatch these actions through the store dispatcher that `onDispatcher` or `useGenAiDispatcher` gives you. [Control the AI Assistant from your code](../control-ai-assistant/) has examples.

- `clearThreadAction` - reset the chat thread
- `startNewConversationAction` - start a new conversation
- `setCurrentConversationAction` - set active conversation in the chat
- `setSelectedAgentAction` - change the assistant agent
- `setAmbientUserContextAction` - set the ambient user context
- `setUserContextAction` - set or merge the user context
- `setFullscreenAction` - switch the assistant between the docked and the fullscreen layout
- `newMessageAction` - add message to the stack and get response from the assistant
- `pinConversationAction` - pin or unpin a conversation
- `renameConversationAction` - rename an existing conversation
- `deleteConversationAction` - delete a conversation
- `dashboardSavedAction` - synchronize saved dashboard and visualization identifiers with the conversation

### useGenAiDispatcher hook

You can use the `useGenAiDispatcher` hook to retrieve the dispatcher when working within the `GenAiStore` context.

```tsx
import { useGenAiDispatcher, startNewConversationAction } from "@gooddata/sdk-ui-gen-ai";

const MyComponent = () => {
    const dispatch = useGenAiDispatcher();

    const handleNewConversation = () => {
        dispatch(startNewConversationAction());
    };

    return <button onClick={handleNewConversation}>New Conversation</button>;
};
```

### Conversation state hooks

These hooks read the conversations of the current `GenAiStore`. They're `@alpha` and may change without a major version bump.

- `useGenAiConversations()`: returns all conversations in the current store, or `undefined` before they are loaded.
- `useGenAiConversationsLoaded()`: returns whether the conversations have been loaded.
- `useGenAiCurrentConversation()`: returns the active conversation, if any.

See [Build your own conversation list](../ai-assistant-layout/#build-your-own-conversation-list) for an example.

## useDashboardCopilot hook

`useDashboardCopilot()` connects one dashboard and assistant through a shared `GenAiStore`. It takes no
parameters and returns `IUseDashboardCopilotResult`. See [Connect the assistant to a dashboard](../ai-assistant-layout/#connect-the-assistant-to-a-dashboard)
for the layout, styles, and customization example.

{{% alert color="warning" title="Alpha API" %}}
The hook, its result interface, and `CopilotInteractionComposingWithHandler` are `@alpha` and may change or be
removed without a major version bump.
{{% /alert %}}

| Return value | Description |
| --- | --- |
| `genAiStoreProps(props?)` | Returns props for the outer `GenAiStore`. Retains internal event handlers, appends application handlers, and calls the internal `onDispatcher` before the application callback. Does not accept `children`; supply them in JSX. |
| `dashboardProps(props?)` | Returns props for `Dashboard`. Retains internal event handlers, appends application handlers, and calls the internal `onStateChange` before the application callback. Preserves application `config` except for copilot-controlled `aiMode`. |
| `assistantProps(props?)` | Returns props for `GenAIAssistant` inside the shared store. Keeps `dashboardSelector` controlled by the hook; other props pass through unchanged. Put chat event handlers and dispatcher callbacks on the outer store instead. |
| `composingProps` | Prop object to spread directly onto `CopilotInteractionComposingWithHandler` around the dashboard only. Includes the handler, dashboard scope, and reply-in-chat callback. |
| `sendMessage(message)` | Sends a non-blank message in the current conversation. Ignored until the shared store is ready. |
| `generateDashboard(message)` | Starts a new conversation and sends a non-blank generation request. Requires a ready shared store and an initialized, empty dashboard in edit mode, without a saved identifier. Does not navigate or save the result. |
| `cancelGeneration()` | Prevents new definition applications for pending dashboard creation or edits and clears AI mode. Does not stop a response already streaming or undo changes already applied. A definition application already started is not interrupted and may still complete or be acknowledged after cancellation. A new user message in the same conversation allows new dashboard changes. |
| `replyInChat()` | Selects the conversation that originated the waiting workflow so you can answer clarification questions. |
| `copilot` | Hook-owned `CopilotHandler`, available for custom progress presentations and route-change cleanup with `cancelStaleBuild`. The hook manages its lifecycle. |

The three prop getters accept optional application props; call them without arguments for defaults. Pass
customizations into the getters rather than overriding the returned connection props in JSX. Definitions are
applied only to an initialized dashboard in edit mode. Remount the dashboard and assistant pair when changing
the backend or workspace.

`copilot.cancelStaleBuild(type, nextObjectId?)` returns `false` without changes when a definition application of
that type to the destination is pending. Otherwise, it clears generation intent, interrupts pending applications
of that type, and returns `true`. Previously applied definitions don't prevent cancellation. It doesn't stop
a streaming response or change dashboard content, edit mode, or navigation. See
[Cancel stale dashboard builds on navigation](../control-ai-assistant/#cancel-stale-dashboard-builds-on-navigation)
for the application's responsibilities.

## Props

`GenAIAssistantProps`, `GenAIConversationsProps`, and `GenAiStoreProps` are type aliases, which the generated Props tables don't support yet, so their props are listed by hand. The generated table at the end lists the slots (`IGenAIAssistantSlots`).

### GenAIAssistant

`GenAIAssistant` takes every [`GenAiStore` prop](#genaistore) except `children`, plus these:

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `locale` | `string` | `"en-US"` | The locale of the chat UI. |
| `inputPlaceholder` | `string` | Bundled localized placeholder | Overrides the chat input placeholder (`Ask here…` in English). Custom text is displayed as-is, without translation. An empty string hides the placeholder. See [Set the input placeholder](../customize-ai-assistant/#set-the-input-placeholder). |
| `onLinkClick` | `(event: LinkHandlerEvent) => string \| undefined` | - | Handles clicks on the catalog items mentioned in the chat. Without it, the items are plain text. See [Link clicks](#link-clicks). |
| `allowNativeLinks` | `boolean` | `false` | Renders catalog items as native `<a>` links to the GoodData web interface. `onLinkClick` fires in both cases. |
| `allowedExternalLinkPrefixes` | `string[]` | - | URL prefixes that allow matching absolute HTTP(S) links in assistant answers to be clickable when `onExternalLinkHandler` is also provided. See [External links in answers](#external-links-in-answers). |
| `onExternalLinkHandler` | `(event: ExternalLinkHandlerEvent) => void` | - | Receives the URL and matched prefix when the user clicks an allowed external link. See [External links in answers](#external-links-in-answers). |
| `disableManage` | `boolean` | `false` | Turns off the manage permission for the user even if the user has it. |
| `disableAnalyze` | `boolean` | `false` | Turns off the analyze permission for the user even if the user has it. |
| `disableFullControl` | `boolean` | `false` | Turns off the full control permission for the user even if the user has it. |
| `dashboardSelector` | `DashboardSelectorEvaluator \| null` | - | Builds the ambient context of the chat from a dashboard. Pass `null` to clear a previously derived dashboard context. See [Connect the assistant to a dashboard](../ai-assistant-layout/#connect-the-assistant-to-a-dashboard). |
| `slots` | `IGenAIAssistantSlots` | - | Customizations of the assistant UI. See [Slots](#slots). |
| `className` | `string` | - | Additional class name applied to the root element. |
| `mode` | `GenAIAssistantMode` | `"docked"` | Layout of the assistant, `"docked"` or `"fullscreen"`. See [Display mode](#display-mode). |
| `onModeChange` | `(mode: GenAIAssistantMode) => void` | - | Called when the display mode changes on its own, for example after `setFullscreenAction` is dispatched. |

### GenAIConversations

`GenAIConversations` takes every [`GenAiStore` prop](#genaistore) except `children`, plus these:

| Name | Type | Default | Description |
| --- | --- | --- | --- |
| `locale` | `string` | `"en-US"` | The locale of the conversations UI. |
| `onConversationSelect` | `(conversation: IChatConversationLocal) => void` | - | Called after the user selects a conversation. The selection is already applied to the store. |
| `slots` | `IGenAIAssistantSlots` | - | Customizations of the conversation history UI. See [Customize conversation history](../customize-ai-assistant/#customize-conversation-history). |
| `className` | `string` | - | Additional class name applied to the root element. |

### GenAiStore

| Name | Type | Description |
| --- | --- | --- |
| `backend` | `IAnalyticalBackend` | Backend instance. Falls back to the `BackendProvider` context. |
| `workspace` | `string` | Workspace ID. Falls back to the `WorkspaceProvider` context. |
| `colorPalette` | `IColorPalette` | Color palette for the visualizations in the chat. |
| `catalogItems` | `CatalogItem[]` | Catalog items for autocompletion. Loaded lazily when not provided. |
| `dashboards` | `IListedDashboard[]` | Dashboards offered by the context chooser. When provided, the list is taken as complete and no dashboards are loaded from the backend. |
| `visualizations` | `IInsight[]` | Visualizations offered by the context chooser. When provided, the list is taken as complete and no visualizations are loaded from the backend. |
| `settings` | `IUserWorkspaceSettings` | Workspace settings for the chat UI. |
| `eventHandlers` | `ChatEventHandler[]` | Handlers of the events that the child components emit. See [Events](#events). |
| `onLinkClick` | `(event: LinkHandlerEvent) => string \| undefined` | Handles clicks on the catalog items mentioned in the chat, for all child components. |
| `allowNativeLinks` | `boolean` | Renders catalog items as native `<a>` links to the GoodData web interface. Defaults to `false`. |
| `objectTypes` | `GenAIObjectType[]` | Restricts the object types the assistant searches and suggests. |
| `includeTags` | `string[]` | Includes only metadata objects with these tags. |
| `excludeTags` | `string[]` | Excludes metadata objects with these tags. |
| `mode` | `GenAIAssistantMode` | Layout of the assistant, `"docked"` or `"fullscreen"`. |
| `displayMode` | `GenAIAssistantDisplayMode` | Display mode of the assistant. |
| `providedStore` | `Promise<Store>` | A store to use instead of creating a new one. |
| `onDispatcher` | `(dispatch: EnhancedStore["dispatch"]) => void` | Called with the store dispatcher after the store is initialized. |
| `children` | `ReactNode \| ((genAIStore: EnhancedStore) => ReactNode)` | Components or a render function wrapped by the shared store. |

### IGenAIAssistantSlots

{{% props %}}
