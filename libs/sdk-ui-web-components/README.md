# GoodData Web Components

This library provides a set of Custom Elements (aka Web Components) to make the embedding of GoodData visualizations
into web applications easier.

The library is meant to be hosted by GoodData.CN and GoodData Cloud for easier integration.
At this time we do not provide an NPM package that you can import directly.

## Integration

To integrate the library into your app, all you need to do is to integrate a script tag with a correct URL to the `<head>`
section of your application.

```html
<script type="module" src="https://{your-GD-server-URL}/components/{workspaceId}.js?auth=sso"></script>

<!-- for example -->
<script type="module" src="https://example.gooddata.com/components/my-workspace.js?auth=sso"></script>
```

The script must be of type `module`, as we are using JavaScript modules for this distribution.

The `auth` query parameter is optional. When set to `sso`, the library will trigger an automatic SSO flow when the user is not
authenticated with the GoodData.CN or GoodData Cloud server, i.e., it will redirect the user to the authentication flow and then
back once the user is authorized.

## Custom authentication flow

If you want to customize the authentication flow, you'll need to provide the authenticated backend yourself. For example:

```html
<script type="module">
    import { setContext } from "https://example.gooddata.com/components/my-workspace.js";
    import tigerFactory, {
        ContextDeferredAuthProvider,
        redirectToTigerAuthentication,
    } from "https://example.gooddata.com/components/tigerBackend.js";

    setContext({
        backend: tigerFactory()
            .onHostname("https://example.gooddata.com")
            // Following is the part that you might want to change in case of a custom authentication flow
            .withAuthentication(new ContextDeferredAuthProvider(redirectToTigerAuthentication)),
        workspaceId: "my-workspace",
        // Optional, mapbox token
        mapboxToken: "my-mapbox-token",
    });
</script>
```

## Cache invalidation

The bundle carries its own copy of the GoodData.UI runtime, including the insight cache
that `gd-insight-embed` and `gd-insight` read through. Call the module-level `clearCaches()`
export to clear it - for example after an insight has been edited elsewhere, or when
switching users:

```html
<script type="module">
    import { clearCaches } from "https://example.gooddata.com/components/my-workspace.js";

    await clearCaches();
</script>
```

**The `await` must complete before any GoodData web component mounts or re-mounts.**
`clearCaches()` clears the cache asynchronously; if a component mounts before the promise
settles, it can still read the stale cached insight. `clearCaches()` can also reject (for
example if its dynamic chunk fails to load), so consider wrapping the `await` in
`try/catch` if your host needs to handle that.

For the common customer scenario - a user edits an insight in the insight editor, then
returns to a page that renders a gallery of `gd-insight-embed` elements for that
workspace - the recommended recipe is to `await clearCaches()` **before** rendering the
gallery:

```html
<script type="module">
    import { clearCaches } from "https://example.gooddata.com/components/my-workspace.js";

    await clearCaches();
    renderInsightGallery(); // mount your gd-insight-embed elements only after this
</script>
```

Calling `refresh()` on each already-mounted `gd-insight-embed` element instead is a
weaker remedy for this scenario: `refresh()` runs _after_ the element has already
mounted and rendered with the stale cached insight, so the user briefly sees the stale
content before it flashes to the refreshed one, and the insight is fetched twice (once
stale, once fresh). Prefer clearing the cache before mounting when you control the
mount timing, and reserve per-element `refresh()` for elements that are already on the
page and cannot be remounted.

Importing `clearInsightViewCaches` from your own application's `@gooddata/sdk-ui-ext`
dependency will not do this - it clears a different copy of the cache than the one the
bundle uses internally, so it has no effect on the embedded components.

## Embedding

Once authentication is set up and ready, you can embed a Dashboard, single visualization, or AI Assistant as follows:

```html
<!-- Recommended dashboard embed runtime -->
<gd-dashboard-embed dashboard="my-dashboard-id"></gd-dashboard-embed>

<!-- Recommended insight embed runtime -->
<gd-insight-embed insight="my-insight-id"></gd-insight-embed>

<!-- Embedding AI Assistant -->
<gd-ai-assistant />
```

`gd-dashboard-embed` and `gd-insight-embed` are the recommended embedding tags for new integrations.
They expose the current property-first API surface.

`gd-dashboard` and `gd-insight` remain available with the original attribute-driven runtime for continuity of existing integrations.

Migration expectations at a high level:

- New integrations should use `gd-dashboard-embed` and `gd-insight-embed`.
- Existing `gd-dashboard` and `gd-insight` integrations continue to use the original behavior for compatibility.
- When migrating from legacy tags, prefer property-driven updates on the embed runtime.

