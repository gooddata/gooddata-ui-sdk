---
title: Place and connect the AI Assistant
category: AI & Modules
diataxis_type: howto
api_symbols:
  - "@gooddata/sdk-ui-gen-ai:GenAIAssistant"
  - "@gooddata/sdk-ui-gen-ai:GenAIConversations"
  - "@gooddata/sdk-ui-gen-ai:GenAiStore"
  - "@gooddata/sdk-ui-gen-ai:useDashboardCopilot"
  - "@gooddata/sdk-ui-gen-ai:CopilotInteractionComposingWithHandler"
source_files:
  - src/components/GenAIChat.tsx
  - src/components/GenAiConversations.tsx
  - src/components/GenAiStore.tsx
  - src/copilot/useDashboardCopilot.ts
  - src/copilot/CopilotInteractionComposingWithHandler.tsx
related_pages:
  - /docs/ai-modules/ai-assistant
  - /docs/ai-modules/control-ai-assistant
  - /docs/ai-modules/customize-ai-assistant
  - /docs/dashboard-plugins/dashboard
  - /docs/ai-modules/semantic-search
description: Switch the AI Assistant between docked and fullscreen layouts, show the conversations list next to the chat, connect the assistant to a dashboard, and hand it a Semantic Search query.
ai_generated_body: true
type: docs
weight: 52
section: AI & Modules
---

