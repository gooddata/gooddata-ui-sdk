# Gooddata GenAI SDK

[![npm version](https://img.shields.io/npm/v/@gooddata/sdk-ui-gen-ai)](https://www.npmjs.com/@gooddata/sdk-ui-gen-ai)&nbsp;
[![npm monthly downloads](https://img.shields.io/npm/dm/@gooddata/sdk-ui-gen-ai)](https://npmcharts.com/compare/@gooddata/sdk-ui-gen-ai?minimal=true)&nbsp;
![typescript](https://img.shields.io/badge/typescript-first-blue?logo=typescript)

This package is a part of the [GoodData.UI SDK](https://sdk.gooddata.com/gooddata-ui/docs/about_gooddataui.html).
To learn more, check [the source monorepo](https://github.com/gooddata/gooddata-ui-sdk).

This package provides a set of React-based UI components and hooks for GenAI chatbot and other AI-based functionality.

Example usage:

```tsx
import { GenAIAssistant } from "@gooddata/sdk-ui-gen-ai";
import "@gooddata/sdk-ui-gen-ai/styles/css/main.css";

const App = () => {
    return <GenAIAssistant workspaceId="your-workspace-id" backend={tigerBackend} />;
};
```

## Authentication and conversation errors

Reuse the authentication provider configured on the `backend`, including its `onNotAuthenticated`
handling for sign-in or redirection. The assistant does not need a second authentication lifecycle,
token store, or chat-specific sign-in callback. Let the existing provider and embedding application
own authentication recovery; the assistant displays an actionable sign-in-again message for HTTP 401
or `NOT_AUTHENTICATED` errors. An ordinary HTTP 403 means insufficient permissions, not failed
authentication, and should not start a sign-in flow.

HTTP 404 means the requested result or conversation is no longer available; it does not necessarily
mean an expired sign-in session or a cache miss. The assistant suggests starting a new conversation
and trying again. A response stream that closes without visible assistant content shows an
`EMPTY_RESPONSE` error asking the user to send their question again. Backend errors end the
response rather than leaving the assistant generating indefinitely, preserving any partial answer
and displaying the error in a separate message. Client-side item conversion errors (`code: 0`)
are displayed without stopping the remaining response.

The existing `eventHandlers.chatAssistantMessage` event payload includes an optional
`error: IChatConversationErrorContent` field. When present, it provides the structured error,
including its `reason` and HTTP status `code` when available. Use this field rather than parsing
the displayed message; no additional error callback is required. Raw error details and trace IDs
remain available through **Show more** in the assistant UI.

## UI language

The `locale` prop controls the assistant's localized UI, including error messages. It does not
guarantee the language of server-generated conversation titles or other generated content.

## Custom input placeholder

Set `inputPlaceholder` on `GenAIAssistant` to override the chat input placeholder:

```tsx
<GenAIAssistant backend={backend} workspace="your-workspace-id" inputPlaceholder="Ask about your data…" />
```

`GenAIStandaloneInput` (available from `@gooddata/sdk-ui-gen-ai/internal`) accepts the same prop.
Custom text is displayed as-is; the embedding application is responsible for translating it.
Omitting the prop keeps the bundled localized placeholder ("Ask here…" in English).
An empty string hides the placeholder. The standalone input's existing `placeholder` prop remains
supported, with `inputPlaceholder` taking precedence when both are supplied.

## Custom send button

Pass a `SendButton` component through `GenAIAssistant`'s `slots` to replace the send button:

```tsx
import { GenAIAssistant, type IGenAIAssistantSlots } from "@gooddata/sdk-ui-gen-ai";

const CustomSendButton: NonNullable<IGenAIAssistantSlots["SendButton"]> = ({ defaultProps }) => (
    <button type="button" disabled={defaultProps.isDisabled} onClick={defaultProps.onClick}>
        {defaultProps.isInProgress ? "Generating…" : "Send message"}
    </button>
);

<GenAIAssistant backend={backend} workspace="your-workspace-id" slots={{ SendButton: CustomSendButton }} />;
```

The slot follows the standard `Default` / `defaultProps` contract. `defaultProps` contains
`isDisabled`, `isInProgress` (response generation in the current conversation), and `onClick`,
which sends the current input and does nothing while sending is unavailable. Use `isDisabled`
for the button's disabled state; it also covers empty input and other busy states.
Custom labels must be accessible and translated by the embedding application.
To wrap the SDK button instead, render `<Default {...defaultProps} />` inside the slot.
`DefaultSendButton` and `IGenAIAssistantSendButtonProps` are also exported for reuse.
Without the slot, the localized SDK button and its tooltip are unchanged. Enter-to-send is unaffected.

`GenAIStandaloneInput` accepts the same slot; its `isInProgress` is always `false` because it
starts a conversation rather than generating a response itself.

## Links in assistant answers

External HTTP(S) links in assistant answers are displayed as non-clickable text; enabling external
navigation is outside the current link-rendering policy. Bare URLs and URLs used as Markdown link
labels retain their literal URL characters, including underscores. Markdown links with descriptive
labels display those labels without enabling external navigation. Supported internal `gooddata://`
links retain their existing navigation and permission checks.

## Headless copilot workflow (alpha)

`CopilotHandler` owns plain immutable workflow state; it requires no Redux setup.
Register each build type with its reacting skills, pure definition target resolver,
and host application callback. Create one instance per editor/runtime, not a singleton.

The handler accepts definitions matching the open builder target, including history replays.
Other definitions must be live and belong to pending generation, the currently edited object,
or the open builder's applied conversation. Builder follow-ups may change the draft identifier;
server thread IDs take precedence over local conversation IDs when both are available.

Use `copilot.hasDefinition(target)` to check whether the exact workflow type and object ID have a
pending or applied definition, independently of the current view or selected conversation. Hosts can
use this query to restore chat for fresh builder URLs without switching chats after in-session applications.

When leaving a builder, call `copilot.cancelStaleBuild(type, nextObjectId)` to cancel generation
and interrupt applications of that type. It returns `false` without changes when an application
to the next object is in progress, preserving intentional draft opening. Applied definitions do not
prevent cancellation. The host still owns navigation, edit-mode checks, and exiting the editor.

`cancelGeneration(type)` prevents pending creation or edits of that type from being applied,
including responses whose skill has not yet been identified. Cancellation remains effective after
the response finishes; a new user turn in the same conversation allows new changes. It does not
stop the assistant stream, undo applied changes, or interrupt a definition application already in progress.

```typescript
import { CopilotBuildType, CopilotHandler } from "@gooddata/sdk-ui-gen-ai";

const copilot = new CopilotHandler({
    registrations: [
        {
            type: CopilotBuildType.Dashboard,
            skills: ["dashboard_builder", "dashboard_editor"],
            resolveDefinition: (event) =>
                event.definitionType === "dashboard" && event.dashboard
                    ? { type: CopilotBuildType.Dashboard, objectId: event.dashboard.identifier }
                    : undefined,
            onApplyDefinition: (event, applicationId, target) => {
                // Install in the host. Dispatching a host action is not completion.
                installDefinition(event).then(
                    () => copilot.definitionApplied(applicationId, target),
                    () => copilot.definitionApplicationInterrupted(applicationId),
                );
            },
        },
    ],
});

const unsubscribe = copilot.subscribe(() => {
    renderProgress(copilot.getStatus({ type: CopilotBuildType.Dashboard }));
});
copilot.startGeneration(CopilotBuildType.Dashboard);
// Forward each existing ChatEvent once: copilot.handleEvent(event).
// On teardown:
unsubscribe();
copilot.dispose();
```

`installDefinition` and `renderProgress` above are application functions. Pure consumers can use
`transitionCopilot` and the exported selectors directly. React consumers may subscribe with
`useCopilotSnapshot(copilot)`; the hook adds no workflow owner. Application-owned string enums
can replace the built-in `CopilotBuildType` without changing the lifecycle algorithm.

Switching conversations clears foreground reasoning, not outstanding workflow ownership.
Activated creation requests continue to contribute progress across chats; edit and builder
scopes also include their matching background requests. Unanswered clarification questions keep
waiting across conversation switches, as do creation workflows awaiting a general follow-up reply.
A finished edit turn, including one in the builder, releases its lock unless a clarification form is
still open; an answer that offers a chart or asks a question in text does not keep it. A follow-up
from the conversation that filled the builder shows building while its answer streams, even without
a new skill activation.
Replying resumes the same workflow; failure, cancellation, target reset, or definition
application acknowledgement releases it. In-progress applications stay building until acknowledgement.
Clarifications can be answered through the form or by typing in chat. A clarification event with
`responses: null` dismisses the form before a typed reply; it does not cancel the workflow or release its lock.
The originating conversation owns its loader: ordinary messages, reasoning, completion, or failure in
another chat cannot replace its progress or release its lock. Ownership transfers only when another
conversation activates a configured skill for the same workflow and target. Superseded responses cannot
reclaim ownership or restore an old wait after the new workflow finishes; other targets remain independent.

Known limitation: with agent switching enabled, a successful response event can wait for agent metadata
to load. If a custom integration submits another turn in the same conversation during that wait,
the delayed completion can finish the newer copilot request. The standard chat input blocks submission
while agents are loading; custom integrations should do the same. Cancellation events do not wait
for agent metadata. This narrow ordering race is accepted without adding per-conversation event queues;
if stronger guarantees become necessary, response events should carry explicit turn identity.

### When a workflow holds its lock

`getStatus(scope)` reports `generating`, `building` or `waiting` while a workflow holds the lock for
that scope, and `idle` otherwise. Hosts usually lock the editor for any status other than `idle`.

A user message never releases the lock. A reply to a waiting workflow, typed or through the form,
always moves it to `generating` or `building`; the assistant's answer decides what follows.

| Situation                                                      | Status                  | What follows                                                                 |
| -------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------- |
| Creation started with `startGeneration`, before any definition | `generating`/`building` | definition application acknowledgement, `cancelGeneration`, failure          |
| Creation answered with a question, before any definition       | `waiting`               | the reply streams as `generating`/`building`; the assistant's answer decides |
| A turn of the owning workflow is streaming                     | `building`              | the assistant's answer decides                                               |
| The assistant's answer holds a clarification form              | `waiting`               | the reply streams as `building`; the assistant's next answer decides         |
| A definition is being applied                                  | `building`              | `definitionApplied` or `definitionApplicationInterrupted`                    |
| An edit answer that offers a chart or asks in text             | `idle`                  | (not held; a reply starts a new request)                                     |
| Any other finished edit answer                                 | `idle`                  | (not held)                                                                   |

Only `startGeneration` marks a workflow as creation. A dashboard created by a plain chat message is
an edit request, so it does not wait between its first answer and its first definition.

## Composing overlay (alpha)

Wrap any editor with loading, reasoning, and waiting-for-reply presentation. No dashboard
configuration or Redux store is needed. The visibility predicate controls only composing UI;
wrapped content stays mounted. It is evaluated during rendering, so rerender when its inputs change.
The wrapper fills its host and positions the overlay relative to that host.

```tsx
import { CopilotInteractionComposing } from "@gooddata/sdk-ui-gen-ai";
import "@gooddata/sdk-ui-gen-ai/styles/css/copilotInteractionComposing.css";

<CopilotInteractionComposing
    status="building"
    reasoningTitle="Arranging visualizations"
    isVisible={() => !isExporting}
    onReplyInChat={openChat}
>
    <Editor />
</CopilotInteractionComposing>;
```

Use `generating` or `building` for loading (optionally with a reasoning heading), `waiting`
for the reply banner, and `idle` for no composing UI. Supply `locale` for localized labels.
`CopilotInteractionComposingWithHandler` accepts `copilot` and `scope` instead of `status`
and `reasoningTitle` and subscribes directly to the same runtime-owned handler. Its optional
`onReplyInChat(threadId)` receives the owning waiting workflow's thread, not whichever
chat is currently selected. It does not dispose that handler when unmounted. Both variants also
ship in `styles/css/main.css`.

## License

(C) 2017-2026 GoodData Corporation

This project is under commercial license. See [LICENSE](https://github.com/gooddata/gooddata-ui-sdk/blob/master/libs/sdk-ui-gen-ai/LICENSE).