You can also specify the path to load static files from a different location.
The path is modified by setting the `__GD_ASSET_PATH__` window property before the script is loaded.
By default, the library will load static files from the same location as the script itself,
hence the default behavior is as if `__GD_ASSET_PATH__` was set to `.`.

```html
<script>
    window.__GD_ASSET_PATH__ = "https://cdn.example.com/assets/";
</script>
<script type="module" src="https://example.gooddata.com/components/my-workspace-id.js?auth=sso"></script>
```

### Dashboard Custom Elements

`gd-dashboard-embed` is the strict, property-first dashboard runtime.
`gd-dashboard` keeps the original attribute-driven dashboard runtime for legacy integrations.

`gd-dashboard-embed` is property-first:

- Properties are the live control surface.
- Property assignment replaces the previous snapshot.
- Bootstrap attributes stay minimal and are meant only for initial setup.
- The `dashboard` identity is immutable after the first successful render. Reassigning the `dashboard`
  property/attribute on an element that has already rendered is rejected (a `gd-error` is dispatched) rather
  than navigating to the new dashboard. To switch to a different dashboard (for example when implementing
  drill-to-dashboard), mount a new `gd-dashboard-embed` element for the target dashboard instead of rebinding
  the existing one's `dashboard` input.

Supported properties:

- `context` - `{ backend, workspaceId?, mapboxToken?, agGridToken? }`
- `config` - dashboard config snapshot passed to the SDK Dashboard component
- `dashboard` - dashboard identifier

Supported attributes:

- `dashboard` - bootstrap identity
- `workspace` - bootstrap workspace override
- `readonly` - bootstrap convenience for dashboard config
- `locale` - bootstrap convenience for dashboard config
- `mapbox` - bootstrap mapbox token
- `agGrid` - bootstrap AG Grid token

Supported methods:

- `refresh(): Promise<void>` - reinitializes the dashboard using the current `config` snapshot
- `replaceFilters(filters): Promise<void>` - replaces the dashboard filter selection through the dashboard command model.
  This is the Web Components equivalent of the `setFilterContext` postMessage command documented for iframe embedding -
  `setFilterContext` is iframe-only and has no effect on `gd-dashboard-embed`, since there is no iframe/postMessage
  boundary to receive it. `replaceFilters()` must only be called after the element has emitted `gd-ready`.

Supported events:

- `gd-ready` - emitted once after the first successful render
- `gd-error` - emitted for initialization failures, invalid usage, and command failures
- dashboard SDK events are still forwarded as custom events using their original event type

Example:

```html
<gd-dashboard-embed dashboard="my-dashboard-id" id="some-dom-id"></gd-dashboard-embed>
<script type="module">
    const dashboardEl = document.getElementById("some-dom-id");

    dashboardEl.context = {
        backend: window.myBackend,
        workspaceId: "my-workspace",
    };
    dashboardEl.config = {
        isReadOnly: true,
    };

    dashboardEl.addEventListener("gd-ready", () => {
        console.log("dashboard ready");
    });

    dashboardEl.addEventListener("gd-error", (event) => {
        console.error(event.detail);
    });

    await dashboardEl.refresh();
</script>
```

#### Drill-to-dashboard filter propagation