Place the AI Assistant in your layout and connect it to the components around it. Every example needs the AI Assistant set up in your organization, see [Prerequisites](../ai-assistant/#prerequisites).

To change the chat input hint, see [Set the input placeholder](../customize-ai-assistant/#set-the-input-placeholder).

## Switch between the docked and fullscreen layouts

Use `mode` to switch the assistant between the compact `docked` layout, intended for a side panel, and the wide `fullscreen` layout, intended for a full-page section. `mode` changes only the internal layout; size the container yourself.

Keep the mode in state, and update it from `ChatModeChangeEvent` so that the header's expand and minimize control stays in sync with your chrome:

```tsx
import { useState } from "react";

import {
    GenAIAssistant,
    type GenAIAssistantMode,
    isChatModeChangeEvent,
    type ChatModeChangeEvent,
} from "@gooddata/sdk-ui-gen-ai";

const App = () => {
    const [mode, setMode] = useState<GenAIAssistantMode>("docked");

    return (
        <div className={mode === "fullscreen" ? "my-app-ai-page" : "my-app-ai-panel"}>
            <button onClick={() => setMode(mode === "docked" ? "fullscreen" : "docked")}>
                Toggle fullscreen
            </button>
            <GenAIAssistant
                mode={mode}
                eventHandlers={[
                    {
                        eval: isChatModeChangeEvent,
                        handler: (event: ChatModeChangeEvent) => {
                            setMode(event.mode);
                        },
                    },
                ]}
            />
        </div>
    );
};
```

When the control that toggles the mode lives outside the component tree that renders the assistant, dispatch `setFullscreenAction` through the store dispatcher instead:

```tsx
import { GenAIAssistant, setFullscreenAction } from "@gooddata/sdk-ui-gen-ai";

<GenAIAssistant
    onDispatcher={(dispatch) => {
        dispatch(setFullscreenAction({ isFullscreen: true }));
    }}
/>;
```

On small screens, the assistant always uses the fullscreen layout. [Display mode](../ai-assistant/#display-mode) describes the events in detail.

## Show the conversations list next to the chat

Render `GenAIConversations` and `GenAIAssistant` inside one `GenAiStore`. Both read the active conversation from the store, so selecting a conversation in the list switches the chat without extra wiring.

```tsx
import { GenAiStore, GenAIConversations, GenAIAssistant, startNewConversationAction } from "@gooddata/sdk-ui-gen-ai";

import "@gooddata/sdk-ui-gen-ai/styles/css/main.css";

const App = () => {
    let dispatcher: (action: unknown) => void = () => undefined;

    return (
        <GenAiStore onDispatcher={(storeDispatch) => (dispatcher = storeDispatch)}>
            <GenAIConversations
                onConversationSelect={(conversation) => {
                    // The selection is already applied to the shared store;
                    // use the callback for your own side effects, for example routing
                    console.log(`Selected conversation: ${conversation.title}`);
                }}
            />
            <GenAIAssistant />
            <button onClick={() => dispatcher(startNewConversationAction())}>New conversation</button>
        </GenAiStore>
    );
};
```

### Split layout with the conversations list

This layout puts the list and the chat in separate panels, with a shared "new conversation" button between them:

```tsx
import { type CSSProperties, useState } from "react";

import {
    GenAiStore,
    GenAIConversations,
    GenAIAssistant,
    startNewConversationAction,
} from "@gooddata/sdk-ui-gen-ai";

import "@gooddata/sdk-ui-gen-ai/styles/css/main.css";

export function App() {
    const [dispatcher, setDispatcher] = useState<(action: unknown) => void>(() => {
        return (() => undefined) as (action: unknown) => void;
    });

    return (
        <GenAiStore
            onDispatcher={(storeDispatch) => {
                setDispatcher(() => storeDispatch);
            }}
        >
            <div style={getConversationsStyle()}>
                <GenAIConversations />
            </div>
            <button
                style={getButtonStyle()}
                onClick={() => {
                    dispatcher(startNewConversationAction());
                }}
            >
                NEW CONVERSATION
            </button>
            <div style={getAssistantStyle()}>
                <GenAIAssistant />
            </div>
        </GenAiStore>
    );
}

function getConversationsStyle(): CSSProperties {
    return {
        position: "absolute",
        width: "350px",
        left: "30px",
        top: "30px",
        bottom: "30px",
        border: "3px solid #ccc",
        borderRadius: "10px",
        overflow: "auto",
    };
}

function getAssistantStyle(): CSSProperties {
    return {
        position: "absolute",
        width: "500px",
        right: "30px",
        top: "30px",
        bottom: "30px",
        border: "3px solid #ccc",
        borderRadius: "10px",
        overflow: "hidden",
    };
}

function getButtonStyle(): CSSProperties {
    return {
        position: "absolute",
        right: "50%",
        top: "50%",
    };
}
```

How the integration works:

- `GenAiStore` provides a shared dispatcher and synchronized state for both components.
- `GenAIConversations` and `GenAIAssistant` read the active conversation from that store, so selecting a
  conversation in the list switches the assistant pane without extra wiring.
- The shared "new conversation" button dispatches `startNewConversationAction` once through the store dispatcher,
  keeping both panels in sync.

## Build your own conversation list

To render the list yourself, read the conversations from the store with the `@alpha` hooks `useGenAiConversations`, `useGenAiConversationsLoaded`, and `useGenAiCurrentConversation`, and switch the conversation with `setCurrentConversationAction`.

```tsx
import {
    GenAiStore,
    useGenAiConversations,
    setCurrentConversationAction,
    useGenAiDispatcher,
} from "@gooddata/sdk-ui-gen-ai";

const MyConversations = () => {
    const dispatch = useGenAiDispatcher();
    const conversations = useGenAiConversations();

    return (
        <ul>
            {conversations?.map((conv) => (
                <li
                    key={conv.localId}
                    onClick={() => dispatch(setCurrentConversationAction({ conversation: conv }))}
                >
                    {conv.title}
                </li>
            ))}
        </ul>
    );
};

const App = () => (
    <GenAiStore>
        <MyConversations />
    </GenAiStore>
);
```

## Rendering a proposed dashboard

An AI-proposed dashboard can have an identifier before it exists in metadata. Do not load it by identifier
or treat its presence as proof that the dashboard was saved. Render the `dashboard` and `insights` from the
[proposal-open event](../ai-assistant/#dashboard-proposal-open-event) by value instead.

Your application owns opening the proposal in its dashboard runtime. The proposal event does not save the
dashboard or its insights. Pass `event.dashboard` to the public `Dashboard` prop `dashboard`, explicitly set
`config.aiMode: "active"`, and pass
`{ insights: event.insights, plugins: [] }` through `config.references` for proposals without plugins.
Supply any referenced plugins as well. This initializes the snapshot without loading the dashboard by ID.
Any truthy AI workflow mode enables this snapshot initialization for an `IDashboard` value. Omitted or `null`
AI mode leaves normal initialization unchanged; string and reference inputs continue to load normally.

Set `config.initialRenderMode: "edit"` to allow editing and Save; backend permissions still apply.
AI mode must be enabled explicitly; supplying a snapshot alone does not enable it.
Save updates the dashboard if it already exists and creates it otherwise. See the
[Dashboard reference](../../dashboard-plugins/dashboard/#render-an-ai-generated-dashboard) for standalone usage.

After a successful AI-assisted save, `DashboardSaved.payload` includes `originalDashboardId` (the proposal
identifier) and `savedInsights` (the `originalInsightId` to `savedInsightId` mappings for newly persisted insights).
Use the persisted identifiers for subsequent navigation. Do not mark the proposal saved before the save event:
cancelling a dialog or failing to save does not constitute a successful save.

The complete example below handles Open through `assistantProps({ onLinkClick })`, which records the proposal's
originating conversation for save synchronization. Keep the same hook and `GenAiStore` mounted when opening a
proposal; remount only `Dashboard` if a new editing session is needed. Opening a proposal does not require a
manual save-sync action.

## Connect the assistant to a dashboard

Use `useDashboardCopilot` to connect one [`Dashboard`](../../dashboard-plugins/dashboard/) and one
`GenAIAssistant` through a shared `GenAiStore`. The hook keeps dashboard context current, applies dashboard
definitions from the assistant in edit mode, tracks progress and clarification questions, and synchronizes
saved dashboard and visualization identifiers with the originating conversation when you save the dashboard.

{{% alert color="warning" title="Alpha API" %}}
`useDashboardCopilot` is `@public`. Its `copilot` and `composingProps` result members and
`CopilotInteractionComposingWithHandler` remain `@alpha` and may change or be removed without a major version bump.
{{% /alert %}}

Call the hook once per dashboard and assistant pair. Put both components inside the same `GenAiStore`, but wrap
only the dashboard in `CopilotInteractionComposingWithHandler`. This keeps the chat available while the dashboard
shows progress or waits for clarification answers.

The example assumes an authenticated backend and workspace from `BackendProvider` and `WorkspaceProvider`.
Use an agent with dashboard builder/editor skills and replace `<dashboard-id>` with a dashboard you can edit
(or omit `dashboard` to start empty). The application handles proposal Open in the existing page and delegates
other links to its navigation layer. This example opens proposals in the same pane, even for `newTab` requests;
adapt this policy to your application. See [Link clicks](../ai-assistant/#link-clicks) for the event contract.

```tsx
import { useMemo, useState } from "react";

import { Dashboard, type DashboardSaved, type IDashboardProps, isDashboardSaved } from "@gooddata/sdk-ui-dashboard";
import {
    CopilotInteractionComposingWithHandler,
    GenAIAssistant,
    GenAiStore,
    type ChatUserMessageEvent,
    type DashboardProposalOpenEvent,
    type LinkHandlerEvent,
    isChatUserMessageEvent,
    isDashboardProposalOpenEvent,
    useDashboardCopilot,
} from "@gooddata/sdk-ui-gen-ai";

import "@gooddata/sdk-ui-dashboard/styles/css/main.css";
import "@gooddata/sdk-ui-gen-ai/styles/css/main.css";

type DashboardWithAssistantProps = {
    onNavigateLink: (event: LinkHandlerEvent) => string | undefined;
};

const chatEventHandlers = [
    {
        eval: isChatUserMessageEvent,
        handler: (event: ChatUserMessageEvent) => console.log(event.question),
    },
];

function onDashboardSaved(event: DashboardSaved) {
    const { dashboard, originalDashboardId, savedInsights } = event.payload;
    console.log("Saved dashboard:", dashboard.identifier, originalDashboardId, savedInsights);
}

const dashboardEventHandlers = [{ eval: isDashboardSaved, handler: onDashboardSaved }];

export function DashboardWithAssistant({ onNavigateLink }: DashboardWithAssistantProps) {
    const { genAiStoreProps, dashboardProps, assistantProps, composingProps } = useDashboardCopilot();
    const [proposal, setProposal] = useState<DashboardProposalOpenEvent>();
    const [revision, setRevision] = useState(0);
    const references = useMemo<IDashboardProps["config"]["references"]>(
        () => (proposal ? { insights: proposal.insights, plugins: [] } : undefined),
        [proposal],
    );
    const connectedDashboardProps = dashboardProps({
        dashboard: proposal?.dashboard ?? "<dashboard-id>",
        config: {
            initialRenderMode: "edit",
            enableInsightEditing: true,
            references,
        },
        eventHandlers: dashboardEventHandlers,
        onStateChange: (state) => console.log("Dashboard state:", state),
    });

    return (
        <GenAiStore
            {...genAiStoreProps({
                eventHandlers: chatEventHandlers,
                onDispatcher: (dispatch) => console.log("AI Assistant dispatcher:", dispatch),
            })}
        >
            <div style={{ display: "flex", height: "100vh" }}>
                <div style={{ flex: 1, minWidth: 0, overflow: "auto" }}>
                    <CopilotInteractionComposingWithHandler {...composingProps}>
                        <Dashboard
                            key={revision}
                            {...connectedDashboardProps}
                            config={{
                                ...connectedDashboardProps.config,
                                aiMode: connectedDashboardProps.config?.aiMode ?? (proposal ? "active" : undefined),
                            }}
                        />
                    </CopilotInteractionComposingWithHandler>
                </div>
                <div style={{ width: 400, flexShrink: 0 }}>
                    <GenAIAssistant
                        {...assistantProps({
                            allowNativeLinks: false,
                            onLinkClick: (event) => {
                                if (isDashboardProposalOpenEvent(event)) {
                                    event.preventDefault();
                                    setProposal(event);
                                    setRevision((value) => value + 1);
                                    return undefined;
                                }
                                return onNavigateLink(event);
                            },
                            className: "my-assistant",
                            inputPlaceholder: "Ask about this dashboard",
                        })}
                    />
                </div>
            </div>
        </GenAiStore>
    );
}
```

Click **Open** on a proposal, review or edit the rendered dashboard, then use its **Save** control. Opening
another proposal replaces the editing session in this minimal example; a production application should
confirm before discarding unsaved changes. Keep the proposal snapshot and its references stable while editing.

`dashboardProps` controls `config.aiMode`, including returning `undefined` when idle before a definition is
applied. Supplying `"active"` only inside the getter's input would be overwritten and could load an unsaved
proposal by ID. The example merges the returned config after composition and falls back to `"active"` only
while a proposal is open, preserving the hook's active workflow modes, references, and connected handlers.

`onDashboardSaved` above is registered through `eventHandlers`; it is not a separate Dashboard prop. The hook's
internal save handler runs before application handlers and synchronizes the persisted dashboard ID and newly
saved insight IDs with the originating conversation. It uses the definition-application source when available,
or the proposal Open source captured by `assistantProps({ onLinkClick })` for directly opened proposals.
Do not bypass that wrapper or remount the hook/store on Open: doing so loses the source needed for synchronization.
No manual `dashboardSavedAction` dispatch is needed.

### Customize the connected components

`genAiStoreProps`, `dashboardProps`, and `assistantProps` are functions, not prop objects. Pass your
customizations into them and spread the returned props onto the matching component. Call them without arguments
for the default connection, for example `assistantProps()`. Spread `composingProps` directly.

- `genAiStoreProps({ eventHandlers, onDispatcher })` retains the internal chat handlers and appends yours in the
  supplied order. Its `onDispatcher` calls the internal callback first, then yours with the same dispatcher.
- `dashboardProps({ eventHandlers, onStateChange, config })` retains the internal dashboard handlers and appends
  yours in the supplied order. Its `onStateChange` calls the internal callback first, then yours with the same
  state and dispatch. It preserves your configuration except for `config.aiMode`, which the copilot controls.
- `assistantProps({ onLinkClick, className, inputPlaceholder, slots })` passes assistant customizations through
  while keeping `dashboardSelector` controlled by the hook, even if you supply your own selector or `null`.
  Its `onLinkClick` wrapper records guarded proposal Open events by dashboard ID before calling your handler,
  so a directly opened proposal can synchronize its saved IDs with the originating conversation.

Other props pass through unchanged. Attach chat `eventHandlers` and `onDispatcher` to the outer store through
`genAiStoreProps`, not the nested assistant. Don't replace returned handlers or context with later JSX props;
doing so disconnects the integration. For directly opened proposals, use the config merge shown above to add
the explicit AI-mode fallback without discarding the returned configuration or workflow mode.

Keep your `eventHandlers` arrays stable between renders. The getters cache each combined array by the supplied
array's reference; a new dashboard handler array reinitializes the dashboard store. Declare static handlers
outside the component, as in the example, or use `useMemo` with the appropriate dependencies for handlers that
read props or state. Replace the array when handlers change instead of mutating it.

### Generate a new dashboard

For a new dashboard, omit the `dashboard` prop and mount an empty `Dashboard` in edit mode. After the dashboard
has initialized and the shared chat store is ready, call `generateDashboard(message)` from the hook. It starts
a new conversation and sends the generation request. Your application must ensure that dashboard building is
enabled (`enableGenAiDashboardBuilderSkill`). Use an agent with the `dashboard_builder` skill. If an assistant
message identifies an agent without any registered dashboard skills (`dashboard_builder` or `dashboard_editor`),
`CopilotHandler` clears generation progress while letting the assistant respond normally. Missing agent details
do not cancel generation.

When a responding agent ID is available, assistant events wait for agent loading already in progress or pending
in an open, non-preview chat. A failed load releases the events without agent details. This does not initiate
agent loading in a closed chat, and service errors do not wait for agent loading.

If generation ends without applying a dashboard definition, including an unsupported agent or an AI-service
error, the hook clears AI mode and returns the dashboard to its normal idle state. After a definition has been
applied, AI mode stays active until a successful save, explicit cancellation, or dashboard disconnection.

`generateDashboard` doesn't navigate, replace a saved dashboard, or save the generated result. It ignores calls
when the dashboard is still loading, isn't in edit mode, or has a saved dashboard identifier. Use
`sendMessage(message)` for follow-up requests in the current conversation. `cancelGeneration()` clears creation
intent; it doesn't stop an assistant response that is already streaming.

The hook owns one `CopilotHandler` for the pair and manages its lifecycle. Remount the pair when changing the
backend or workspace. See the [hook return values](../ai-assistant/#usedashboardcopilot-hook) for the other helpers.

If the pair stays mounted while navigating between AI drafts, your application must also handle stale builds
and exit stale editing sessions. See [Cancel stale dashboard builds on navigation](../control-ai-assistant/#cancel-stale-dashboard-builds-on-navigation).

### Provide dashboard context without copilot editing

If you only need the assistant to read dashboard context, pass `dashboardSelector` directly instead of using
`useDashboardCopilot`. This keeps the AI Assistant informed about filters and widgets but doesn't apply generated
dashboard definitions or show composing progress.

To do this, you need to capture the `DashboardSelectorEvaluator` from the `onStateChange` callback of the `Dashboard` component and pass it to the `GenAIAssistant`.
If the dashboard is closed or unmounted, pass `null` to clear the previously derived ambient dashboard context.

`onStateChange` fires on every action of the dashboard store, so the evaluator below is new on each call. The assistant builds the context from each evaluator and updates it, and emits `onContextChange`, only when the context differs from the previous one.

```tsx
import { useCallback, useState } from "react";
import { Dashboard, DashboardSelectorEvaluator, DashboardState } from "@gooddata/sdk-ui-dashboard";
import { GenAIAssistant, GenAiStore } from "@gooddata/sdk-ui-gen-ai";

export function App() {
    const dashboardId = "<dashboard-id>";
    const [evaluator, setEvaluator] = useState<DashboardSelectorEvaluator | undefined>();

    const onStateChange = useCallback((state: DashboardState) => {
        // Capture the selector evaluator from the state
        const dashboardSelect: DashboardSelectorEvaluator = (select) => select(state);
        setEvaluator(() => dashboardSelect);
    }, []);

    return (
        <>
            <GenAiStore>
                <GenAIAssistant dashboardSelector={evaluator} />
            </GenAiStore>
            <Dashboard dashboard={dashboardId} onStateChange={onStateChange} />
        </>
    );
}
```

## Run Key Driver Analysis on chat visualizations

Mount `GenAiKeyDriverAnalysis` next to `GenAIAssistant` inside the same `GenAiStore`. See [Key Driver Analysis component](../ai-assistant/#key-driver-analysis-component).

## Hand a Semantic Search query to the assistant

Let users move from a search to a conversation about the same query: put `FooterButtonAiAssistant` in the footer of [`SemanticSearch`](../semantic-search/), and when the user clicks it, send the query to the assistant through the store dispatcher.

You need:

- `SemanticSearch` and `FooterButtonAiAssistant` from `@gooddata/sdk-ui-semantic-search`
- `GenAIAssistant`, the `clearThreadAction` and `newMessageAction` actions, and the `makeUserItem` helper from `@gooddata/sdk-ui-gen-ai`

```tsx
import { useCallback, useEffect, useState } from "react";
import { SemanticSearch, FooterButtonAiAssistant } from "@gooddata/sdk-ui-semantic-search";
import {
    GenAIAssistant,
    type GenAIAssistantProps,
    clearThreadAction,
    newMessageAction,
    makeUserItem,
} from "@gooddata/sdk-ui-gen-ai";

type ChatDispatcher = Parameters<NonNullable<GenAIAssistantProps["onDispatcher"]>>[0];

const MyCustomSearchComponentWithAiAssistant = () => {
    const [chatDispatcher, setDispatcher] = useState<ChatDispatcher | null>(null);
    const [askedQuestion, setAskedQuestion] = useState("");
    const onDispatcher = useCallback(
        (dispatcher: ChatDispatcher) => {
            setDispatcher(() => dispatcher);
        },
        [setDispatcher],
    );

    useEffect(() => {
        if (!chatDispatcher || !askedQuestion) {
            return;
        }

        chatDispatcher(clearThreadAction());
        chatDispatcher(newMessageAction(makeUserItem({ type: "text", text: askedQuestion })));
    }, [chatDispatcher, askedQuestion]);

    return (
        <>
            <SemanticSearch
                onSelect={(item) => {
                    console.log("Selected item:", item);
                }}
                objectTypes={["dashboard", "visualization", "metric"]}
                renderFooter={({ value }, { closeSearch }) => (
                    <FooterButtonAiAssistant
                        onClick={() => {
                            // You can extend the search query with additional context.
                            setAskedQuestion(`Build new visualization based on: ${value}`);
                            closeSearch();
                        }}
                    />
                )}
            />
            <GenAIAssistant onDispatcher={onDispatcher} />
        </>
    );
};
```

When the user clicks the button, the search dropdown closes, the chat thread is cleared, and the query goes to the assistant as a user message. Users can still pick a search result through `onSelect`.