`gd-dashboard-embed` does not automatically navigate to a different dashboard when the user drills into it -
this is true for every embedding method, including the React SDK's `<Dashboard>` component. Only drilling to
the _same_ dashboard is handled automatically (it re-focuses the dashboard's own filters). For drilling to a
_different_ target dashboard, the host application is responsible for mounting the target dashboard and
applying the drill filters itself.

To do this:

1. Listen for the forwarded `GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED` event on the source
   `gd-dashboard-embed`. Its `detail` already contains everything needed - no manual conversion of the raw
   drill event is required:
    - `detail.filters` - drill intersection filters, already in the `(IDashboardFilter | FilterContextItem)[]`
      shape expected by `replaceFilters()`
    - `detail.drillDefinition.target` - the `ObjRef` of the target dashboard
2. Mount a new `gd-dashboard-embed` element for that target dashboard (see the note on immutable `dashboard`
   identity above - do not reuse the source element or rebind its `dashboard` property).
3. Once the new element emits `gd-ready`, call `replaceFilters(detail.filters)` on it.

```html
<gd-dashboard-embed dashboard="source-dashboard-id" id="source-dashboard"></gd-dashboard-embed>
<script type="module">
    const sourceEl = document.getElementById("source-dashboard");

    sourceEl.addEventListener("GDC.DASH/EVT.DRILL.DRILL_TO_DASHBOARD.RESOLVED", (event) => {
        const { filters, drillDefinition } = event.detail;

        const targetEl = document.createElement("gd-dashboard-embed");
        targetEl.dashboard = drillDefinition.target;
        // Keeps a `dashboard-source` link to this dashboard working
        targetEl.id = sourceEl.id;

        targetEl.addEventListener(
            "gd-ready",
            () => {
                targetEl.replaceFilters(filters);
            },
            { once: true },
        );

        sourceEl.replaceWith(targetEl);
    });
</script>
```

### Insight Custom Element

`gd-insight-embed` is the strict insight runtime.
`gd-insight` keeps the original attribute-driven insight runtime for legacy integrations.

`gd-insight-embed` follows the same host model:

- Live properties: `context`, `config`, `insight`, `filters`, `title`
- Bootstrap attributes: `insight`, `workspace`, `locale`, `title`, `mapbox`, `agGrid`, `filters`
- Methods: `refresh(): Promise<void>` - drops the element's cached insight definition and remounts the visualization; the returned promise resolves once loading finishes, and rejects if the insight fails to load or if the cache eviction itself fails. The eviction happens only once both the workspace and the `insight` input resolve; until then it is skipped and the visualization is remounted without it
- `insight` identity is immutable after the first successful render

```html
<!-- with no `title` attribute, the title will not be rendered -->
<gd-insight-embed insight="my-insight"></gd-insight-embed>

<!-- with boolean `title` attribute, the title will be loaded from server and rendered above the visualization -->
<gd-insight-embed insight="my-insight" title></gd-insight-embed>

<!-- with string `title` attribute, the title will be overridden and rendered above the visualization -->
<gd-insight-embed insight="my-insight" title="My custom attribute title"></gd-insight-embed>
```

The `filters` and `title` properties are the preferred way to update insight rendering after mount:

```html
<gd-insight-embed insight="my-insight" id="some-dom-id"></gd-insight-embed>
<script type="module">
    const insightEl = document.getElementById("some-dom-id");

    insightEl.context = {
        backend: window.myBackend,
        workspaceId: "my-workspace",
    };
    insightEl.filters = [
        {
            positiveAttributeFilter: {/* ... */},
        },
    ];
    insightEl.title = "My custom title";

    await insightEl.refresh();
</script>
```

`gd-insight-embed` emits the following events:

- `drill` - when drill is initiated by the user.
- `error` - an error occurred while evaluating the data for the insight.
- `exportReady` - user requested the export, and it's now ready.
- `loadingChanged` - loading state of the insight has changed.
- `insightLoaded` - insight data is fully loaded.
- `gd-ready` - emitted once after the first successful render
- `gd-error` - emitted for initialization failures, invalid usage, and refresh/runtime failures

All events are not cancelable and do not bubble. For more information on the event payload, see the callback description of [the
InsightView component](https://www.gooddata.com/docs/gooddata-ui/latest/learn/visualize_data/insightview#properties).

```html
<gd-insight-embed insight="my-insight" id="some-dom-id"></gd-insight-embed>
<script>
    const insightEl = document.getElementById("some-dom-id");
    insightEl.addEventListener("drill", (event) => {
        // See what's in the event payload
        console.log(event.detail);
    });
</script>
```

### AI Assistant and Gen AI composition Custom Elements

`gd-ai-assistant` supports the following attributes:

- `workspace` - optional, an ID of the workspace for this dashboard. By default, it's taken from the context (e.g. from the script URL).
- `locale` - the localization of the visualization. For available languages, see [the full list of available localizations](https://github.com/gooddata/gooddata-ui-sdk/blob/master/libs/sdk-ui/src/base/localization/Locale.ts).
- `objectTypes` - optional comma-separated list of metadata object types available to assistant search and suggestions.
- `dashboard-source` - optional, the DOM `id` of a `gd-dashboard-embed` element whose dashboard the assistant uses as its context. See [Dashboard context](#dashboard-context).

`gd-ai-assistant`, `gd-ai-conversations`, and `gd-ai-provider` also expose these JavaScript properties and methods:

- `onLinkClick` - callback called when a link in chat is clicked.
- `onDispatcher` - callback that receives the internal dispatcher function.
- `startNewConversationAction()` - helper method that dispatches the start-new-conversation action.

`onDispatcher` is a property callback (not an HTML attribute).
Assign it after the custom element is upgraded:

```html
<gd-ai-provider id="provider"></gd-ai-provider>
<script type="module">
    await customElements.whenDefined("gd-ai-provider");

    const providerEl = document.getElementById("provider");

    providerEl.onDispatcher = (dispatch) => {
        window.genAiDispatch = dispatch;
    };

    document.getElementById("new-conversation")?.addEventListener("click", () => {
        providerEl.startNewConversationAction?.();
    });
</script>
```

```html
<!-- override currently used workspace -->
<gd-ai-assistant workspace="my-workspace"></gd-ai-assistant>

<!-- override locale used in chat -->
<gd-ai-assistant locale="cs-CZ"></gd-ai-assistant>

<!-- restrict object types used by assistant -->
<gd-ai-assistant objectTypes="dashboard,insight"></gd-ai-assistant>
```

#### Dashboard context

`gd-ai-assistant` and `gd-ai-chat` can take their ambient context (dashboard, filters, widgets, active tab,
execution results) from a `gd-dashboard-embed` on the same page. Give the dashboard element an `id` and name it
in `dashboard-source`:

```html
<gd-dashboard-embed id="active-dashboard" dashboard="my-dashboard-id"></gd-dashboard-embed>
<gd-ai-assistant dashboard-source="active-dashboard"></gd-ai-assistant>
```

- The elements find each other by the `id`; they do not need a common parent, and the host wires no events or
  properties between them.
- While no connected `gd-dashboard-embed` has that `id`, or its dashboard is not loaded, the dashboard context
  is cleared. When a new element with the same `id` connects (see
  [Drill-to-dashboard filter propagation](#drill-to-dashboard-filter-propagation)), the assistant links to it.
  Of two connected elements with the same `id`, the most recently connected one is used.
- The assistant is updated only when something it reads from the dashboard changes, not on every action of
  the dashboard store.
- Without the attribute the element does not manage the context at all.
- The context is used only when the `enableAiContextSetup` setting is on for the organization.
- The assistant sees everything the dashboard loaded, including content the host application hides on its own.
- Not supported: the legacy `gd-dashboard` as a source, dashboards whose engine is loaded together with
  backend-linked plugins, and assistants sharing one `gd-ai-provider` while linked to different dashboards.

`gd-ai-conversations` supports the same attributes as `gd-ai-assistant`, except `dashboard-source`, and renders just the conversations panel:

```html
<gd-ai-conversations workspace="my-workspace"></gd-ai-conversations>
```

Use `gd-ai-provider` when composing `gd-ai-conversations` and `gd-ai-assistant` on the same page so both share one store:

```html
<gd-ai-provider workspace="my-workspace">
    <div><gd-ai-conversations></gd-ai-conversations></div>
    <div><gd-ai-assistant></gd-ai-assistant></div>
</gd-ai-provider>
```

`gd-ai-assistant` emits the following events:

- `linkClick` - when user clicks on a link in the chat.
- `chatOpened` - when the chat is opened.
- `chatClosed` - when the chat is closed.
- `chatReset` - when the chat is reset.
- `chatUserMessage` - when user message is added to the chat.
- `chatAssistantMessage` - when assistant message is added to the chat.
- `chatFeedback` - when user provides feedback on the assistant message.
- `chatFeedbackError` - when feedback submission fails.
- `chatVisualizationError` - when an error occurs while rendering the visualization in the chat.
- `chatSaveVisualizationError` - when saving a visualization fails.
- `chatSaveVisualizationSuccess` - when a visualization is saved successfully.
- `chatCopyToClipboard` - when user copies content to clipboard.
- `chatConversationPinned` - when a conversation is pinned.
- `chatConversationPinError` - when pinning a conversation fails.
- `chatConversationDelete` - when user requests conversation deletion.
- `chatConversationDeletedSuccess` - when conversation deletion succeeds.
- `chatConversationDeletedError` - when conversation deletion fails.
- `chatConversationRename` - when user requests conversation rename.
- `chatConversationRenamedSuccess` - when conversation rename succeeds.
- `chatConversationRenamedError` - when conversation rename fails.
- `chatConversationChanged` - when current conversation changes.

All events are not cancelable and do not bubble.

`gd-ai-conversations` emit the same chat event payloads via `event.type`
(for example `chatConversationChanged`, `chatConversationDelete`, `chatConversationDeletedSuccess`, etc.).

```html
<gd-ai-assistant id="some-dom-id"></gd-ai-assistant>
<script>
    const chatEl = document.getElementById("some-dom-id");
    chatEl.addEventListener("linkClick", (event) => {
        // See what's in the event payload
        console.log(event.detail);
    });
</script>
```

### Debug local build

You need to define the following variables in an `.env` file: `VITE_BACKEND_URL`, `VITE_AUTH_TOKEN`, `VITE_WORKSPACE`, `VITE_DASHBOARD`, `VITE_INSIGHT`.

For the `VITE_BACKEND_URL`, you need to go to your GoodData server settings and configure Cross-Origin Resource Sharing (CORS) to allow requests from:

`http://localhost:9999/`

First, you need to build your changes by running `rushx build-dev`. This will produce a fresh build in the `esm` directory.
Once you have a fresh build, you can run `rushx dev` to start the development server and view the web components.

After each code change, you need to run `rushx build-dev` again.

## License

(C) 2022 GoodData Corporation

This project is under commercial license. See [LICENSE](https://github.com/gooddata/gooddata-ui-sdk/blob/master/libs/sdk-ui-charts/LICENSE).
