# Change Log - @gooddata/sdk-ui-all

This log was last generated on Thu, 17 Dec 2026 14:54:08 GMT and should not be manually modified.

## 11.74.0

Thu, 17 Dec 2026 14:54:08 GMT

### Updates

- sdk-ui-dashboard: The More actions menu of a dashboard widget now has its own short accessible name, so screen readers read the widget title only once.
- sdk-ui-gen-ai: The Reasoning effort option in the AI Assistant agent menu is now a menu item with a submenu that works with the keyboard and screen readers.
- sdk-ui-dashboard: After you choose Stay or Run anyway in the replace key driver analysis confirmation, keyboard focus moves to the key driver analysis dialog instead of the top of the page.
- sdk-ui-filters: The Condition dropdown of the text attribute filter now exposes only its options to screen readers and is announced as "Condition".
- sdk-ui-kit: DialogList now exposes its items to screen readers as a list of list items and no longer uses invalid ARIA roles.
- sdk-ui-kit: The internal UiModalDialog has a responsive sizing. Its width is the outer width of the card, and the card fills a narrow viewport with a 16 px margin.
- sdk-backend-tiger: summarizeDashboard sends filterContext items in the dashboard filter shape /summary accepts, so a call with filters no longer fails with 422, and returns the applied filters as sdk-model items. sdk-backend-spi: IDashboardSummaryRequest takes excludeVisualizations and agentId; IDashboardSummary has noData, contextOmitted and agentId, and each excluded visualization has a code.
- sdk-ui-filters: Screen readers announce the static period calendar panels as named grids, and the panels are no longer tab stops.
- sdk-ui-filters: A period can be picked in the static period calendar with the keyboard.
- sdk-ui-filters: Tab into a static period field opens its calendar.
- sdk-ui-filters: Split the static period picker into modules, with no change in behavior.
- sdk-ui-dashboard: the dashboard model stores the old absolute date filter always with the `GDC.time.date` granularity, even when the command or the filter carries another one.
- sdk-ui-kit: Closing a modal dialog now returns focus to the control that opened it, even when the dialog moves focus to one of its own buttons. For example, choosing "Keep editing" in the "Discard changes?" dialog puts focus back on the Cancel button of the dataset details drawer. It is announced to screen readers, and Tab no longer jumps out of the drawer to the page header.
- sdk-ui-kit: Editable labels return keyboard focus to the label after a new value is confirmed with Enter, so keyboard and screen reader users stay in place (for example inside the "Dataset details" drawer in the LDM modeler) and hear the label announced instead of silence.
- sdk-ui-filters: The calendar of the static period moves with the same arrows in every view, as the design asks: the days move by a month, the months and quarters by a year. The arrows take the primary color and turn grey on hover, like the arrows of the classic date range picker.
- sdk-model, sdk-backend-spi: BREAKING: IFiscalYear is now either IFiscalYearMonthOffset or IFiscalYearDefaultCalendar (a custom fiscal calendar, { defaultCalendar }), so settings.fiscalYear.monthOffset and the prefixes no longer compile. Check isFiscalYearMonthOffset(settings.fiscalYear) before reading monthOffset, and isFiscalYearDefaultCalendar for a custom fiscal calendar. The argument of setFiscalCalendar accepts both shapes.
- sdk-backend-spi: IGenAIService has a new internal getMetadataTranslation() service that translates the metadata of a workspace with AI. sdk-model: new enableAiMetadataTranslation feature flag.
- sdk-ui-ext, sdk-ui-dashboard: A user who can see a scheduled export or an alert but cannot change it opens it read-only, from the list or from a link, and the schedule dialog shows "You don't have access" instead of the title of a widget the user may not read.
- sdk-model: add enableLdmModelerV2 feature flag
- sdk-ui-gen-ai: In the read-only view of a stored conversation, Open on dashboard and document cards is disabled, with a tooltip saying opening isn't supported in the conversation explorer, and the chart menu (Save, Open in Analyze, Copy link) is hidden.
- sdk-ui-gen-ai: Expanding Reasoning is no longer announced as a new message.
- sdk-ui-dashboard: A Dashboard switched away while loading no longer calls onStateChange with the left dashboard's state.

## 11.73.0

Thu, 17 Dec 2026 09:07:38 GMT

### Updates

- sdk-ui-kit: The full-text tooltip of a truncated label now also opens when its focusable parent gets keyboard focus, stays open while the pointer is over it, and closes with Escape.
- sdk-ui-dashboard: The General and Filters tabs of the scheduled export dialog now control a tab panel that screen readers announce with the tab name.
- sdk-ui-gen-ai: Closing Recent conversations returns focus to its button, selecting a conversation moves focus to the message input, and Escape closes only the list or the open action menu.
- sdk-ui-gen-ai: The AI Assistant side panel is a named landmark, and its triggers announce a dialog only when the assistant opens as a dialog.
- sdk-ui-kit: Virtual lists and dropdown lists without an explicit role are now exposed to assistive technology as a list of list items.
- sdk-ui-kit: Keyboard users can now Tab through a popover opened from a drawer.
- sdk-ui-ext: The attachments list of a scheduled export no longer shows the name of a widget when the dashboard references identify its visualization as one the user may not see.
- sdk-ui-ext: The attachments list of a scheduled export now names an export stored with an empty title by the widget title in the dashboard, else by its file name, else as Untitled.
- sdk-ui-dashboard: Saving a scheduled export no longer removes "all values" attribute filters from the exports of other widgets or the dashboard that the dialog does not edit.
- sdk-ui-dashboard: With multiple attachments, saving an edited scheduled export keeps the "all values" attribute filters of the exports whose filters the dialog did not change.
- gdc-home-ui: The actions menu of a user group and the bulk "Choose an action…" menu in Users & groups can now be used with the keyboard: the group button has an accessible name, arrow keys move between items, Enter activates an item, Escape closes the menu and returns focus to its button, and disabled items are announced as disabled.
- sdk-ui-kit: Nested controls in paged virtual list rows now retain their native keyboard activation behavior, such as the data source actions menu button.
- sdk-ui-dashboard: Applying a measure value filter now returns keyboard focus to the filter button.
- sdk-ui-dashboard: A measure value filter with a deleted metric keeps keyboard focus on its button when the dropdown closes, and screen readers announce the error reason. sdk-ui-kit: UiControlButton accepts ariaDescribedBy; BubbleHoverTrigger hides its bubble when it gets disabled.
- sdk-ui-kit: The AI Assistant button in the app header is named "AI Assistant" in both states, so screen readers announce its expanded state without an "Open" action.
- sdk-ui-filters: Pressing Escape in the values field of the text attribute filter now closes only the suggestion list and keeps the filter open.
- sdk-ui-kit: Tooltip-style buttons are no longer dimmed at rest and show a thicker underline on hover and focus.
- sdk-ui-ext: Escape now closes the user and user group dialogs, and focus returns to the control that opened them or their Add dialogs.
- sdk-ui-ext: The user dialog focus test waits until the dialog is shown before it looks for the Add to group button.
- gdc-home-ui: The actions menu of a data source can now be used with the keyboard: its button announces that it opens a menu, arrow keys move between items, Enter activates an item, Escape closes the menu and returns focus to its button, and focus returns to the button after the Edit and Delete dialogs close. The list of data sources is a named list and no longer adds an unnamed tab stop. The data source actions tutorial comes right after its row's actions button in the Tab order, Got it returns focus to that button, and Learn more says that it opens a new tab. sdk-ui-kit: In UiPagedVirtualList, Escape, Enter and Space in a control inside a row no longer move focus to the list, and arrows, Home and End stay with a nested text field.
- sdk-ui-kit: HeaderDataMenu buttons now expose the selected item to assistive technologies with aria-pressed.
- sdk-backend-tiger: A scheduled export with a widget slide export created through the API without metadata.widget can now be saved from the schedule dialog.
- sdk-ui-dashboard: In the scheduled export dialog, the first slide template can now be saved for an attachment that has no template stored.
- sdk-ui-kit: Chips show their chevron and remove state on keyboard focus, and the scheduled export attachment pills no longer truncate short names or open their formats popover off-screen.
- sdk-ui-kit: Expandable chips reserve the chevron space at rest, so hover or keyboard focus no longer truncates their label.
- sdk-ui-dashboard: The accessible name of a scheduled export attachment now names every format the schedule sends, including formats hidden by workspace settings.
- sdk-ui-dashboard: Screen readers now announce the new attachment count after an attachment is removed, added or changed in the scheduled export dialog.
- sdk-ui-dashboard: The Create destination links in the scheduled export dialog and the alert tooltip now open the Alerts & exports settings page.
- sdk-ui-ext, sdk-ui-dashboard: A user who cannot manage a scheduled export or an alert no longer opens it from the list or from a link, and the schedule dialog shows "You don't have access" instead of the title of a widget the user may not read.
- sdk-ui-dashboard: Saving settings or a template for an unchecked attachment format in scheduled exports now checks that format, so the choice is applied.
- sdk-ui-gen-ai: The new useGenAiStopResponse hook stops the running answer of the current conversation.
- sdk-ui-dashboard: Editing a dashboard schedule whose export stores an empty filter list and no saved visible-filter metadata, such as one created through the API, no longer warns about invalid filters, and saving it keeps the export unfiltered. Schedules opened from a single widget still validate their filters.
- sdk-ui-dashboard: The Add attachments picker of a scheduled export shows a divider only after the Dashboard group, not between the tab groups.
- sdk-ui-kit: UiMultiValueInput accepts autoFocus.
- sdk-ui-kit: New UiMultiValueInput, moved from the text filter's values input; its messages are now multiValueInput.*.
- sdk-model, sdk-backend-tiger: New enableWorkspaceDevelopmentFilter feature flag, off by default.
- sdk-embedding: Day, relative and All time date filters carry emptyValueHandling in setFilterContext, filterContextChanged and drill.
- sdk-ui-analytical-designer: With `enableCatalogCollections` on and an active catalog collection, the catalog panel shows the fields in the folders of the collection.
- sdk-model: Add `isCatalogCollectionFolder` and make `CatalogCollectionNode` generic over the object type.
- sdk-ui-analytical-designer: With an active catalog collection, the catalog panel follows its `catchAll` setting. Fields in no folder show under "Ungrouped" when it is on and are hidden when it is off.
- sdk-ui-analytical-designer: Collapse and search the folders of a catalog collection in the catalog panel
- sdk-ui-dashboard: Stopped the dashboard filter bar from auto-expanding on keyboard focus.
- sdk-ui-dashboard: Described the "Apply" button of the dashboard filter bar with its tooltip through `aria-describedby`.
- sdk-ui-dashboard: Widened the "Filters" region to the whole dashboard filter bar, so that it includes the "Apply", "My views" and "Show all" buttons.
- sdk-ui-dashboard: Connected the "Show all" button of the dashboard filter bar to the toolbar it expands through `aria-controls`, and made it reachable with Tab in Safari.
- reference-workspace: Re-recorded the "Simple dashboard" with its Activity filter moved from the Subject label to the primary label of the attribute (Subject stays the label it shows), and added a recording of that primary label. The filter bar of this dashboard now renders in tests without the "displayForm is not primary" migration warning.
- reference-workspace: Fixed the recording of the empty dashboard: its `ref` now matches its identifier and it has an empty layout. Tests can load it as recorded, without overriding either.
- sdk-ui-dashboard: Fixed Shift+Tab into the dashboard filter bar always landing on the last filter, even after leaving the bar from one in the middle. Tab and Shift+Tab now return to the filter that had focus last, or to the first filter if none had it yet.
- sdk-ui-dashboard: Hid the filters clipped by the collapsed dashboard filter bar from keyboard and assistive technology.
- sdk-ui-dashboard: Moved focus to the first newly shown filter after "Show all" and announced the number of filters shown or hidden.
- sdk-ui-dashboard: Fixed the collapsed dashboard filter bar staying on the row it was scrolled to.
- sdk-ui-dashboard: Moved the "Show all" button of the dashboard filter bar before the "Apply" and "My views" buttons in the Tab order.
- sdk-ui-dashboard: Fixed screen reader announcements of the dashboard filter bar: Tab into the bar, the "Show all" toggle, and draggable filters.
- sdk-ui-dashboard: The dashboard filter bar keeps the focus on a newly added filter and keeps a filter dropdown open when its filter wraps to a hidden row.
- sdk-ui-gen-ai: Keep the Send button disabled until the assistant agent is ready.
- sdk-ui-dashboard: The "all" tab of the visualization list in dashboard edit mode keeps showing all visualizations after the search is cleared.
- sdk-ui-ext: The "Add to group" picker in the user dialogs now searches user groups on the server and loads them page by page.
- sdk-ui-filters: The error message of a static period in the date filter spans the full width of the popup instead of the start field only.
- sdk-ui-filters: Close the calendar of a static period field on Enter, also when the filters are applied all at once.
- sdk-ui-web-components: The nginx Docker image now upgrades its OS packages at build time, so it picks up Debian security fixes without a new base image.
- sdk-ui-ext: The attachments list of a scheduled export now names the widgets of a tab without a title "Untitled tab" instead of showing an empty heading.
- sdk-ui-kit: Disabled buttons stay focusable; they use `aria-disabled` instead of the native `disabled` attribute.
- api-client-tiger, sdk-backend-tiger, sdk-backend-spi: Stop re-exporting the report export calls from `endpoints/export`; the v1 Publisher service's `exportDocumentToPdf` is deprecated and throws `NotSupported` on Tiger.
- sdk-model, sdk-backend-tiger, sdk-pluggable-application-model, sdk-ui-theme-provider, api-client-tiger: Unversioned publisher types name the v2 types, the theme has no `reports` section, and the report export operations are removed.
- sdk-model, sdk-backend-spi, sdk-backend-base, sdk-backend-tiger, sdk-backend-mockingbird, sdk-code-convertors, sdk-pluggable-application-model, sdk-ui-gen-ai: Remove the v1 Publisher types, the `publisher()` service, the `aac-v1` document format and the v1 code convertors.
- sdk-model, sdk-backend-tiger, sdk-ui-kit, sdk-ui-vis-commons, sdk-ui-pivot, sdk-ui-charts, sdk-ui-geo: Charts, tables and map tooltips work inside a parent scaled with a CSS `transform`; add the `enablePublisherVisualizationScaling` feature flag.
- sdk-ui-catalog: The as-code editor for metrics, computed attributes and parameters marks a YAML syntax error while you type, and the message names the line, the column and the reason.
- sdk-ui-kit: UiChip now exposes test IDs for its container, label and chevron when dataTestId is set.
- sdk-ui-filters: The period range picker shows each field's error under that field.
- sdk-ui-filters: With the granularity tabs of the static period shown, the Days tab of a date filter without a static range starts empty like the other tabs instead of showing the last month.
- sdk-ui-analytical-designer: With the granularity tabs of the static period shown, picking the static period in a date filter or a metric date filter starts with the Days tab empty instead of showing the last month.
- sdk-ui-gen-ai, sdk-backend-tiger, sdk-model: Include unsaved dashboard visualizations and their references in the AI assistant context.
- sdk-ui-filters: The Days tab of the static period picker gets a start and an end time, with seconds when enabled, and a range preview.
- sdk-backend-tiger, sdk-model, sdk-ui-dashboard: The Static period tabs of dashboard date filters can be set by absoluteForm.granularities in the dateFilterConfig setting. Without it, the tabs still follow the granularities of the relative form.
- sdk-ui-analytical-designer: In the static and relative period of the date filter, Home and End move the focus to the first and last granularity tab and the arrow keys to the next and previous one, as in the dashboard date filter.
- sdk-ui-filters: The calendar of the static period follows the design: the values of the shown page are bold and its title is not, the picked ends are square and the end under the pointer is shown as picked. A focused field has a single border.
- sdk-ui-filters: The new `ignoreEnter` prop of PeriodRangePicker makes Enter in its fields apply nothing. PeriodRangePicker's `withoutApply` prop is deprecated; it still sets `ignoreEnter` when that is not given.
- sdk-ui-analytical-designer: Picking the static or relative period of the date filter again after the other one, or after a preset, shows the range the filter was opened with instead of the default one.
- sdk-ui-filters: Opening the static or relative period of the date filter again after the other one, or after a preset, shows the range the filter was opened with instead of the default one. A static period field that is cleared keeps its value when switching granularity tabs and back.
- sdk-ui-filters: A start or end time of the static period that is left cleared or half-typed stays as it is, shows an error under it and keeps Apply disabled until a full time is typed, instead of showing the previous time again.
- sdk-ui-filters: The time fields of the static period and of the classic date range share their behaviour through one hook. Neither field changes.
- Custom fiscal calendars: added the enableCustomFiscalCalendars feature flag, IFiscalCalendar (sdk-model) with IWorkspaceLogicalModelService.getFiscalCalendars (sdk-backend-spi, sdk-backend-tiger) and the internal UiFiscalCalendarDialog (sdk-ui-kit).
- sdk-model: new dashboardFilterGranularity returns the granularity of a dashboard date filter.
- sdk-ui-charts: In a combo chart, clicking a line point that overlaps a column data label now selects and drills the line point instead of the column.
- sdk-ui-kit: Add `ariaInvalid` to the `@internal` accessibility config of `DropdownButton` and `Button`
- sdk-ui-kit: Read a toast to a screen reader also when its message has bold or other tagged parts, such as "<b>Success.</b> The destination has been saved.", and drop the screen reader's copy of a toast when the toast closes.
- sdk-ui-ext: A long word in an automation's icon popover, such as an ARN in the "Export failed" text, now wraps inside the popover instead of running out of it.
- sdk-ui-dashboard: a scheduled export to an Amazon S3 destination is saved without recipients. Before, it was saved with its creator as the only recipient. Moved to e-mail or a webhook, such a schedule starts with its creator as the recipient, or with the signed-in user on a destination that allows only that user.
- sdk-ui-ext: the Automations page leaves the Recipients count of a schedule to an Amazon S3 destination empty. Before, it showed 0 or 1.
- sdk-model: automations carry the custom dashboard URL and dashboard link visibility of their notification channel.
- sdk-backend-tiger: read the custom dashboard URL and dashboard link visibility of the notification channel included with an automation.
- sdk-ui: in embedded mode, dashboard links of automations use the notification channel's custom dashboard URL, and none when the channel hides dashboard links. An external recipient gets no link from a channel whose dashboard link is internal-only or hidden.
- sdk-ui-ext: the automations list passes each automation's notification channel to the dashboard and widget link builders.
- sdk-ui-dashboard: the alerts and scheduled exports dialogs link dashboards through the notification channel's custom dashboard URL when embedded.
- sdk-ui-kit: a table column decides whether its text link opens in a new tab, through the new getTextHrefTarget.
- sdk-ui-kit: UiComboboxInput sets aria-controls only while its popup shows the listbox, so that a closed combobox no longer points a screen reader at a missing element.
- sdk-ui-kit: UiCombobox options can show a muted secondary text, such as a code, that the search also matches, and can sit under group headings. UiCombobox can take a controlled selected option, tell the parent which option the user picks and keep an option highlighted while open, and UiComboboxPopup can show and announce a message when no option matches. UiComboboxInput can show the selected option like the value of a select, with a clear button and a chevron, and UiTextInput can show a muted secondary text after its value. The new UiAwsRegionCombobox picks an AWS region by its name or code, or takes the code of a region it does not list. It and UiComboboxInput can take the small size of UiTextInput. Accessibility configs can mark a field required.
- sdk-ui: English texts of the AWS region picker of sdk-ui-kit.
- sdk-ui-kit: The `@internal` `Tabs` follow a `selectedTabId` that the parent changes after the first render. Add an opt-in `keyboardNavigation` to the `@internal` `DialogList` that makes each row and its delete icon a tab stop operated by Enter or Space, read by a screen reader as a list of rows with buttons
- sdk-ui-dashboard: Behind the enableScheduledExportMultipleAttachments feature flag, the attachment picker of a scheduled export lists the widgets of every tab of a dashboard with tabs, in one group per tab under the tab name, so one schedule can send widgets from several tabs. A widget on a tab that is not open gets every format of its type, Raw data (.csv) included, and its exports save the filters of its own tab. New @beta API: tabId on IScheduledEmailDialogAttachmentOptionGroup. With the flag off, the dialog shows the same fields as before. The saved raw data (.csv) query changes with the flag on and off. Creating a scheduled export, and saving one with the widget listed in rawExportWidgetIds, prepares the query also for a widget on another tab, always from the current filters and parameter values of that tab and never from the result of an earlier visit of the tab; a save without rawExportWidgetIds still prepares only the widgets of the open tab. An export that stores the parameters of several tabs applies those of the widget's tab only: an emptied entry of that tab drops the parameter values of the widget, and a tab without an entry keeps them. An export that stores filters, an empty list included, runs with the stored filters on top of the filters of the visualization, and with all time on the widget's date data set unless a date filter is stored for it.
- sdk-ui-dashboard: Behind the enableScheduledExportMultipleAttachments feature flag, a widget added to a scheduled export in the attachment picker starts with the formats and the format settings of the most recently added widget, or of the last widget of the schedule that is still on the dashboard when no widget was added yet or that one was removed. Widgets added together copy the same widget. Formats the new widget does not support are left out, and a widget left with no format starts as Snapshot (.png), as does the first widget of a schedule. The dashboard still starts as Snapshot (.pdf). The onAttachmentsSelect action of the dialog state follows the same rule. The screen reader announcement after Add counts the files the added widgets start with. With the flag off, the default dialog is unchanged.
- sdk-backend-spi, sdk-backend-tiger, sdk-backend-base: Add an optional filter to `getDocuments` of the Publisher V2 service
- sdk-ui-kit: Clear the pending UiDrawer transition timers when the drawer unmounts or toggles.
- sdk-ui-kit: UiControlButton and FilterGroupItem accept ariaDescription and expose it as the accessible description of the button.
- sdk-ui-filters: AttributeFilterDropdownButton accepts ariaDescription and passes it to the button. FilterGroup accepts getAriaDescription and passes its result to the buttons of the filters in the group.
- sdk-ui-dashboard: The linked-filter note of a dependent attribute filter is the description of its button, not a part of its name. Filters and widgets that cannot be dragged no longer show as an unnamed group to screen readers.
- sdk-ui-kit: In a dropdown list with a menu role, the inner list keeps its presentation role and is no longer focusable, so the menu items are direct children of the menu in the accessibility tree. The menu element is now the Tab stop and handles the arrow keys. Escape closes the table bulk-actions menu and returns focus to its button.
- sdk-ui-kit: Tab out of a popover in a drawer no longer stops on the popover opener first. A popover renders inside the closest container marked with portalRootAttributes, or in the body if there is none.
- sdk-ui-kit: Keep the Tab stop of a standalone segmented control that mounts while its overlay is still hidden.
- create-pluggable-module: Projects scaffolded with `npm init @gooddata/pluggable-module` outside a workspace now install, build and lint with npm. They use TypeScript 6, link the harness to the module by path, and install both projects.
- sdk-backend-tiger: Save a scheduled XLSX visualization export with a widget and only dashboard filters as a dashboard tabular export, with the automation's dashboard when it has none of its own; PDF_TABULAR exports also take the automation's dashboard. Save other XLSX visualization exports as the tabular exports they are stored as, with their stored settings and execution filters, instead of failing the save or dropping the filters. XLSX tabular exports store dashboard filters as execution filters. Stored XLSX execution filters stay execution filters when any of them is not a dashboard filter, so a save keeps all of them.
- sdk-ui-dashboard: A scheduled CSV or XLSX attachment without a widget identifier now gets the filters of the schedule, also from the dialog of a widget. It takes the filters of the first widget in tab and layout order that shows its insight, merged with the insight filters, and only when it belongs to the dashboard of the schedule.
- sdk-ui-kit: HeaderDataMenu keeps its buttons mounted, so the pressed view button keeps focus.
- sdk-ui-kit: Let Overlay and Dropdown render into a given container element, and let InvertableSelectSearchBar take an accessible label.
- sdk-ui-kit: Let a dialog take focus from a text field on open with the new stealFocusFrom property, so a confirmation opened from a form field gets focus. A focus manager with disabled autofocus no longer moves focus.
- sdk-ui-filters: Announce the number of autocomplete suggestions, that more exist than loaded, or that there are none, to screen readers in the text attribute filter values input.
- sdk-ui-ext: Close the user and user group dialogs on Escape while they load. Make the data source permission control a keyboard-operable menu button: arrow keys move between permissions, Enter or Space picks one, and focus returns to the button.
- sdk-ui-ext: State the position of each item in the automation row actions menu, so screen readers announce the right item count.
- sdk-ui-kit: Keep the content of a dialog mounted when its accessibilityConfig.isModal changes, so the content keeps its state and focus position.
- sdk-ui-dashboard: Return focus to the scheduled export or alert list after its edit dialog closes, and to Create new after the alert create dialog closes, not to the Close dialog button.
- sdk-ui-kit: Hyperlink sets rel="noopener noreferrer" on its links that open in a new tab.
- sdk-ui-analytical-designer: A code comment in the bootstrap error service reads correctly again.
- sdk-ui-dashboard: Save the trigger interval the alert dialog shows when the trigger is set to once per interval, so the alert no longer notifies on every evaluation.
- sdk-backend-spi, sdk-backend-tiger, sdk-backend-base: Workspace settings read the format locale stored on the workspace itself, without the inherited value (`getFormatLocale`).
- sdk-ui-kit: New `UiToggle` switch. `UiConfigEditor` takes content at the start of its toolbar and places its language switcher at the start or the end. `UiListbox` items show a trailing text, for example a sample value.
- sdk-ui, sdk-ui-kit, sdk-ui-charts, sdk-ui-ext, sdk-ui-geo, sdk-ui-pivot, catalog-export: Remove the unused `custom-event` module declarations.
- sdk-ui-gen-ai: GenAIAssistant gets an inputVariant prop with a prominent input appearance, calls onModeChange, and the new useGenAiConversationStatus hook reports the last question and the state of its answer.
- sdk-ui-kit: UiIcon has the gauge icon. sdk-ui-gen-ai: setSelectedEffortAction is exported, and GenAIStandaloneInput reports its effort through onEffortSet.
- sdk-ui-kit: add internal UiActionCard, UiActionRow and UiStackedDisclosure, a large UiTextInput with an error message, an xlarge UiButton, and the alpha radius, elevation and motion sections of ITheme
- sdk-ui-all: Add the conversationExplorer organization setting to ISettings and setConversationExplorer to the organization settings service.
- sdk-ui-all: Add the conversationRetentionDays setting to ISettings and remove getConversationRetentionDays from the organization settings service.
- sdk-ui-all: Add setConversationRetentionDays, deleteConversationRetentionDays and getConversationRetentionDays to the workspace settings service.
- sdk-ui-all: Add getConversations to the organization gen-AI service to list the AI conversations of all users in the organization.
- sdk-ui-all: Add getSummary to the organization conversations service for the active conversations, active users and new users in a period, compared with the previous period.
- sdk-ui-all: Filter the organization's conversation list and summary by workspace, agent, user, skill, tag and feedback, and search it; a table filter can show as a button instead of a chip, and a single-select one can offer an "All" option.
- sdk-ui-gen-ai: Add an internal read-only view of a stored conversation that shows its messages as the assistant does, without the prompt, feedback or follow-up suggestions.
- sdk-ui-all: Let an organization's conversations service read one conversation of any user, with its workspace and its items.
- sdk-ui-all: Read where an organization's conversation started, its agents, start time and feedback, and add or remove its tags.
- sdk-ui-all: Let the organization's conversation list load its later pages and count its conversations on the first page only; a conversation's tokens are optional and it cannot be sorted by user.
- sdk-ui-gen-ai: The context chooser tooltip opens below or above the item when it fits on neither side.
- sdk-ui-gen-ai: A chart saved from the AI chat keeps showing its data instead of an endless loading indicator.
- sdk-ui-dashboard: An unmounted Dashboard no longer calls onStateChange.
- sdk-ui-gen-ai: test id for e2e tests on the chip of the open dashboard or document in the chat input (gen-ai-ambient-context-chip, its eye button gen-ai-ambient-context-chip-action-button)
- sdk-ui-dashboard: An embedded dashboard with many tabs now fits a container narrower than the browser window, and its header buttons and the All tabs button stay visible.
- sdk-backend-tiger: `enableDonutDataLabels` is on by default, so pie and donut charts get the data label position setting when the backend does not set the flag.
- sdk-ui-charts: Screen readers announce the custom tooltip text of a chart data point after the point itself when the point gets focus. A chart now updates when only its custom tooltip changes.
- sdk-ui-charts: Links in the custom tooltip of a chart work with the keyboard, mouse and touch. The custom tooltip stays open while the pointer moves onto it, and on touch devices the first tap on a drillable point shows its custom tooltip and the second tap drills. With the accessible tooltip, a point reached by keyboard shows its tooltip at once.
- sdk-ui-dashboard: Drill to URL events send a date filter with a date range parameter as the days the range covers.
- sdk-embedding: KdDrillToUrlFilters can hold IParameterizedDateFilter, which is potentially breaking.
- sdk-ui-analytical-designer: Analytical Designer sends a date filter with a date range parameter in its filterContextChanged and drill events.
- sdk-embedding: VisualizationObjectDateFilter can hold IVisualizationObjectParameterizedDateFilter, which is potentially breaking, the date filter accessors read it, and IParameterizedDateFilter has an alpha mode.
- sdk-model: The API reference describes date filters that use a date range parameter.
- sdk-ui-dashboard: The API reference of the date filter selectors and events describes date filters that use a date range parameter.
- sdk-backend-spi: PreviousPeriodOpenRangeError reports a metric compared with its previous period over a date range without a start or an end. It can carry the response body and the trace ID.
- sdk-backend-tiger: The OPEN_ENDED_RANGE_IN_POP_MEASURE execution error becomes PreviousPeriodOpenRangeError with the response body and the trace ID.
- sdk-ui: Visualizations explain that a comparison with the previous period needs a date range with a start and an end.
- sdk-ui-charts: Repeater shows the message of the error its execution fails with instead of the generic one.
- sdk-ui-pivot: PivotTableNext shows the message of the error its execution fails with instead of the generic one.
- sdk-ui-dashboard: Widgets explain that a comparison with the previous period needs a date range with a start and an end.
- sdk-ui-analytical-designer: Analytical Designer explains that a comparison with the previous period needs a date range with a start and an end, and shows the trace ID of the request.
- sdk-ui-filters: Show the range of a date range parameter in the date filter on keyboard focus and on tap, not only on mouse hover.
- sdk-ui-dashboard: Drill to URL events send a date filter with a date range parameter that has a start and no end as its days up to the end of the period of the execution timestamp of the dashboard or, without one, of the period of the drill time. A period that starts after that period or is shorter than a day still comes as the reference to the parameter.

## 11.72.0

Thu, 10 Dec 2026 12:28:52 GMT

### Updates

- sdk-ui-kit: Keyboard focus now returns to the selected tab when it re-enters the tab list, and the tab list stays reachable with Tab when the selected tab is not found.
- sdk-ui-kit: Fixed the time zone picker not announcing its popup and the selected time zone to screen readers.
- Key driver analysis dialog prints its dates the same way as the source chart: custom date patterns, the format locale and the timezone of the date attribute.
- sdk-ui-pluggable-host: The success toast now reliably appears after the page reloads following an interface language change.
- sdk-backend-tiger: Fiscal months and quarters beyond the calendar range of a custom fiscal calendar (e.g. the 13th month) are now formatted by the date pattern instead of shown raw.
- sdk-ui-dashboard: Allow applications to open, edit, and save AI-generated dashboard proposals using public SDK APIs.
- sdk-ui-gen-ai: Allow applications to enable trusted external links in AI Assistant answers with URL prefixes and handle clicks with URL, workspace, and navigation controls.
- api-client-tiger: Add catalog collection `resolve` action
- sdk-backend-tiger: Implement `catalogCollections().resolveCollection` with the catalog collection `resolve` action
- sdk-model, sdk-backend-tiger: Add `enableCatalogCollections` feature flag
- sdk-model, sdk-backend-spi, sdk-backend-base, sdk-backend-mockingbird, sdk-backend-tiger: Add `"catalogCollection"` to `ObjectType`, catalog collection types and the `catalogCollections().resolveCollection` workspace service. Recorded and dummy backends resolve no collections, tiger and custom backends do not support it yet.
- sdk-ui-dashboard: Fixed focus not returning to the "More actions" button after menu dialogs close.
- sdk-ui-kit: Fixed Overlay to detect the Escape key by `key` instead of the deprecated `keyCode`.
- sdk-ui-metric-component: The metric editor now shows "ID is required." and disables Save when the metric ID is empty and cannot be derived from the name.
- sdk-ui-charts: Data labels of negative columns that overlap their bar now use the light label colour, so they stay readable.
- sdk-backend-spi, sdk-ui-dashboard: the IBackendCapabilities.supportsKpiWidget capability and the selectSupportsKpiWidgetCapability selector are deprecated, and the dashboard no longer reads the capability, so a custom backend that sets it no longer gets facts in the dashboard catalog or the alerts note in the Save As dialog.
- sdk-ui-gen-ai: The AI Assistant now shows references supplied by the backend in both live responses and conversation history, without duplicating references already reported by tools.
- sdk-backend-tiger: A chat message asks for Publisher documents in `aac-v2` unless the caller names another format, and carries the open document only in that format. `resavePublisherDocument` records a saved draft as an `aac-v2` document unless told otherwise and sends nothing for an `aac-v1` draft. sdk-ui-gen-ai: `GenAIStandaloneInput` takes `anyOfSkills` and lists the agents that support at least one of them.
- sdk-backend-tiger: Publisher documents, document templates and page templates are always written as version 3, without reading `enablePublisherDocumentV3`.
- sdk-backend-tiger, sdk-code-convertors, sdk-model: Publisher documents, document templates and page templates are read only as stored version 3, and `enablePublisherDocumentV3` is removed. The declarative-to-YAML convertors and the declarative validator still accept an entity in the model's version 2.
- api-client-tiger: regenerate the client. The Publisher content version 2 types are removed (`PublisherDocumentContent`, `PublisherDocumentPageTemplateContent`, `PublisherDocumentObjRef`, `PublisherDocumentVisualizationRef`, `PublisherDocumentDataSetRef`, the `PublisherDocument*Filter` family, the version 2 layout types and the `JsonApiPublisherDocument*AttributesContent` aliases); stored content is typed as `PublisherDocumentContentV3` and `PublisherDocumentPageTemplateContentV3`. The `CatalogView` entity types are renamed to `CatalogCollection`.
- sdk-model: Added `getCsvDelimiterPreviewSymbol` for displaying a CSV delimiter character and `resolveCsvDelimiter` for resolving the delimiter from settings. sdk-ui-kit: `CsvDelimiterPicker` accepts `inheritedDelimiter` and shows it next to the `Inherit` option, e.g. `Inherit (|)`. sdk-ui-dashboard, sdk-ui-analytical-designer: the CSV export dialogs show the inherited delimiter next to the `Inherit` option. sdk-ui-dashboard: the scheduled-export CSV attachment settings show the inherited delimiter too, passed in through the new `inheritedCsvDelimiter` prop of `IScheduledEmailDialogAttachmentsProps` and `IScheduledEmailDialogWidgetAttachmentsProps`.
- sdk-ui-gen-ai: The Quick / Thinking setting is hidden, and no reasoning effort is sent, when the workspace's active LLM provider is GoodData.AI native. sdk-backend-spi: Add internal IGenAIService.getActiveLlmProvider.
- sdk-ui-filters: Home and End in the granularity tabs of the date filter's static and relative period move focus to the first and last tab instead of the selected one.
- sdk-model, sdk-ui-filters: BREAKING: the `granularity` that 11.62.0 added to the absolute date filter is removed. `IAbsoluteDateFilter`, `IAbsoluteDateFilterValues`, `IUiAbsoluteDateFilterForm` and the options of `newAbsoluteDateFilter` no longer have it, and `newAbsoluteDashboardDateFilter` no longer takes it. An absolute date filter always selects days. For whole weeks, months, quarters or years use `IAbsoluteGranularityDateFilter` (`newAbsoluteGranularityDateFilter`), or `IDashboardAbsoluteGranularityDateFilter` in a dashboard filter context. A stored filter that still carries the old granularity works as a range of days.
- sdk-ui-filters: Typing into a field of the period range picker hides its error, also one shown before, until the field is left or Enter is pressed in it.
- sdk-ui-filters: The period range picker shows the "end period can't be before the start period" error only once the user leaves the field or presses Enter, not while the date is still being typed.
- sdk-ui-filters: When all filters are applied at once, a stored static period with only a start or an end shows on the date filter button, e.g. "From March 2026", instead of the filter name alone.
- sdk-ui-filters: Switching between the granularity tabs of the date filter's static and relative period no longer clears the range. Going back to a tab shows the range it had, until the filter is applied or cancelled.
- sdk-ui-filters, sdk-ui-dashboard, sdk-ui-analytical-designer: The Weeks tab of the date filter's static period is hidden unless the enableWeekForAbsoluteDateFilterGranularity setting is on. A saved filter of whole weeks then shows as the days it covers.
- sdk-ui-filters: The period range picker's Day fields reject a year with fewer than 4 digits, such as 1/1/20, with the format error instead of taking it as year 20.
- sdk-ui-dashboard: A dashboard with a section description no longer loads the workspace catalog a second time in view mode. The available date data sets of a section description, of a widget's date filter configuration and of the dashboard settings now come from the catalog the dashboard loads at initialization.
- sdk-backend-tiger: A workspace catalog loads its metrics, facts, attributes and computed attributes in pages of 1000 items instead of 250, unless the caller sets a page size with `withPageSize` or the `pageSize` option. A large catalog therefore needs about a quarter of the requests.
- sdk-e2e-utils: `snapshotAndSaveRecording` records the different responses of a request as a scenario only for execution results, LLM providers and organization settings. Every other request is recorded once, as before the change to one snapshot, so that re-recorded mappings do not grow with every response that differs only in the order of its items.
- sdk-ui-catalog: Block computed attribute delete when a Publisher document uses it, and list the document.
- Drills carry the absolute date filter with granularity; drill to URL resolves it to days (empty string for an open side), and resolveFilterValues takes options with weekStart.
- sdk-ui-catalog: Let a non-manager edit and delete a computed attribute they have EDIT on, such as one they created.
- sdk-ui-gen-ai: Send the dashboard's absolute date filter with granularity to the AI assistant with its period literals, instead of leaving it out of the assistant's context.
- sdk-ui-dashboard: Export the alpha selectAlertingDialogContext selector.
- sdk-backend-spi, sdk-backend-tiger, sdk-model, sdk-ui-dashboard: Removed the internal dashboard summary workflow. The `{summary.dashboard}` rich text macro is no longer replaced, so a rich text widget that still contains it shows the token as plain text, also in exports. Removed the alpha `startDashboardSummaryWorkflow` and `getDashboardSummaryWorkflowStatus` methods of `IWorkspaceDashboardsService`, the internal `DashboardSummaryWorkflow*` types, the internal `dashboardSummaryWorkflow` store slice, and the alpha `IListedDashboard.summary` field, whose backend attribute only this workflow wrote. Use the dashboard AI summary instead.
- sdk-ui-charts: Re-measure chart axis labels when text spacing changes.
- sdk-ui-dashboard: The filter list of a slide deck export names a date filter that holds a period by the period's title and its range, such as "Fiscal year (August 2025 – August 2026)".
- sdk-ui-dashboard: Picking a saved view whose period was deleted shows the period as removed, as opening the dashboard with the view does, instead of keeping the date filter's current value.
- sdk-model: Add the `s3` notification channel destination type, the `@beta` Amazon S3 channel types and the `enableS3NotificationChannel` feature flag
- sdk-backend-spi: Add `withNotificationChannel` to `IOrganizationAutomationsQuery`
- sdk-backend-tiger: Read, create, update, test and delete Amazon S3 notification channels
- sdk-ui-kit: Add the `@internal` `IconS3` icon for Amazon S3 destinations
- sdk-model: `IAutomationMetadataObjectBase` has `notificationChannelDestinationType`, the destination type of the automation's notification channel, for example `s3` for an Amazon S3 destination.
- sdk-backend-tiger: Automations loaded for a workspace or for the organization fill `notificationChannelDestinationType` from their notification channel.
- sdk-ui-ext: The schedules and alerts list no longer offers Unsubscribe, neither in the row menu nor for selected rows, for an automation whose destination is Amazon S3. Such a destination sends its recipients nothing, and the backend runs the export for its creator even when no recipient is left, so unsubscribing would not stop it.
- sdk-ui-dashboard: Schedule exports to Amazon S3 destinations behind `enableS3NotificationChannel`; alerts never offer S3; the schedule and alert dialogs grow and shrink with their fields up to the window height
- sdk-ui-dashboard: `selectNotificationChannels` returns destinations by title from A to Z, as the destination management list shows them, so the schedule and alert dialogs offer them in that order, a new schedule starts on the first one with recipients and a new alert on the first one; a schedule whose destination was deleted says `The destination was deleted. Select another one.` under the Destination field and cannot be saved until another destination is picked, and a custom destination region reads this from `isNotificationChannelDeleted` in the new `IScheduledEmailDialogDestinationProps`; the schedule dialog no longer mentions email for any destination type and its toasts use the `Success:` and `Error:` form, for example `Success: Export scheduled.`, `Success: Schedule saved.` and `Error: Unable to save the schedule — try again later.`; screen readers announce the dialog as `Scheduled export`, and the Message placeholder reads `Hello, your scheduled export is ready. You can download it from the attachments.`; the alert toasts of the alert dialog and of a visualization's alerts use the same form, for example `Success: Alert created.`, `Success: Alert saved.` and `Error: Unable to delete the alert — try again later.`
- sdk-ui-ext: The toasts of the schedules and alerts list no longer mention email for any destination type and use the `Success:` and `Error:` form, for example `Success: Schedule paused.`, `Success: Export sent.`, `Success: Unsubscribed from the alert.` and `Error: Unable to delete the schedules — try again later.`
- sdk-backend-tiger: Updating an automation no longer fails with HTTP 400 when one of its raw exports is saved as it is stored. The API returns such an export with a data sampling of 100 % and does not accept that value back, so the update now leaves it out.
- sdk-ui-dashboard: The scheduled export dialog now follows the widget-type and permission rules of the widget export menu when it offers formats. Formatted data (.pdf) is offered only for tables. Formatted data (.xlsx), Formatted data (.csv) and Raw data (.csv) are offered only for visualizations that support data export. Raw data (.csv) is offered only when raw exports are turned on, and the tabular formats, including the dashboard's Data (.xlsx), only to users who can export tabular data. A schedule saved with a format that is no longer offered keeps the format, lists it and can remove it. The scheduledExportCreated interaction now carries the exported objects and their formats in automation_attachments.
- sdk-ui-dashboard: Behind the enableScheduledExportMultipleAttachments feature flag, the scheduled export dialog lists its attachments as one pill per object: the dashboard and each widget, with the chart type icon and the extension or number of its formats. The label shows the number of files. Each pill opens a Formats popover where its formats and their settings are changed for that object only, and × removes the object. A schedule created through the API with the dashboard and several widgets shows all of them in dashboard and layout order. The dashboard or widget name no longer shows under the schedule name. New @beta API: ScheduledEmailDialogAttachments, DefaultScheduledEmailDialogAttachments, useScheduledEmailDialogAttachmentsProps, onAttachmentChange and onAttachmentRemove on the scheduled export actions, and attachmentWidgets on the scheduled email dialog context. ScheduledEmailDialogAttachments renders only with the flag on, ScheduledEmailDialogDashboardAttachments and ScheduledEmailDialogWidgetAttachments only with it off. In a dashboard schedule left at the Default time zone, widget exports get the dashboard's configured time zone, because the backend cannot read the dashboard for them. In a widget schedule, changing the filters no longer overwrites the filters of other widgets' exports. With the flag off, the dialog is unchanged apart from these two rules.
- sdk-ui-dashboard: Behind the enableScheduledExportMultipleAttachments feature flag, one scheduled export can send the dashboard and several of its widgets. The + button next to the attachments opens a picker with the dashboard and the widgets of the open tab; a newly checked dashboard is added as Snapshot (.pdf) and a widget as Snapshot (.png), and an unchecked one is removed. The picker searches when it lists more than seven items, and shows the widgets that cannot be scheduled as disabled with the reason. The Filters tab works as for a dashboard in every schedule, with the option to save the filters, and each widget export saves the filters of its tab without the ones the widget ignores; a schedule started from a widget saves its filters by default. The time zone and the parameters follow the dashboard too, and every attached widget is checked for being on the dashboard. Saving prepares the raw data (.csv) query of each widget whose filters changed. New @beta API: attachmentOptionGroups and onAttachmentsSelect on the attachments props, onAttachmentsSelect on the scheduled export actions, attachmentWidgetOptionGroups on the scheduled email dialog context, and the IScheduledEmailDialogAttachmentOption, IScheduledEmailDialogAttachmentOptionGroup and ScheduledEmailDialogAttachmentDisabledReason types. A schedule without a dashboard export keeps the selected filters in its metadata (new @alpha selectedFilters and selectedFiltersByTab of the automation metadata in sdk-model), so a filter that all its widgets ignore survives a reopen; sdk-backend-tiger stores them in the format of the filters of a dashboard export. The schedule is checked against them, and each widget export against its widget. A raw data (.csv) export of a widget on another tab keeps its filters, because its query can be rebuilt only on the open tab, and widget exports that keep an outdated default time zone are offered the repair. With the flag off, the dialog is unchanged.
- sdk-model, sdk-code-schemas, sdk-code-convertors: Publisher as code writes a period of whole weeks, months, quarters or years, and document, page and widget filters of the same kind.
- gdc-publisher: Add new Absolute Granularity Date Filter to Publisher
- sdk-ui-dashboard: Stop a newly added date filter from reopening its dropdown on every tab switch after it was closed.
- sdk-ui-dashboard: A newly added date or attribute filter whose dropdown was left open no longer opens it again when the user switches tabs and comes back.
- sdk-backend-tiger: Settings expose the custom date format as `dateFormatOverride`, and the organization, workspace and user settings services can set and delete it. The `enableCustomDateFormat` feature flag is added. sdk-model: `DATE_FORMAT_OVERRIDE_GRANULARITIES` lists the granularities a custom date format can be set for, and `validateDateFormatOverride` uses it. sdk-backend-base: The caching backend clears the cached current-user workspace settings after a user-level settings write. sdk-backend-spi: The organization, workspace and user settings services can delete the format locale with `deleteFormatLocale`.
- sdk-backend-tiger: Render custom ICU date patterns, fall back to an unambiguous pattern when a date pattern can't be rendered, and add the custom date format validator.
- sdk-backend-tiger: `formatDateFormatOverrideSample` formats a date by a custom date pattern the same way dashboards render values of the granularity, so a custom date format editor can preview it. sdk-backend-spi: `getDateFormatOverride` of the organization, workspace and user settings services gets the custom date format stored on that level, without the inherited value.
- sdk-ui-analytical-designer, sdk-ui-dashboard: The `AnalyticalDesigner` component hides "Open in Analytical Designer" unless `config.displayedActions` includes `openInAnalyticalDesigner`. The item opens a path on the current page, so it gave a dead link in apps that do not serve Analytical Designer. The new alpha `DashboardConfig.insightEditorConfig` sets the hidden and displayed header actions of the embedded Analytical Designer.
- sdk-ui-all: The AI assistant can be focused on one page of a report, picked from the Focus on dropdown of the report chip.
- sdk-ui-all: Add getConversationRetentionDays and setConversationRetentionDays to the organization settings service, and the enableAiConversationExplorer feature flag.
- sdk-ui-semantic-search: Keep the search result tooltip open when the AI chat scrolls.
- sdk-ui-kit: Return focus to the async table actions cell after its menu closes.
- sdk-ui-gen-ai: The key driver analysis message in the AI chat shows the metric name instead of its raw identifier.
- sdk-ui-gen-ai: Show the full context name in the context chip tooltip.
- sdk-ui-gen-ai: The AI chat "Thinking" sparkle takes its color from the theme primary color.
- sdk-ui-kit: A chip no longer shrinks to its icon when its label changes while the chip is hidden.
- sdk-ui-gen-ai: The context chooser tooltip stays readable when the assistant is docked at the right edge of the window.
- sdk-ui-gen-ai: A Publisher document the AI assistant drafts carries the new visualizations it shows as draft insights, and the saved-document event reports the visualizations saved with it, so the assistant stops offering them as new.
- sdk-code-convertors: buildAfmFilters converts an AaC query's filter_by into AFM filters. The Python package runs several conversions in one WASM run with call_batch, imports faster, and exposes VisualisationType.
- sdk-ui-catalog: The delete dialog of a date range parameter lists the dashboards that use it in their filter bar under Dashboards, not their filter contexts under Other objects.
- sdk-ui-all: Analytical Designer and alerts compare a date filter with a date range parameter over time. Analytical Designer compares it with the previous period only when the parameter has a start and an end.
- sdk-ui-all: Catalog errors, the YAML comment and the as-code schema descriptions of a date range parameter say "date range" instead of "period" or "named period".
- sdk-ui-all: The share dialogs no longer let the last edit permission be lowered or removed, and the dashboard share dialog asks before removing access.
- sdk-ui-kit: Tooltips and floating elements take their stacking order when they open, so a tooltip opened over an open dropdown (e.g. a filter chip in the alert or schedule dialog) shows on top instead of behind it.
- sdk-ui-filters: With `withoutApply`, the date filter button names a selected option that is hidden from the option list, such as a stored period or a preset the filter does not offer, instead of showing an empty value. A hidden preset keeps its stored exclude-current-period value, so its disabled checkbox shows it ticked.
- sdk-ui-all: An object without a title shows its id instead of a blank name in the catalog and in the list of dashboards that use a visualization.

## 11.71.0

Thu, 03 Dec 2026 08:23:03 GMT

### Updates

- gdc-home-ui: The actions menu of a user in Users & groups can now be used with the keyboard: arrow keys move between items, Enter activates an item, Escape closes the menu and returns focus to its button, and disabled items are announced as disabled.
- sdk-ui-web-components: Add the `dashboard-source` attribute to `gd-ai-assistant` and `gd-ai-chat`. It names a `gd-dashboard-embed` by its DOM id and makes that dashboard the assistant's ambient context.
- sdk-ui-gen-ai: The AI assistant updates the ambient dashboard context and emits `onContextChange` only when the context built from `dashboardSelector` differs from the previous one.
- sdk-model, sdk-backend-tiger, sdk-ui-dashboard, sdk-ui-analytical-designer, sdk-ui-catalog, sdk-ui-ext: Remove the `enableStringParameters` feature flag; string parameters are always enabled
- sdk-ui-filters: Picking a period from the calendar after clearing its period range picker field no longer leaves the field empty with an "is empty" error when the period is the one the field held before.
- sdk-ui-filters: A period picked from the calendar, or typed and confirmed with Enter, in one period range picker field is no longer cleared when the other field is left empty, and the other field no longer shows an "is empty" error right after the pick. Enter in a field of an incomplete range commits that field and keeps focus in it.
- sdk-ui-filters: An end period picked or typed in the period range picker after the empty start field was visited is no longer cleared, and a valid period typed into either field is no longer lost when Escape is pressed.
- sdk-ui-filters: A period range picker field no longer shows an error while its value is still being typed. Its empty and invalid errors appear once the user leaves the field or presses Enter in it, and go away as soon as the value is valid again.
- sdk-ui-filters: A period range picker field that held invalid typed text no longer stays invalid after a valid period is picked from the calendar, so its error goes away and the range can be applied.
- sdk-ui-filters: A Day field of the period range picker holding a date that does not exist, such as 2/29/2026 or 11/31/2026, now says that the date doesn't exist instead of asking for the date format.
- sdk-ui-filters: The date format shown in the period range picker's Day hint and errors, and in the week list's date search error, spells the day in upper case like the year, for example M/D/YYYY instead of M/d/YYYY.
- sdk-code-convertors: The Python package exposes `yaml_parameter_to_declarative` and `declarative_parameter_to_yaml`, so Python can convert parameters between Analytics as Code and the declarative API.
- sdk-ui-dashboard: Editing a scheduled export or alert of another dashboard in an embedded dashboard now keeps the embedding parameters such as hideControl.
- sdk-ui-dashboard: In an embedded dashboard, the dashboard links in the Scheduled exports and Alerts lists now keep the embed parameters of the current URL, such as hideControl.
- sdk-ui-gen-ai: Stop responses only through explicit Stop button activation, preserve partial answers, and allow immediate follow-up messages. Keep responses generating in their original conversation when starting or switching conversations or closing the assistant; Escape no longer stops a response. Stopping a response locally does not guarantee that backend computation stops.
- sdk-ui-dashboard: Fix saving an AI dashboard draft under the previously opened draft's identifier when switching drafts from recent conversations.
- sdk-backend-tiger: Omit the identifier of an unsaved dashboard from the AI assistant's dashboard context while preserving identifiers for saved dashboards.
- sdk-ui-gen-ai: Enable Open on a Publisher v2 draft of the document open in the editor for a user without the create-document permission.
- sdk-model, sdk-backend-tiger: The open Publisher v2 document in the AI assistant context can carry `saveAsNewReason`, why the user cannot save over it, and the request sends it on the document view.
- sdk-code-convertors: As-code stores Publisher content as version 3.
- sdk-ui-kit: `getRichTextCharacters` also returns the number each ordered list item is drawn with.
- sdk-model, sdk-backend-tiger, sdk-ui-gen-ai, sdk-ui-catalog, sdk-ui-pluggable-host: Remove the `enablePublisherV2` feature flag; Reports always use documents.
- sdk-backend-tiger, sdk-code-convertors, sdk-model: Read Publisher content version 3, and write it when `enablePublisherDocumentV3` is on.
- gdc-dashboards-runtime: Warn before opening a Copilot proposal that would replace unsaved manual dashboard changes. Saved changes and untouched drafts open without confirmation.
- sdk-backend-tiger, sdk-ui-dashboard, sdk-ui-ext: Tests of the absolute date filter with granularity check more and need no module mocks.
- sdk-ui-gen-ai: Fix the Rename conversation dialog overflowing narrow windows.
- sdk-ui-gen-ai: Preserve the Recent conversations list scroll position when opening or closing a conversation's action menu, keeping the menu visible next to the selected row.
- sdk-ui-gen-ai: Restore keyboard focus to the opener or a persistent trigger when closing the AI Assistant side panel. Only close the panel with Escape when focus is inside it and no nested popup is open.
- sdk-ui-gen-ai: Fix keyboard focus for newly received AI Assistant questionnaires, including replies that finish before autofocus, without interrupting reply drafts or focusing restored history. Return focus to the reply editor after the final answer or skip. Add labelled listbox and option semantics for screen readers, and show active-option styling only while the listbox has focus.
- sdk-ui-gen-ai: Display object references as plain text in clarification options and answers, and refine the number badge, progress text, and Skip button styling.
- sdk-ui-gen-ai: Fix Dashboard Copilot remaining in the generating state with placeholders after an AI service error or a response from an agent without dashboard skills. Wait for agents to finish loading before attributing assistant responses.
- sdk-ui-gen-ai: The AI Assistant now supports positioning the panel on the left or right in embedded mode.
- sdk-ui-kit: Fix full-screen overlays appearing behind their containing overlay, keeping the AI Assistant chart Explain menu visible and clickable on windows narrower than 640px.
- sdk-ui-filters: A locked date filter button is announced as unavailable with the "This filter is locked" description, like a locked attribute filter.
- sdk-ui-metric-component: The usage button in the metric editor header is announced together with its "used in" label, for example "used in: 1 metric", instead of only "1 metric".
- sdk-ui-metric-component: Screen readers announce the placeholder hint (such as "Untitled metric") as the description of an empty inline editable field, such as the metric name in the Create metric dialog.
- sdk-ui-gen-ai: opening the AI Assistant panel moves focus straight to the message input instead of first stopping on the "Recent conversations" button.
- sdk-ui-metric-component: The "Change metric ID?" confirmation dialog tells screen readers its warning message, including the original metric ID, when it opens. The Close dialog button no longer repeats the dialog title.
- sdk-ui-dashboard: The dashboard content area is a region named "Dashboard content" instead of a nested `main` landmark, so pages embedding the dashboard expose a single main landmark. The region is labelled by default, so it stays a landmark even without the `keyboardNavigation` prop.
- sdk-ui-kit: screen readers announce the name of the header "Open AI Assistant" button only once; its tooltip is now a visual tooltip shown on hover and keyboard focus instead of a native title.
- sdk-ui-metric-component: The minimized metric editor bar is a group named "Minimized metric editor" together with its visible "Editing: N metrics" text, so screen readers tell what the bar holds and how many metrics are being edited when focus moves to its "Restore editor" and "Close editor" buttons.
- sdk-ui-metric-component: The metric description in the metric editor can be reached and edited with the keyboard, and screen readers announce it with its value or placeholder.
- sdk-ui-dashboard: the dashboard filter bar toolbar is a single Tab stop; Tab and Shift+Tab from any filter leave the bar instead of stopping on another filter.
- sdk-ui-kit: Toast messages shown while a dialog is open, such as "Metric '…' saved." in the metric editor, are announced to screen readers once instead of twice. Only dialogs with aria-modal add their own live region for toasts.
- sdk-ui-kit: Pressing Escape on a hover or focus tooltip now dismisses only the tooltip and no longer also closes the surrounding dialog or dropdown.
- sdk-ui-dashboard: Tab from the open "My views" trigger moves focus into the saved views panel instead of the dashboard content behind it.
- sdk-ui-dashboard: After minimizing a key driver analysis, focus moves to the Open button of the floating status bar instead of the status text, and the status text is no longer a Tab stop.
- sdk-ui-dashboard: the trend list box in the key driver analysis dialog is named "Key drivers" once, instead of "Key drivers Key drivers".
- sdk-ui-metric-component: Screen readers announce the hint of the empty metric expression editor as its description, and stop announcing it once the editor has content.
- sdk-ui-dashboard: after adding a filter to a dashboard tab in the Scheduled emails dialog, focus returns to that tab's Add filter button and the added filter is announced, so focus no longer leaves the dialog.
- sdk-ui-gen-ai: Screen readers no longer read back the user's own message, including submitted questionnaire answers, when it is added to the AI Assistant chat. New assistant steps and answers are still announced once, and the user's messages remain readable with the "User:" prefix when browsing the chat log.
- sdk-ui-kit: the permission list box that opens from a grantee's permission dropdown in the share dialog has an accessible name that identifies it as the permission list of that grantee.
- sdk-ui-metric-component: metric editor tabs tell screen readers when their metric has unsaved changes or contains errors.
- sdk-ui-charts: the forecast point that joins a line chart's actual data is no longer drillable, so screen readers no longer announce it as a pop-up button.
- sdk-ui-metric-component: the metric editor "Save" and "Save as new" buttons tell screen readers when they are unavailable (aria-disabled), and the state updates as the expression is edited or undone. Activating them on an invalid metric still moves the focus to the invalid field.
- sdk-ui-metric-component: Screen readers no longer read the close button's label as part of each open-metric tab's name in the metric editor, and the tabs still announce their position in the tab list.
- sdk-ui-ext: the notifications panel is a region named "Notifications", so screen readers announce it when focus moves into its tabs.
- sdk-ui-dashboard: expanding the key driver analysis from its minimized status bar opens a new modal dialog element, so screen readers announce the dialog and its title instead of only the focused Minimize button.
- sdk-ui-dashboard: Enter, Space and Down Arrow on the dashboard "More actions" button open the menu and move focus to its first item, and a single Down Arrow moves focus by exactly one item.
- sdk-ui-metric-component: Escape closes the metric editor the same way as its "Close editor" button. An open dropdown or the usage list closes first, and Escape in the unsaved-changes dialog returns to the editor without discarding the changes.
- sdk-ui-metric-component: The metric editor moves the focus to its initial field also for a read-only metric (locked or inherited from a parent workspace), so screen readers announce the editor dialog as soon as it opens.
- sdk-ui-kit: the header workspace picker button is announced to screen readers as the current workspace, followed by the workspace name.
- sdk-ui-kit: A dialog that becomes modal after it is shown, such as the expanded key driver analysis dialog, traps focus right away, so the first Tab moves to the next control instead of a silent stop.
- sdk-ui-filters: Screen readers announce named groups in the date filter dialog: "Custom period type" for the Static period and Relative period buttons and "Date filter actions" for the Cancel and Apply buttons, instead of a bare "group".
- sdk-ui-metric-component: the Delete button in the metric editor footer is a native button, so Enter and Space open the delete confirmation like a mouse click does.
- sdk-ui-dashboard: the chart in the drill to insight dialog is announced to screen readers with the drilled visualization's title instead of the source widget's title.
- sdk-ui-metric-component: When a metric with unsaved changes is closed from the minimized editor bar, keyboard focus stays in the unsaved-changes confirmation dialog instead of moving to the metric editor behind it.
- sdk-ui-metric-component: The "Metric definition" MAQL editor announces the result of the Format Document (Shift+Alt+F) and Format Selection (Ctrl+K Ctrl+F) commands to screen readers, including when there is nothing to format or formatting fails.
- sdk-ui-dashboard: The disabled options of the trend dropdown in the Key driver analysis dialog can be reached with the keyboard, so screen readers announce them as unavailable; they still can't be selected.
- sdk-ui-dashboard: Screen readers read the message of the "Replace current key driver analysis?" confirmation dialog as the dialog's description, and no longer read its title twice.
- sdk-ui-pivot: Drillable cells of the pivot table announce to screen readers that they can be drilled and that Enter opens the drill action.
- sdk-ui-filters: The period range picker and the week list hide the "Preview" row while the range is not valid, for example with an empty or invalid field, instead of showing "Preview: –".
- sdk-ui-filters: The period range picker's Week, Month, Quarter and Year tabs show only the date format in the hint and the invalid-format errors, without a worked example, the same as the Day tab.
- sdk-ui-filters: The empty fields of the period range picker show the format to type as their placeholder, for example M/YYYY on the Month tab, instead of "Type or select".
- sdk-ui-dashboard: Raw CSV export of a widget now titles computed attribute columns with the attribute title instead of its local id.
- Keep the DashboardDateFilterComponentProvider prop working when plugins or the loader also supply DashboardDateFilterOfAnyTypeComponentProvider
- Date filter with granularity works as a parent filter and as a date filter with a dimension; dependent date filter APIs accept it
- Alerts and scheduled exports, including tabular exports, support the date filter with granularity
- Embedded dashboards accept and send the date filter with granularity. Potentially breaking: KdDrillToUrlFilters of sdk-embedding is widened to cover it; a payload has the filter only after someone creates one
- Embedded Analytical Designer accepts and sends the date filter with granularity. Potentially breaking: VisualizationObjectDateFilter of sdk-embedding is widened to cover it; a payload has the filter only after someone creates one
- sdk-embedding gets date filter getters (dateFilterDataSet, dateFilterFrom, dateFilterTo, dateFilterGranularity, dateFilterLocalIdentifier, dateFilterEmptyValueHandling) and emptyValueHandling on the date filter with granularity; no payload has the filter until someone creates it
- Analytical Designer insights and embed code support the date filter with granularity
- sdk-ui-catalog: Remove the Trending, Recommended and Quality tabs from the Analytics Catalog, together with the enableCatalogTrendingObjects flag, the internal getTrendingObjects SPI method and its implementations, and the GenAiApi_TrendingObjects client function.
- sdk-ui-charts: Rotate the parent labels of an x-axis with two view-by attributes when they do not fit horizontally, so they no longer overlap in narrow charts.
- sdk-ui-dashboard, sdk-ui-gen-ai: Fix Key Driver Analysis dates in dialogs and chat titles to use the active locale, including localized month names.
- sdk-code-convertors: Analytics as Code writes a date, or a date and time with seconds, in quotes in visualizations, dashboards and date range parameters, so a Python tool that reads the file with `yaml.safe_load` gets the text back instead of a date.
- sdk-code-schemas: Analytics as Code describes date range parameters (periods), with the format of `from` and `to` checked by granularity and a year also accepted without quotes, and date filters that use one, with `parameter` in place of `granularity`, `from` and `to`, in visualizations and dashboards.
- sdk-code-convertors: Date range parameters and the date filters that use one convert between Analytics as Code and the declarative API in visualizations and dashboards; Publisher documents refuse them.
- sdk-ui-catalog: The check that the YAML editor accepts what Analytics as Code accepts now covers date range parameters.
- sdk-backend-tiger: A test compares the Analytics as Code query preview of a period date filter with the backend's filter conversion.
- sdk-embedding: The setFilterContext command takes a date filter with a period (`IParameterizedDateFilter`, a date range parameter). Analytical Designer applies it; dashboards reject it with an error.
- sdk-ui-analytical-designer: A date filter with a period in the setFilterContext command replaces the date filter of its data set, or adds one when there is none, as when a saved visualization with a period opens, and keeps the period's empty values mode.
- sdk-ui-dashboard: Explore from a dashboard whose date filters use a period opens Analytical Designer with the same period and with the other dashboard filters. Before, no dashboard filter reached Analytical Designer.
- sdk-ui-analytical-designer: The date filter on the filter bar and the metric date filter offer named periods (DATE_RANGE parameters) after the presets of their granularity, for the date data sets that have that granularity. With a period, the comparison over time is disabled and Apply is blocked while one is selected, as with All time.
- sdk-ui-dashboard: Scheduled exports and alerts support a dashboard date filter set to a period: the dialog shows and keeps it, an automation with a period opens for editing, and its link applies the period. An automation whose period was deleted has stale filters, so editing it applies the current dashboard filters. A widget filtered by a period does not offer an alert that compares with the previous period or with the same period of the previous year. Validation no longer reports a hidden dashboard filter as missing from the visible filters. An alert records which date filter was the dashboard's common date filter, giving it a local identifier when it has none, and whether it was All time, so its link restores the date filters it was saved with.
- sdk-model: IAutomationCommonDateFilter and the commonDateFilter key of the automation metadata record the dashboard's common date filter an alert was saved with.
- sdk-backend-tiger: A legacy tabular export of an automation keeps a parameterized date filter when read.
- sdk-ui-filters: An attribute filter that depends on a date filter with a period (a DATE_RANGE parameter) offers only the values within the period. The elements loader and handler take the parameterized date filter among the limiting date filters, so getLimitingDateFilters returns IParameterizedDateFilter too.
- sdk-ui-dashboard: Once the date range catalog has loaded, an attribute filter that depends on a date filter whose period was deleted limits nothing and lists all values, as before periods limited dependent filters.
- sdk-backend-spi: IElementsQuery.withDateFilters accepts IParameterizedDateFilter.
- sdk-backend-base: The decorated, dummy and caching elements queries accept IParameterizedDateFilter in withDateFilters.
- sdk-backend-mockingbird: The recorded elements query and its date filter limiting items accept IParameterizedDateFilter.
- sdk-backend-tiger: The elements query sends a parameterized date filter in dependsOn as parameterizedDateFilter with its data set and parameter.
- sdk-maql-language-server: Report an error when MAQL references a date range parameter, which only date filters can use
- sdk-ui-dashboard: A drill to a dashboard passes the period of the visualization's own date filter, or of the drilled metric's, to the target dashboard's date filter on that date dataset, like its other date filters.
- sdk-ui-filters: In the date filter list, a long period title is shortened with an ellipsis and shows the whole title on hover, instead of widening the list past the window. On mobile, a selected long period title is shortened in the filter header the same way, so the open filter fits the screen and Apply stays in reach.
- sdk-ui-ext, sdk-ui-dashboard: The list of scheduled exports shows an Attachments column in place of the Dashboard column. It shows the number of files a schedule sends and, on click, the dashboard and widgets with their formats. Behind the enableScheduledExportMultipleAttachments flag.
- sdk-ui-dashboard, sdk-backend-spi, sdk-backend-tiger: Editing a scheduled export that sends several objects (created through the API) in the dashboard dialog no longer removes or rewrites the attachments of the other objects. Only the raw CSV attachment of the widget the dialog is opened for gets a new query, from its own widget; the raw CSV attachments of the other widgets are saved as stored, also when their widget is not on the open dashboard tab. The createAutomation and updateAutomation methods of the automations service now take the raw export executions by widget instead of one widget execution, and the saveScheduledEmail command takes the widgets whose raw CSV attachments get a new query.
- sdk-ui-charts: Data labels of a line or an area no longer overlap the column labels in a combo chart. The label moves above the column label or below its point, or further up when both places are taken, and with automatic label visibility it is hidden when no position is free.
- VSCE: Introduce new `absoluteGranularityDateFilter` whose bounds are period literals (week, month, quarter, year).
- sdk-backend-spi: `getEmbeddingOrigins` returns both the list of the organization and the default list.
- api-client-tiger: regenerate the client. `TrendingObjectsResult` and `TrendingObjectItem` are removed, the organization settings listing has `metaInclude=default` and `meta.default`.
- sdk-model, sdk-backend-tiger, sdk-ui-kit: The data source connection test result gives the error code of a rejected request, and useCredentialReentry can require the secrets again after a backend rejection.
- sdk-ui-kit, sdk-backend-tiger: Add the enableSecretRequiredOnDestinationChange feature flag and the useCredentialReentry hook that asks for a secret again after a connection target change.
- sdk-ui-all: Remove the enableGenAiObservability setting from ISettings and TigerFeatureDefinitions.
- sdk-ui-all: Remove the enableLogicalModelExtensionsFromParentsCall setting from ISettings and TigerFeatureDefinitions.
- sdk-ui-gen-ai: Creating a new conversation now emits chatConversationChanged with the conversation's backend thread, so a copilot can follow the first response of a new conversation.
- sdk-ui-catalog: test ids for e2e tests on the title and the description in the detail header (analytics-catalog-detail-title, analytics-catalog-detail-description)
- api-client-tiger: Regenerate the client with the workspace coverage of the localization statistics and the incompleteWorkspaces endpoint. sdk-backend-spi, sdk-backend-tiger: Add getStatisticsWithWorkspaceCoverage to IOrganizationLocalizationService, which returns the statistics with, for each language, the workspaces that use it and those not fully translated, and the incomplete filter of the usage workspace list, which lists those workspaces
- sdk-ui-catalog: Generate titles and descriptions of documents with AI in the Analytics Catalog.
- sdk-ui-catalog: Saving a change to a catalog item that was removed elsewhere now says the changes were not saved because the item has been removed or is no longer accessible, instead of asking to try again later.
- sdk-ui-web-components: Load the gen-ai package once for all AI web components.
- sdk-ui-all: Dashboard slides exports fill the {{workspaceName}} variable with the workspace name again.
- sdk-ui-all: Date filters offer named periods, and dashboards open and keep date filters set to a period (IDashboardFilter now includes IParameterizedDateFilter), with alerts and scheduled exports unavailable while one is applied.
- sdk-ui-dashboard: A filter change that applies a date filter keeps the target date filter's own local identifier and date dataset, so a later drill can still ignore it and a read-only date filter stays read-only.
- sdk-ui-dashboard: Dashboard date filters offer the workspace's named periods, and a dashboard warns about a period that no longer exists.
- sdk-model, sdk-ui-semantic-search, sdk-ui-catalog, sdk-ui-pluggable-host: Add the parameter type to GenAIObjectType, and show parameters in search, Analytics Catalog smart search and AI chat.
- sdk-ui-pluggable-host: An open header search no longer restarts its request when the host context updates.
- sdk-backend-tiger: Skip parameters with a type or date range granularity unknown to this SDK version, with a warning, instead of failing to load all parameters.

## 11.70.0

Thu, 26 Nov 2026 09:23:18 GMT

### Updates

- sdk-ui-kit, sdk-ui-ext: Tables built on UiAsyncTable now follow the dual-mode keyboard navigation of the grid pattern. A cell with several controls, or text and a control, is entered with Enter or F2, Tab moves between its controls and Escape returns to the grid. The tooltip trigger in the list of scheduled exports and alerts is reachable this way and no longer adds a tab stop per row
- sdk-ui-kit, sdk-ui-filters: Pressing Escape in an empty search input of the attribute filter dropdown now closes it. Other inputs with clearOnEsc keep their behavior; the new propagateEscapeWhenEmpty prop lets one pass Escape on while it is empty
- sdk-ui-dashboard: In a widget menu, a single Tab now closes the menu when a disabled item's reason contains a link, and the hidden reason is no longer reachable by keyboard.
- sdk-model, sdk-ui-filters, sdk-ui-dashboard: The date filter creates an absolute date filter with granularity (week, month, quarter, year) and dashboards use it as the common date filter. New alpha channels with the OfAnyType suffix carry it; the existing public ones never receive it. A date filter with a dimension of this type, alerts and scheduled exports with it, and drills to a dashboard do not support it yet.
- api-client-tiger, sdk-backend-tiger: Add Tiger types and guards for the absolute date filter with granularity and its dashboard filter context item. ITigerFilter and ITigerFilterContextItem now include them, isTigerFilter, isTigerFilters, isTigerFilterContextItem and isTigerFilterContextItems do not match them. The Tiger backend rejects such a filter with an invalid granularity or range, and lists skip the items that contain it.
- sdk-ui-analytical-designer: Leaving Analytical Designer while an unchanged visualization is still computing no longer warns about unsaved changes.
- sdk-ui-dashboard: Cancel stale AI dashboard draft editing when browser navigation changes or removes the draft target, while preserving intentional draft opening and saving.
- sdk-ui-gen-ai: Fix AI context remaining in a loading state when opening another dashboard draft.
- sdk-ui-gen-ai: Add the optional isLinkEnabled callback to GenAIAssistant and GenAiStore to disable links by object type. Disabled answer references render as plain text; search results remain visible without navigation or Open/Edit actions, preserving existing expansion and hover behavior.
- sdk-ui-gen-ai: Finalize failed and empty assistant responses, preserve structured authentication errors in assistant message events, and show actionable sign-in, permission, and missing-result messages. Document conversation title language limitations.
- sdk-ui-web-components: Add the optional isLinkEnabled JavaScript property to gd-ai-assistant, gd-ai-chat, gd-ai-conversations, and gd-ai-provider to disable object links by type. Configure it during initialization; provider policies apply to the shared store and child elements unless overridden.
- sdk-ui-kit: Toolbar press, open and disabled destructive colours match the design library; new `bold` and `italic` icons and the `numberList` and `bulletList` icons.
- sdk-ui-gen-ai: Make cancelGeneration prevent pending edits to existing dashboards from being applied, including cancellation before skill activation. Keep already applied changes and allow new requests after cancellation. Assistant streaming is not stopped.
- sdk-ui-gen-ai, sdk-ui-dashboard: Fix saving dashboards created with useDashboardCopilot.
- sdk-ui-gen-ai: Clear dashboard generation progress when the responding agent lacks the required dashboard skills, preventing a stuck waiting state. The dashboard builder feature flag must still be enabled.
- sdk-ui-gen-ai: Prevent late assistant responses from applying cancelled dashboard generation and preserve replacement generations started by event listeners.
- sdk-model, sdk-backend-tiger, sdk-embedding, sdk-ui-dashboard, sdk-ui-analytical-designer, sdk-ui-ext: Tests cover the absolute date filter with granularity.
- sdk-ui-ext: Notification titles skip absolute date filters with granularity with a warning instead of throwing.
- sdk-model, sdk-backend-tiger, sdk-embedding: Add `IAbsoluteGranularityDateFilter`, an absolute date filter over whole weeks, months, quarters or years given as `DatePeriodLiteral` values, and its alpha filter context item `IDashboardAbsoluteGranularityDateFilter`. The range can be open at one end. `IFilter`, `IMeasureFilter`, `IDashboardFilter`, `FilterContextItem` and the embedding `FilterItem` now include the new types, while `IDateFilter`, `IDashboardDateFilter` and the embedding `DateFilterItem` do not. The existing guards, such as `isFilter`, `isDateFilter` and `isFilterContextItem`, do not match the new types. The new alpha guards `isFilterOfAnyType`, `isDateFilterOfAnyType`, `isDashboardFilterOfAnyType`, `isSimpleMeasureFilterOfAnyType`, `isDashboardDateFilterOfAnyType`, `isFilterContextItemOfAnyType` and the embedding `isDateFilterOfAnyType` match them too. The `granularity` added to the absolute date filter types in 11.62.0 is deprecated. The Tiger backend sends and reads the new filter and filter context item as they are, except that dashboard tabular exports reject the filter context item, reads an `absoluteGranularityDateFilter` over weeks, months, quarters or years as `IAbsoluteGranularityDateFilter`, and sends `IAbsoluteDateFilter` as its days, ignoring the deprecated granularity. Dashboards and Analytical Designer do not support the new filter yet: a dashboard fails to load when its filter context or default filters hold it, `changeFilterContextSelection` and `changeDashboardDefinition` reject it, postMessage commands reject it, and the `filterContextChanged` event, drill postMessages and drills to a dashboard leave it out.
- sdk-ui-all: Add IParameterizedDateFilter, a date filter that takes its period from a date range parameter, and send it to the Tiger backend.
- sdk-ui-dashboard: With visualization permissions on, users who may create visualizations can open Edit on a visualization inherited from a parent workspace and save a copy in the child workspace.
- sdk-ui-gen-ai: Add the alpha ConversationVisualizationBody slot to customize AI Assistant chart rendering while preserving the wrapper, title, visualization menu, table toggle, save dialog, and error handling. Table mode always uses the default SDK renderer.
- sdk-ui-gen-ai: Add the beta useDrillKeyDriverAnalysis hook to open Key Driver Analysis from custom chart drills. The hook provides drillable items, an onDrill callback, and an Explain comparison menu, managing dialog opening and focus restoration under a shared GenAiStore with GenAiKeyDriverAnalysis.
- sdk-ui-gen-ai: Always render AI Assistant visualizations with InsightRenderer, removing legacy charts and the renderer feature flag.
- sdk-ui-vis-commons: Chart legend options expose aria-posinset and aria-setsize counted across all legend groups, so screen readers announce the correct position and number of series (for example "1 of 3" instead of "1 of 1").
- sdk-ui-dashboard: the expanded key driver analysis dialog is named by its visible title, and its Minimize and Close the analysis buttons no longer repeat the title as their description.
- sdk-ui-kit, sdk-ui-pluggable-host: when the AI Assistant dialog closes and focus returns to the "Open AI Assistant" header button, screen readers announce it as collapsed instead of still expanded.
- sdk-ui-gen-ai: The AI Assistant "Chat messages" log announces each new message once. Earlier messages and the stored conversation are no longer read out again when a question is sent, the answer streams in or the panel opens. Reference chips in messages tell screen readers their object type and read their description once.
- sdk-ui-dashboard: The attribute list of the "Add filter" dropdown is exposed as a labelled listbox driven by the search combobox, so screen readers announce each attribute as it becomes active and the one added on Enter.
- sdk-ui-kit: UiTabs tabs expose aria-posinset and aria-setsize so screen readers announce each tab's position and the total number of tabs, such as "1 of 2" in the dashboard tab strip.
- sdk-ui-kit: tree view items expose aria-posinset and aria-setsize, so screen readers announce the real position of each item among its siblings (for example "4 of 10" in the header search results) instead of "1 of 1".
- sdk-ui-dashboard: in the Scheduled emails dialog, the "No destination available" warning is announced with the Destination field and describes the disabled Create button for screen readers.
- sdk-ui-kit: pressing Space on a value checkbox in the attribute filter's values list toggles the native checkbox, so screen readers announce its new checked or unchecked state.
- sdk-ui-kit: in UiMenu, Escape inside an open submenu closes only that submenu and returns focus to its parent item; Escape on the top level still closes the menu.
- sdk-ui-dashboard: Pressing Escape on an expanded widget Description button closes the description overlay and keeps focus on the button.
- sdk-ui-kit: The permission dropdown button in the share dialog announces the current permission level (for example "Permission: Can edit & share") to screen readers, followed by the grantee as its description.
- sdk-ui-gen-ai: activating a suggested question on the AI Assistant welcome screen moves keyboard focus to the chat message input instead of losing it.
- sdk-ui-filters: The date filter's "Empty values" option is exposed inside a group labelled "Other", so screen readers announce the section and no longer count it together with "All time" as "2 of 2".
- sdk-ui-filters: The date filter checkboxes "Include empty values" and "Exclude today" toggle natively on Space, so screen readers announce the new checked state immediately.
- sdk-ui-filters: the "Select a date range" list box in the date filter dropdown is a single Tab stop, so one Tab or Shift+Tab leaves it from any option, including options reached with the arrow keys.
- sdk-ui-dashboard: Opening the "Choose drill action" menu from a chart data point moves keyboard focus into the menu once it is shown, so screen readers announce the menu and its active item.
- sdk-ui-kit: UiMenu items, such as those in the "Choose drill action" menu, report their position and the item count of the whole menu level across all groups, so screen readers announce "1 of 3" instead of "1 of 1".
- sdk-ui-metric-component: F8 in the MAQL editor announces the message of the problem it moves to to screen readers, while the focus stays in the editor.
- sdk-ui-dashboard: the visualization switcher button in a dashboard widget header is named by its purpose and the current visualization, and the list it opens is named as the visualizations to switch to.
- sdk-ui-kit: Keep focus on the attribute filter search field after the dropdown opens, instead of moving it to the "More options" button.
- sdk-ui-metric-component: switching the open metric tabs with the arrow keys keeps focus on the selected tab instead of moving it into the metric form.
- sdk-ui-metric-component: screen readers announce that the "How to create metrics?" help link in the metric editor opens in a new tab.
- sdk-ui-dashboard: in the widget "More actions" menu, a submenu such as "Export" and the dialog around it are named by the submenu's own title instead of the empty label of the parent menu.
- sdk-ui-charts: In a line chart with forecast, the forecast and confidence interval series have their own names, and screen readers announce both bounds of a confidence interval point.
- sdk-ui-kit: in the virtualized attribute filter values list, Home, End, PageUp and PageDown move keyboard focus to the target row instead of losing it to the document body. Home and End now move to the first and last item in every list using the simple mode of useListWithActionsKeyboardNavigation (also the filter views list and the all tabs dropdown), where they did nothing before.
- sdk-ui-charts: Arrow keys now move keyboard focus through all data points of a bar chart and on into its other series.
- sdk-ui-dashboard: the minimized key driver analysis status bar announces "Analysis is ready" politely (or "Analysis failed" assertively) with the analysis title to screen readers once when the analysis finishes.
- sdk-ui-dashboard: The filter bar "Show all" / "Show less" button is a keyboard Tab stop exposed to screen readers with its expanded/collapsed state, so keyboard users can expand and collapse the filter bar.
- sdk-ui-dashboard: After a hyperlink drill is chosen from a chart's drill menu with the keyboard, focus returns to the drilled data point.
- sdk-ui-dashboard: opening the dashboard "More actions" menu moves focus to its first item, and each Down Arrow moves focus by exactly one item.
- sdk-ui-kit: UiMenu items that open a submenu, such as "Export" in the widget "More actions" menu, expose aria-expanded="false" so screen readers announce them as collapsed.
- sdk-ui-dashboard: the "Share dashboard" button tells screen readers whether the share dialog is open and points to it with aria-controls while it is open.
- sdk-ui-filters: The opened date filter dialog is named after the filter (its custom name, or "Date range"), so screen readers announce which filter it belongs to.
- sdk-ui-kit: Tabs are no longer named by their message id. Text tabs are named by their translated visible label and icon-only tabs by their translated message, so screen readers announce e.g. "Unread (0)" and "All" in the notifications panel.
- sdk-ui-analytical-designer: When a metric cannot be saved because its ID is already in use, the metric editor now says so and asks to change the ID, instead of the generic save error
- sdk-ui-dashboard: Fix clicks on relative date range options in the date filter being ignored.
- sdk-ui-filters: Add alpha DateFilter prop `shouldOverlayRelativeRangeMenu`.
- Dashboards: an attribute filter can be added for an attribute that shares its id with a computed attribute.
- sdk-ui-analytical-designer: With the improved metric date filter on, empty date values can be included with any period, not only All time. Filters with included empty values and a period, for example created in YAML or through the API, now show the empty-date rows, and the filter titles read "<period>, empty values".
- sdk-ui-analytical-designer: Stop opening a visualization from spinning forever when the Data Catalog failed to load; show the failure instead.
- sdk-ui-analytical-designer: Open a visualization even when loading its attribute filter values fails, and stop reporting such failures as not found.
- sdk-ui-analytical-designer: Format execution progress and stats durations with the user's locale, keep the visible text as the accessible name of the execution stats link, and label the close button of its popover.
- sdk-code-convertors: Load the Python package's WASM runtime once under a lock, so concurrent first calls no longer crash wasmtime with mixed engines.
- sdk-code-convertors: Require wasmtime 50.0.1 for the Python package to pick up critical Cranelift fixes.
- sdk-code-convertors: A relative date filter whose range is stored as text, such as "-1", keeps that range when converted to code, so the AI assistant's dashboard draft no longer opens on All time.
- api-client-tiger, sdk-backend-tiger: Use the current semantic search endpoint. On GoodData.CN, semantic search requires 4.14 or newer.
- sdk-model, sdk-backend-tiger: Remove the enableCatalogDocuments feature flag. sdk-ui-catalog, sdk-ui-gen-ai, sdk-ui-pluggable-host: Reports documents show in the Analytics Catalog and search whenever enableBusinessBriefingReportsApp and enablePublisherV2 are on.
- sdk-ui-filters: Add DateFilterHelpers.formatDateRangeParameterPeriod, which names the range of a date range parameter's period as the date filter names a static period, such as "August 2025 – August 2026", with weeks written as their days from the given week start.
- sdk-model: The date period literal helpers also accept day, hour, minute and second literals of a date range parameter's period, and reject dates that are not in the calendar.
- sdk-ui-catalog: The catalog detail of a date range parameter writes its current range as the date filter does: full month names, weeks as their days from the user's week start, days in the user's date format, and "From …" or "To …" for a period with one end.
- sdk-model: Add `IDateRangeParameterMetadataObject`, `isDateRangeParameterMetadataObject` and `getParameterTitle` for date range parameters (named periods).
- sdk-ui-dashboard: Load the workspace's date range parameters into the catalog next to the scalar parameters when the `enableDateRangeParameters` setting is on, readable with `selectCatalogDateRangeParameters` and `selectCatalogDateRangeParametersStatus`.
- sdk-ui-analytical-designer: Keep the workspace's date range parameters in the catalog next to the scalar parameters when the `enableDateRangeParameters` setting is on.
- sdk-ui-charts: The tooltip of a treemap with an attribute in View by and an empty Segment by shows the View by value of the hovered rectangle again. Since the upgrade to Highcharts 12.5, every tooltip showed the same value.
- sdk-ui-analytical-designer: Open and save visualizations whose date filter references a period (a DATE_RANGE parameter), on the filter bar and on metrics. The filter chip shows the period's title, or its id when the catalog does not have the period.
- sdk-backend-tiger: The available catalog items of an insight no longer depend on the period (date range parameter) its date filters reference, only on their date data set, so an insight whose period was deleted still gets them.
- sdk-ui-analytical-designer: The API token saga and backend adoption tests reset their modules before their imports, so they pass whichever test file shares their worker.
- sdk-ui-metric-component: The MAQL editor no longer takes the focus from a dialog opened over it, such as the unsaved changes dialog, while it waits for its own dialog to be shown.
- sdk-ui-charts: The Mekko component no longer orders the columns of a stacked chart by a measure sort in the browser. With stackBy set, measure sorts in sortBy are ignored with a console warning, so the chart shows the columns in the same order as its exports. IChartConfig.sortBy is deprecated and ignored.
- sdk-ui-ext: A Mekko chart with a Stack by attribute no longer offers sorting by its Width or Height metric, and offers the Total sort only when it has a single metric, so the chart and its exports show the columns in the same order. Insights saved with such a metric sort now show the columns in the default order.
- sdk-ui-charts: Chart tooltips no longer show a white box with a pointer behind them.
- sdk-model, sdk-backend-tiger: Add the enableEmbeddingOriginValidationSettingsUi feature flag (temporary, disabled by default).
- sdk-ui-analytical-designer, sdk-backend-tiger: Behind enableEmbeddingOriginValidation, a new token from setApiToken is used only when its origin passes the check with that token.
- sdk-ui-pluggable-host: Open the host AI assistant on an existing conversation when a workspace URL carries the `aiConversation` query parameter (`AI_CONVERSATION_URL_PARAM` in sdk-pluggable-application-model)
- sdk-ui-all: Add the `enableNewGettingStartedPage` feature flag
- sdk-ui-gen-ai: Show the AI Assistant conversation menu above the full-screen chat on small screens.
- sdk-ui-dashboard: Name the KDA period comparison listbox for screen readers.
- sdk-ui-dashboard: Tab from the open Date range list in the KDA dialog now moves focus to the add filter button.
- sdk-ui-dashboard: Keep focus in the KDA dialog after adding a filter from the breakdown chart.
- sdk-ui-semantic-search: Keep the search result tooltip open after Show more on short windows.
- sdk-ui-catalog: test ids for e2e tests on the Create menu items (analytics-catalog-create/<type>), the detail panel (analytics-catalog-detail) and the search input (analytics-catalog-search)
- gdc-home-ui: Show the same "Metadata language has no translation" card, with the same text and documentation link, in the organization and the workspace view. The card no longer names a translation under another code of the language, because the two views load different statistics and could not agree
- sdk-backend-spi, sdk-backend-tiger, gdc-home-ui: Show a translation that nobody uses as an Unused translation note in the Validations tab of the language side panel, in the organization and the workspace view, and list the workspaces that own it. A note does not raise the Settings attention dot or change the status of the language
- gdc-home-ui: Grade a metadata language code with a trailing hyphen the same way in the organization and the workspace view, by matching it to the issue that the backend reports under the code without the hyphen
- sdk-backend-tiger: getInsightReferencingObjects returns document templates and page templates with the documents. Analytical Designer, Analytics Catalog and the modeler list them under documents.
- sdk-ui-catalog, sdk-ui-analytical-designer: Show the documents the backend returns. A user who may not create documents now also sees their own documents inherited from a parent workspace, in the catalog and in a visualization's report usage.
- sdk-backend-spi: Add `updateDocumentMeta` to the publisher V2 service to change a document's title, description and tags. sdk-ui-catalog: Let the creator and workspace managers edit a document's title, description and tags in the Analytics Catalog.
- sdk-ui-gen-ai: A gooddata://document link in an AI Assistant answer now opens the document in Reports.
- sdk-ui-analytical-designer: Call documents "documents" instead of "reports" in the visualization usage button, delete dialog and save dialog.
- sdk-ui-dashboard: The delete visualization dialog in edit mode no longer names documents the user cannot open. They are counted as not shared with you, like dashboards.
- sdk-ui-all: Add IDashboardParameterizedDateFilter, a dashboard date filter that takes its period from a date range parameter, and store it in the Tiger backend.
- sdk-ui-all: Regenerate the tiger API client with the parameterized date filter for visualizations, dashboards, automations and exports.
- sdk-ui-catalog: Create and edit date range parameters in the YAML editor and show their granularity and current range in the detail, behind the enableDateRangeParameters flag.

## 11.69.0

Thu, 19 Nov 2026 10:25:01 GMT

### Updates

- sdk-ui-ext: The tooltip trigger in the list of scheduled exports and alerts is now a button with an accessible name that opens its details on keyboard focus as well as on hover
- sdk-ui-charts: Drillable chart data points are now exposed to assistive technology as buttons instead of images. Inside a drill menu host (the dashboard and the GenAI chat) they also expose `aria-haspopup="menu"` and `aria-expanded`, which follows the state of the drill menu
- sdk-code-convertors: Insight parameter values survive the conversion to and from Analytics as Code, so AAC clone and deploy keep them. The AAC visualisation `query` gets an optional `parameters` list.
- sdk-ui-ext: `InsightView` applies the stored parameter overrides of the insight. A value in `execConfig.parameterValues` wins over the stored override of the same parameter. A stored override is not sent when its parameter does not exist or when the value is not valid for its parameter.
- sdk-backend-spi: Add the `loadParameters` option to `IGetInsightOptions`. With it, `getInsight` returns the parameters that the insight references in `referencedParameters` of the insight.
- sdk-model: Add `insightValidParameters`.
- sdk-code-convertors: Refuse a visualisation `query.parameters` entry without a `value`
- sdk-ui-dashboard: Show a drill parameter that the target dashboard does not define as unticked and locked in the drill filters panel
- sdk-ui-dashboard: Offer parameters saved on the insight in Drill to URL custom URL editor
- sdk-ui-kit: Add the `plusThin` icon.
- sdk-ui-kit: Add the `typedWhitespace` RichText feature, which keeps typed blank lines, and typed spaces and newlines where the host lays text out with `white-space: pre-wrap`.
- sdk-ui-kit: Fix ARIA ownership and focus targets in virtualized async tables.
- sdk-ui-charts: Fix scatter plot cluster labels and legend toggles when coordinates contain NULL values.
- sdk-ui-kit: Add `<UiMessage />`, an inline info, success, warning or error message with an optional icon, expandable detail and close button. The message close button now uses the message text color by default, and the new `separatorLineColor` theme property colors the line above the expanded detail.
- sdk-ui-all: Add the `DATE_RANGE` parameter type and the `enableDateRangeParameters` flag; parameter controls, automations and runtime values skip date range parameters
- sdk-ui-all: Regenerate the tiger API client and read and write `DATE_RANGE` parameters in the tiger backend
- sdk-ui-gen-ai: Preserve secondary axes in assistant line, column, and bar charts.
- sdk-code-convertors: A dashboard filter on attribute/<id> now converts to that attribute's primary label, so the dashboard keeps it instead of dropping it on load
- sdk-ui-filters: the static period calendar of the date filter can be opened and used with the keyboard through the "Choose start date" and "Choose end date" buttons or Alt+ArrowDown in the date inputs, and exposes its month, the selected day and today to screen readers.
- sdk-ui-kit: `UiAutofocus` moves focus into a dialog opened on top of an already open modal dialog.
- sdk-ui-kit: a searchable dropdown list announces when the search matches no items and describes its search combobox with the visible empty state; the header workspace picker announces "No matching workspaces.".
- sdk-ui-filters: the date filter's "Exclude current period" and empty values checkboxes have an accessible name matching their visible label, and a disabled "Exclude current period" checkbox is described by the reason it is unavailable.
- sdk-ui-kit: `Button` renders `aria-current` from `accessibilityConfig.ariaCurrent`.
- sdk-ui-dashboard: the "Create new" button in the scheduled exports management dialog opens the create dialog when activated with the keyboard, returns focus to the button when that dialog closes, and when disabled is described by the reason it is unavailable.
- sdk-ui-dashboard: the options button of a dashboard widget has an accessible name that includes the widget title ("More actions for <title>") and announces that it opens a menu.
- sdk-ui-dashboard: the filter bar "Reset filters" button is reachable with Tab after the last filter, has a visible focus indicator, and after a reset focus moves to the first filter instead of being lost.
- sdk-ui-dashboard: closing a dashboard or widget export dialog (CSV, XLSX, tabular PDF, export template selection) by confirming, cancelling or pressing Escape returns keyboard focus to the "More actions" button that opened the export flow.
- sdk-ui-dashboard: the "Save as new" dialog returns focus to its opener or the "More actions" button when it closes, and stays open with a visible error and focus on the title input when the save fails.
- sdk-ui-kit: `IUiMenuContentItem` accepts `ariaAttributes`, applied to the content menu item.
- sdk-ui-catalog: the Analytics Catalog announces the object list error state to screen readers, and the object type toggles no longer claim 0 objects while counts are unknown. sdk-ui: the ErrorComponent icon is hidden from assistive technology.
- sdk-ui-kit: The workspace picker search is a combobox that drives the workspaces listbox: ArrowDown and ArrowUp move the active option, Enter opens the highlighted workspace, and Escape clears the filter, then closes the picker. `DropdownList` accepts `getItemKey` to enable this pattern.
- sdk-ui-dashboard: the filter bar "Reset" button is no longer a separate Tab stop; like the filters, it is reached with the arrow keys inside the filter bar toolbar, which stays a single Tab stop.
- sdk-ui-gen-ai: Send a computed attribute dashboard filter to the AI assistant as `computed_attribute/<id>` in `using`, so the backend can tell it from a label
- Show (empty value) in the drill-down dialog title for null attribute values
- sdk-code-convertors: Write null of a date label attribute filter back as an empty string when converting declarative to YAML
- sdk-backend-tiger, sdk-ui-analytical-designer: Analytical Designer can show the live progress of the visualization's computation (cache check, query preparation, data source queries) in place of the loading spinner, and keeps the stats of the last load behind a "Live data" / "Saved result" link. Behind the `enableExecutionProgress` feature flag (prototype).
- api-client-tiger: Regenerate the afm-rest-api client, adding the execution progress stream and the computation profile of the result metadata (exported from `endpoints/execution`). The AI workflow endpoints `cancelWorkflow`, `generateDashboardSummary` and `getWorkflowStatus` no longer exist in the backend, so their request and response types (`ActionsApiCancelWorkflowRequest`, `ActionsApiGenerateDashboardSummaryRequest`, `ActionsApiGetWorkflowStatusRequest`, `WorkflowDashboardSummaryRequestDto`, `WorkflowDashboardSummaryResponseDto`, `WorkflowStatusResponseDto`) are removed. This is a breaking change for callers of those endpoints.
- sdk-ui-kit, sdk-ui-gen-ai: The animated "AI thinking" sparkle of the chat reasoning moved to sdk-ui-kit as the internal `UiAiThinkingIcon`, shared by the chat and the Analytical Designer loading view. It stays static under prefers-reduced-motion.
- sdk-ui-dashboard: settings passed in the Dashboard config are merged over the backend settings instead of replacing them. A config that also specifies locale and separators still skips the backend settings call and replaces them.
- sdk-ui-dashboard: outside edit mode, the dashboard definition sent to the AI assistant carries each tab's saved parameters instead of the values on screen, as it already does for filters.
- sdk-ui-kit: The toasts' screen reader region reads an error message assertively (role="alert"), other messages stay polite, and a region never shows the previous message of another type. sdk-ui-metric-component: `useMetricListData` tells with `isLoaded` that its items are those of the current search, sort and reload, and with `isFailed` that loading them failed.
- sdk-ui-analytical-designer: The embedded saveInsight and saveAsInsight commands reject an empty or blank title with appCommandFailed.
- sdk-embedding: deprecate the attributeHierarchyModified command of Analytical Designer, as it is not handled, and do not list it in availableCommands.
- sdk-ui-analytical-designer, sdk-ui-pluggable-host: Behind enableEmbeddingOriginValidation, a failed embedding origin check (for example a network error) now gives appCommandFailed with error:runtime instead of being reported as a denied origin, and the next command checks again.
- sdk-ui-pluggable-host: The host and embedded applications work when a reverse proxy serves them under a path prefix; the prefix is detected from the page URL and exposed by `getHostBasePath`.
- sdk-ui-gen-ai: Name the AI Assistant context toggle after its item and let Enter/Space toggle it.
- sdk-ui-gen-ai: while the Reports app, Publisher v2 and catalog documents are all on, the AI Assistant chat also searches saved documents, and a document mentioned in an answer shows as a chip with its title. TextContentObject type accepts document. sdk-ui-kit: adds the file icon to the style icons.
- sdk-backend-spi: IPublisherDocumentsQueryV2 gets withMethod, so documents can be listed through the POST search endpoint. sdk-ui-catalog: the Analytics Catalog loads documents through POST search, so long filters no longer go into the URL.
- sdk-ui-pluggable-host: the header Search menu finds Reports documents when enableBusinessBriefingReportsApp, enablePublisherV2 and enableCatalogDocuments are on.
- sdk-ui-semantic-search, sdk-model, sdk-backend-spi: Promote semantic search APIs and their shared object type to public maturity.
- sdk-ui-dashboard: Scroll only dashboard canvas horizontally in edit mode.
- sdk-ui-dashboard: Add the enableDashboardCanvasScroll feature flag to enable horizontal scrolling of only the dashboard canvas in edit mode.
- sdk-ui-gen-ai: Add customizable AI assistant send button.
- sdk-ui-gen-ai: Add dashboard copilot integration hook.
- sdk-ui-filters: Cancel in the date filter's static and relative period forms now returns to the option list and discards only the changes made in the form, instead of closing the filter.

## 11.68.0

Thu, 12 Nov 2026 12:16:54 GMT

### Updates

- sdk-ui-kit: Add an optional `secondaryTitle` to `UiSearchableSelectItem`, shown muted after the title in the list and on the button, and a `UiSearchableSelectFooter` for a note under the list
- sdk-backend-tiger: Keep hour, minute and second date attribute values as the backend computed them around daylight saving transitions; `normalizedValue` now carries the value in UTC in every browser timezone; custom `dateFormatter` and `dateStringifier` implementations of `TigerBackendConfig` receive a Date carrying the value in its UTC fields, and custom `dateNormalizer` implementations must return an ISO string carrying it in UTC
- sdk-ui-dashboard: Show and shift the key driver analysis period in UTC so the browser timezone does not change it
- sdk-ui-filters: AttributeFilter and AttributeFilterButton now apply the `separators` prop to number-formatted element values
- sdk-ui-filters: Show values of numeric computed attributes formatted in the attribute filter details bubble
- sdk-ui-kit: Replace the `UiConfigEditor` `warnings` prop with `diagnostics` that carry a severity and may mark the key of their path
- sdk-ui-kit: Open completions and indent the new line on Enter in `UiConfigEditor`
- sdk-ui-catalog: Mark the invalid YAML field inline while typing in the as-code dialogs
- sdk-ui-catalog: Improve YAML key completion in the as-code dialogs
- sdk-ui-catalog: Open the completion list after accepting a mapping key such as `definition` in the parameter YAML editor
- sdk-ui-dashboard: Support dashboard parameters in Drill to URL via `{parameter(id)}` placeholder
- sdk-ui-catalog: Wrap long object names in the delete dialog usage list
- sdk-ui-dashboard: Show dashboard parameters in the drill filters config panel
- sdk-ui-dashboard: Reject drill to URL that resolves to an empty URL or to a script URL such as `javascript:`
- sdk-ui-kit: Show an unknown parameter reference in rich text in the error color
- sdk-ui-charts: Removed the internal `stacking` option of `IChartConfig`, deprecated since GoodData.UI 7.1. Use `stackMeasures` and `stackMeasuresToPercent` instead. An area chart with only `stackMeasuresToPercent: false` now keeps its default stacking instead of overlapping the areas.
- sdk-ui-ext: Fixed continuous line doesn't work on area and combo area charts if multiple metrics.
- sdk-ui-kit: Fixed incorrect font-weight mapping of (local) Avenir font on macOS in Chrome and Safari.
- sdk-ui-kit: Added full screen mode to `<UiModalDialog />`.
- sdk-ui-kit: Added full screen mode to `<UiSearchableSelect />`.
- sdk-ui-pluggable-host: Added full figma mobile view for user language change.
- sdk-ui-gen-ai: The clarifying questions and the summary of their answers now carry data-testid attributes for automated tests.
- gdc-publisher: Edit one element or page as code from its toolbar.
- sdk-ui-kit: A dropdown inside a floating element gives focus back to its trigger when it closes. Added new icons. Added a leading icon and max width on `UiToolbarSelect`, and a tooltip on `UiToolbarIconButton`.
- sdk-model, sdk-backend-tiger: Remove the `enableReportsPostGA` feature flag.
- sdk-ui-analytical-designer: Scoped the visualization picker styles to Analytical Designer so they no longer affect the dashboard visualization pickers.
- Align sdk-ui-application-header, sdk-ui-catalog, sdk-ui-gen-ai and sdk-ui-pluggable-host with the GoodData commercial license and include their NOTICE files. Add missing MIT license files to sdk-code-schemas and create-pluggable-module.
- Add GoodData AI LLM provider type behind the enableAiLlmGooddataProvider feature flag.
- sdk-ui-dshboard: Format values of formatted CAs in filters during exports.
- sdk-backend-tiger: Date computed attribute values sent as ISO date-times, such as 2026-08-24T00:00:00, are now formatted by the format of the attribute instead of being shown raw.
- sdk-backend-tiger: Null date attribute values no longer get an empty formatted value, so they show as "(empty value)" everywhere
- Convert an empty string in the values of a date label attribute filter to null when converting YAML to declarative
- sdk-ui-analytical-designer: An insight with an All time date filter stored with the include empty values mode, e.g. from YAML or the API, no longer opens with unsaved changes
- Analytical Designer: an insight whose metric has a date filter stored with the include empty values mode no longer opens with unsaved changes.
- sdk-code-convertors: Line, column and bar charts keep their secondary axis in analytics-as-code. Metrics marked `axis: secondary` map to the right axis (top axis for bar charts), and the new `xaxis_secondary_*` config keys hold the bar chart top axis settings.
- sdk-ui-dashboard: Editing an alert whose metric the widget insight does not provide keeps the alert's metric, and changing filters keeps an alert's attribute at All.
- sdk-ui-gen-ai: An AI chat chart preview the backend cannot render because of its chart type now says "This chart type isn't supported in chat previews." instead of the generic "Visualization could not be displayed."
- sdk-ui-dashboard, sdk-ui-gen-ai: Outside edit mode the AI assistant edits the dashboard with its saved filters, not the filters on screen.
- sdk-backend-tiger, sdk-ui-gen-ai: The AI user context names the dashboard filters whose values on screen differ from the saved ones, so the assistant can offer to apply them.
- sdk-code-convertors: Dashboard parameter filters survive the conversion to and from Analytics as Code, so AI Assistant dashboard edits and AAC clone and deploy keep them. The AAC dashboard and its tabs get an optional `parameters` list.
- sdk-ui-gen-ai: A finished builder edit turn releases the dashboard lock unless a clarifying questions form is still open. An answer that offers a chart or asks a question in text no longer keeps the dashboard waiting.
- sdk-ui-kit: Focus traps (dialogs, dropdowns) now let Tab reach `contenteditable` elements without an explicit `tabindex`, such as the MAQL editor in the metric editor dialog, and skip elements inside an `inert` subtree.
- sdk-ui-metric-component: Name the icon buttons of the metric editor (minimize, full screen, close, close tab, create) and of the minimized editor bar, and keep the focus on them when the editor is minimized and restored. The editor tabs can be switched with the arrow keys, Home and End, and the tab scroll buttons are named and work with Enter and Space. sdk-ui-kit: `IconMinimize` supports `ariaHidden`.
- sdk-ui-metric-component: Tab and Shift+Tab move the focus out of the `MaqlEditor` and `SqlEditor` instead of indenting (indentation stays on Mod-] and Mod-[), also right after a function was inserted and while the suggestion list is open; Enter accepts a suggestion, Escape closes the list. Function completions go in as plain text with the cursor at the first argument instead of as an active snippet, and the controls of the suggestion popup (the documentation toggle, its close button and links) are out of the Tab order, so Tab with the list open goes straight to the next control.
- sdk-ui-metric-component: The "⋯" button of the metric definition header has an accessible name and opens an accessible menu (menu button semantics, arrow-key navigation, one Escape closes it and returns the focus, Tab and Shift+Tab close it and continue from the button). "Show names" is a menu checkbox with its state, and "Auto-format" carries its shortcut in aria-keyshortcuts and its description in aria-describedby. sdk-ui-kit: `UiMenu` opens on its first item when the only selected items are checked checkboxes (it still opens on the selected choice otherwise).
- sdk-model, sdk-backend-tiger: Add the enableEmbeddingOriginValidation feature flag (temporary, disabled by default).
- sdk-backend-tiger, sdk-ui-analytical-designer: Validate the origin of embedding commands through the backend when enableEmbeddingOriginValidation is on.
- sdk-embedding: Add an internal origin gate for outgoing embedding events. Events go to * until a runtime turns the gate on. sdk-pluggable-application-model: Add IPlatformContextV1.embeddingParentOrigin. sdk-ui-pluggable-host: Check the origin of the first injected token when enableEmbeddingOriginValidation is on. sdk-ui-analytical-designer: Post embedding events only to the validated parent origin when enableEmbeddingOriginValidation is on.
- sdk-backend-spi, sdk-backend-tiger: Add the alpha getEmbeddingOrigins and setEmbeddingOrigins methods to the organization settings service.
- sdk-backend-spi: Removed the alpha setDeclarativeLayout() logical model method and the IDeclarativeWorkspaceLayout type. Use analyticsAsCode().deploy() instead.
- sdk-ui-pluggable-host: The host mounts headless modules from the pluggable applications registry and connects their telemetry providers. sdk-model and sdk-pluggable-application-model add the headless module contract. create-pluggable-module can scaffold a headless module.
- sdk-ui-pluggable-host: Applications rendered by a custom host UI no longer paint over the host's menus.
- sdk-backend-tiger: Enable the localization overview by default; `enableLocalizationOverview` now defaults to `true`
- sdk-ui-pluggable-host: The host publishes the height of its header as the --host-header-height CSS variable, set to 0px when the header is hidden.
- sdk-backend-tiger: Remove the internal isCommunityEdition and getDeploymentVersion Tiger-specific functions. Community Edition deployments no longer exist, and nothing reads the deployment version.
- sdk-ui-analytical-designer: Deprecate whiteLabeling.logoUrl. Analytical Designer renders no header logo; the host header shows it.
- sdk-ui-dashboard: Remove the .is-sticky styles of the filter bar and the configuration panel. Nothing sets the class.
- sdk-ui-pluggable-host: mapLegacyUrlToHost moves a workspace named in a KPI Dashboards hash (/workspace/<A>/dashboards/#/workspace/<B>/...) into the path.
- Remove dead standalone-app code from the Analytical Designer runtime.
- sdk-pluggable-application-model, sdk-ui-pluggable-host: Add module messaging between pluggable applications and headless modules (`moduleMessaging`, `registerChannel`, `postToActiveApplication`, `onModuleMessage`)
- sdk-model: `evaluateCondition` treats malformed requirement conditions, such as arrays, nulls, empty `$or`/`$and` operands, operators mixed with other keys or unknown `$` keys, as not met instead of met.
- sdk-ui-pluggable-host: registerLocalHostUiModuleLoader registers a local host UI module, which takes precedence over the uiModule of the registry. A remote host UI module from a secured remote must pass the allowed-organizations and build-age checks, at load and on every context change, or the host uses its default UI. Host UI module failures reach onLoadFailed with the new host-ui module kind. create-pluggable-module can scaffold a host UI module.
- sdk-pluggable-application-model, sdk-ui-gen-ai: A definition-received chat event names the AI Hub agent selected for the turn that drafted the object, in the new optional `agentId` of `IAiAssistantDefinitionReceivedPayload`.
- sdk-ui-gen-ai: Show a failed stream's error on the loading step.
- sdk-ui-semantic-search: Keep the search result tooltip open after Show less.
- sdk-ui-gen-ai: The user message bubble keeps line breaks entered with Shift+Enter.
- sdk-ui-gen-ai: The response feedback form no longer closes right after it opens when the cursor is in the chat input.
- sdk-ui-dashboard: Keep keyboard focus in the KDA dialog after deleting a filter chip.
- sdk-backend-spi, sdk-backend-tiger, api-client-tiger: Add the localization issues of a workspace (`getIssues`) and read the translated texts of a workspace and its parents from the backend.
- sdk-backend-spi, sdk-backend-tiger, api-client-tiger: Read the localization issues of the organization and the workspaces behind them from the backend. `IOrganizationLocalizationService` no longer has `getTranslationUsage` and `getStatisticsWorkspaces`.
- api-client-tiger: Regenerate the API clients against automation staging. The generator renumbers the duplicate type names of the AI API (for example `AiType51`), so some numbered names are removed or stand for other values.
- sdk-ui-kit: `UiAutofocus`, used by `UiDrawer`, no longer takes focus back from a modal dialog that was opened over it and already holds focus, for example a dialog opened from inside a drawer right after the drawer opens
- sdk-ui-kit: Align the action-required dot of `UiResizableSidebarNavigation` with the center of the chevron in the expanded sidebar
- sdk-model, sdk-backend-tiger, sdk-ui-semantic-search: Add the enableCatalogDocuments feature flag and the document type to GenAIObjectType. sdk-backend-spi, sdk-backend-tiger: paged documents query. sdk-backend-base, sdk-backend-mockingbird: implement it in the dummy, decorated and recorded backends. sdk-ui-catalog: Document type in the Analytics Catalog list, search and Create menu.
- sdk-ui-gen-ai: Add customizable conversation action dialogs.
- sdk-ui-pluggable-host: Buffer AI chat events during pluggable app startup.
- sdk-ui-gen-ai: Preserve Markdown formatting in assistant links.
- sdk-ui-gen-ai: Dashboard links use persistent backend conversation IDs in their URLs so they reopen the originating conversation after reload. LinkHandlerEvent.conversationId remains the local conversation ID; dashboard and Publisher link events provide the backend ID separately in the new optional threadId field, also forwarded by web components. Publisher URLs continue to use the backend ID.
- sdk-ui-gen-ai: Preserve local conversation IDs and cached conversation data when chat refresh selects the latest conversation.
- sdk-ui-gen-ai: Preserve backend thread IDs in streaming and completion events when conversation metadata is refreshed.
- sdk-ui-all: Remove feeature flag related to change analysis.
- sdk-ui-kit: Dropdowns no longer close when Enter or Space on a button inside them removes or replaces that button, for example Back in the date filter period forms.
- sdk-ui-analytical-designer: Fixed duplicated XLSX and raw CSV icons in the dashboard widget export menu after opening a visualization in Analytical Designer.
- sdk-ui-ext: The share dialog asks for confirmation before removing access and says what access the grantee keeps.
- sdk-ui-all: The saved visualizations list in dashboard edit mode no longer shows a scrollbar when its few items fit.
- sdk-ui-analytical-designer: The Open list offers Delete only on visualizations you can edit, and a delete refused for missing permission says so. Other delete errors no longer claim the visualization is used on KPI dashboards.
- sdk-ui-dashboard: Editing a schedule of a visualization you can't access shows an error message instead of failing silently.
- sdk-ui-dashboard: In the alert dialog, a long Trigger interval or Group by label that wraps keeps its help icon right after the last word instead of dropping it between the lines.

## 11.67.0

Thu, 05 Nov 2026 08:04:50 GMT

### Patches

- sdk-ui-charts: Prevent line charts with more than 1,000 series from freezing the browser by showing the data size error before rendering.

### Updates

- gdc-dashboards: Fix the dashboards left navigation being covered by the dashboard content after wrapping it in the Copilot composing container.
- sdk-ui-catalog: Hide already-present keys in parameter YAML completions
- sdk-ui-catalog: Offer new `allowedValues` entry in parameter YAML completions
- sdk-ui-dashboard: Stage automation parameter values in all-at-once apply mode
- sdk-backend-tiger: `getReferences` returns user data filter, automation, filter view and memory item nodes
- sdk-ui-kit: Use themed color for shadow in `UiSearchableSelect`.
- sdk-ui-kit: Change mobile language button per design request.
- sdk-backend-tiger: saving a scheduled export sends its `state`, so editing a paused schedule keeps it paused
- api-client-tiger, sdk-backend-spi, sdk-backend-tiger, sdk-ui-analytical-designer, sdk-ui-dashboard, sdk-ui-catalog: Insight delete dialogs count Publisher documents that use the visualization.
- sdk-model, sdk-backend-tiger: Add the `enableReportsPostGA` feature flag.
- sdk-ui-pluggable-host, sdk-ui-gen-ai, sdk-ui, sdk-ui-analytical-designer: Publisher is called Reports and served under `/reports`; old `/publisher` links redirect.
- sdk-model: Remove text `color` from the documents theme text styles and `textColor` from the theme takeaway look.
- sdk-model, sdk-code-schemas: A Publisher visualization's title is hidden unless `title.visible` is `true`.
- sdk-model, sdk-backend-tiger: Add signing secrets for webhook notification channels and preserve stored credentials independently during updates.
- sdk-ui-analytical-designer: The AnalyticalDesigner slots cover the editor header. EditorHeader, VisualizationInfo and EditorActions, and one slot per header control, can be hidden, replaced, decorated or rendered with changed props.
- sdk-ui-analytical-designer: In the editor header slots, hasUnsavedChanges reports the difference from the last saved visualization, Back and Cancel wait only for a save, and the access level uses ShareStatus from sdk-model.
- sdk-ui-analytical-designer: drop the jquery, jquery.browser, rxjs and @formatjs/intl-pluralrules dependencies and redundant @types packages.
- sdk-backend-tiger, sdk-model: Format date computed attribute values, showing them raw when their format cannot be applied; add IAttributeDescriptorBody dataType and formatGranularity; format attribute filter elements in the timezone of their format
- fix: AaC query preview now honors date filter `empty_values` and sends All time as `allTimeDateFilter`.
- fix: AaC query preview now applies the `with:` attribute filters of a date filter.
- fix: AaC deploy writes a date filter `with:` filter on the empty string as `empty_values` instead of a legacy attribute filter.
- api-client-tiger: Removed the AmplitudeService type and the amplitude property of TelemetryServices. The backend no longer returns Amplitude telemetry configuration in the user profile.
- sdk-backend-tiger: The workspace catalog loads metric pages in parallel, at most four at a time, instead of one by one. Metric permissions are kept on every page, and a backend that does not report the page count is paged one by one as before.
- eslint-config: Add ESLint v10 flat configs. Every export path now carries the ESLint major (`@gooddata/eslint-config/v8/<variant>` for legacy JSON, `/v9/<variant>` and `/v10/<variant>` for flat config); the unprefixed exports are removed, so consumers must add the major to their import or `extends` path.
- sdk-ui-metric-component: Replace monaco-editor with CodeMirror in `MaqlEditor` and `SqlEditor`. Editor callbacks now receive a single `MaqlEditorView` instead of the Monaco editor and namespace, the Monaco type re-exports (`IStandaloneCodeEditor`, `IDisposable`, `IStandaloneEditorConstructionOptions`, `IEditorContribution`, `Monaco`) are removed, `ISqlEditorApi.copy` returns a Promise and the package no longer ships a web worker bundle.
- chore: Upgrade glob to 13.0.6 to fix security vulnerabilities.
- chore: Upgrade glob to 14.0.3 to fix security vulnerability (GHSA-3g3m-2fjr-6pw4).
- chore: Upgrade @gooddata/fixtures to 3.7.3, which bumps transitive tmp to 0.2.7 to fix security vulnerability (GHSA-7c78-jf6q-g5cm).
- chore: Upgrade @module-federation/vite to 1.23.8 and @module-federation/runtime to 2.9.2, which bumps transitive adm-zip to 0.6.1 and undici to 7.29.1 to fix security vulnerabilities (GHSA-7q85-xj36-vmfc, GHSA-8238-w5pm-2374, GHSA-j5f4-cc29-5x44, GHSA-rcw4-f5rp-g42v, GHSA-xcpc-8h2w-3j85, GHSA-c6fg-446q-cg94, GHSA-p634-w6r4-rjp2, GHSA-vwc7-r8mq-g2x9, GHSA-4cwx-7wf7-3272, GHSA-rfgv-xxqx-mfg5, GHSA-w293-vg96-wgc3, GHSA-2jfj-6hjv-fm6j, GHSA-3wwx-pv8p-q78v, GHSA-3xpg-4rpp-hhhm, GHSA-8xcm-r25x-g524, GHSA-jr45-8vmc-qm54, GHSA-m8rv-5g2x-5cg5, GHSA-pmjh-fq2x-6v4x, GHSA-rx4f-c7p8-82vq, GHSA-v3r7-h72x-cjcm, GHSA-2gqq-gqf2-x968, GHSA-8436-99hf-9mmv, GHSA-r53p-7pc4-xj5r).
- chore: Upgrade @module-federation/vite to 1.23.9 and @module-federation/runtime to 2.9.3, which bumps transitive undici to 7.30.1 to fix security vulnerabilities (GHSA-2m5v-pch6-74hx, GHSA-4qv8-2p9j-2685, GHSA-4w7w-5xrc-9h26, GHSA-55wc-3pg8-jfw6, GHSA-9fm3-97px-rjf6, GHSA-f72v-6w45-q472, GHSA-qrxm-fqhp-jwvm, GHSA-xjj6-f33q-929c).
- chore: Upgrade query-string to 10.0.0
- chore: Upgrade react-router to 7.18.5 to fix security vulnerability (GHSA-qwww-vcr4-c8h2).
- chore: Upgrade webpack-bundle-analyzer to 5.4.1 to fix security vulnerabilities.
- chore: Upgrade webpack-cli to 7.3.1 to fix security vulnerabilities.
- chore: Upgrade webpack-dev-server to 5.2.7 to fix security vulnerabilities.
- chore: Upgrade webpack-dev-server to 6.1.0 to fix security vulnerability (GHSA-27r3-jxmh-p828).
- chore: Upgrade webpack to 5.112.2 to fix security vulnerabilities.
- sdk-ui-dashboard: Override filters now persist across tabs when enablePersistentFiltersAcrossTabs feature flag is enabled.
- sdk-ui-dashboard: When Persistent Filters across Tabs is enabled, new created tab will not copy filters from origin tab, will only have common date filter.
- sdk-backend-spi: Added the alpha analyticsAsCode() workspace service, which provisions a workspace from analytics-as-code documents.
- sdk-code-convertors: Added yamlDocumentsToDeclarativeWorkspace, which converts the AaC documents of a workspace to its declarative model.
- sdk-pluggable-application-model: the AI assistant chat channel is generic in both directions. `IAiAssistantChatEvent` types what the host chat hands to an application (`onAiAssistantEventReceive`) and `IAiAssistantEventSentEvent` carries an `IAiAssistantAppEvent` from the application to the chat; the publisher-document-saved and dashboard-saved pluggable events are now app events under that envelope. sdk-ui-gen-ai: `GenAIChatDialogConnected` takes one `appEvent` prop in place of `publisherDocumentSaved` and `dashboardSaved`.
- sdk-embedding: Deprecate client in IKdDashboardObjectMeta. KPI Dashboards never sends it; use project.
- sdk-model, sdk-backend-tiger: remove the enableShellApplication feature flag; sdk-ui-pluggable-host: the host no longer redirects when the flag is off; sdk-ui-kit, sdk-ui-gen-ai: settings and catalog links always target the host-application routes
- sdk-ui-gen-ai: Users who may create documents can open the documents the AI Assistant drafts and follow report links in its answers without managing the workspace.
- sdk-ui-dashboard: show full KDA attribute name in a tooltip when it is truncated
- sdk-backend-spi, sdk-backend-tiger, api-client-tiger, gdc-home-ui: List the objects of a workspace that have texts without a translation into a language (`getMissingTranslations`), and show them from the Incomplete translation check of the language side panel (Show missing objects)
- sdk-ui-gen-ai: Add customizable input placeholder for AI Assistant.
- sdk-ui-gen-ai: Display reasoning group duration in messages.
- sdk-ui-gen-ai: Add per-message agent identity support for reasoning content.
- Remove obsolete Monaco worker bundler configuration from SDK templates and playground, and align embedded Analytical Designer setup documentation with the bundled worker.
- sdk-ui-kit: The delete button in the visualization list can be activated with Enter and Space.
- sdk-ui-kit: Visualization list row actions no longer stay visible after the delete dialog is closed with the mouse.
- sdk-ui-kit: Long words such as names and IDs wrap inside dialogs instead of running out of them.

## 11.66.0

Mon, 02 Nov 2026 10:22:02 GMT

### Patches

- sdk-ui-pivot: Allow grouped totals after sorting by attributes, preserve them when saving insights, and explain why adding subtotals is unavailable with metric sorting.
- sdk-ui-charts: Fix scatter plot legend toggles when NULL coordinates leave gaps in cluster or segment indices.

### Updates

- sdk-ui-all: Added current language indicator to the user account menu both on desktop and mobile.
- sdk-ui-pluggable-host: Preloaded the default language right away on site visit to improve the perceived performance when opening the user language change dialog.
- sdk-ui-kit: New UiKit component `UiGrid`, an accessible grid of pickable cells.
- sdk-model: Add optional retiredEarlyAccessValues to early access and production feature configs.
- sdk-ui-metric-component: Keep metric descriptions read-only when the metric is locked or the user does not have edit permission.
- sdk-backend-tiger: Report the visualizations of a Publisher v2 document that the viewer may not see.
- sdk-ui: Remove the unused `histogram`, `pareto` and `alluvial` placeholders from the `ChartType` union and `VisualizationTypes`
- chore: Upgrade fast-uri to 3.1.9 to fix security vulnerabilities (GHSA-333x-w4r6-6crp, GHSA-xhq7-xmqj-769h, GHSA-w74x-v6f9-j3xg, GHSA-wjr9-j795-jxcr).
- chore: Upgrade follow-redirects to 1.16.2 to fix a security vulnerability (GHSA-mrwp-f3q8-3g9p).
- sdk-ui-charts: Bump highcharts from 12.2.0 to 12.6.2 to fix security vulnerabilities (CVE-2026-116796, CVE-2026-118244, CVE-2026-118250, CVE-2026-118251 and unfiltered breadcrumbs.style SVG event-handler attributes).
- chore: Upgrade ip-address to 10.7.4 to fix security vulnerability (GHSA-rxp7-6hxx-x8q5).
- chore: Upgrade query-string to 7.1.3
- chore: Upgrade query-string to 8.2.0
- chore: Upgrade query-string to 9.5.1 to fix security vulnerabilities in decode-uri-component (GHSA-qr28-fpjm-wq7f, GHSA-vcc3-ghjq-m6fr).
- chore: Upgrade vite to 8.3.5 to fix security vulnerabilities (GHSA-587h-7wmj-h5pm, GHSA-698v-4r3x-3vcv, GHSA-r825-w8mm-5pxw, GHSA-rq7h-c2jc-7f22, GHSA-9jrq-w75r-8gcw).
- chore: Upgrade zod to 4.6.7 to fix security vulnerability (GHSA-mrhx-c7xc-m3w5).
- chore: Upgrade happy-dom to 21.0.4 to fix security vulnerabilities (GHSA-834v-8h66-3h79, GHSA-c8p4-j97h-3vg8, GHSA-5fpq-26gf-qwcr).
- sdk-code-convertors, sdk-code-schemas: Analytics as code keeps the legend of scatter charts and the kind of the geo collection of GEO_AREA labels.
- sdk-ui-ext: The user detail names languages from the shared language list, shows "Not set, follows each workspace" for a language the user did not set, and offers Delete user in edit mode. sdk-ui-kit: The modal mask covers an open drawer.
- sdk-ui-gen-ai: Report alert proposals in ChatDefinitionReceivedEvent.
- sdk-ui-dashboard: Key driver analysis on a Mekko chart now explains the Height measure the columns show instead of the Width measure, and compares neighbouring dates of the same measure when the chart has a Stack by attribute; key driver analysis also skips measures it is disabled on
- sdk-ui-gen-ai: Add conversation ID support and improve dashboard editing.
- sdk-backend-tiger: A failed AI conversation message request no longer throws an unhandled "Cannot close an errored readable stream" error.
- sdk-ui-dashboard: Save as new no longer fails when the copy title would exceed 255 characters; the title is shortened instead.
- sdk-ui-dashboard: Save as new is disabled only when the whole dashboard is empty, for viewers and editors alike.
- sdk-ui-dashboard: Changing filters in the alert dialog keeps the selected comparison period.

## 11.65.1

Thu, 29 Oct 2026 14:43:57 GMT

_Version update only_

## 11.65.0

Thu, 29 Oct 2026 14:21:52 GMT

### Patches

- sdk-backend-tiger: Simplify feature flag registration, support explicit local overrides, and avoid an unhandled rejection when FeatureHub requests fail.
- sdk-ui-dashboard: A newly created alert or scheduled export no longer warns that its filters changed when the dashboard has a hidden or locked date filter
- sdk-ui-metric-component: drop the monaco-languageclient dependency. Its 2.x releases import vscode-languageserver-protocol without declaring it, so a consumer with a newer protocol package hoisted failed to build (the deep imports are blocked by its exports map). The Monaco/protocol conversions the MAQL editor needs are now part of the package and use vscode-languageserver-types.
- sdk-model, sdk-backend-tiger: remove the enableShellApplication_dashboards feature flag; sdk-ui: remove useHostRoute from the dashboard URL builders; KPI Dashboards links always target the host-application route

### Updates

- sdk-pluggable-application-model, sdk-ui-pluggable-host: A pluggable application can ask the host to open the pricing dialog with the new openPricingDialogRequested event. The default host UI opens it for trial organizations only.
- sdk-model: add requiredWorkspacePermissionsInExportMode to the pluggable application manifest. sdk-ui-pluggable-host checks it in export mode in place of requiredWorkspacePermissions, so Publisher can require only VIEW for the export browser while its interactive UI keeps requiring MANAGE.
- sdk-ui-kit: UiListbox has a new `shouldSelectOnOptionClick` prop that selects an item on a click anywhere in its option.
- sdk-ui-kit: Compact UiListbox rows are 28px high. UiTextInput is 32px high including its border, shows a border on hover and a 2px outline on focus, and its icons darken on hover and focus. UiFloatingPanel has a border.
- sdk-ui-kit: UiTextInput no longer shows the browser focus ring on its inner input.
- sdk-ui-kit: UiListbox highlights rows without a transition, so the highlight no longer flickers when moving between items.
- sdk-ui-kit: UiSearchResultsAnnouncement accepts a custom `noResultsText`.
- sdk-ui-kit: UiTextInput has a new `small` size.
- sdk-ui-kit: UiListbox has a new `padding` prop; `"none"` removes the vertical padding of the list.
- sdk-ui-kit: UiListbox items accept a `lang` attribute, which is set on their option.
- sdk-ui-kit: UiListbox supports virtual focus with the new `focusedItemId` and `onFocusedItemIdChange` props.
- sdk-ui-all: Add the UiSearchableSelect component, a select with a search field in its popup.
- sdk-ui-kit: Header tests pass workspace permissions as named parameters.
- sdk-ui-all: `generateHeaderAccountMenuItems()` takes the workspace ID and feature flags in an options parameter.
- sdk-ui-kit: User menu items without a link render as buttons.
- sdk-ui-pluggable-host: Add a shared `render()` helper for tests.
- sdk-ui-all: Users can change their interface language from the user menu, also in the mobile menu, behind the new `enableUserLanguageChange` feature flag. Add `IUserSettingsService.deleteLocale()` and the `globe` icon of UiIcon.
- sdk-ui-kit: UiModalDialog is never wider than the screen, so it fits small screens too.
- sdk-ui-kit: Added support for `isPending` to `<UiButton />` component. Deprecated `isLoading` as it wasn't doing anything.
- sdk-ui-pluggable-host: Added loading, error and success states in user language change feature.
- sdk-ui-kit: Disabled showing aria landmark region in legacy toasts if there are no messages.
- sdk-ui-kit: Reverted `<UiSearchableSelect />` popup `4px` offset and `complementary-3` border per design request.
- sdk-ui-all: Fixed language dialog select not closing when clicking on the outside right side of the select. Fixed possible slight mobile overflow of language dialog select.
- sdk-model: Remove `MONGODB` and the stale `DRILL` from the `DataSourceType` union; neither is a supported data source type any more
- api-client-tiger: Remove `MONGODB` from the generated data source type enums
- sdk-code-convertors: v2 version errors show the value's type and name a missing `version`.
- sdk-code-schemas, sdk-code-convertors: v2 documents accept `WEEK` granularity and store it as `WEEK_US`.
- sdk-ui-kit: UiConfigEditor has a new internal `warnings` prop that marks values in the code with lint warnings.
- api-client-tiger, sdk-model, sdk-backend-spi, sdk-backend-tiger, sdk-pluggable-application-model, sdk-ui-gen-ai: The Publisher copilot reads and writes v2 documents behind `enablePublisherV2`.
- api-client-tiger, sdk-model, sdk-backend-spi, sdk-backend-base, sdk-backend-tiger, sdk-code-convertors, sdk-ui-gen-ai: Add the v2 Publisher service on the Document entities.
- sdk-model, sdk-ui-theme-provider, sdk-code-schemas, sdk-code-convertors: Publisher colors accept `{theme.palette.info}` and `{theme.palette.complementary.c0}`–`c9` as theme references.
- sdk-ui-pivot: Expose column text wrapping options as checked menu items and hide decorative checkmarks from screen readers.
- sdk-ui-pivot: Focus column menus when opened with assistive technology and allow Enter or Space to activate menu buttons without sorting.
- gdc-dashboards-runtime: The visualization editor stays open and preserves unsaved changes when the browser is resized across the mobile breakpoint.
- sdk-ui-all: Improve complementary-7 text contrast by updating the default color to #6A737D and aligning legacy hardcoded uses.
- sdk-ui-dashboard: Restore actionable focus and show an empty state after removing the last visible scheduled export attachment.
- sdk-ui-kit: Fix keyboard focus and active-cell announcements in virtualized async tables.
- sdk-ui-dashboard: Restore focus to the correct saved-view delete action after canceling its confirmation dialog and hide the tooltip when focus leaves.
- sdk-ui: Visualizations display a localized access error instead of the internal PROTECTED_REPORT code when execution references restricted data.
- gdc-home-ui: Fix fiscal calendar start-year and end-year naming so saved settings and previews match visualization labels.
- sdk-ui-kit: UiIcon has new columnGroup, visualizationStack and richText icons.
- sdk-ui-pluggable-application: createBackendForModule takes an onCacheReady option that receives the cache control of the created backend, so a module can reset its caches.
- sdk-maql-language-server: Add the @gooddata/sdk-maql-language-server package to the SDK; the MAQL language server was moved into the SDK from the internal GoodData libs.
- sdk-ui-metric-component: The package ships the Monaco editor worker bundled, so apps need no worker setup in Vite or webpack. The worker starts from the bundled file, or from an inline Blob when the file is not reachable from the page.
- sdk-ui-analytical-designer: Replace the typed event callbacks and eventHandlers of AnalyticalDesigner with one onEvent that gets a typed AnalyticalDesignerEvent union; the drill event carries the IDrillEvent of sdk-ui.
- Element values of numeric computed attributes are formatted with the attribute's number format. In the attribute filter, a number typed with the display separators searches by the raw value, and an item tooltip shows the raw value when the displayed one is rounded or scaled. Date values in the repeater and in geo chart tooltips and legends now display formatted, consistent with other visualizations.
- sdk-code-convertors: `empty_values` of a visualisation or metric date filter now round-trips through the date filter's `emptyValueHandling`; the legacy empty-string attribute filter is still read on insight-level date filters.
- sdk-ui-analytical-designer: the insight date filter's empty date values mode is stored as the date filter's `emptyValueHandling` (behind `enableImprovedMetricDateFilter`); the legacy empty-string attribute filter is still read.
- sdk-ui-kit: Add renderItemDetails to the internal CatalogItemPicker and make it generic over its payload types.
- sdk-backend-base: The caching backend no longer serves cached attribute elements of a label for a computed attribute sharing its id.
- sdk-ui-analytical-designer: An insight with an empty date values mode no longer opens with unsaved changes when stored in another shape than AD writes.
- sdk-embedding: Add the catalogLoaded Analytical Designer event, emitted after every successful catalog load so the host can set filters in an empty AD.
- sdk-ui-dashboard: Alerting and scheduled email management dialogs accept a dashboardUrlBuilder prop.
- sdk-ui-gen-ai, sdk-pluggable-application-model, sdk-ui-pluggable-host: The reasoning effort picked on the new-dashboard screen carries into the chat.
- sdk-ui-gen-ai: Metric and attribute options picked in the clarifying answers card are readable instead of white on white.
- sdk-ui-analytical-designer: Add the @gooddata/sdk-ui-analytical-designer package to the SDK; the Analytical Designer was moved into the SDK from the internal GoodData libs.
- sdk-ui-metric-component: Add the @gooddata/sdk-ui-metric-component package to the SDK; the metric component was moved into the SDK from the internal GoodData libs.
- sdk-ui-ext, sdk-ui-analytical-designer: Bucket title icons are now React components resolved through getBucketIcon instead of svg asset imports, so the Analytical Designer package no longer ships ESM that depends on a bundler asset loader. The bucket-title svg files were removed from sdk-ui-ext internal assets.
- sdk-ui-dashboard: The dashboard Edit button stays available in browser windows wider than 640 px instead of disappearing below 1171 px. In narrower windows, edit mode keeps the desktop layout at a minimum width of 1170 px and scrolls horizontally, so layout changes are saved as they appear. A dismissable note explains this while editing in a narrow window.
- sdk-backend-tiger: The collapsible, resizable left sidebar is on by default; `enableCollapsibleLeftSidebar` now defaults to `true` when the backend does not set it.
- sdk-ui-dashboard: In compact content density, headline widgets no longer leave empty space below their content and keep the font size they have in comfortable density.
- sdk-ui-kit: Chip labels in dialogs, such as the alert list filters, show in Safari without needing a hover.
- sdk-ui-kit: Resizable sidebars slide in 300 ms by default instead of 500 ms. sdk-ui-dashboard: The dashboard side panels and the filter bar slide in 300 ms instead of 500 ms, also when the dashboard enters or leaves edit mode. The edit-mode panel items use the same icon set. In the collapsible panel they line up with the collapse button and turn darker in the collapsed rail, and the panel title, item labels and visualization list appear while the panel expands.
- sdk-ui-dashboard: Apply default Filter View on all tabs when persistent filters across tabs is enabled, updating matching filters.
- sdk-ui-dashboard: Synchronize dashboard filter selections across tabs when persistent filters are enabled. Filter configuration changes stay on their own tab.
- api-client-tiger, sdk-backend-tiger: The workspace localization usage, its workspaces and users lists and the workspace localization statistics come from the backend localization endpoints. The defaults of a workspace are the values it gets.
- sdk-backend-spi, sdk-backend-tiger: The localization usage lists accept a name filter, which the backend applies before paging.
- sdk-ui-kit: Escape in a UiPopover closes only the popover, not a parent drawer or dialog.
- sdk-ui-ext: Report which language settings the user detail saved through `onEvent`
- sdk-ui-pluggable-host: Track the user's language settings open and save
- sdk-backend-tiger: Enable the user interface language change by default; `enableUserLanguageChange` now defaults to `true`
- sdk-ui-gen-ai: Add the `VisualizationMenu` slot to add, remove or reorder items of the visualization menu in AI Assistant messages
- sdk-ui-pluggable-host: Legacy KPI Dashboards URLs with #/p/ routes map to the hosted dashboards. Client and product/client URLs land on the bare dashboards landing. Embedded KD and AD client URLs stay in the embedding and show the not-found page. /dashboards/403.html goes to the root. sdk-ui-gen-ai: The legacy dashboard link includes the dashboard route segment.
- sdk-ui-kit, sdk-ui-filters, sdk-ui-pluggable-host: Native buttons and inputs in overlays use the page font instead of the browser default font.
- sdk-ui-dashboard: The alpha `enableInsightEditing` config option opens visualizations in the embedded Analytical Designer from the widget menu, the edit mode panel and the empty visualization list. sdk-ui-dashboard now depends on sdk-ui-analytical-designer, so every app that bundles the dashboard must meet its bundler requirements, also with the option off: define `process.env` as `{}` for the MAQL parser dependencies. The metric component ships a bundled Monaco worker, so no worker-specific webpack loader, Vite optimizeDeps plugin or `global` define is needed. See the Analytical Designer README for CSP and Trusted Types requirements. The Analytical Designer README and the dashboard-plugin-template and react-app-template show the setup.
- sdk-ui-dashboard: Explore from here passes the dashboard filters to Analytical Designer when the explored insight first renders, so a late visualization update no longer drops them.
- sdk-backend-spi: Add data source management, data source files (CSV upload, analysis and import) and data filter settings to the backend SPI. sdk-model: Add data source and CSV file types.
- sdk-ui-pluggable-application: Remove the mention of backend-specific functions from the client platform context documentation.
- sdk-backend-spi: Add reading and writing of the declarative logical data model, the workspace layout import, data source scans and logical model generation, workspace custom application settings and all workspace references. sdk-model: Add declarative logical data model, physical data model and custom application setting types.
- sdk-backend-spi: Add organization CSP directives, platform usage, user invitations, current user API tokens, workspace creation and deletion. sdk-backend-tiger: Deprecate TigerSpecificFunctions; it will be removed in the next major version.
- sdk-backend-tiger: The workspace search test loads its own module copy, so it passes in any test file order.
- sdk-ui-pluggable-host: In export mode, users without the BASE_UI_ACCESS permission keep the Dashboards and Publisher applications, so the exports they request render as they did in the standalone Dashboards application, which never checked this permission.
- sdk-ui-kit: Add opt-in highlight and strikethrough markdown to RichText.
- sdk-model: Add theme image references and image URL resolution for v2 Publisher documents.
- sdk-ui-semantic-search: Keep the search result tooltip on screen.
- sdk-ui-gen-ai: Screen readers announce each reasoning step heading once and read the assistant's answer when it completes.
- sdk-ui-gen-ai: Recent conversations rows span the full panel width on screens narrower than 640px.
- sdk-ui-gen-ai: The response feedback form closes when the chat is scrolled.
- sdk-model, sdk-backend-spi, sdk-backend-tiger: Add the `enableLocalizationValidations` feature flag; translation usage reports `variant` and `LOCALE` `missing`
- sdk-ui-ext: The user detail dialog notes whether the user's workspaces have a translation into their metadata and data language.
- sdk-ui-gen-ai: Improve error handling and graceful degradation in GenAI.
- sdk-model, sdk-backend-tiger: Add the `enableGenAiReportTakeaways` feature flag
- api-client-tiger, sdk-backend-spi, sdk-backend-tiger: Add IGenAIService.generateTakeaway (beta) for the AI takeaway endpoint
- sdk-ui-dashboard: The widget options menu no longer traps keyboard focus; Tab closes it and moves on, like other menus.
- sdk-ui-filters: In the date filter, Escape in the static and relative period forms returns to the option list instead of closing the filter.
- sdk-ui-dashboard: The recipients field in the alert and scheduled export dialogs tells screen reader users which recipients are selected and how to move between them.
- sdk-ui-ext: Keep the date icon on a conditional formatting date rule whose column was removed.
- sdk-ui-ext: The workspace permission dialog keeps Visualizations saved next to Manage all visualizations, so unchecking the latter no longer removes it.
- sdk-ui-dashboard: Pressing Space on a selected recipient in the alert and scheduled export dialogs removes it, like Enter.
- sdk-ui-pluggable-host: Cmd/Ctrl/Shift-click on a host header menu item opens it in a new tab or window instead of navigating the current tab.
- sdk-ui-kit: a header menu item keeps its focus underline only for keyboard focus, so a Cmd/Ctrl-clicked item no longer stays underlined.
- sdk-ui-kit: AppHeader help menu items pass the click event to onMenuItemClick, so Cmd/Ctrl/Shift-click on a help link keeps the browser's native new tab or window behavior.
- sdk-ui-kit: Buttons that open a menu or dialog tell screen readers whether it is open.
- sdk-ui-ext: The workspace permission dialog shows Manage all visualizations as included in Analyze where the workspace grants it with Analyze.

## 11.64.0

Thu, 22 Oct 2026 10:09:35 GMT

### Updates

- sdk-ui-kit: UiListbox has a new `shouldSelectOnOptionClick` prop that selects an item on a click anywhere in its option.
- sdk-ui-kit: Compact UiListbox rows are 28px high. UiTextInput is 32px high including its border, shows a border on hover and a 2px outline on focus, and its icons darken on hover and focus. UiFloatingPanel has a border.
- sdk-ui-kit: UiTextInput no longer shows the browser focus ring on its inner input.
- sdk-ui-kit: UiListbox highlights rows without a transition, so the highlight no longer flickers when moving between items.
- sdk-ui-kit: UiSearchResultsAnnouncement accepts a custom `noResultsText`.
- sdk-ui-kit: UiTextInput has a new `small` size.
- sdk-ui-kit: UiListbox has a new `padding` prop; `"none"` removes the vertical padding of the list.
- sdk-ui-kit: UiListbox items accept a `lang` attribute, which is set on their option.
- sdk-ui-kit: UiListbox supports virtual focus with the new `focusedItemId` and `onFocusedItemIdChange` props.
- sdk-ui-all: Add the UiSearchableSelect component, a select with a search field in its popup.
- sdk-ui-kit: Header tests pass workspace permissions as named parameters.
- sdk-ui-all: `generateHeaderAccountMenuItems()` takes the workspace ID and feature flags in an options parameter.
- sdk-ui-kit: User menu items without a link render as buttons.
- sdk-ui-pluggable-host: Add a shared `render()` helper for tests.
- sdk-ui-all: Users can change their interface language from the user menu, also in the mobile menu, behind the new `enableUserLanguageChange` feature flag. Add `IUserSettingsService.deleteLocale()` and the `globe` icon of UiIcon.
- sdk-ui-kit: UiModalDialog is never wider than the screen, so it fits small screens too.
- sdk-model: Remove `MONGODB` and the stale `DRILL` from the `DataSourceType` union; neither is a supported data source type any more
- api-client-tiger: Remove `MONGODB` from the generated data source type enums
- api-client-tiger, sdk-model, sdk-backend-spi, sdk-backend-base, sdk-backend-tiger, sdk-code-convertors, sdk-ui-gen-ai: Add the v2 Publisher service on the Document entities.
- sdk-ui: Visualizations display a localized access error instead of the internal PROTECTED_REPORT code when execution references restricted data.
- sdk-ui-kit: UiIcon has new columnGroup, visualizationStack and richText icons.
- sdk-ui-pluggable-application: createBackendForModule takes an onCacheReady option that receives the cache control of the created backend, so a module can reset its caches.
- sdk-ui-kit: Add renderItemDetails to the internal CatalogItemPicker and make it generic over its payload types.
- sdk-backend-base: The caching backend no longer serves cached attribute elements of a label for a computed attribute sharing its id.
- sdk-embedding: Add the catalogLoaded Analytical Designer event, emitted after every successful catalog load so the host can set filters in an empty AD.
- sdk-ui-dashboard: Alerting and scheduled email management dialogs accept a dashboardUrlBuilder prop.
- sdk-ui-gen-ai, sdk-pluggable-application-model, sdk-ui-pluggable-host: The reasoning effort picked on the new-dashboard screen carries into the chat.
- sdk-backend-tiger: The collapsible, resizable left sidebar is on by default; `enableCollapsibleLeftSidebar` now defaults to `true` when the backend does not set it.
- sdk-ui-dashboard: In compact content density, headline widgets no longer leave empty space below their content and keep the font size they have in comfortable density.
- sdk-ui-kit: Chip labels in dialogs, such as the alert list filters, show in Safari without needing a hover.
- api-client-tiger, sdk-backend-tiger: The workspace localization usage, its workspaces and users lists and the workspace localization statistics come from the backend localization endpoints. The defaults of a workspace are the values it gets.
- sdk-backend-spi, sdk-backend-tiger: The localization usage lists accept a name filter, which the backend applies before paging.
- sdk-ui-kit: Escape in a UiPopover closes only the popover, not a parent drawer or dialog.
- sdk-ui-ext: Report which language settings the user detail saved through `onEvent`
- sdk-ui-kit, sdk-ui-filters, sdk-ui-pluggable-host: Native buttons and inputs in overlays use the page font instead of the browser default font.
- sdk-backend-spi: Add data source management, data source files (CSV upload, analysis and import) and data filter settings to the backend SPI. sdk-model: Add data source and CSV file types.
- sdk-ui-pluggable-application: Remove the mention of backend-specific functions from the client platform context documentation.
- sdk-backend-spi: Add reading and writing of the declarative logical data model, the workspace layout import, data source scans and logical model generation, workspace custom application settings and all workspace references. sdk-model: Add declarative logical data model, physical data model and custom application setting types.
- sdk-backend-spi: Add organization CSP directives, platform usage, user invitations, current user API tokens, workspace creation and deletion. sdk-backend-tiger: Deprecate TigerSpecificFunctions; it will be removed in the next major version.
- sdk-backend-tiger: The workspace search test loads its own module copy, so it passes in any test file order.
- sdk-ui-pluggable-host: In export mode, users without the BASE_UI_ACCESS permission keep the Dashboards and Publisher applications, so the exports they request render as they did in the standalone Dashboards application, which never checked this permission.
- sdk-ui-kit: Add opt-in highlight and strikethrough markdown to RichText.
- sdk-model: Add theme image references and image URL resolution for v2 Publisher documents.
- sdk-ui-ext: The user detail dialog notes whether the user's workspaces have a translation into their metadata and data language.
- sdk-model, sdk-backend-tiger: Add the `enableGenAiReportTakeaways` feature flag
- sdk-ui-ext: Keep the date icon on a conditional formatting date rule whose column was removed.
- sdk-ui-ext: The workspace permission dialog shows Manage all visualizations as included in Analyze where the workspace grants it with Analyze.

## 11.63.0

Mon, 19 Oct 2026 10:58:30 GMT

### Updates

- sdk-code-schemas, sdk-code-convertors: Add the v2 Publisher as-code schemas and converters
- sdk-model, sdk-backend-tiger: `AgentCustomSkill` accepts `document_builder`.
- sdk-model, sdk-code-schemas: Hold the v2 Publisher validator to the backend rules
- sdk-backend-tiger: add internal dateAttributeIdToSdkGranularity, which resolves the granularity of a date attribute or label from its identifier.
- sdk-ui-ext: InsightView no longer overrides the columnSizing config (such as growToFit: false) of a table rendered by the new pivot table.
- sdk-ui-kit: A clicked async table row becomes the active row, so keyboard navigation and returning focus continue from it.
- sdk-ui-kit: The sort icon of a right-aligned async table column no longer shifts its header label on hover.
- sdk-backend-spi: Localization usage workspace rows carry the parent and origin workspace names.
- api-client-tiger, sdk-backend-tiger: The organization localization usage and its workspaces list come from the backend localization endpoints.
- api-client-tiger, sdk-backend-tiger: The languages with translations in the organization come from the backend localization statistics endpoint. api-client-tiger drops the types of the removed AI agent workflow endpoints.
- api-client-tiger, sdk-backend-tiger: The people behind the organization localization usage come from the backend localization endpoint.
- sdk-ui-pluggable-host: The platform context provider test no longer depends on the order the test files run in.
- sdk-backend-spi: Localization services report the workspaces and people that miss a translation or do not use an available one, and the usage lists can filter by it.
- sdk-backend-tiger: Workspace search quotes the search text in its filter, so a name with an apostrophe or a quote no longer breaks the query.
- sdk-ui-gen-ai: Clicking the Search field in the context chip dialog no longer moves focus to the prompt.
- sdk-backend-spi, sdk-backend-tiger: Read and change the interface, metadata and data language a user set for themselves. sdk-ui-ext: The user detail dialog shows and edits these languages when localization is enabled.
- sdk-ui-gen-ai: Handle visualization errors with enhanced error UI and messaging.
- sdk-ui-dashboard: Visualizations can be deleted from the edit mode visualization list behind the enableDashboardVisualizationDelete setting.

## 11.62.0

Wed, 14 Oct 2026 06:23:37 GMT

### Minor changes

- sdk-ui-charts: Add public `config.tooltip.zIndex` to set the z-index of chart tooltips. Charts inside a GoodData.UI overlay now place tooltips above that overlay automatically, and dashboard tooltips stay above the sticky filter bar. The `.highcharts-tooltip-container` z-index CSS rules were removed; if you relied on them, set `config.tooltip.zIndex` instead. stylelint-config: Disallow z-index on `.highcharts-tooltip-container` rules.

### Patches

- sdk-ui-dashboard: Unapplied filters hint no longer overlaps and blocks dashboard content

### Updates

- sdk-backend-tiger, sdk-code-convertors: AI Assistant charts title their metrics from the metric references the chat sends, instead of from the metric ids.
- sdk-ui-gen-ai: Bar charts in the AI Assistant show both view-by attributes, and bar and column charts ignore sorts on items they leave out.
- sdk-ui-dashboard: Group the alert and schedule dialog's addable parameters into a "From dashboard" section and tag groups
- sdk-model, sdk-backend-tiger: Add `enableTrinoDataSource` feature flag
- sdk-model: Remove `enableMongoDbDataSource` setting
- sdk-ui-ext: InsightView passes afterRender on to the visualization it renders.
- sdk-backend-tiger: remove enableGenAiDashboardSummarySkill feature flag
- sdk-ui-filters: The year range picker shows one grid of 15 years with ‹ / › arrows that page by 15 years, and opens on the page of the field being edited. The day, week, month and quarter pickers show the same grid when switched to years.
- sdk-ui-filters: The period range picker no longer reports the end period as being before the start period when both name the same month, quarter or year.
- sdk-ui-all: Added support for line shape configuration for line, area and combo charts.
- sdk-ui-kit: Fixed neighboring button to the right overlaps pressed button's right border (`<UiButtonSegmentedControl />`).
- sdk-ui-kit: Fixed lighter hover background being applied on pressed icon button.
- sdk-ui-ext: Fixed vertical misalignment of "Data Points" configuration control.
- sdk-ui-ext: Brought `.gd-canvas-section` checkbox configuration control spacing more in line with Figma.
- sdk-model: Add the v2 Publisher document model, id factories and validators
- sdk-model: Add the v2 Publisher page model types
- sdk-ui-kit: The pdf icon no longer forces its color and can be recolored.
- sdk-ui-all: Renamed reports to publisher, report to document and slide to page.
- sdk-model, sdk-backend-tiger: Add the `enablePublisherV2` feature flag
- sdk-ui-kit: Add UiToolbarInput and UiToolbarPagination, give UiToolbarStepper a bordered value field and drop its pagination variant, and split the toolbar radius into --gd-toolbar-borderRadius (container, 4px, themable via the new toolbar.borderRadius theme property) and --gd-toolbar-control-borderRadius (controls, 2px)
- sdk-model, sdk-backend-tiger, sdk-ui-filters, sdk-ui-dashboard: Keep the granularity of a static date filter in alerts, scheduled exports and drills. `IAbsoluteDateFilter` gets an optional `granularity`, which `newAbsoluteDateFilter` takes in a new options form and the Tiger backend sends as whole months, quarters or years when the range covers whole periods, and as its days otherwise. A week still goes as its days.
- sdk-ui-filters: The Week tab of the static period picker lists weeks grouped by month, and the filter button names a weekly range by its days. `getDateFilterRepresentation` and `getDateFilterTitleUsingTranslator` no longer take a week start.
- sdk-ui-filters: Tab and Shift+Tab keep moving through the static period picker after its calendar has been opened and closed.
- api-client-tiger: Regenerated the client: new Flow API in afm-rest-api, report draft parts and visualization placement in the gen-ai API, and two new organization setting types.
- api-client-tiger: Removed the auth-json-api module from client generation; its endpoints live in metadata-json-api. `ActionsApiProcessInvitationRequest` and `Invitation` now come from metadata-json-api and `ActionsApi_ProcessInvitation` is exported from `endpoints/actions`. Removed `tigerAuthActionsClientFactory`, `AuthActionsApiInterface`, `ITigerClient.authActions`, the `endpoints/authActions` entry point and the unprefixed `Configuration`/`ConfigurationParameters` exports (use the module-prefixed ones, e.g. `MetadataConfiguration`).
- api-client-tiger: Added `emptyValueHandling` to the stored relative and absolute date filter types.
- sdk-ui-dashboard: Date filter bound to a date dimension offers only the granularities the dimension exposes
- sdk-ui-filters: Fiscal month date filter labels always say "period"; the fiscal month strings are removed.
- Keep date filter dropdowns attached to their buttons when the filter dialog scrolls, and close them once their button is scrolled out of view
- sdk-backend-tiger, sdk-ui-dashboard: A dashboard filter is now restricted also when its parent filter is restricted, or when a "Filter values by" item (a metric, a fact or a "Count of" attribute) is one the user cannot access. It is hidden, counted among the restricted filters and applied nowhere: not in widgets, exports, automations, key driver analysis, drills to dashboards or custom URL drills. Before, the filter stayed applied and only lost the restricted parent or limit.
- sdk-backend-spi, sdk-backend-tiger, sdk-ui-dashboard: A dashboard metric value filter computed for an attribute or label the user cannot access ("For attribute") is now shown as a restricted filter and left out of the widgets' computations instead of making them fail. Save as new is no longer offered when the copy would keep such a filter. SupportedDashboardReferenceTypes gains attribute.
- sdk-ui-ext: Copying an object's access onto another also revokes workspace access the source does not have.
- sdk-model, sdk-backend-tiger: Settings expose who can view a newly created metric or visualization (defaultMetricVisibility, defaultVisualizationVisibility).
- sdk-ui-dashboard: Edit mode starts from the dashboard's saved filters instead of the user's default filter view, so Save stays disabled until something changes and the view's filters are no longer saved into the dashboard.
- sdk-ui-kit: The resizable sidebar state can cap its width against the width its container actually has, not only the window.
- sdk-ui-dashboard: Synchronize applied dashboard filters and parameters across tabs when persistent filters are enabled. Dashboards saved without this setting keep each tab independent until the setting is turned on. Reset restores each tab to its own saved filter values.
- sdk-ui-charts: Charts render faster when they have many data labels. Chart text no longer causes a style recalculation for each label, and line charts with 'auto' data labels do not create the labels that Highcharts would hide as overlapping. The visible labels do not change.
- sdk-ui-pluggable-host: window.customWorkspaceSettings, set by e2e tests, wins over the workspace settings of the host backend, so the host UI and ctx.settings see the same values as the pluggable applications.
- sdk-ui-geo: Fix geo charts that showed only a grey map in Angular CLI, esbuild and other builds that do not emit `new URL(..., import.meta.url)` assets. The MapLibre worker now starts from an inline Blob when the bundled worker file is not reachable.
- sdk-ui-kit: `UiResizableSidebarNavigation` items accept a custom icon node
- sdk-ui-kit: Add `UiResizableSidebarNavigation`, a sidebar item list with expandable groups of sub-pages
- sdk-model, sdk-backend-tiger: Add the `enableLocalizationOverview` feature flag
- sdk-backend-spi, sdk-backend-base, sdk-backend-tiger: Add the organization and workspace localization services (language usage and translation statistics) with a fixture implementation in tiger; sdk-model, sdk-backend-tiger: Map the `DATA_LOCALE` setting to `dataLocale`; sdk-ui-kit: Add `headerTooltip` to `UiAsyncTable` columns
- sdk-ui-pluggable-host: Keep the loader while redirecting to login instead of flashing a "Failed to load" error, and center host error screens.
- sdk-ui-kit: Fix spacing and alignment of icons in the header help menu.
- sdk-backend-spi: `IBackendCapabilities.supportsCsvUploader` is deprecated. No backend supports the CSV uploader, and nothing reads the capability.
- sdk-ui-kit: UiResizableSidebarNavigation lists the sub-pages of a group in a flyover in rail mode, shows hover and selected indicators, and replaces the item `badge` with `actionRequired`, drawn in the primary color.
- sdk-ui-gen-ai: Hide the AI Assistant context picker when AI context setup is disabled.
- sdk-ui-gen-ai: Name the AI Assistant context toggle button for screen readers.
- sdk-ui-dashboard: Return keyboard focus to the KDA attributes button after applying the selection.
- sdk-backend-tiger: Fix geo pushpin charts not rendering in the AI assistant chat.
- Announce dashboard navigation in the AI assistant context as one switch instead of an empty context
- sdk-ui-kit: Keep keyboard focus in charts tabbed into inside dialogs.
- sdk-backend-spi, sdk-backend-tiger: Add `getMetadataLocale` and `getDataLocale` to the organization settings service to read the locales set on the organization without resolving defaults
- sdk-ui-gen-ai: Repair filters and datasets loading in ai mode.
- sdk-code-convertors: A date filter stored without granularity is written as code as a filter by day instead of failing the conversion.
- sdk-ui-ext: The workspace permission dialog no longer keeps permissions hidden by a feature flag when the access level changes.

## 11.61.0

Thu, 08 Oct 2026 06:26:11 GMT

### Updates

- sdk-ui-catalog: Count only direct references in the parameter delete dialog
- sdk-ui-catalog: Block deleting a referenced parameter
- sdk-ui-catalog: Link objects that use a deleted object in the delete dialog
- sdk-ui-kit, sdk-ui-filters: Fix `UiControlButton` chip height in quirks-mode host pages
- sdk-ui-catalog: Enable Lineage tab for parameters and open it upstream
- sdk-ui-kit: Color the default syntax highlighting of SyntaxHighlightingInput with theme palette variables, so tokens stay legible on a dark theme.
- sdk-model: add attributeFilterConfigs to report content, so a report attribute filter keeps the label it is displayed by
- sdk-code-convertors: Ensured proper type inference of `loadConfig()` parameters.
- sdk-ui-charts: Consolidated the typing & structure of all highcharts configurator functions.
- sdk-model: AI chatbot now supports the current report in context.
- sdk-ui-all: AI assistant can create and edit reports; drafts open and refine in the report editor.
- sdk-ui-kit: Input prefix and suffix text uses complementary-6 instead of the disabled grey in the default theme
- sdk-ui-filters: Add an internal list of weeks grouped by month, with a two-click range selection and a field that jumps to a typed date, for the Week tab of the static period picker. Nothing renders it yet.
- stylelint-config: disable at-rule-prelude-no-invalid; the updated css-syntax-patches-for-csstree data made it reject every SCSS @mixin and @function prelude.
- sdk-ui-kit: Exposed the internal floating-anchor helpers (`useRegisterFloatingAnchor`, `isClickInsideOwnSubtree`) so popups portalled outside an overlay can register with its outside-click detection.
- sdk-backend-tiger: Automations whose dashboard the current user may not read list it in automation.unavailable, so the automations list locks them.
- sdk-ui-kit: UiAsyncTable shows a lock icon before the text of locked items instead of dimming it, and rows can show a tooltip.
- sdk-ui-ext: A locked automation shows a lock icon before its name instead of a dimmed name, and a tooltip on its row explains the missing access.
- sdk-ui-gen-ai: The AI Assistant no longer sends a failing request (404) and logs a console error for every unsaved chart when it checks whether the chart is saved.
- sdk-ui-kit: label access is no longer offered when the primary label is the only one.
- sdk-ui-kit: UiRadioRow aligns the radio with the option title instead of the title and description together, as the design has it.
- sdk-ui-dashboard: "Save as new" is hidden while the dashboard references objects the user may not read that the copy would carry.
- sdk-ui-dashboard: slides export no longer times out on a widget whose visualization was deleted.
- sdk-ui-dashboard: Editing a schedule on a dashboard with tabs no longer asks to apply current filters because of a hidden filter, so the restricted filter entry stays. IAutomationFiltersTab gains allFilters.
- sdk-ui-kit: UiFocusTrap no longer takes over Tab pressed in a modal dialog opened from the trapped content.
- sdk-ui-dashboard: a widget's Interactions open when its drill to URL uses a hyperlink label the user may not read, and show that drill as restricted.
- sdk-ui-dashboard: widget "Filter by" configuration leaves out the dashboard filters the user may not read.
- sdk-backend-tiger, sdk-ui-dashboard: A dashboard filter on a metric the user cannot access is now shown as a restricted filter instead of a missing metric, and an attribute filter whose values are limited by a restricted metric or fact loads its values without that limit instead of failing. Save as new is no longer offered when the copy would keep such a metric or fact, which the backend refuses.
- sdk-ui-dashboard: Show a filter on a computed attribute the user may not read as restricted instead of dropping it.
- sdk-ui-dashboard: Changing the filter context selection, e.g. Reset, keeps the stored selection of restricted attribute filters instead of failing on their label.
- sdk-ui-dashboard: A visualization whose data the user may not read shows the restricted placeholder instead of the generic error. sdk-backend-tiger: such executions fail with ProtectedDataError.
- sdk-ui-dashboard: Hide the title and widget menu of a widget whose data the user may not read, as for a widget whose visualization they may not read.
- sdk-ui-dashboard: "Save as new" is also hidden while a widget ignores a filter on a metric the user may not read.
- sdk-ui-dashboard: A widget schedule whose filters are all at their defaults stores an empty filter list, so its exports no longer fall back to the dashboard's stored filters.
- sdk-embedding: add getSidebarState and setSidebarState commands and the sidebarStateChanged event to the embedded dashboards API
- plugin-toolkit: `dashboard-plugin init` no longer installs with `--legacy-peer-deps`, so `npm start` works in a new plugin project. The project lints with oxlint only, and a TypeScript project uses TypeScript 6 for the lint tools.
- sdk-backend-spi, sdk-backend-tiger: Add setTheme, deleteTheme, setColorPalette and deleteColorPalette to IUserSettingsService so the current user can pick their own theme and color palette.
- sdk-ui-gen-ai: AI assistant links to a report open it in the Publisher application at the /publisher route. sdk-ui-pluggable-host: mapLegacyUrlToHost rewrites the former /workspace/<id>/reports route to /workspace/<id>/publisher.
- sdk-ui-kit: SyntaxHighlightingInput is style-neutral; DefaultSyntaxHighlightingInput keeps the standard input look.
- sdk-backend-spi: Add IWorkspaceMeasuresService.checkEntityOverrides (alpha), implemented in sdk-backend-tiger, to check which measure identifiers are already used in the workspace hierarchy. TigerSpecificFunctions.checkEntityOverrides is deprecated. IDatasetsQueryFilterOptions.dataSetType (beta) also accepts "AUXILIARY".
- sdk-ui-all: Add IGenAIService.summarizeVisualizations (beta) to summarize visualizations outside a dashboard, and a built-in report page layout with an AI takeaway.
- sdk-ui-all: Add report-level instructions for AI takeaways to the report content model and to reports as code.
- sdk-ui-gen-ai: The reasoning effort label in the AI Assistant agent dropdown sits 10px.
- sdk-ui-dashboard: Fix delete drop zone in collapsed sidebar
- sdk-ui-kit: UiListbox supportedViews prop lets consumers opt out of the full-width mobile layout
- sdk-ui-gen-ai: Show the repeater row attribute as a column and fix the repeater table view.
- sdk-ui-ext, sdk-ui-charts: Allow line style and width to be set per segment on line charts with Segment by and on area charts with Stack by; the empty value segment offers color only.
- sdk-ui-charts: Hide the connector line of a pie or donut data label when the label is auto-hidden for lack of space.
- sdk-ui-ext: Fix line style and width having no effect on area and combo charts; in combo charts, offer them only for line and area series and never apply them to column series.
- sdk-ui-ext: Include the insight's line style and width (lineStyleMapping) in the programmatic React embedding code.
- sdk-ui-kit, sdk-ui-ext: Add line style and line weight icons to UiIcon and use them in the line style control; the line style button shows a fixed style glyph, and the Dashed and Dotted options show two dashes and four dots.
- sdk-ui-dashboard: Show chart tooltips above the drill dialog; the tooltip z-index override now applies only while a drill dialog is open and no longer depends on stylesheet load order.
- sdk-ui-gen-ai: The AI Assistant refactor data loading logic.
- sdk-ui-dashboard: Add support for modifying dashboard definitions in-place.
- sdk-ui-gen-ai: Remove old feature flags related to agent switching.
- sdk-ui-gen-ai: Enhance visualization handling and dashboard conversion logic.
- sdk-ui-gen-ai: a live report answer is raised as a definition-received event, and its card reads as applied while the report editor shows it.
- sdk-ui-ext: The share dialog no longer offers access levels above your own when your access comes from a group.
- sdk-model: Add the MANAGE_VISUALIZATIONS workspace permission and the canManageVisualizations workspace permission flag.
- sdk-ui-ext: Add the Manage all visualizations workspace permission to user management dialogs when visualization permissions are enabled.
- sdk-ui-ext: The visualization share dialog explains access from the Manage all visualizations workspace permission and keeps that user's own row at Can edit & share.
- sdk-ui-ext: Additional workspace permissions keep their checked state when the access level changes in the workspace permission dialog.
- sdk-ui-kit: Fix icon buttons losing their accessible name when they also set other ARIA attributes.

## 11.60.0

Thu, 01 Oct 2026 06:36:59 GMT

### Patches

- sdk-model, sdk-backend-tiger: remove the enableShellApplication_analyticalDesigner feature flag; Analytical Designer links always target the host-application route

### Updates

- sdk-ui-filters: Static period filter's date format hint and error messages now show a user-facing format spelling (e.g. "M/YYYY") instead of raw date-fns tokens, and the Week worked example now matches what the field actually parses.
- sdk-ui-filters: Show start and end labels above the period range picker fields, name the fields the same way in their empty and invalid errors, and show one error for a range that ends before it starts.
- sdk-ui-gen-ai: For error state visualisation that is saved, allow open it in edit.
- sdk-ui-gen-ai: Support null values in dashboardSelector to clear previously set ambient context.
- sdk-ui-filters: Show a "Type or select" placeholder in empty period range picker fields.
- sdk-ui-catalog: computed attribute creation is gated on the new canCreateComputedAttribute workspace permission.
- sdk-ui-ext: user management dialog can grant the computed attribute workspace permission; new AssignedWorkspacePermissionValue.CREATE_COMPUTED_ATTRIBUTE.
- Add enableImprovedMetricDateFilter feature flag
- sdk-code-convertors: Keep All time date filters bound to a data set when converting dashboards to YAML.
- sdk-ui-dashboard: Stop counting hidden restricted attribute and measure value filters in the automation restricted filter entry, and hide hidden measure value filters from the automation filter bar.
- sdk-ui-kit: UiAsyncTable columns can show an item's text as locked.
- sdk-ui-ext: A locked automation shows its name dimmed in the automations list.
- sdk-backend-tiger: Automations are also locked when they use restricted metrics, attributes, labels, facts or computed attributes.
- sdk-ui-kit: UiAsyncTable rows can opt out of item click.
- sdk-ui-ext: Automations that use objects the current user cannot access are locked in the automations list and cannot be edited.
- sdk-ui-dashboard: the attribute filter configuration opens on a dashboard with filters the user cannot read.
- sdk-ui-dashboard: a drill down through an attribute hierarchy the user cannot read shows a disabled Restricted entry instead of disappearing.
- sdk-ui-dashboard: Let dashboard exports finish on restricted placeholders.
- sdk-ui-kit: add UiResizableSidebar, a shared drag-to-resize and collapsible side panel with a full-height handle bar, a boolean rail or fully hidden collapsed mode, an edge trigger that expands a hidden sidebar and focus hand-off between collapse toggles
- sdk-ui-dashboard: the edit-mode sidebar is built on UiResizableSidebar; it keeps its icon rail, the collapse toggle moved in front of the panel headline and stays in place in the rail, the resize handle is a full-height bar, and collapse is also enabled by the new enableCollapsibleLeftSidebar setting
- sdk-embedding: Deprecate clientId and productId in IAdOpenInsightCommandBody. Analytical Designer ignores them; use projectId.
- sdk-ui-pluggable-host: mapLegacyUrlToHost maps the AD client, AI builder and access-denied legacy URLs to host URLs.
- sdk-ui-pivot: Fix pivot table columns not filling the available width when the table's container becomes visible after being mounted at zero width (e.g. an inactive Visualization Switcher tab), and hide the table while columns are re-sized on such a re-show instead of briefly showing unsized columns. A pivot table mounted in a zero-width container now calls afterRender once its container gets a width, not while it is still hidden.
- gdc-analytical-designer: Share a visualization from its header.

## 11.59.0

Fri, 25 Sep 2026 12:40:14 GMT

### Patches

- app-toolkit: scaffold applications with Vite instead of webpack.

### Updates

- sdk-code-convertors: Leave the measure dimension empty in buildAfmExecution when the query has no metrics, so attribute-only queries no longer fail in afm-exec-api with "Result specification refers to measure group, but execution part contains no measures".
- sdk-ui-gen-ai: Load state management for agents and catalog items.
- sdk-pluggable-application-model: Publish the workspace-scoped applications available to the user in the platform context, so a pluggable application can build its own application menu.
- sdk-ui-gen-ai: Add `pageSize` support to workspace catalog.
- sdk-backend-spi, sdk-backend-tiger: Add `getAvailableThemes` and `getAvailableColorPalettes` to the workspace styling service; they list the workspace-level themes and color palettes a workspace can use, its own and those inherited from parent workspaces. sdk-ui-kit: Styling picker items that share an identifier but differ in type no longer collide
- sdk-ui-dashboard: key driver analysis leaves out filters the user cannot read and shows how many it left out.
- sdk-ui-geo: pin maplibre-gl to 6.10.0 so that the map worker matches the main-thread maplibre-gl version.
- sdk-backend-tiger: `getReports` and `getReportTemplates` return the most recently changed objects first.
- sdk-ui-gen-ai: Show a MAQL definition in the chat as the full MAQL query instead of a row of metric chips.
- sdk-ui-dashboard: Name every icon in the collapsed edit-mode left panel with a hover tooltip.
- gdc-analytical-designer: The multi-dashboard save dialog offers a copy only to users who may create visualizations.

## 11.58.0

Thu, 24 Sep 2026 05:43:46 GMT

### Minor changes

- sdk-ui-filters: Align the absolute date filter with the design spec — calendar icon inside each period picker field, manual-entry formats w/Y, M/yyyy and QQQ/yyyy, a day-level preview of the picked period, and week-granularity filter button labels like 'Week 15/2026 – Week 17/2026'

### Patches

- The deprecated, never-populated data props were removed from the automation dialog props types (alertToEdit, widget, insight, notificationChannels, isLoading and the management/scheduled-email equivalents); read the data from the dialog contexts instead.
- sdk-ui-dashboard: Alerting and scheduled email dialogs render attribute filters through the dashboard's attribute filter component set, so a customized attribute filter component applies there too

### Updates

- sdk-ui-dashboard: Add `DashboardParametersChanged` event; route parameter writes through `changeParameterValues`
- sdk-ui-dashboard: Root parameter dependencies at insights. Rename `catalog.measureParameters` to `catalog.insightParameters` and `selectCatalogMeasureParameters` to `selectCatalogInsightParameters`; add `mergeCatalogInsightParameters`
- sdk-ui-kit: Add `parameterDisplayValues` to `RichText`, resolving `{parameter/<id>}` in text
- sdk-ui-dashboard: Resolve `{parameter/<id>}` in rich text and descriptions; execute text references with the dashboard's parameter values; consolidate insight and filter dependency state, types, selectors, and catalog actions into the shared `parameterDependencies` API
- sdk-ui-dashboard: Use the dashboard separators in the widget description popup
- sdk-ui-gen-ai: Remove old chatbot from code at all.
- sdk-ui-gen-ai: Enhance widget filter handling across dashboard tabs.
- sdk-ui-gen-ai: Add customizable visualization content slot in GenAI assistant.
- sdk-ui-dashboard: disable restricted drill targets and persist typed custom URL dependencies when saving dashboards
- Tiger result converter reads the computedAttribute type from AFM attribute header identifiers instead of deriving it from the execution definition.
- Move the time zone docs link to the Default item tooltip; listbox and TimezoneSelect items accept tooltipContent
- Drillable items post message accepts a typed identifier reference, so a computed attribute can be told from a label of the same identifier
- sdk-ui-dashboard: attribute filter commands reject references to computed attributes when computed attributes are not enabled in the workspace
- Aggregate a computed attribute rich text reference exactly like a label
- Keep a label and a computed attribute sharing an identifier apart in custom tooltips
- sdk-ui-dashboard: Re-execute widgets when a parameter used by a dashboard filter changes; add `catalog.filterParameters` and its selectors
- sdk-ui-catalog: Enter inside the parameter and computed attribute YAML editor inserts a line break instead of saving the dialog
- sdk-ui-dashboard: Keep the filters a user may not read in an existing automation they save, and report them in the automation filter bar as one removable entry that is never named. A new automation never stores such a filter.
- sdk-ui-dashboard: Rename selectDashboardFiltersWithoutCrossFiltering to selectExecutableDashboardFiltersWithoutCrossFiltering, so its name says that the filters the user may not read are left out.
- sdk-ui-kit: Render a locked UiChip that is also deletable as one chip, instead of rounding the label into its own pill next to the delete button.
- sdk-ui-all: A text that references an object the reader cannot access now gives the reason on its marker, and an editor can replace every such reference in that text with a placeholder after confirming it; a rich text widget holding one cannot be resized and offers removal alone.
- sdk-ui-kit: CSV delimiter picker exposes the selected delimiter as a checked menu radio item with a button trigger, gates aria-controls on the open state, uses the design-system label style, and export dialogs explain a disabled submit button ; sdk-ui-dashboard: attachment settings popups no longer gain extra spacing above the footer divider
- Remove feature flag `enableNullableJoins`.
- Deprecate enableAmplitudeTracker and stop resolving it; the Amplitude integration was removed
- sdk-ui-geo: prepare geo charts for the authenticated location API
- sdk-ui-geo: upgrade maplibre-gl to 6.x (GHSA-jrc7-96c5-q579). Geo charts now need WebGL2. The MapLibre worker ships as a separate file, with other minor adjustments.
- maplibre-gl 6 makes webpack warn "Critical dependency: the request of a dependency is an expression". Add the `maplibre-gl.mjs` parser rule to your webpack config, see the webpack rules in react-app-template.
- Gate the insight picker's semantic search on enableCatalogSmartSearchResults and head its suggestions with a group label
- sdk-ui-kit: Dropdown, UiDropdown and UiPopover accept a nullable ref for initialFocus and returnFocusTo, which is what useRef produces and what the focus manager behind them already took.
- sdk-ui-pluggable-host: A workspace switch now lands on the active application's landing route in the new workspace, instead of carrying object ids of the previous workspace over.
- sdk-ui-gen-ai: Render geo pushpin and choropleth charts in the AI assistant chat.
- Assistant links to reports open the Reports app; the Reports module enables the host assistant
- sdk-ui-catalog: Load the current user's permissions on a visualization behind the enableVisualizationPermissions feature flag, so Share and Edit on its detail follow them.
- sdk-ui-catalog: Share a visualization from its catalog detail, behind the enableVisualizationPermissions feature flag.
- sdk-backend-spi: `getInsightWithCatalogItems` accepts the same options as `getInsight`, so a visualization can be read together with the user's permissions on it.
- gdc-dashboards-runtime: Open the embedded editor from a widget's Edit item for users who may edit that visualization but not create one.
- sdk-model: Add the canAnalyzeWorkspace workspace permission; Analytical Designer, the Analytics Catalog and the AI assistant gate on it instead of on canCreateVisualization.
- sdk-ui-catalog: Offer creating a visualization only to users with the `CREATE_VISUALIZATION` workspace permission.

## 11.57.0

Thu, 17 Sep 2026 06:44:22 GMT

### Minor changes

- sdk-ui-filters: Enable keyboard typing in the absolute date filter's Day/Week/Month/Quarter/Year period picker, and fix the Week field snapping to the wrong week mid-edit

### Patches

- The automation dialog customization API is promoted to @beta; the useDashboardAlerts/useDashboardScheduledEmails delete callbacks are renamed (on*ManagementDelete* -> on*Delete*) to match what they observe.
- sdk-model, sdk-backend-tiger: Add the enableEmbeddingWriteCommands feature flag that gates the write and export postMessage commands for embedded dashboards and Analytical Designer. Disabled by default.
- sdk-ui-kit: Regenerate defaultTheme.scss from its spec, restoring the :root defaults for --gd-avatar-background-color, --gd-viz-tooltip-max-height and the geo multi-layer legend variables, which were referenced without a fallback
- sdk-ui-kit: UiTooltip caps its width at 300px by default (override via the --gd-tooltip-maxWidth CSS variable, or by setting an explicit width)

### Updates

- sdk-ui-all: Update context selection logic for new conversation.
- sdk-ui-gen-ai: Refine bar chart stacking logic in conversation visualization.
- sdk-ui-gen-ai: Update layout to responsive to AD and modeler.
- sdk-ui-gen-ai: Enhance Markdown handling and improve CustomHyperlink processing.
- sdk-ui-dashboard: Support saving draft insights during dashboard save flow.
- sdk-ui-gen-ai: Introduce customizable conversation history slots in assistant.
- sdk-ui-pivot, sdk-ui-ext: Allow renaming and resetting pivot table total labels in PivotTableNext
- sdk-ui-dashboard: Add help link.
- sdk-embedding: the identifier qualifier of post message attribute filters carries an optional object type, so that a filter on a computed attribute stays distinguishable from a filter on a label
- Allow filtering computed attributes by certification in the analytics catalog
- sdk-ui-catalog, sdk-ui-ext, sdk-ui-kit: Reworked object sharing in the Analytics Catalog to follow the reviewed design — the share and add-grantee dialogs, the permission menu, and the catalog detail's type row, clickable access value and read-only definition view.
- Reference computed attributes in drill to URL placeholders
- Keep arrow keys inside a rich text editor instead of navigating the surrounding menu
- sdk-ui-catalog: Hide the Share button and access row when the permissions endpoint denies the caller with 403, not only 404.
- Support {computed_attribute/id} references in rich text and custom tooltips
- sdk-code-schemas: Give dashboard attribute-filter `state` and plugin `parameters` real types, and fix the multiselect discriminator that had been inverted since the schema was introduced.
- sdk-backend-tiger: Copilot adding a chart to an open dashboard now renders the patched draft as a single card, and follow-up proposals in the same conversation keep working after a reload.
- sdk-ui-ext: Add the useCopyObjectPermissions hook, which reproduces one object's own access on another.
- sdk-ui-dashboard: Restyle the restricted filters placeholder as a filter bar entry - a lock icon and the count of restricted filters - instead of a warning chip. The tooltip now also tells the viewer to contact their administrator for access.
- sdk-ui-all: A rich text widget now shows a restricted marker in place of a value the user has no access to, and keeps showing the values it can resolve.
- sdk-ui-all: A restricted entry of a visualization switcher is now labelled as restricted while editing, offers removal alone, and neither it nor the row it sits in can be resized.
- sdk-ui-all: A restricted reference is now marked wherever a dashboard renders text with references — section and widget descriptions too, not only a rich text widget.
- sdk-ui-all: Anyone who can edit a dashboard can now remove a restricted visualization widget from it, which until now had no menu at all; neither the menu nor the delete confirmation names such a widget.
- sdk-ui-dashboard: Fix the alert dialog's "For" dropdown when the insight uses two display forms of one attribute: no duplicated item, and each display form offers and marks selected its own values
- sdk-ui, sdk-ui-dashboard: A dashboard blocked by an expired contract now shows the correct lock message and icon.
- sdk-ui-kit: Menu z-index is supplied by the active OverlayController
- sdk-ui:Convert aborted executions to CANCELLED instead of UNKNOWN_ERROR; sdk-backend-tiger no longer logs request cancellations as backend errors.
- sdk-ui-pluggable-host:Add HostErrorBoundary so an uncaught error renders an error screen instead of unmounting the whole host page.
- sdk-ui-pluggable-host:Keep the mounted app rendered while the same workspace's platform context refreshes instead of swapping it for a loader.
- sdk-ui-kit: UiToolbarStepper reports the typed text live (onDraftChange), can mark it invalid (isInvalid) and shows a placeholder while empty
- sdk-ui-kit: Add the UiToolbar component family (UiToolbar, UiToolbarButton, UiToolbarIconButton, UiToolbarIconSelect, UiToolbarSelect, UiToolbarStepper, UiToolbarSegmentedControl, UiToolbarMoreButton, UiToolbarDivider, UiToolbarColorSwatch)
- sdk-ui-ext: Fix the insight picker showing "No visualizations" after the first scroll for a user who authored none of them. The paged list widened only its first query past the author filter, so the next page came back empty and replaced the total count of the widened list. The picker now drops the author filter itself, which every page is fetched from.
- sdk-ui-pluggable-host: Add the product-wide contextual links to the default help menu, so an application that pushes no help items of its own gets them.
- sdk-ui-kit: UiModalDialog no longer closes on a backdrop press unless closeOnOutsideClick is set.
- sdk-ui-pluggable-host: Stop the stale-chunk recovery reload from discarding unsaved work after a redeploy. The reload is raised synchronously from the preload-error event, so a page holding unsaved changes still gets its `beforeunload` say, and repeated attempts are coalesced so a burst of missing chunks asks once rather than once per chunk.
- sdk-ui-ext: Fix the insight picker search finding only the visualizations already paged into the list, so what a search returned depended on how far the user had scrolled. The typed query now goes to the backend as a case-insensitive title filter, every page of matches is fetched, and an empty result says "No visualizations found" instead of "No visualizations".
- sdk-model, sdk-backend-spi/base/tiger/mockingbird: removed the @alpha reports brand kit (IReportsBrandKit, sanitizeReportsBrandKit, ISettings.reportsBrandKit, getBrandKit/setBrandKit/deleteBrandKit, the logoInverse report variable). Added @alpha ITheme.reports and ITheme.assets sections with ITheme.version "2"; report text slot kinds are now h1-h6 and p1-p3. sdk-ui-theme-provider emits the reports theme properties as --gd-reports-* variables (indexed color lists, cqw lengths) and skips version, assets, font files and palette references. Reports resolve {logo} and theme asset ids as image variables, and the report export DOM contract moves to version 2, whose data-export-text-kind states those levels.
- added @alpha IWorkspaceStylingService.getColorPaletteByRef, which reads one color palette by reference and reaches a palette the workspace inherits rather than owns
- sdk-model: Report text slots split into @alpha "heading" and "paragraph" slot types. The text level moves from IReportTextSlot.kind to the slot style as "type", and the theme paragraph levels are renamed to largeText, normalText and smallText.
- sdk-ui-kit: UiDropdown no longer repeats a listbox, menu, tree or grid popupRole on the floating panel around the body that already carries it
- sdk-ui-pluggable-host: The host hides its navigation, chat and brand title for an export mode named in the search string as well as in the fragment, and recognises the reports module's export_slideshow mode next to the dashboards' export.
- sdk-ui-gen-ai: Render waterfall charts in the AI assistant chat.
- sdk-ui-gen-ai: Render donut, pyramid and funnel charts in the AI assistant chat.
- sdk-ui-gen-ai: Render bubble and bullet charts in the AI assistant chat.
- sdk-ui-gen-ai: Render radar charts in the AI assistant chat.
- sdk-ui-gen-ai: Render Sankey and Dependency Wheel charts in the AI assistant chat.
- sdk-ui-gen-ai: Render treemap charts in the AI assistant chat.
- sdk-ui-gen-ai: Start a new conversation instead of resuming the last one when the AI Assistant is opened after 8 hours of inactivity.
- sdk-ui-gen-ai: Render heatmap charts in the AI assistant chat.
- sdk-ui-gen-ai: Render stacked area charts in the AI assistant chat.
- sdk-ui-gen-ai: Render combo chart in the AI assistant chat.
- sdk-ui-gen-ai: Render repeater chart in the AI assistant chat.
- sdk-ui-catalog: Attribute detail gains a Conditional Formatting row per label (behind enableSemanticConditionalFormatting).
- sdk-ui-dashboard: Preserve restricted dashboard filters for partial rendering, show them as generic chips, and exclude them from executions.
- sdk-ui-dashboard: Add the getDashboardLoadReferenceTypes helper so hosts that preload the dashboard request the reference types partial rendering needs.
- sdk-ui-dashboard: Let consumers replace the filter bar notice about filters that were not applied, via filterBar().withRestrictedPlaceholderProvider and the RestrictedFiltersPlaceholderComponentProvider prop.
- sdk-ui-dashboard: Let an editor remove the dashboard filters they are not allowed to read, through the removeRestrictedFilters command and the action the filter bar notice offers in edit mode.
- api-client-tiger: Per-type Attribute, Label and Fact permission schemas replace the LdmObjectPermissions types.
- sdk-ui-ext: Add the CREATE_VISUALIZATION granular workspace permission to user management dialogs, gated by the enableCreateVisualizationWorkspacePermission feature flag.
- sdk-backend-tiger: Support reading and managing object-level permissions of visualizations.

## 11.56.0

Thu, 10 Sep 2026 06:58:30 GMT

### Minor changes

- sdk-backend-spi: Add computedAttributes to IComputedAttributeReferencing, reporting other computed attributes that reference a computed attribute in their MAQL
- sdk-backend-base: search small attribute element lists locally instead of asking the backend.

### Patches

- sdk-backend-tiger: Include other computed attributes referencing a computed attribute in getComputedAttributeReferencingObjects
- sdk-ui-catalog: Warn about referencing computed attributes, not just insights/metrics/dashboards, before deleting a computed attribute
- sdk-ui-catalog: Enable the Lineage tab for computed attributes in the Analytics Catalog, and stop collapsing computed-attribute nodes out of other objects' lineage graphs
- sdk-ui-filters: Add isAbsoluteDateFilterGranularityEnabled prop to DateFilter for granularity switching (with localized quarter labels) in the static period form; corrects stale/unavailable granularities
- sdk-ui-gen-ai: Add `displayMode` for GenAI components.
- sdk-code-schemas, sdk-code-convertors: Numeric parameters can be written as code (type NUMBER with defaultValue and min/max constraints); clone and deploy carry them like textual ones
- sdk-code-schemas, sdk-code-convertors: A computed attribute written as code can be referenced as computed_attribute/{id} from visualization fields, attribute, text and ranking filters, metric value filter dimensionality, dashboard filters and drills to URL
- sdk-code-schemas: Computed attribute locale is validated against the shared BCP 47 pattern instead of accepting any string
- sdk-ui-catalog: The computed attribute YAML editor accepts, shows and saves format, metric_type, data_type, value_type, is_nullable, null_value_join_replacement and show_in_ai_results, validates locale as BCP 47, names the offending field for enum and locale errors, and keeps the value type when duplicating
- sdk-model, sdk-backend-tiger: Computed attribute carries valueType; the fabricated display form derives its displayFormType from it, so hyperlink and image computed attributes render like labels of that type
- sdk-code-schemas, sdk-code-convertors: Computed attribute as code carries data_type, value_type, format, metric_type, is_nullable, null_value_join_replacement and show_in_ai_results, so deploy no longer overrides or drops them
- sdk-backend-spi: Export DefaultWorkspaceCatalogTypes, the catalog item types loaded when forTypes does not narrow them; the tiger catalog factories reuse it as their default
- sdk-ui-dashboard: Unified automation dialog lifecycle callbacks (breaking, all affected symbols @alpha): onCreateSuccess/onCreateError/onUpdateSuccess/onUpdateError replace onSuccess/onError/onSaveSuccess/onSaveError; scheduled email onSubmit/onSave observers removed; management dialog delete/pause callbacks removed; useDashboardAlerts/useDashboardScheduledEmails Save members renamed to Update.
- sdk-ui-dashboard: The alerting and scheduled email dialog context decorator seams now warn in the console (once per dialog open) when a decorator forces isLoading false while the dialog's data still loads or drops context keys the connector provided, instead of failing silently downstream.
- Fix: a scheduled export save no longer starts twice when submitted again while a save is in flight.
- sdk-ui-dashboard: The automation dialog state providers now keep the dialog state model mounted once the dialog's data has first loaded, so an automations refresh under an open alerting or scheduled email dialog no longer discards the in-flight draft (in the default dialogs and in custom replacements).
- sdk-ui-kit: The workspace catalog header item always links to the hosted /workspace/{id}/catalog route
- sdk-model, sdk-backend-tiger: Remove the enableShellApplication_catalog feature flag; the catalog is always served by the host application
- sdk-ui-pluggable-host: mapLegacyUrlToHost also maps the legacy standalone home-ui paths (/workspaces, /data-sources, /users-and-groups, /settings, /configuration, /automations, /ai-hub, /getting-started) onto the host, resolving the /settings#ai AI Hub deeplink to the AI Hub route

### Updates

- sdk-ui-dashboard: Pass through absolute date filter granularity data, seed its baseline from the feature flag at dashboard initialization, and let dateFilterConfig.hideGranularities restrict the absolute (static) date filter
- sdk-ui-gen-ai: Introduce clarifying questions support in GenAI conversations.
- sdk-ui-all: Enhance label matching logic, dataset references in dashboard copilot.
- sdk-ui-gen-ai: Update provider resolution and vis mapping logic, client update.
- sdk-ui-kit: Added bold and italic icons.
- sdk-ui-kit: Added the RichText allowedMarkdown prop, which narrows the recognised markdown to a chosen set of features.
- sdk-backend-tiger: Turn the enableConditionalFormatting feature flag on by default
- sdk-ui-pluggable-host: Showed the contract-expired lock screen when the backend denies requests because the organization's contract or the deployment license expired, instead of a generic "Failed to load" page naming the tier.
- sdk-backend-tiger: Recognized a deployment-wide license expiry (`license_expired`) as a contract-expired error alongside `contract_expired`, instead of surfacing it as an unexpected error on login.
- sdk-ui-all: Sort computed attributes alphabetically among attributes in the metric attribute filter and measure value filter dimensionality pickers.
- Computed attributes can now be used on Dashboards: they are loaded into the dashboard catalog and work in attribute filters (including parent filters), drill interactions, cross-filtering, Key Driver Analysis and measure value filters; their detail tooltips show the values and the MAQL definition.
- sdk-ui-all: Allow computed attributes in insight metric buckets.
- sdk-ui-all: Keep the computed attribute type of a catalog computed attribute used in the measure value filter dimensionality in Analytical Designer, so the backend no longer resolves it as a label.
- sdk-backend-tiger: The label elements request now states whether it targets a label or a computed attribute, so an id shared by both no longer resolves ambiguously.
- gdc-home-ui: Restricted the clickable area of the "Allow users to change timezone" toggle in the timezone settings dialog to the switch itself instead of the whole row, matching the standard toggle behavior across the app.
- sdk-ui-catalog: Computed attributes can be shared from the catalog detail (object-level permissions).
- sdk-ui-ext: Fix useObjectAccessLevel matching the caller's own grant, which never hit because the profile ref is a URI while access list grants carry the user id.
- sdk-ui-ext: Add the selfGranteeRef and summaryOtherGranteeCount helpers, so a consumer fetching its own access list can discount the caller's grant the same way the share dialog does.
- sdk-backend-tiger: Read forbidden dashboard references from the metadata API meta.restricted signal while retaining deleted-reference detection.
- sdk-ui-gen-ai: Create a reset conversation with the agent selected in the picker, so the agent's personality applies to the first message instead of only after an explicit switch.
- sdk-ui-ext: Add draftToSummary and summaryToShareLevel, so a consumer can show an object's access level without opening the share dialog.
- sdk-ui-ext: Show the caller as the creator in the object share dialog's draft mode, so access for an object that does not exist yet is not presented as an empty list.
- sdk-ui-ext: Reword the object share dialog's confirmation toasts to match the object-level permissions design.
- sdk-ui-kit: Show the inherited-workspace-access explanation as a tooltip on the disabled Restricted general-access option instead of a permanent inline description.
- sdk-ui-ext: Add the useObjectAccessLevel hook, which reads an object's access level for display outside the share dialog.
- sdk-ui-all: Dashboard insight widgets the user may not see now render an access placeholder instead of the visualization.
- sdk-ui-all: A visualization switcher entry whose visualization the user cannot access stays in the list, labelled as restricted, and shows an access placeholder instead of an empty widget.
- chore: Upgrade react-intl to 10.1.25
- maql-language-server: Resolve the parameters a visualisation as code depends on — through inline MAQL and referenced metrics — to the default values it executes with, and show them in the visualisation preview
- sdk-ui-all: Allow attribute filters based on computed attributes.
- api-client-tiger: Regenerate the client from the latest metadata and gen-ai OpenAPI specs. The report, reportTemplate and reportPageLayout entities gain createdAt and modifiedAt attributes, createdBy and modifiedBy relationships and an include parameter on their CRUD endpoints.
- sdk-model: Add the dashboard_builder and dashboard_editor values to AgentCustomSkill, keeping it in sync with the backend skill enum.
- sdk-backend-tiger: Drop the new clarifyingQuestions chat part instead of failing the chat item, as it has no model representation yet.
- sdk-backend-tiger: Populate created, updated, createdBy and updatedBy on the reports, report templates and report page layouts returned by IWorkspaceReportsService, requesting the createdBy and modifiedBy relationships on every read and write.
- sdk-ui-dashboard: Gate the edit-mode left panel on enableGenAiRightPanel and focus the search when the rail expands it.
- sdk-ui-dashboard: Refresh the edit-mode left panel including collapse/expand chrome and side-panel icons.
- sdk-ui-catalog: Metric detail gains a Conditional Formatting row for authoring semantic-layer rules (behind enableSemanticConditionalFormatting).
- sdk-ui-ext: the share dialog shows the administrator's display name instead of the raw user id.
- sdk-ui-ext: share dialog explains disabled levels with "You can't set permissions higher than your own."
- sdk-ui-ext: the share dialog keeps showing a workspace administrator's own row when the object is shared with others.

## 11.55.0

Thu, 03 Sep 2026 06:58:27 GMT

### Updates

- sdk-code-convertors: Route the AAC ranking filter's attribute to the AFM rankingFilter dimensionality instead of appending it to measures in buildAfmExecution, so a ranked dimension is ranked at its own granularity rather than at full result granularity.
- sdk-ui-catalog: Hide AI title and description generation for unsupported object types
- sdk-ui-dashboard: Send all owning-tab parameters in the widget export request (`selectExportEffectiveParameters`)
- sdk-ui-kit: `ParameterControlButton` takes `definition` and derives the allowed value title
- sdk-backend-tiger, sdk-ui-dashboard: Enable string parameters by default; `enableStringParameters` now defaults to `true`
- sdk-ui-kit: `ParameterControl` now takes an explicit submit mode: `mode: "commit"` with `onCommit`, or `mode: "staged"` with `onStage`, plus one `onClose`. In commit mode, the Apply button commits and the control closes itself; in staged mode, every valid draft is staged immediately, allowed-value picks stage and close, and the footer shows one Close button. The control also closes itself after an allowed-value pick in commit mode.
- sdk-ui-dashboard: In apply-all-at-once mode, all parameter types stage their value as the working value. Apply All then commits the value. No parameter dropdown shows an Apply button. If you type a value, the dropdown stages it as soon as the value is valid, and the dropdown stays open.
- sdk-ui-kit: Added UiColorPicker.
- sdk-embedding: Add the AdCommandData, AdCommand and AdCommandBody unions of the Analytical Designer commands
- sdk-ui-dashboard: Added @alpha Level 2 customization of the alerting and scheduled-export dialogs: per region a props hook (useAlertingDialogFiltersProps and siblings), the default render component (DefaultAlertingDialogFilters and siblings) and a connected block (AlertingDialogFilters and siblings) that a custom dialog component can place in its own markup, plus the dialogs' state hooks (useAlertDraft, useScheduledExportDraft and siblings).
- sdk-ui-dashboard: Added @alpha Level 2 field blocks for the alerting dialog: per condition field a props hook (useAlertingDialogMeasureProps and siblings), the default control (DefaultAlertingDialogMeasure and siblings) and a connected block (AlertingDialogMeasure, AlertingDialogComparisonOperator, AlertingDialogThreshold and siblings) that a custom dialog component can place in its own markup, plus the AutomationDialogFormField row the blocks render through.
- sdk-ui-dashboard: Added @alpha Level 2 dialog shells for the automation dialogs: AlertingDialogShell and ScheduledEmailDialogShell render the default dialogs' chrome (overlay, frame, header, action bar, tabs, messages, confirmation steps, loading state) around blocks a custom dialog component places in its own order, taking the caller's submit; plus AlertingDialogFormFieldGroup (the "When"/"Do" grouping) and useScheduledEmailSubmitOnEnter (the Enter-to-submit guard). The default dialogs are built from the shells.
- sdk-ui-dashboard: Added @alpha context-decorator slots for the two automation management dialogs (AlertingManagementDialogContextDecoratorComponent and ScheduledEmailManagementDialogContextDecoratorComponent Dashboard props), mirroring the create/edit dialogs' seam: a decorator reads the management dialog context, adjusts members such as the automations list, and re-provides it via the newly exported AlertingManagementDialogContextProvider / ScheduledEmailManagementDialogContextProvider.
- sdk-ui-dashboard: Added an @alpha context-decorator slot for the automation dialogs' shared automations context (AutomationsContextDecoratorComponent Dashboard prop): a decorator reads useAutomationsContext(), adjusts members such as dateFilterConfig, and re-provides via the newly exported AutomationsContextProvider; it decorates both dialog trees (alerting and scheduled email).
- sdk-model: Add the @alpha canCreateMetric helper resolving the effective metric-create capability from the workspace permissions and the enableMetricPermissions feature flag.
- sdk-ui-catalog: Gate the Create metric option in the analytics catalog by the CREATE_METRIC workspace permission behind the enableMetricPermissions feature flag, falling back to the manage-workspace check when the flag is off.
- sdk-ui-ext: Add a draft mode to the object share dialog, so access can be prepared for an object that does not exist yet and applied once it is created.
- sdk-backend-tiger: Load a metric's object-level EDIT/SHARE/VIEW permissions into IMeasureMetadataObject.permissions when the new loadPermissions catalog option is set.
- sdk-model: Add canEditMetric and canShareMetric, the object-level metric permission rules shared by the metric editor and the analytics catalog.
- sdk-ui-catalog: Let a metric's own EDIT and SHARE permissions decide who can edit and share it in the catalog detail, gated by the enableMetricPermissions feature flag.
- sdk-backend-tiger: Ask for a metric's object-level permissions through the metrics query's new withMetaInclude method and the new loadPermissions option on getMeasure.
- sdk-backend-spi: Make the target optional on getAvailableAssignees, so grantee candidates can be listed for an object that does not exist yet.
- sdk-ui-dashboard: In apply-all-at-once mode, filters waited for `Apply All` but parameters applied at once. Now parameters also wait. Apply on a parameter control sets a working value. `Apply All` applies the working filters and parameters together. Reset discards the working values. Adds `workingOverride` to `IDashboardParameterEntry`, `selectIsWorkingParametersChanged`, `selectParameterDisplayValueByRef` and `selectIsWorkingSelectionChanged`.
- sdk-ui-dashboard: Added the dashboard reference availability signal (IDashboardReferences.unavailable, selectUnavailableObjects, selectUnavailableObjectsMapByType) behind enableDashboardPartialRendering; no rendering change.
- Pinned the postcss-value-parser dependency to the exact version 4.2.0 instead of the '^4.2.0' range in @gooddata/sdk-ui-theme-provider.
- Pinned the stylelint dependency to the exact version 16.26.1 instead of the '^16.26.1' range.
- Pinned the stylelint-config-standard dependency to the exact version 38.0.0 instead of the '^38.0.0' range in @gooddata/stylelint-config.
- stylelint-config: Pinned the stylelint-scss dependency to the exact version 6.14.0 instead of the '^6.12.0' range.
- sdk-ui-dashboard: Renamed 'Parameters' to 'Placeholders' in the Drill to URL custom URL dialog (panel label, tooltip, URL field placeholder and invalid-placeholder warning) to avoid a terminology clash with the dashboard Parameters feature.
- sdk-ui-dashboard, sdk-backend-tiger: Fixed Edit Alert treating a parameter as an unavailable filter when its stored value looked like a different type (e.g. a STRING parameter saved with an empty or numeric-looking value). Alert parameter wire values are no longer type-guessed on load; they pass through as strings and are decoded against the workspace parameter definition, so such values round-trip losslessly and the parameter stays visible instead of triggering the stale-filters warning and being dropped.
- sdk-ui-ext: let the Mekko chart declare the Stack to 100% checkbox visibility so it is not hidden for a Height-only metric
- sdk-ui-all: Improve handling of CA in Catalog
- sdk-ui-dashboard: the delete dashboard dialog no longer claims that drilling will be deleted, and now states in a single sentence which objects are deleted along with the dashboard.
- sdk-backend-tiger: Reports SPI now reads and writes the reportPageLayout, reportTemplate and report entities and the REPORTS_BRAND_KIT workspace setting instead of localStorage.
- sdk-model: Added @alpha padding to IReportBoxStyle - an inset of a report box's own content in percent of the page width, validated alongside borderRadius; gdc-reports renders it and offers it in the element toolbar next to the radius.
- sdk-model, sdk-backend-spi: Added @alpha workspace brand kit for reports (IReportsBrandKit: colors, typography incl. hosted font faces, externally hosted assets) with sanitizeReportsBrandKit for its free-form stored content, brand-kit read/write on IWorkspaceReportsService (getBrandKit/setBrandKit/deleteBrandKit; tiger persists to localStorage until the reportsBrandKit setting is available), and the logoInverse built-in report variable plus reserved image_ variables resolving brand kit images.
- sdk-ui-pluggable-application: Added @alpha createHostNavigationTakeover and inAppPath - a router-agnostic onHostNavigationRequested handler that drives host chrome navigations landing inside a pluggable application through the application's own router (the host router the chrome navigates with is not observed by the application's), fixing the application header item changing the URL without rendering; adopted by gdc-reports and gdc-catalog.
- sdk-ui-kit, sdk-ui-filters: turn the attribute filter selection summary and the filter button's is-not subtitle into single translatable phrases, so locales can reorder them (fixes the Japanese "は すべて" / "次と一致しない …" word order); English rendering is unchanged
- sdk-ui-gen-ai: Fixed the AI chat announcing raw message ids to screen readers.
- sdk-ui-kit: Fixed the keyboard-active option of a UiPagedVirtualList listbox not being announced to screen readers.
- sdk-ui-gen-ai: Keep the AI Assistant "Add context" popup at a fixed 271px height.
- Adds authoring, per-target on/off control, and AaC YAML round-trip support for semantic-layer conditional formatting on pivot tables.
- sdk-ui-gen-ai: Add `AgentItem` slot for customizable agent chooser experience.
- sdk-ui-kit: Add support for actionable chips in `UiChip`.
- sdk-ui-gen-ai: Enhance context selection and update ambient context logic.
- sdk-ui-gen-ai: Add `Feedback`, `FollowUpButtons`, `FollowUpQuestion` and messages slots.
- sdk-backend-tiger: insight saves now dual-write conditional formatting into the typed visualizationObject attribute; the free-form content stays authoritative.

## 11.54.0

Thu, 27 Aug 2026 07:57:31 GMT

### Minor changes

- sdk-ui-all: Add support for computed attributes in model and AD.

### Patches

- sdk-model, sdk-backend-spi: Add reportPageLayout, reportTemplate and report model objects with built-in page layouts and the workspace reports SPI
- sdk-ui-filters: Add the new PeriodRangePicker date picker component (with a Storybook story per granularity), along with the supporting static date filter granularity types and period-boundary conversion utilities (not yet wired into DateFilter)
- sdk-model: Add the enableBusinessBriefingReportsApp feature flag
- sdk-ui: Stop reporting the cancellation of a superseded execution as an execution failure. withEntireDataView decided whether a response was still relevant by comparing execution definition fingerprints, which does not identify a request: when the same definition is requested again after a different one, an already-cancelled earlier request stops looking superseded and its AbortError is delivered through onError. Analytical Designer showed "Sorry, we can't display this visualization" over a chart that had loaded, whenever a saved insight carrying a sort was opened. The staleness check now keys on the request itself.

### Updates

- sdk-ui-dashboard: Reset parameters omitted by an applied filter view instead of keeping the previously applied value
- sdk-ui-all: Added data-activeapp attribute to the html tag.
- sdk-ui: Added an `Inherit` option to the CSV delimiter picker used in scheduled exports, alerts, and ad-hoc CSV exports. When selected (the new default when no delimiter is saved), no delimiter is sent and the workspace/organization default applies.
- sdk-backend-base: CacheControl now exposes resetAutomations to invalidate the workspace automations cache, and resetAll clears it together with the other caches.
- sdk-backend-tiger: Turn on enableSecondGranularities feature flag by default.
- analytics-as-code: Support computed attributes as code - new computed_attribute YAML type with its JSON schema, TS and Python types, YAML/declarative converters both ways, deploy and clone wiring, MAQL reference resolution, snippet and init rules
- sdk-ui-catalog: computed attributes can be created, edited and deleted from the Analytics Catalog via the YAML editor, behind the enableComputedAttributes feature flag.
- sdk-ui-dashboard: Restore the timezone baked into an alert or scheduled export when the dashboard is opened from its notification link.
- sdk-code-convertors: the generated Python models no longer truncate schema unions. A union member that carried only the `type` discriminator validated any payload with a matching type and dropped every other key on model_dump(); QueryFilter, QuerySort, Metadata, Fields, DashboardFilters, DashboardFiltersNoGroups and Interaction now resolve to the real per-type models in both pydantic_models.py and _types.py.
- sdk-ui-kit: ConfirmDialogBase accepts a footerRenderer prop replacing the whole footer; the default footer is extracted into ConfirmDialogFooter (internal)
- sdk-ui-dashboard: Added an ActionBar slot and topContent/bottomContent props to the default alerting and scheduled email dialogs (alpha)
- sdk-ui-dashboard: Add alpha Destination and Recipients slots to DefaultAlertingDialog and DefaultScheduledEmailDialog for wrap-or-replace customization of the notification-channel and recipients regions
- sdk-ui-kit: Added the ISlotProps slot contract (alpha), moved from sdk-ui-dashboard
- sdk-ui-dashboard: ISlotProps is now re-exported from sdk-ui-kit; the sdk-ui-dashboard export is unchanged for consumers
- sdk-model, sdk-backend-tiger: Add the canCreateMetric workspace permission, resolved from the granular CREATE_METRIC backend permission.
- sdk-ui-kit: Fix the message component being squeezed below its own content when it is a flex item, which collapsed a message to a few pixels and clipped its text next to a scrollable list in a dialog.
- sdk-ui-gen-ai: Apply the workspace number separators to visualizations embedded in the AI chat, so they match the same insight in Analyze
- Add the setTimezone postMessage command for embedded dashboards
- sdk-model: Pin the @types/stringify-object dependency to the exact version 3.3.1 instead of the ^3.2.0 range.
- sdk-ui-kit: Pin the @types/tinycolor2 dependency to the exact version 1.4.6 instead of the ^1.4.2 range.
- sdk-ui-kit, sdk-ui-ext: Pin the cron-parser dependency to the exact version 5.9.0 instead of the ^5.1.1 range.
- sdk-ui, sdk-ui-charts, sdk-ui-filters, sdk-ui-pivot, sdk-ui-ext: Pin the full-icu dependency to the exact version 1.6.0 instead of the ^1.3.0 range.
- sdk-code-schemas: Pin the json-schema-to-typescript dependency to the exact version 13.1.2 instead of the ^13.0.1 range.
- sdk-ui-kit: Pin the kefir dependency to the exact version 3.8.8 instead of the ^3.8.8 range.
- api-client-tiger, i18n-toolkit: Pin the mkdirp dependency to the exact version 1.0.4 instead of the ^1.0.4 range.
- sdk-ui-gen-ai, sdk-ui-dashboard, sdk-ui-kit, sdk-ui-ext: Pin the svgo dependency to the exact version 2.8.3 instead of the ^2.8.0 range.
- sdk-ui: Pin the tsd dependency to the exact version 0.32.0 instead of the ^0.32.0 range.
- plugin-toolkit, app-toolkit: Pin the validate-npm-package-name dependency to the exact version 5.0.1 instead of the ^5.0.0 range.
- sdk-code-schemas, sdk-code-convertors: Add the `parameter` object type to analytics-as-code for textual parameters — `type: parameter` YAML with a `definition` of `type: STRING`, a default value and optional constraints (length bounds or a governed allowed-value list), plus `declarativeParameterToYaml` / `yamlParameterToDeclarative` so string parameters clone from and deploy to a workspace; metrics referencing `{parameter/id}` in MAQL now resolve, so the reference is validated, navigable, renameable, and protects the parameter from deletion. Parameters of other data types keep whatever created them and are left untouched by clone and deploy
- sdk-code-schemas, maql-language-server: Render a metric's MAQL template with its parameters' default values, so a template can be previewed as the MAQL that would execute, and reject string parameter definitions whose values contradict each other — a default outside the allowed values, a duplicated allowed value or title, bounds describing an empty range, or a default outside those bounds
- sdk-ui: reload chart data when only the execution buckets change, so charts deriving measure roles from buckets (Mekko Width/Height, scatter and bubble axes, bullet series) re-render when a lone measure moves between buckets
- sdk-ui-charts: fix Mekko chart data label color being inconsistent between AD and KD when points are drillable
- sdk-ui-ext: add zoom and pan support to Mekko chart
- sdk-ui-dashboard: ChangeFilterContextSelection accepts matchByLocalIdentifier to match attribute filters by localIdentifier first (display form fallback); filter view application and the reset filters button use it, so filters sharing a display form no longer clobber each other. changeFilterContextSelectionByParams is now public and the positional changeFilterContextSelection factory is deprecated in its favor.
- sdk-ui-gen-ai, sdk-ui-kit: Accessibility fixes for the assistant context — named chip group with spoken context changes, chip type and delete button names (UiChip can now name its leading icon)
- sdk-ui-gen-ai, sdk-model: The AI assistant context picker shows the visualization type icon for the offered visualizations and dashboard widgets.
- sdk-ui-gen-ai: A new AI assistant conversation starts in the Quick reasoning mode instead of Thinking.
- sdk-ui-charts: fix grouped category label resolving to an object instead of a string when the category's name is empty
- sdk-ui-gen-ai: Add dashboard select as prop for auto update ambient context.
- sdk-ui-gen-ai: Update design of references in ai assistant.
- sdk-ui-pluggable-host: Disable module app stylesheets on unmount so app CSS no longer bleeds across apps
- sdk-ui-gen-ai: Enhance reference handling and update UI for tooltips over them.
- sdk-ui-gen-ai: Introduce slot-based customization for Gen AI assistant.
- sdk-ui-all: Visual exports (PDF, PPTX) keep the filters applied on screen even when a default saved filter view exists
- sdk-ui-ext: the share dialog now disables permission levels that the user cannot grant, instead of letting the server refuse them.

## 11.53.0

Thu, 20 Aug 2026 07:31:50 GMT

### Minor changes

- sdk-ui-kit: Add UiConfigEditor, a config editor with syntax highlighting, JSON/YAML language switching, comment-preserving YAML auto-format and an optional context menu. It replaces the internal YamlEditor (the catalog's as-code dialogs now use it), and StylingEditorDialog can render a custom definition editor.

### Patches

- sdk-model: Add the enableAbsoluteDateFilterGranularity feature flag
- sdk-ui-all: Pivot tables can inherit conditional formatting defined once on a semantic-layer catalog object. Ships dark until the backend emits the new fields.

### Updates

- sdk-model, sdk-ui-kit, sdk-ui-dashboard: Render constrained STRING parameters as a single-select dropdown of allowed-value titles (`AllowedValuesParameterControlDropdown`, `getParameterValueTitle`); chips, drag previews, and automation dialogs show titles, never raw values
- sdk-ui-dashboard: Add test ids to the dashboard settings timezone
- sdk-ui-all: Added `enableDenodoDataSource` feature flag.
- gdc-datasource-management: Add UI for setting the data source cache invalidation policy
- sdk-ui-charts: Fix `Repeater` inline charts not re-rendering when the color configuration changes.
- sdk-ui-charts: Lower the minimum space per data point that keeps data labels from being skipped on column, bar and waterfall charts from 12px to 8px. Single character labels ('7') are about 9.8px wide, so with the 12px bound charts with short values could lose labels that the auto-hide rules still displayed. Measured on a 600px wide column chart: all short labels are shown at 11.6px per point and all are hidden at 8.7px per point.
- sdk-ui-charts: Do not draw data labels that cannot be displayed on column, bar and waterfall charts with 'auto' data label visibility. Highcharts drew a label for every data point, each one forcing a style recalculation, before the auto-hide rules hid all of them again - which blocked the main thread for seconds on charts with many data points. A 1794-point column chart now renders in 0.2s instead of 6.9s.
- Resolve ranking filter dimensionality localIdRefs to display form refs in alert execution filters (same handling as measure value filter dimensionality)
- sdk-ui-all: Propagate the effective dashboard timezone to all ad-hoc and scheduled export request payloads.
- Improve accessibility of the timezone controls: announce timezone search results, add a screen-reader label to the top-bar timezone indicator, announce listbox item tooltips and the current-time preview to screen readers, and make the dashboard settings help icon keyboard accessible.
- Send the dashboard-scoped effective timezone with new alerts as execution settings (settings.timezone)
- sdk-model, sdk-backend-tiger: Relay the active dashboard tab id in the GenAI user context.
- sdk-ui-dashboard: Add alpha context-decorator slots (AlertingDialogContextDecoratorComponent, ScheduledEmailDialogContextDecoratorComponent) so hosts can decorate the data the automation dialogs read, and export AlertingDialogContextProvider / ScheduledEmailDialogContextProvider for the re-provide
- sdk-ui-dashboard: Add an alpha Filters slot to DefaultAlertingDialog and DefaultScheduledEmailDialog for wrap-or-replace customization of the dialog filters row
- sdk-ui-dashboard: Add an alpha Header slot to DefaultAlertingDialog and DefaultScheduledEmailDialog for wrap-or-replace customization of the dialog title row
- sdk-ui-gen-ai: Show the applied memories and the metric query details in the Interaction Intelligence detail view.
- sdk-ui-gen-ai: Group Interaction Intelligence detail groups by heading identity when merging a category's occurrences, so a category running in several steps renders one group per object type instead of one per step.
- sdk-ui-gen-ai: Give the memory applied to a turn its own tile on the Interaction Intelligence timeline.
- sdk-ui-gen-ai: Add the Interaction Intelligence panel, showing the processing steps behind an assistant response with a per-category detail view.
- sdk-ui-kit: Expose aria-haspopup on the DropdownButton trigger so screen readers announce the popup type.
- sdk-ui-ext: Add the CREATE_METRIC granular workspace permission to user management dialogs, gated by the enableMetricPermissions feature flag.
- sdk-ui-ext: Fix the alignment of the dropdown indicator in the workspace permission select.
- sdk-ui-theme-provider: Fix stale theme application in ThemeProvider. The in-flight backend getTheme() call is now tracked by an effect-scoped cancelled flag with cleanup, so a late resolution is ignored once the workspace or backend changes or the component unmounts, instead of applying an outdated theme or re-injecting the global CSS variables that the unmount cleanup has just removed.
- sdk-ui-dashboard: Fixed filter bar collapsing while a filter dropdown is open during keyboard navigation.
- sdk-ui-charts: recommend filtering when a low Width value renders a Mekko column as an invisible thin line
- sdk-ui-charts: hide mekko column total labels when Stack to 100% is enabled
- Introduce new setting enableTimezoneChange to control whether timezone can be changed in Analytical Designer and the default of dashboard for timezone override option.
- sdk-ui-dashboard:Keep the filter bar expanded while keyboard focus moves between filter chips, instead of flickering.
- sdk-ui-kit: Stop transitioning `all` on the syntax-highlighting editor, so it no longer animates its height when a container or stylesheet resizes it.
- sdk-ui-pluggable-host: In export mode the host chrome no longer traps the application in a fixed-height scroll container (Chromium print-to-PDF clipped everything past page 1), and the brand suffix is omitted from document.title so exported PDFs carry the bare dashboard name.
- sdk-ui-gen-ai: Offer the other workspace dashboards in the assistant context chooser loaded page by page.
- sdk-ui-gen-ai: Offer the workspace visualizations in the assistant context chooser.
- sdk-ui-dashboard: Fix Date dropdown list width being clamped to the trigger, truncating long date dataset names in KD edit mode
- sdk-ui-charts: fix TypeError crash when rendering Sankey/Dependency Wheel charts with accessibility descriptions
- sdk-ui-pivot: Include `dataView` in row data and update drill handling logic.
- sdk-ui-gen-ai: Repair support for disabling GenAI chat in embed mode.
- sdk-ui-gen-ai: Improved link handler registration.
- sdk-ui-ext: the share dialog no longer shows the Admin badge to a caller who just restricted workspace access.
- sdk-ui-ext: the share dialog now says a permission change was refused because you cannot grant more than you hold, instead of reporting a generic failure.
- sdk-backend-spi, sdk-backend-tiger: added the PermissionEscalationRefused error, so a refused permission change can be recognised without reading a backend's response text.
- sdk-ui-ext: level picks an inherited grant already covers render disabled with an explanation instead of silently doing nothing.
- sdk-ui-ext: the share dialog now guards the signed-in user's own permission row whatever else is listed, not only when it is the only grant.

## 11.52.0

Thu, 13 Aug 2026 06:46:34 GMT

### Minor changes

- Add parameters field to alert notifications, displayed alongside filters in the notification detail dialog.

### Updates

- sdk-backend-tiger: Fix workspace users query `withOptions` to merge all provided options
- sdk-ui-dashboard: Search automation recipients server-side; remove `loadAllWorkspaceUsers` command, users store slice and related deprecated props
- sdk-model: Remove `DRILL` from the `DataSourceType` union; Drill is no longer a supported data source type
- api-client-tiger: Remove `DRILL` from the generated data source type enums
- sdk-model: Remove `GREENPLUM` from the `DataSourceType` union; Greenplum is no longer a supported data source type
- api-client-tiger: Remove `GREENPLUM` from the generated data source type enums
- sdk-ui-all: Find the colors a theme palette leaves out but has to define, and show them in the styling editor without blocking Save
- sdk-ui-ext: per-label grants in the object share dialog now carry the permission level held on the object instead of always landing on VIEW, and changing a grantee's level re-grades the labels in their scope so the two no longer drift apart.
- sdk-ui-catalog: the catalog detail Share button now waits for the object's access list instead of appearing and then disappearing again for a user who may only view the object.
- sdk-ui-ext: the object share dialog now shows a grantee's effective permission level, so a level inherited from a group or a parent workspace is no longer understated as "Can view"; Remove access is offered disabled, with an explanation, for a grantee who holds no grant in the current workspace.
- sdk-ui-kit: Split UiButton's shared badge margin override into separate __badge-number and __badge-text modifiers so text badges (e.g. the reasoning effort badge in the AI assistant agent dropdown) can be spaced 10px from the label instead of inheriting the 2.5px pull-in tuned for parenthesised numeric badges. They previously sat 2.5px apart, which was hard to distinguish, especially with high-contrast theming where the color difference between them is replaced by a single system color.
- sdk-ui-ext / sdk-ui-web-components: Fix stale insight caching so edits made in the /analyze iframe are reflected when navigating back in-app to a gallery of `<gd-insight-embed>` elements, instead of the pre-edit version persisting until a full page reload. `gd-insight-embed.refresh()` now evicts the element's cached insight definition for its resolved workspace and insight ref before remounting the visualization, instead of only replacing the React tree (which re-read the same cached, un-evicted promise and so could never clear a stale insight). The sdk-ui-web-components bundle now also exports `clearCaches()`, since it inlines its own copy of the GoodData.UI runtime and a host application calling `clearInsightViewCaches()` from its own `@gooddata/sdk-ui-ext` dependency cleared a different cache instance and had no effect. Finally, sdk-ui-ext gains a new `clearInsightViewCacheForInsight(workspace, ref)` public API to evict a single insight's cached definition, where previously only the all-or-nothing `clearInsightViewCaches()` existed.
- sdk-ui-all: Include conditional formatting in the generated React embed code for the new pivot table
- sdk-ui-all: Show an inline "Value cannot be empty" error in the conditional formatting rule dialog.
- sdk-ui-all: Numeric inputs accept any finite value, scientific notation included, instead of capping at 10^15 and rounding to 6 decimal places.
- sdk-backend-tiger: Register `enableDonutDataLabels` as a FeatureHub feature flag
- sdk-ui-kit: Fix focus jumping to the top of the page after closing a dialog opened from a UiAsyncTable row actions menu. The menu now restores focus to the grid synchronously as it closes, so a dialog opened in the same tick captures the grid as its return target instead of the document body.
- sdk-ui-kit: Fix DropdownButton dropping aria-expanded and aria-controls whenever no dropdownId prop was passed, which affected most dropdown triggers built on it across the SDK. The combobox trigger now always exposes its expanded state, derived from isOpen when aria-expanded is not given, along with any controlled id, so screen readers can tell whether the dropdown is open and what it controls.
- fix(sdk-ui-ext): allow ranking filter on bucket metric in insights with no attributes
- sdk-ui-ext: the object share dialog now shows a label the grantee only inherits as in scope, matching the workspace the grant came from, and locks it because there is no local grant to revoke.
- sdk-ui-ext: the object share dialog now offers label access while adding a user or group, so a new grantee's label scope is picked in the same step as their permission level instead of only after they were granted every label.
- sdk-ui-dashboard: remove the dead uriRef branch from the insight attribute filter placeholder rule in CustomUrlEditor; those filters are always sanitized to identifier refs.
- sdk-ui-dashboard: fix visualization switcher widget accessibility - the figure role and accessible name now live on the inner widget container labelled by the active visualization title, mirroring single-visualization widgets
- sdk-ui-filters: show full attribute filter element value in a native tooltip on row hover
- sdk-ui-charts: fix mekko rendering with only the width metric — widths stay proportional to the metric instead of equal-width columns with the width metric driving the height
- sdk-ui-charts, sdk-ui-ext: fix mekko chart not offering metrics as the sort criterion for Smallest to largest / Largest to smallest — stacked mekko columns are now ordered by the chosen metric on the client, since the stacked execution cannot express that sort
- sdk-ui-dashboard: Add second granularities to Key Driver Analysis, behind feature flag `enableSecondGranularities`.
- sdk-ui-gen-ai: Add second granularities to Key Driver Analysis, behind feature flag `enableSecondGranularities`.
- sdk-ui-pluggable-host: preload application bundles on hover intent and sync assets only, so a slow connection no longer floods the console with "Failed to preload remote" errors
- sdk-ui-dashboard: Export AlertingDialogContextProvider and ScheduledEmailDialogContextProvider so custom dialog components can decorate the dialog context.
- sdk-ui-filters: Add `customRangeHint` prop to DateFilter, appending custom content to the static period form hint area
- sdk-ui-dashboard: Add `customRangeHint` prop to the dashboard date filter and `topContent`/`bottomContent` slots to the alerting and scheduled email dialogs
- sdk-ui-gen-ai: Keep the AI chat reasoning-effort mode with the conversation it was picked in. Reopening a conversation resumes on the mode it was last using.
- sdk-ui-gen-ai, sdk-ui-dashboard: Add handling for AI-assisted dashboard drafts and builder mode.
- sdk-ui-gen-ai: Add support for agent change events in GenAI.
- sdk-ui-gen-ai, sdk-ui-dashboard: Add support to store selected widget in switcher
- sdk-ui-gen-ai: Add support for assistant context change events

## 11.51.0

Fri, 07 Aug 2026 07:40:30 GMT

### Minor changes

- Add second-level date granularities (second, minute of day, second of day, second of minute)

### Patches

- sdk-ui-dashboard: Keep the drill dialog open when interacting with nested portaled menus.
- sdk-ui-all: Do not offer tabular PDF (PDF_TABULAR) as a scheduled widget export attachment when Accessibility Mode is enabled, consistent with the ad-hoc widget export menu.
- sdk-ui-dashboard: Fix dashboard content showing through the filter bar either side of the "Show all" button. The row holding that button is in the flow but had no background of its own, so the sticky filter bar was see-through across that band.
- sdk-ui-dashboard: Apply the themed widget title color (dashboards.content.kpiWidget.title.color and dashboards.content.widget.title.color) directly to the title element, so bare h3 typography rules from co-hosted applications can no longer override it.
- sdk-ui-dashboard: fix new scheduled PDF attachments saving page size A4 instead of the workspace's format-locale default, so workspaces with a US or Canadian format locale get LETTER as intended
- sdk-ui-dashboard: Apply filter view create, delete and default status changes to the store directly instead of reloading the list, which may not be consistent yet and could hide a just saved view.

### Updates

- sdk-model: Add `allowedValues` to string parameter constraints
- sdk-ui-catalog: Add `constraints.allowedValues` and `cardinality` support to the parameter YAML editor
- sdk-ui-kit: YamlEditor exposes yamlPositionAt and passes the cursor's YAML position to its completion source.
- sdk-code-convertors: ColorMapping.id accepts null; content with no code form is now refused instead of silently dropped.
- sdk-ui-all: Current app can now intercept host app navigation
- Add dashboard timezoneConfig model and tiger persistence
- Apply dashboard timezone to widget executions
- Add ad-hoc timezone change menu item in dashboard view mode
- Add dashboard timezone indicator to top bar
- sdk-ui-dashboard: Collocate the automation filter conversion helpers under a shared filters module, no runtime behavior change.
- sdk-ui-dashboard: Move alerting create/edit data into the dialog context, update the connector and hooks to consume it, and deprecate the corresponding prop contracts while preserving callback props for compatibility.
- sdk-ui-dashboard: Deprecate and stop forwarding unused alerting management data props from the connector, leaving callback props unchanged for compatibility.
- sdk-ui-dashboard: Export the automation dialog context hooks and value types as alpha APIs, with consumer-facing TSDoc. No runtime behavior change.
- sdk-ui-dashboard: Move scheduled email create/edit data into the dialog context, update the connector and hooks to consume it, and deprecate the corresponding prop contracts while preserving callback props for compatibility.
- sdk-ui-dashboard: Move scheduled email management data into the dialog context, update the connector and hooks to consume it, and deprecate the corresponding prop contracts while preserving callback props for compatibility.
- sdk-backend-tiger: skip unknown GenAI conversation content/part types instead of throwing and killing the whole assistant chat stream
- sdk-ui-kit: UiMenu item tooltips now open on keyboard focus, not just hover, so keyboard and screen-reader users can reach the same information as mouse users, and can dismiss the tooltip with Escape without closing the menu.
- sdk-ui-filters: Make single select attribute filter option tooltips keyboard-operable by revealing them on keyboard focus (:focus-visible) with a proper aria-describedby announcement, fix the invalid role and leaked icon aria-label, and support dismissing with Escape without closing the dropdown.
- sdk-ui-dashboard: Replace the legacy `DropdownButton` behind the filter bar "My views" trigger with a tertiary `UiButton`, dropping the CSS hacks that were emulating its look. The button stays vertically centered and is now offset 10px from the right edge so it lines up with the dashboard header options button.
- sdk-ui-ext: the object share dialog's permission menu now offers a selectable "Can edit & share" level for grantees and the all-workspace-members rule, with label access and remove access consolidated into the same menu.
- sdk-backend-mockingbird: Remove the deprecated internal legacyRecordedBackend module and its exports (legacyRecordedDataView and the Legacy* recording types); all in-repo consumers were migrated to local test utilities.
- sdk-backend-mockingbird: Remove the deprecated internal legacyRecordedBackend function (no callers); legacyRecordedDataView and legacy recording types are unchanged.
- sdk-ui-dashboard: filter bar exposes role=toolbar so NVDA switches to focus mode automatically
- sdk-ui-charts: fixed Mekko chart drill intersections to carry both Width and Height measure headers instead of an alternating or Width-only measure
- sdk-ui-charts: fix Mekko chart X-axis column labels being incorrect when both metric buckets are populated
- sdk-ui-charts, sdk-ui-ext: fix mekko configuration options not applied (X-axis, custom tooltip, label display, total labels, key driver analysis)
- Add ad-hoc timezone in Analytical Designer.
- Turn on Enable Oidc Auth by default.
- sdk-ui-kit, sdk-ui-ext: Make the header AI icon, notification icon and help link follow the themed header foreground colour instead of a hardcoded white, so they stay visible on a light themed header
- sdk-ui-kit: Fix secondary buttons losing their border in apps whose stylesheet entry point pulls several SDK packages in through legacy @import. The %btn placeholder moved from styles/scss/Button/_mixins.scss to the new styles/scss/Button/_placeholders.scss so that stylesheets needing only the button gradient mixin no longer re-emit the button base rules; if you @extend %btn in your own SCSS, load @gooddata/sdk-ui-kit/styles/scss/Button/placeholders instead of Button/mixins.
- sdk-ui-dashboard: Fix slide export of dashboards with containers, where the insights inside a container rendered with zero height and only their titles were visible, by giving export section grid rows a definite size. A section header no longer splits the slide height evenly with the widget below it either, so a slide with a section title now uses the whole slide for its content.
- sdk-ui-pluggable-host: Remember the last visited workspace and land in it when the URL carries no workspace; stop reporting a previous workspace's permissions while a workspace switch is in flight.
- sdk-ui-gen-ai: Add mode and onModeChange properties to GenAIAssistant to control the docked and fullscreen layout, and expose setFullscreenAction publicly.
- sdk-ui-gen-ai: Add a Fast/Thinking effort selector to the chat input and relay the choice with each message
- sdk-ui-gen-ai: Clear the AI assistant user context on new conversation, thread reset and when leaving the dashboard.

## 11.50.0

Thu, 30 Jul 2026 07:07:07 GMT

### Patches

- sdk-ui-kit: Keep the parent Overlay open when selecting an option in a nested @ui dropdown.
- remove enableArbitraryFilterAD/KD and enableMatchFilterAD/KD feature flags; arbitrary and match text attribute filters are now always enabled
- sdk-ui-pluggable-host: restore the legacy behavior of bare /dashboards, /analyze, /metrics and /modeler URLs (no workspace in the hash) redirecting to the respective application in the user's first workspace instead of falling through to the generic root redirect
- sdk-ui-kit: fix hyperlinks in insight/widget description tooltips being invisible (white-on-white) on the light bubble skin until hovered
- sdk-ui-filters: fix the date filter's Static period/Relative period menu buttons truncating text into the submenu chevron icon when the dropdown is narrow

### Updates

- sdk-model, sdk-ui-charts, sdk-ui-ext: Add pie/donut data label position control (auto/inside/outside) with whole-chart adaptive auto mode and backplate composition, gated behind the enableDonutDataLabels feature flag
- sdk-ui-catalog: Visualizations can now be edited the as-code way in catalog.
- In-flight de-dupe getAttributesWithReferences so concurrent same-ref reads share a single bulk request
- sdk-ui-all: Add date conditions (absolute/relative periods) to pivot table conditional formatting
- sdk-ui-ext: Disable the conditional formatting Edit-rule Save button until the rule is changed.
- sdk-ui-all: Fix pivot table dropping the active sort when its data source is recreated, e.g. after a conditional formatting change.
- Fixed dropdowns and widget menus on dashboards being cut off near the viewport edges.
- sdk-ui-gen-ai: fix chat object references being corrupted by Markdown emphasis parsing when an id contains an underscore-word-underscore pattern
- Clarify automation dialog hook, context, and connector documentation (GDP-3167)
- Extract scheduled-email effective-filters derivations into a hook (GDP-3167)
- Extract scheduled-email export-settings into useScheduledEmailExportSettings hook (GDP-3167)
- useScheduledEmailFilters owns the scheduled-email filters handlers (GDP-3167)
- useScheduledEmailFormState owns the scheduled-email draft state (GDP-3167)
- Extract scheduled-email field handlers into useScheduledEmailFormState hook (GDP-3167)
- Extract scheduled-email form-validity into useScheduledEmailFormValidity hook (GDP-3167)
- sdk-ui-vis-commons: Adopt the listbox/option ARIA pattern for the chart legend series switches (matching the geo chart legend precedent) so NVDA reliably enters focus mode for arrow-key navigation.
- sdk-ui-dashboard: Fixed filter bar being announced as auto-expanded when it cannot expand.
- sdk-ui-gen-ai: add data-testid to LandingScreen empty-state container so e2e can anchor on the empty conversation state
- sdk-ui-kit: Qualify the generated app header stylesheet with .gd-header so branding/theme header colors are not reverted to the default black/white by a stylesheet injected into the document later (e.g. a lazy-loaded module-federated app re-shipping header.scss)

## 11.49.0

Fri, 24 Jul 2026 12:57:57 GMT

### Minor changes

- api-client-tiger: Add clearAxiosResponseCache and removeAxiosResponseCacheEntries cache helpers
- sdk-code-convertors: Add YAML round-trip conversion support for radar charts
- sdk-code-schemas: Add radar_chart visualisation type with render_as and grid_line_shape config keys
- sdk-code-convertors: Add YAML serialization support for line_style_mapping in line and combo charts
- sdk-code-schemas: Add line_style_mapping schema for per-series line style and weight overrides
- sdk-ui-charts: Add lineStyleMapping to IChartConfig for per-series line style and weight overrides
- sdk-ui-ext: Add per-series line style and weight configuration UI for line charts

### Patches

- Convert ranking filter dimensionality back to attributes and normalize the measure reference when reading AFM filters, mirroring MeasureValueFilter handling
- Regenerate Python types so the ranking filter attribute accepts label references (catalog attributes) for AAC clone/deploy round-trips
- Allow label references for the ranking filter "Out of" attribute so catalog attributes deploy via AAC, mirroring MeasureValueFilter dimensionality
- sdk-backend-tiger: Invalidate cached settings resolutions on settings writes to fix read-after-write staleness
- sdk-backend-tiger: Clear cached API responses and the memoized principal when the API token or JWT is updated, so a credential change cannot replay data fetched under the previous credential
- sdk-ui-ext: Show grantee name and email with userID fallbacks in the object share dialog.
- feat: add insightIsHidden helper for checking IInsight.insight.isHidden
- Convert STRING parameter definitions to and from Tiger metadata
- Add STRING parameter definitions, guards, and validation helpers
- Register enableOrgLevelAIMemory feature flag
- Add enableOrgLevelAIMemory settings flag
- Hide catalog item sharing UI from users who can't manage the object's permissions
- Expose accessUnavailable on the object share controller when permissions can't be read
- Fix conversation loading forever when reopened after starting a new conversation
- sdk-ui-kit, sdk-ui-dashboard: date-dataset dropdown truncates long names from the end instead of the middle, and the AD date-dataset dropdown grows to fit content instead of clipping to the trigger width

### Updates

- sdk-ui-kit: Align parameter filter bar controls with design (`ParameterInput`, dropdown layout, active state)
- sdk-ui-kit: Add optional `type` prop to `UiButton`
- sdk-ui-kit: Remove internal `NumberParameterControlDropdown` and `StringParameterControlDropdown` exports (use `ParameterControl`)
- sdk-ui-dashboard: Include `ParameterControl` styles in the dashboard stylesheet
- Register `enableStringParameters` as a FeatureHub feature flag
- sdk-ui-gen-ai: Preparations for experimental AI-assisted dashboard creation.
- sdk-code-convertors: Round-trip the custom tooltip control (enabled/content/placement) through AAC YAML as config.custom_tooltip for all supporting chart types.
- sdk-code-schemas: Add custom_tooltip (enabled/content/placement) to the visualisation config schema.
- sdk-backend-base: cache and de-duplicate in-flight attribute reads (getAttributes, getAttribute, getCommonAttributes, getCommonAttributesBatch, getConnectedAttributesByDisplayForm)
- sdk-backend-base: Cache and de-duplicate dataset metadata reads (getDataset, getDataSets)
- sdk-backend-base: in-flight de-dupe getAttributeDisplayForms so concurrent callers share a single bulk request
- Cache and de-dupe measures service reads (getMeasureExpressionTokens, getMeasureReferencingObjects)
- useAlertFormState owns the alerting draft state + init (GDP-3167)
- Extract alerting form change-handlers into useAlertFormState hook (GDP-3167)
- sdk-ui-ext: Fix missing pointer cursor on clickable (unlocked) workspace rows in the Users/Groups workspaces tab.
- sdk-backend-tiger: Register `enableLineChartStyling` as a FeatureHub feature flag
- sdk-ui-catalog: Added metric sharing to the catalog detail behind enableMetricPermissions.
- sdk-ui-ext: Removed the ownership concept from the object share dialog and added the single-viewer empty state (Admin badge, self-restrict confirmation).
- sdk-ui-theme-provider: keep the theme table section when the complementary palette is disabled so totalBackgroundColor and subtotalBackgroundColor apply
- sdk-ui-pivot: honor theme totalBackgroundColor and subtotalBackgroundColor in the pivot table (incl. PivotTableNext)
- Fix conversation loading forever when reopened after starting a new conversation
- Fix conversation loading forever when reopened after starting a new conversation
- Fix conversation loading forever when reopened after starting a new conversation

## 11.48.0

Thu, 23 Jul 2026 06:56:19 GMT

### Minor changes

- Add shared calendar-aware date granularity registry in sdk-model (getGranularities, getDateFilterGranularities, classification predicates and standard/fiscal relations) as the single source of truth for granularity lists
- Dashboard export and scheduled export now list both workspace-level and organization-level export templates (merged, deduplicated by ref); add workspace export templates caching decorator mirroring the organization one
- Export templates: IExportTemplate.isInherited via origin meta (sdk-model, sdk-backend-tiger) and the enableExportTemplatesSettingUi feature flag through FeatureHub
- UiButton: linkDimmed variant; UiTooltip: inlineAnchor prop; UiAsyncTable: hideHeader prop and no divider under the last row; UiMenu: size-scoped item line-height; UiIcon: filePptx honours the color prop

### Patches

- sdk-model, sdk-backend-tiger: remove the enableShellApplication_ldmModeler and enableShellApplication_metricEditor feature flags; the LDM modeler and metric editor are now always served as host-application modules

### Updates

- sdk-ui-catalog: Change object types filter label to "Objects"
- sdk-ui-catalog: Remove plus icon from the catalog Create button
- sdk-ui-catalog: Add divider before Delete in the detail actions menu
- sdk-ui-kit: Add first-class `separator` item to `UiMenu`, `UiListbox`, and `UiTabs` actions; deprecate `separatorStaticItem`
- sdk-ui-kit: Remove deprecated `separatorStaticItem` and `isSeparator`; migrate all menus to the first-class `separator` item
- sdk-ui-catalog: Remove unused `ICatalogDetailAction` from public API
- sdk-ui-dashboard: Propagate STRING dashboard parameter overrides through automations (alerts, scheduled exports) and drill; automation dialogs render string chips via `ParameterControl`
- sdk-model: Add `sanitizeParameterValue` and `parameterValueMatchesType` parameter helpers
- sdk-backend-tiger: Preserve string alert parameter values loaded from the backend
- sdk-backend-tiger: Enable `enableParameters` feature flag by default
- sdk-ui-dashboard: Fixed visual regression of dashboard settings button in edit mode.
- sdk-ui-dashboard: Deleted dead CSS code related to legacy dashboard widget buttons.
- sdk-ui-dashboard: Fixed inconsistent styling of dashboard widget buttons, such as "Show as table" button not having background on mobile and similar.
- sdk-ui-dashboard: Fixed incorrect positioning of dashboard widget buttons on mobile. Made sure that the spacing between dashboard widgets is always the same (mobile and desktop).
- sdk-ui-kit: Fixed `<EditableLabel />` text scrolled out of view after editing a value longer than the available width.
- sdk-ui-dashboard: Made sure the editable label adjusts its width as the user edits the dashboard title.
- sdk-ui-dashboard: Truncated long dashboard titles with ellipsis.
- sdk-ui-dashboard: Fixed UI regression of dashboard widget buttons showing in exports.
- sdk-ui-gen-ai: Add support for dashboard GenAI user context setup.
- sdk-ui-gen-ai: Add "Ask About This" feature.
- sdk-ui-catalog: Refactored catalog parameter and metric CRUD to a unified framework.
- sdk-backend-base: Cache and de-duplicate facts service reads (getFact, getFactDatasetMeta)
- Cache and de-dupe measures service reads (getMeasureExpressionTokens, getMeasureReferencingObjects)
- Fix scrolling of filter dialogs: the dimensionality/'out of' attribute pills no longer swallow wheel events; the growing dialog content scrolls in a single common container (MVF dropdown, ranking filter, dashboard MVF configuration panel)
- Extract alerting filter-change reconciliation into useAlertFilters hook (GDP-3167)
- Package alerting threshold field into useAlertThreshold hook (GDP-3167)
- sdk-ui-catalog: Fix Catalog crash caused by crypto.randomUUID being unavailable on HTTP or older browsers.
- Export multi-layer geo charts with each layer as its own sheet (XLSX) or file (CSV) in Analytical Designer and dashboard widget exports.
- sdk-code-schemas, sdk-code-convertors: Enable radar chart in analytics as code
- sdk-ui-ext: fix radar chart property sanitization to strip unsupported cartesian xaxis/yaxis properties
- sdk-ui-ext: fix screen reader announcing internal property keys instead of visible labels for configuration panel checkboxes
- Introduce new feature flag and dashboard setting for Persistent filters accros tabs. This feature enables dashboard filter state to remain active when users switch between dashboard tabs.
- Fix conversation loading forever when reopened after starting a new conversation
- Add workspace-scoped theme and color palette resolution and entities
- sdk-ui-charts, sdk-ui-ext: Allow configuring explicit colors for period comparison measures in the color configuration, with a Reset option in the color picker that returns to the automatically derived color.
- sdk-ui-dashboard: Fix visual polish issues in Key driver analysis dialog.
- sdk-ui-dashboard: Fix metric number format in KDA dialog
- sdk-ui-dashboard: Make the Key Driver Analysis attribute selector popup accessible
- sdk-ui-all: Turn on improved ranking filter by default.
- sdk-ui-charts: Improve screen reader aria-label accuracy for heatmap (row dimension, correct attribute name, proper number format), radar (attribute prefix), treemap (correct dimension order and labels for both flat and segmented), and stacked bar/column charts (consistent measure formatting). Add keyboard navigation for stacked column/bar totals: the stack label is now reachable with Up/Down arrows alongside individual segments, with correct visual focus management and same-column navigation that bypasses Highcharts' geometry-based heuristic.
- sdk-backend-tiger: Invalidate cached settings resolutions on settings writes to fix read-after-write staleness

## 11.47.0

Thu, 16 Jul 2026 06:27:45 GMT

### Minor changes

- sdk-ui-charts,sdk-ui-ext,sdk-code-convertors,sdk-code-schemas: Add per-series line style and weight configuration for line charts

### Patches

- sdk-ui-ext,sdk-ui-kit: Fix OLP share dialog showing Restricted despite share-with-all in workspace hierarchies

### Updates

- sdk-ui-all: Show grantee name and email with userID fallbacks in the object share dialog.
- Conditional formatting (pivot next): drag-to-reorder rules and conditions, inline validations, percent-aware measure value inputs, and attribute value autocomplete
- sdk-ui-dashboard: Add STRING dashboard parameters (free-text filter-bar control, string runtime overrides) behind `enableStringParameters`
- sdk-ui-kit, sdk-ui-dashboard: Fix keyboard focus for parameter filter chips on dashboards and in automation dialogs; keyboard selection now closes the add filter menu and Escape closes only the parameter dropdown instead of the parent dialog
- sdk-ui-dashboard: Fixed inconsistent button sizes when content density is set as 'compact'.
- sdk-ui-gen-ai: Add answer too long feedback reason option
- sdk-ui-kit: Extracted a generalized YamlEditor component.
- sdk-ui-charts: Render all documented distinctPointShapes symbols (star, cross, plus, pentagon, hexagon, octagon, arrow, and the extra triangle orientations) by registering them as custom Highcharts marker symbols, so charts with six or more line series can be assigned unique markers instead of falling back to circle.
- sdk-ui-all: Fix pivot table sorting when conditional formatting is enabled.
- Add Pydantic model generation alongside TypedDict AAC types
- Fix WASM dashboard conversion crypto error and bump datamodel-code-generator floor
- sdk-ui-kit: UiMenu visual improvements
- sdk-ui-dashboard, sdk-ui-kit: Fix wrong spacing below wrapped checkbox labels and align PDF export dialog labels (scheduled and ad-hoc export) for consistency and accessibility.
- sdk-ui-charts: add Mekko (Marimekko) chart visualization type, authorable in Analytical Designer (behind the enableMekkoChart feature flag) and renderable in dashboards and embedded deployments
- Add Null-safe joins (enableNullJoins) setting management at workspace and organization level, including setEnableNullJoins backend service method.
- Add Debug information (enableQueryTags) setting management at workspace and organization level, including setEnableQueryTags backend service method.
- Fix conversation loading forever when reopened after starting a new conversation
- sdk-ui-pluggable-host: Stop showing the "new version available" toast on redeploy. It could trigger an unexpected reload that lost unsaved work and exposed GoodData branding on white-labelled deployments; the redeploy is now only logged to the console.
- sdk-ui-kit: Add aria-checked support to UiButton accessibility config.
- sdk-ui-catalog, sdk-ui-kit: Design QA fixes for Analytics Catalog — place certification badge beside detail title and fix UiAsyncTable suffix icon vertical alignment.
- sdk-ui-kit: Add tabIndex support to UiCertificationIcon to allow disabling focus; sdk-ui-semantic-search: Show certification badge in chatbot search widget
- sdk-ui-gen-ai: Show certification badge in chatbot search results; api-client-tiger: Align AiSearchObject certification fields with chatbot search API
- sdk-ui-kit: Replace span role=button with native button element for the input clear icon to improve accessibility

## 11.46.0

Thu, 09 Jul 2026 07:12:31 GMT

### Updates

- sdk-code-schemas, sdk-code-convertors, sdk-backend-tiger: support catalog attributes (label references) in the ranking filter "Out of" for AAC clone/deploy round-trips, mirroring MeasureValueFilter
- sdk-model: Add `enableStringParameters` settings flag
- sdk-ui-catalog: Author `STRING` parameters in the catalog YAML editor behind `enableStringParameters`
- sdk-model: Add `ParameterType` alias for the parameter definition type union
- sdk-model: Add STRING parameter type, isStringParameterDefinition guard, isValidParameterValue, and getNumberParameterDefaultValue accessor; sdk-backend-tiger: convert STRING parameter definitions
- sdk-ui-kit: Associate parameter value input with its label for accessibility
- sdk-ui-all: Gate custom tooltips behind the enableCustomTooltip feature flag at render time.
- sdk-ui-catalog: Added as-code editor for metrics in workspace catalog.
- Bump `@codemirror/lang-yaml` to 6.1.3 to fix the Enter-indent regression in YAML editors
- sdk-e2e-utils: snapshotAndSaveRecording now takes an options object and exposes generic sanitizeMappings/leakPatterns hooks so consumers (e.g. genAILLM.spec.ts) can redact provider-specific secrets from goodmock recordings without baking that knowledge into this package
- Address PR review follow-ups for useAlertSelectedValues (GDP-3167)
- Extract alerting selected-value derivations into useAlertSelectedValues hook (GDP-3167)
- Consolidate alerting draft-validity into useAlertFormValidation hook
- sdk-ui-all: Introduce OIDC Authentication type for Snowflake.
- sdk-backend-spi/sdk-backend-tiger/sdk-model: add workspace export templates SPI and full CRUD (get/create/patch/delete by ObjRef) on org and workspace export template services, a DEFAULT_EXPORT_TEMPLATE setting, and extend summarizeDashboard with tabId/formatHint plus optional visualizations/filterContext
- Fix conversation loading forever when reopened after starting a new conversation
- sdk-ui-kit, sdk-ui-catalog: Add reusable certification icon to analytics catalog table and detail views

## 11.45.0

Thu, 02 Jul 2026 06:53:13 GMT

### Patches

- Shift+Tab now moves focus backwards out of the attribute filter list of values instead of being trapped in it

### Updates

- sdk-ui-dashboard: Respect slide export setting in the scheduled export attachment picker.
- sdk-ui-dashboard: Drill to dashboard now propagates a parameter left at its default value to the target
- sdk-ui-catalog: Wire parameter dialog help link to the numeric parameters docs
- sdk-ui-gen-ai: Add bullet point rendering for reasoning groups in AI chat
- sdk-ui-gen-ai: Enable semantic search for visualizations dropdown
- sdk-ui-gen-ai: Add support for CTA rendering in alert proposal content
- sdk-ui-all: User management now shows inherited workspaces and data sources.
- sdk-ui-all: Allow catalog attributes in ranking filter's dimensionality.
- Extract alerting dialog submit logic into useAlertSubmit hook (GDP-3167)
- Extract alerting supported-metrics derivation into useAlertSupportedMetrics hook (GDP-3167)
- sdk-ui-kit, sdk-ui-ext: Add a Transfer ownership flow to the object-level-permissions share dialog, letting an editor hand ownership of a catalog object to another user.
- sdk-ui-gen-ai: Add GenAIChatDialogConnected (internal) — a shared connected chat wrapper centralizing object-type derivation, the seeded-question dispatch flow, default link handling and chat-event normalization. The host chat (sdk-ui-pluggable-host) now consumes it instead of duplicating that wiring.
- sdk-ui-pluggable-host: Host-owned GenAI chat is hoisted out of the chrome into the host runtime (HostChat), so the single chat survives a custom remote UI module and stays mounted when the chrome is hidden (embedded/export). Host UI contract: replaces onAiAssistantOpenChange with onChatToggleRequested + onAskAiAssistant, adds updateChatState, and removes the AI-assistant host UI notification variants (the runtime drives the chat directly).
- sdk-ui-pluggable-host: Embedded dashboards now defer to the host-owned GenAI chat instead of mounting their own. The AI-assistant context event carries the chat placement (showassistant left/right) and an embedded flag, and the pluggable mount handle gains onAiAssistantLinkClicked so an embedded app can handle chat link clicks in-app (e.g. open a visualization as an in-place overlay).
- Use server-side sort for export definitions and remove unused insight list comparator (LX-1132)

## 11.44.0

Tue, 30 Jun 2026 12:21:02 GMT

### Patches

- sdk-ui-ext: Add a visible border to color palette swatches so light/white swatches stay distinguishable against the dropdown background.

### Updates

- sdk-ui-dashboard: Recover out-of-range parameter values at execution
- sdk-ui-dashboard: Toast for reset/removed parameters on load
- sdk-ui-dashboard: Warn on out-of-range dashboard parameter value
- sdk-ui-kit: Add warning state (`isWarning`/`warningTooltip`) to `UiControlButton`
- sdk-ui-kit: Inline validation in `ParameterControlDropdown`
- sdk-ui-dashboard: Keep the computed result (and its resultId) for widgets that finish with no data, so consumers such as the AI summary recognize them as computed-but-empty instead of not yet computed.
- sdk-ui-dashboard: Summarize button on widgets is gated in embed mode
- sdk-ui-catalog: Integrate semantic search in catalog
- sdk-backend-spi, sdk-backend-tiger, sdk-backend-base, sdk-backend-mockingbird: Remove the experimental IGenAIService.semanticSearchIndex() method that triggered a workspace metadata reindex. This is a breaking change for callers of that method; semantic search querying is unaffected.
- sdk-ui-gen-ai: Add fallback align points to conversation dropdown
- sdk-backend-base: cache + de-dupe getInsight
- sdk-ui-kit: Re-align the header Smart Search overlay after async locale load by enabling its ResizeObserver (resizeObserverThreshold=0.2), fixing mispositioning when content grows from 0x0 to its final size
- sdk-ui-all: Support ranking filter using catalog metric.
- Freeze automationFilters dep-cruiser allowance to exact-file Phase-3 debt list; add boundary injection test
- Separate scheduled-email create/edit dialog from the dashboard store behind automation contexts and a connector (GDP-3167)
- Separate scheduled-email management dialog from the dashboard store behind automation contexts and the connector (GDP-3167)
- sdk-ui-ext: Show object-permission grantees by name (not id) after a page reload
- Fix UiPopover not closing on outside-click when rendered inside a modal
- Hide catalog item sharing UI from users who can't manage the object's permissions
- sdk-ui-ext: Batch per-label permission writes when adding multiple grantees in the object share dialog
- sdk-ui-pivot: Explain column header keyboard shortcuts via a focus hint on the first column
- sdk-ui-kit: Add UiTooltip accessibilityHidden prop for visual-only tooltips
- sdk-ui-vis-commons: remove unused 'Use to toggle visibility' sr-only text from the legend that was not wired up to any element
- sdk-ui-dashboard: Improve KDA dialog accessibility (labels, aria attributes, return focus)
- sdk-ui-kit: Remove redundant aria-label from UiAsyncTable to fix duplicate VoiceOver announcements
- sdk-ui-ext, sdk-ui-kit: Fix accessibility errors on DropdownControl — add aria-expanded, aria-controls always referencing a valid DOM element, and fix arrow key navigation in the placement dropdown
- sdk-ui-dashboard, sdk-ui-kit: Fix focus order in the My views dialog — move initial focus to the first interactive element on open, and add tabIndex support to Typography
- sdk-ui-dashboard: Fix misleading aria-label on the My views grid when the list is empty — remove navigation instructions when there are no rows to navigate
- sdk-ui-dashboard: Return keyboard focus to delete button after dismissing the delete saved view confirmation dialog
- sdk-ui-dashboard: Fix accessible name of the back button in the My views dialog — change aria-label from generic 'Back to the parent menu' to 'Back to list of saved views'

## 11.43.0

Thu, 25 Jun 2026 06:50:37 GMT

### Patches

- sdk-ui-web-components: fix gd-dashboard-embed silently rendering blank when pluginMode is unset and moduleFederationIntegration is unavailable; now falls back gracefully to static-only loading with an actionable warning
- sdk-ui-charts: Show the Y axis title on line and combo charts when a single regular metric is rendered alongside control (threshold) metrics
- sdk-ui-dashboard: Fix MAX_ZOOM_LEVEL setting not being applied to geochart inside drill-into-visualization modal

### Updates

- sdk-ui-dashboard: Include dashboard parameter filters in the embedded dashboard URL when "Include applied filters" is enabled (previously only attribute and date filters were captured).
- sdk-ui-dashboard: Show active dashboard parameter overrides in the Filters section of slide exports (PDF/PPTX) (previously only attribute, date, and measure-value filters were shown).
- sdk-ui-dashboard: Drill to Insight now inherits dashboard parameter values from the executed (target) insight, so the drill target picks up active parameter overrides even when the source widget is not connected to the parameter.
- Send raw CSV export parameters via AFM execution
- sdk-model: Add `isValidNumberParameterValue` parameter helper
- gdc-catalog: Show inherited organization AI memory read-only in the workspace catalog — composite memory service merging workspace + organization memory, inherited badge/view-only UI, i18n and e2e.
- Add enableOrgLevelAIMemory feature flag for inherited org AI memory
- sdk-ui-kit: Changed default background color of `<UiTabs>` to transparent.
- sdk-ui-catalog: Prevent the Analytics Catalog object-type buttons from being squashed when hovering header items in the pluggable host (preloaded app bundles no longer override the button width).
- sdk-ui-pluggable-host: Wait for the workspace theme to load before rendering content in the host, so the app no longer flashes the default theme before the workspace theme is applied.
- sdk-ui-theme-provider: Prevent the applied theme from being reset when hovering header items in the pluggable host (preloaded app bundles no longer override the theme's CSS variables).
- Add data-testid attributes to export menu items, partial data warning banner, and menu info icon for E2E test stability
- sdk-ui-gen-ai: Key driver analysis can be triggered in ai for metrics with key driver analysis hidden
- sdk-ui-all: Use ui kit buttons in dashboard top bar
- sdk-ui-gen-ai: Hide tool and reasoning messages without summary in ai chat
- sdk-ui-gen-ai: Better support for custom link handling in ai chat
- sdk-ui-gen-ai: Pass locale prop to SemanticSearch components across modules
- fix bug with dashboard tabs going offscreen when resizing the sidebar
- sdk-ui-dashboard: Improve dashboard execution and remove unnecessary API call.
- sdk-ui-all: Conditional formatting for pivot table.
- sdk-ui-all: remove fixed-data-table-2 dependency from ListComponents
- sdk-ui-filters: Fixed excessive height of the date filter dropdown that left a large empty gap below the preset list when only a few presets were configured
- Add shared automation infra: AutomationsContext, connectors, shared filters/utils layer (ExtendedDashboardWidget signatures, no users in context)
- Move widget-owned alert hooks (useCreateAlert, useUpdateAlert, useSaveAlertToBackend) into InsightAlertConfig/hooks
- Migrate alerting create/edit dialog out of _staging into alerting/DefaultAlertingDialog; add AlertingConnector (create/edit only); arm create/edit clean-tree dep-cruiser rule
- Migrate alerting management dialog out of _staging into alerting/DefaultAlertingManagementDialog; extend AlertingConnector to management; arm management clean-tree dep-cruiser rule
- sdk-ui-charts: Fix duplicit labels in bullet chart in integer cases.
- sdk-ui-dashboard: Use true filterLocalIdentifier in filterElementsByDate object as a part of dependent filters feature.
- sdk-ui-all: Remove enableCompositeGrain feature flag, composite (compound) primary keys are now always enabled.
- sdk-ui-all: Remove enableDashboardFilterViews feature flag from codebase.
- api-client-tiger: Add `visualizationObjectCustomParameters` to tabular export request
- sdk-backend-tiger: Round-trip formatted-CSV export parameter overrides
- sdk-ui-dashboard: Reload an insight widget when a parameter changes after it entered the "No data" empty state.
- Update radar chart icons
- Add a permission-level dropdown to the All workspace members row of the object-level-permissions share dialog, so workspace-wide access can be granted as view or view & share
- Show a not-found page instead of a generic error when a catalog object detail returns 404
- Object share dialog shows EDIT-level grants as a read-only "Can edit" label
- Make the share dialog "Manage labels access" panel scroll its label rows so the list and the Cancel/Apply buttons stay fully visible when an attribute has many labels.
- Add object-level permissions share dialog to the analytics catalog detail page, gated by the enableColumnLevelPermissions feature flag
- Simplify the object-level-permissions share controller (no post-write refetch, unified access mutations) and isolate it behind a catalog provider with a lazy-loaded dialog
- Add object-level-permissions share dialog row controls (permission menu, more-options menu, labels-access picker) and dim the modal backdrop
- sdk-ui-gen-ai: Add a data-testid to the agent-switch divider (AgentChangeItem) to support a stable E2E locator.
- sdk-ui-dashboard: Remove DefaultMenu and DrillDialogExport menus focus traps
- sdk-ui-dashboard: Announce to screen readers when the dashboard filter bar auto-collapses (after keyboard focus leaves the expanded filter list).
- sdk-ui-dashboard: Remove the redundant missing-threshold error from the alerting dialog. The error was shown both inline under the threshold field and again in the form-level validation summary; it now appears only inline.
- sdk-ui-pivot: Stop suppressKeyboardEvent from blanket-suppressing non-navigation keys so AG Grid's built-in clipboard shortcuts (Ctrl/Cmd+C copy, Ctrl/Cmd+A select all) work again in the new pivot table.
- Enable the pluggable (hosted) LDM Modeler shell application by default (enableShellApplication_ldmModeler defaults to on).
- sdk-ui-gen-ai: Fix a chat conversation loading forever when reopened after a conversation switch (e.g. the dashboard Summarize flow) cancelled its history load mid-flight; the per-conversation loading flag is now cleared on the conversation that was actually loading instead of whichever one is current.
- sdk-ui-dashboard: Use ui kit menu items in drill select dropdown
- sdk-ui-kit: Stop making UiPopover dialog container focusable
- sdk-ui-kit: improve UiTags accessibility
- sdk-ui-charts: Improve aria-label on Highcharts data points to match tooltip format
- Add aria-pressed to Button and use it in Static/Relative date filter buttons to expose selected state to screen readers
- sdk-ui-kit: Remove misleading popup ARIA attributes from Datepicker input
- sdk-ui-ext: Add accessible label and required state to Custom Tooltip textarea

## 11.42.0

Thu, 18 Jun 2026 07:03:40 GMT

### Updates

- sdk-model: Add `parameters` to alert execution definition
- sdk-backend-tiger: Convert automation parameter overrides (alert execution `parameters` and tabular export `parametersByTab`)
- sdk-ui-kit: Add `iconNode` to `ITab`
- sdk-ui-dashboard: Add workspace parameter editing to alert automation dialogs
- sdk-ui-dashboard: Persist parameter values for scheduled exports
- sdk-ui-dashboard: Validate stale alert parameters when their workspace parameter has been deleted
- sdk-backend-tiger: Add organization-level AI memory items service to the organization genAI service.
- sdk-ui-dashboard: Fixed missing dashboard filters on mobile.
- sdk-ui-kit: add data-testid to WidgetNotice toggle button for E2E test stability.
- sdk-ui-gen-ai: Add support for tool results references in ai chat.
- sdk-ui-gen-ai: Add support for alert proposals in GenAI chat.
- sdk-ui-catalog: Change APIs to public.
- sdk-ui-catalog: Add markdown support in follow-up suggestions.
- sdk-ui-all: Adjusted `HostChrome` to hide the AI Assistant chat element when `hideChrome` is true.
- sdk-ui-theme-provider: Fixed incorrect color value handling in themes.
- sdk-ui-dashboard: In export mode, emit data-export-status="loading" from the very first render (before any dashboard data is loaded), so the exporter gets an early signal that rendering has started. The existing loaded/empty statuses take over once the dashboard is initialized. The behavior is gated behind the enableExportTimeoutFix feature flag.
- sdk-ui-all: Introduce strict flag on ranking filter.
- When an execution reaches a result limit: disable formatted exports (XLSX, formatted CSV, formatted PDF) with an explanatory tooltip in the widget and drill dialog menus, and show a partial-results warning next to the dashboard XLSX export.
- Add Partial results (enablePartialDataResults) setting management at workspace and organization level, including the setEnablePartialDataResults backend service method.
- Collocate alerting dialogs into _staging folder (pure move, preparatory step for separation)
- sdk-backend-tiger: Turn on sidebar resize feature flag by default.
- Add UiAutocomplete, an async paged sectioned combobox primitive
- Refactor UiCombobox internals to compose on kit primitives + add UiFloatingPanel; no public API change
- Add UiGranteeAsyncPicker and async add-grantee dialog primitives
- sdk-ui-kit: introduce UiModalDialog primitive; UiConfirmDialog and UiObjectShareDialog become real modals via Card composition.
- sdk-ui-kit: UiTextInput forwards keyboard, focus, blur and click handlers; a11y mapper emits aria-autocomplete and aria-activedescendant.
- sdk-ui-dashboard: Implement Partial Result warning on Drill modal for enablePartialDataResults setting.
- sdk-ui-kit: Expose the underlying Overlay's onAlign callback as an optional Dropdown prop, forwarding the chosen align point.
- sdk-model: remove feature flag enableIpAllowlistsUi
- sdk-ui-pivot: Apply suppressKeyboardEvent and suppressHeaderKeyboardEvent on the stable defaultColDef so AG Grid no longer logs invalid gridOptions property warnings, without disturbing the growToFit column sizing.
- sdk-ui-pluggable-host: Keep the organization favicon in the host shell when no custom white-label favicon is set, instead of resetting it to a missing /favicon.ico once a module mounts

## 11.41.0

Thu, 11 Jun 2026 11:20:41 GMT

### Updates

- sdk-model: Add `IDashboardExportParameter`, relocated from `@gooddata/sdk-backend-spi` `IDashboardParameterValueOverride`
- sdk-backend-spi: Add `parametersByTab` override field to the non-tabular dashboard export options
- sdk-backend-tiger: Send NUMBER parameter runtime-overrides on ad-hoc PDF/PPTX/PNG/slides exports and apply them on `?exportId=…` load
- sdk-ui-dashboard: Thread effective parameter overrides into the non-tabular export command handlers
- sdk-model: Add `parametersByTab` to `IExportDefinitionDashboardContent` and `IExportDefinitionVisualizationObjectContent`
- sdk-backend-tiger: Carry `content.parametersByTab` on scheduled non-tabular exports (visual/slides/image) as `metadata.parametersByTab` and restore it when reopening
- sdk-backend-tiger: Default `enableExportTemplateSelection` flag to true
- sdk-ui-gen-ai: Enhanced web components and new ai store to support multiple conversations.
- sdk-ui-gen-ai: Enhance GenAI error handling and settings navigation.
- sdk-ui-dashboard: Refine widget filter handling in automation workflows for non widget alerts.
- sdk-ui-all: Add AI embedding support in dashboards.
- sdk-ui-filters: Improve accessibility in measure value filter
- sdk-ui-kit: Improve numeric input
- sdk-ui-filter: Improve attribute filter type switching.
- sdk-ui-all: Do not apply stored filters during drilling.
- sdk-backend-tiger: Properly propagate filter's localIdentifier.
- sdk-ui-all: Enable measure value filters on dashboard by default.
- sdk-ui-gen-ai: Support for agent switching functionality in AI assistant.
- sdk-backend-tiger: Introduce genAI observability service.
- sdk-ui-dashboard: Add `changeParameterValues` command so drill-to-dashboard inherits the source dashboard active parameter overrides
- sdk-ui-all: Implement Partial Result Warning on AD for enablePartialDataResults setting.
- sdk-ui-dashboard: Implement Partial Result warning on Dashboard widget for enablePartialDataResults setting.
- fix filter group mobile view visual
- add row layout variant to ui control button component
- fix filters expanded a11y on mobile, use UiControlButton layout row in filters mobile view
- sdk-ui-kit: prevent UiTags from intercepting key events from a custom add button
- sdk-ui-kit: UiTags overflow popover is now scrollable when it has many tags
- Added organization IP allowlists service (SPI + Tiger implementation), related sdk-model types, and the enableIpAllowlistsUi feature flag.
- sdk-ui-kit: UiTags supports tag icons, a `size` prop, and a custom add-button slot
- sdk-ui-gen-ai: Sync current AI Chat conversation across host navigation
- sdk-ui-pluggable-host: Restore app-specific Help menu links in hosted Modeler/AD header
- sdk-ui-pluggable-host: Restore Workspace settings item in hosted Modeler/AD user menu
- Propagate the pluggable application page-title segment via a documentTitleChanged event on the generic onEvent channel instead of a dedicated onDocumentTitleChange mount callback.
- sdk-backend-tiger: Turn on enableDashboardFilterGroups feature flag by default.
- sdk-ui-dashboard: Propagate execution result limit breaks (partial data due to reached limits) into each widget's execution result state.
- sdk-ui-kit: allow badge after in dialog list item
- sdk-ui-kit: added tooltip when text is too long
- sdk-backend-tiger: Turn on enableSystemAccountFiltering feature flag by default.
- sdk-backend-tiger: Default `enableCustomTooltip` flag to true.
- feat: enable metric editor shell application by default
- White-label the favicon and browser tab title across the pluggable host and standalone apps. The host (sdk-ui-pluggable-host) now owns document.title, composing it as "{application title} - {brand}": the application title comes from the active app's manifest (overridable at runtime via a new onDocumentTitleChange mount callback), and the brand is the organization name when white-labeling is enabled (the GoodData product name otherwise, and omitted when white-labeling is enabled with no organization name set). White-label logo/favicon/apple-touch-icon are applied whenever their URLs are set; the host favicon falls back to the default so a cleared custom favicon resets. Child apps (Analytical Designer, Home) now render their own DocumentHeader/title only in standalone mode so the host owns the title and favicon when they are embedded. Adds onDocumentTitleChange to IPluggableApplicationMountOptions and updateDocumentTitle to IHostUiMountHandle, plus a setDocumentTitle helper on PluggableAppEventsProvider/usePluggableAppEvents so embedded apps can set their per-route page-title segment (used by Home to keep per-sub-route titles such as Workspaces/Settings, and by Analytical Designer to report the open insight title, when embedded).

## 11.40.0

Thu, 04 Jun 2026 07:12:00 GMT

### Updates

- sdk-ui-all: Add systemAccount flag to user management dialogs.
- sdk-ui-dashboard: Remove enableSlideshowExports gating from renderModeAware component, allowing export mode to work regardless of setting.
- dashboards: Send per-tab parameter overrides on tabular export
- sdk-ui-dashboard: Drill overlay inherits the dashboard's parameter override.
- sdk-ui-gen-ai: Improve multi-conversation and improve message handling logic
- sdk-ui-gen-ai: Add label support for catalog items and references-
- sdk-ui-gen-ai: Document and export new conversation related actions.
- sdk-ui-gen-ai: Refactor GenAI store and components for unified state management.
- sdk-ui-gen-ai: Fix of loading existing conversation messages in onThreadLoad.
- sdk-ui-dashboard: Allow resizing the editor sidebar by dragging its right edge; width persists and can be adjusted via keyboard.
- sdk-ui-all: Improve styles and look of measure value filter.
- sdk-ui-all: extend date filter config to cover empty values option.
- sdk-ui-all: Handle missing metric used in measure filter.
- sdk-ui-all: Fix filter context sanitization after tabs localIdentifier change.
- sdk-ui-dashboard: Change way how default tab id is handled to keep it stable
- sdk-ui-all: Send rich text widget content in the GenAI dashboard summary user context.
- sdk-ui-kit: add UiLabelRow, UiLabelChecklistRow, UiLabelsList, UiLabelsPicker, UiPermissionMenu and UiGranteeRowControls @ui components.
- sdk-backend-spi, sdk-backend-tiger, sdk-model: per-object access management for catalog attributes, facts and labels.
- sdk-ui-kit: narrow UiToastIntlValues to Record<string, PrimitiveType> — toast text is plain by contract, so ReactNode interpolation values are rejected at compile time instead of being silently stringified to '[object Object]'.
- sdk-ui-kit: add UiToast @ui component family — UiToastProvider + UiToastsContainer + useUiToast — matching the new @ui conventions (BEM, dataTestId, accessibilityConfig).
- preserve filter groups when duplicating a dashboard via Save As
- propagate current active filter into filter group button when apply all at once mode is active
- fix shifted filter group dropdown position

## 11.39.0

Thu, 28 May 2026 07:19:02 GMT

### Updates

- sdk-ui-dashboard: Enhance alert configuration without insight
- sdk-ui-all: Improve alert and conversation scrolling.
- sdk-ui-all: Custom tooltips support external metric and label references.
- sdk-ui-all: Extend postMessages via measure value filter handling.
- sdk-ui-filters: Improve mobile view of measure value filter.
- sdk-ui-semantic-search: Respect new UI paths correctly.
- sdk-ui-kit: Improve menu focus behavior and scrolling logic
- sdk-ui-kit: add UiTextInput, UiRadio, UiRadioRow and UiAvatar @ui components.
- sdk-ui-kit: add UiGranteeAvatar, UiGranteeRow, UiObjectShareDialog, UiAddGranteeScreen and UiGeneralAccessRadio @ui components.
- sdk-ui-dashboard: Allow to specify granularity on Dashboard Measure value filters.
- fix filter group ui design issues

## 11.38.0

Mon, 25 May 2026 12:28:55 GMT

### Updates

- sdk-ui-dashboard: Unify reset button to also reset parameters
- sdk-ui-dashboard: Add spacing for parameter chips in filter bar
- sdk-ui-charts: Prevent browser freeze when stacked column or bar charts have too many series.
- sdk-ui-dashboard: add cancellation support for KDA change analysis
- sdk-ui-dashboard: updated styles and design for reasoning
- sdk-ui-gen-ai: change autocomplete to trigger only using @
- sdk-ui-all: Align automations filter types. Better handling of insight MVF.
- move alerting, scheduledEmail, automationFilters under presentation/automations/
- sdk-ui-kit: Add UiErrorPage component to render consistent 404 errors across all apps, integrate.
- sdk-ui-all: Add Dashboard Measure value filters into Filter Groups
- Fix closing of filter group on filter cancel btn and aria label on lined filters icon
- make screen reader read the full text in ShortenedText component
- sdk-ui-pluggable-application-model: use correct settings object based on workspace availability

## 11.36.0

Thu, 21 May 2026 06:58:44 GMT

### Updates

- feat: introduce gd-dashboard-embed and gd-insight-embed as the primary web component tags for new property-first embeds, bringing plugin-capable dashboard embedding, command APIs such as refresh and runtime filter replacement, and better per-embed context isolation for scenarios with multiple components or different backends, while keeping gd-dashboard and gd-insight working as compatibility tags for existing integrations
- feat: add insightIsHidden helper re-export from sdk-model
- feat: enhance API with Anthropic support, update cleint based on server api spec
- sdk-ui-dashboard: Add `selectParameterResetValueByRef` for mode-aware Reset link in parameter chip dropdown
- sdk-ui-dashboard: Filter views now capture dashboard parameter values and restore them when applied.
- sdk-ui-dashboard: Capture and apply runtime parameter overrides in dashboard share links
- sdk-ui-catalog: Hide `Create > Parameter` for users without `canManageProject`
- sdk-ui-ext: Removed `enableImprovedAdFilters` feature flag.
- sdk-backend-tiger: Removed `enableEmptyDateValuesFilter` feature flag.
- fix: update AI Assistant accessibility related issues
- sdk-ui-gen-ai: repair thread clear logic without multiple conversations
- sdk-ui-semantic-search: improve semantic search no-results and error presentation
- sdk-ui-gen-ai: add conversation renaming support
- sdk-ui-gen-ai: reimplement new version of suggestions
- sdk-ui-gen-ai: adjust suggestions logic, styles, and error handling
- sdk-ui-gen-ai: add level callbacks for menu navigation, accessibility repairs
- sdk-ui-dashboard: Sanizite widget ignoreFilters after MVF removal.
- sdk-ui-all: New version of AnalyticalDashboard object to remove redundant root props.
- Remove legacy automation variants
- sdk-backend: Batch reference lookup using `IdentifierRef`
- sdk-ui-dashboard: Load metric parameter refs before widget execution
- sdk-ui-all: add Radar Chart visualization with configuration panel
- sdk-ui: typo in Manage workspace permission description
- fix: Dashboard auto-derives isWhiteLabeled from org WHITE_LABELING setting
- sdk-ui-dashboard: add radar chart support to alerting dialog bucket configuration
- sdk-ui-all: Support measue value filters in drilling.
- sdk-ui-all: Support Dashboard and Insight Measure value filters on Drill to url.
- remove implicit drill to url feature flag
- Fix a11y issues in filter groups, keyboard nav, aria attributes, roles
- Add new feedback endpoint for new new agentic

## 11.35.0

Thu, 14 May 2026 07:11:19 GMT

### Updates

- sdk-code-convertors: Map AAC text_filter to the AFM matchAttributeFilter / arbitrary positiveAttributeFilter / negativeAttributeFilter in buildAfmExecution, so text filters created by the AI Assistant are honoured at execution time.
- sdk-ui-gen-ai: Remove enableLlmEndpointReplacement feature flag and the legacy LLM endpoint code path; the provider mode is now the only supported behavior.
- fix: preserve isHidden/isHiddenFromKda on insight and metric save
- sdk-model: Add per-tab `IDashboardTab.parameters`; deprecate root `IDashboard.parameters`
- api-client-tiger: Add `ITigerDashboardTab.parameters`
- sdk-backend-tiger: Read/write per-tab `parameters`; V1 root fallback only when no tab declares any
- sdk-backend-tiger: Prevented creating new orphaned filter contexts on FE.
- sdk-gen-ai: add support for generating conversation titles
- sdk-ui-gen-ai: sanitize filter IDs in backend chat conversion
- sdk-ui-gen-ai: implement conversation drag and drop using native browser DnD across pinned and rest sections
- sdk-ui-gen-ai: refactor drill state management by replacing useDrillState hook with DrillState component and integrating it into ConversationVisualizationContent
- sdk-ui-dashboard: Support measure value filter in saved views.
- sdk-ui-all: Add support of measure value filter in scheduling.
- sdk-ui-dashboard: Propagate measure value filter to KDA.
- Fix yamlDatasetToDeclarative emitting reference.type='fact' for APPROXIMATE_COUNT aggregated facts against attribute targets (CQ-2147)
- sdk-ui-gen-ai: build shell-host setting URLs in the AI chat when enableShellApplication is on, so the "Change LLM model" link lands on /organization/settings/workspaces/{id}/configuration with the #/ai/change-llm-model deep-link intact
- sdk-model, spi-backend-spi: move ISettings related types from spi to model

## 11.34.0

Thu, 07 May 2026 08:01:24 GMT

### Updates

- sdk-ui-dashboard: End-to-end dashboard parameters (active mode)
- sdk-ui-dashboard: Delete dashboard parameter via drag-to-delete zone
- sdk-ui-kit: Add `UiControlButton`, `ParameterPicker`, `ParameterControlButton`, `ParameterControlDropdown` (all `@internal`)
- sdk-ui-filters: Refactor `AttributeFilterDropdownButton` to wrap kit `UiControlButton` (public API unchanged)
- sdk-ui-dashboard: Restore styles for the Add Filter menu
- sdk-ui-kit: `UiCombobox` close popup on blur
- sdk-ui-kit: repair combobox focus management
- sdk-ui-kit: add `allowSearch` support for `UiAsyncTable` for showing filtering
- sdk-ui-kit: `UiDrawer` supports header and disabling of backdrop, add new icons
- sdk-ui-kit: `UiCombobox` repair and unify behaviour with creatable options
- sdk-ui-gen-ai: support of multiple conversations hidden under FF
- Added SDK Backend AI Usage Limits setting
- sdk-ui-all: Introduce Measure Value Filter on dashboard
- CQ-2320: round-trip aggregate-aware LDM shapes (AUXILIARY datasets, HLL data type, APPROXIMATE_COUNT aggregation) through WASM AAC convertors
- sdk-ui-all: Update Measure Value filter on dashboard edit mode

## 11.32.0

Thu, 30 Apr 2026 06:59:15 GMT

### Updates

- sdk-ui-catalog: Decouple parameter mutations from the catalog feed and wire providers for standalone detail usage.
- Tokenize {parameter/...} in metric MAQL expressions
- Add insight parameter values
- sdk-model: Expose `id` on `ISemanticQualityIssue`
- sdk-ui: Fix `useDebounce` to cancel pending callbacks when the component unmounts or delay changes, preventing potential side effects after unmount.
- sdk-ui-kit: Edited `<EditableLabel />` to allow for proper renaming of analytical designer buckets.
- sdk-ui-gen-ai: add suggestion handling and organization knowledge document APIs
- sdk-ui-gen-ai: adjust textarea and label dimensions for consistent styling
- sdk-ui-gen-ai: add pagination support for conversation queries in chatbot
- sdk-backend-tiger: update GetConversations endpoint to support new AiConversationListResponse structure
- sdk-ui-gen-ai: refactor client logic for new response format and simplify conversation reset flow.
- sdk-ui-all: add structured error handling and localized messages for semantic search and GenAI metadata sync states
- feat(sdk-ui-all): Added `as` and `isDisabled` to UiLink
- fix(sdk-ui-kit): Improved styling of disabled UiLinks.
- sdk-backend-tiger: Use correct file name for debug output.
- sdk-ui-all: Introduce dashboard MVF in model and converters.
- sdk-ui-all: Improved insight picker and small UX improvements
- Fix filter group grid accessibility roles structure
- sdk-ui-all: enable enableShellApplication by default

## 11.31.0

Thu, 23 Apr 2026 06:53:35 GMT

### Updates

- sdk-ui-kit: improve accessibility for dialog
- sdk-ui-gen-ai: enhance error handling with trace ID support in GenAI components
- sdk-ui-gen-ai: add support for OpenAI model version checks
- sdk-ui-gen-ai: enhance visualization error handling and reporting
- sdk-ui-dashboard: Fix handling of text filters in group.
- chore: Migrate import sorting rules to oxfmt
- fix a11y issue, two levels of focus in filter groups
- Fix tooltip for long titles of filter inside filter group
- Fix dashboard reload crash ("plugins is not iterable") when references are not yet loaded in Redux state.

## 11.30.0

Thu, 16 Apr 2026 06:23:45 GMT

### Patches

- sdk-ui-gen-ai: Fix KDA window not opening

### Updates

- sdk-ui-dashboard: Add template selection for slides exports.
- sdk-backend-*: Replace `updateParameterMeta` with `updateParameter` method in the workspace parameters service.
- sdk-ui-catalog: Introduce edit flow for parameter object type in the catalog.
- sdk-ui-catalog: Introduce `deleteParameter` method in the workspace parameters service.
- sdk-ui-catalog: Introduce delete and duplicate flows for parameter object type in the catalog.
- sdk-ui-dashboard: Added the ability to rename dashboard tabs by double-clicking.
- sdk-ui-kit: introduce customizable search placeholders in `UiAsyncTable` for better UX
- sdk-ui-catalog: add error handling for Quality Score Card components
- sdk-code-convertors: repair of converting pop and pp filters
- sdk-ui-gen-ai: improved title and measure identifier resolution
- sdk-code-convertors: add context-aware error handling across conversion funcs
- sdk-ui-all: Turn on text filters by default.
- Use narrowed JSON Schema for Python type generation
- fix(sdk-ui-geo): trigger onDataView callback, fix onExportReady callback.
- gdc-dashboard: migrating AI summaries to conversation flow
- Add new test ids for agent e2e tests

## 11.29.0

Fri, 10 Apr 2026 11:31:09 GMT

### Updates

- sdk-backend-tiger: Fix custom fiscal prefix lost when format locale is unsupported. Add Vietnamese, Indonesian, and Thai locale support for date formatting.
- sdk-backend-*,sdk-model: Introduce `parameter` metadata object support.
- sdk-ui-catalog: Introduce loading and creation flow for parameter object type in the catalog.
- sdk-ui-gen-ai: enhance bucket mapping for pivot table support
- sdk-ui-gen-ai: add and check support for anomaly detection in new chatbot
- sdk-ui-gen-ai: add "What-If" scenario support in conversations
- sdk-ui-gen-ai: introduce KDA support in new GenAI conversations
- sdk-ui-gen-ai: support seasonal forecasts in chart config mapping
- sdk-ui-gen-ai: update clustering configs and update scatter plot mapping
- sdk-backend-tiger: Feature flag enableCustomizableCsvDelimiter true by default.
- sdk-ui-filters: Mobile view for text filters.
- sdk-ui-all: Allow text filters as parent for others.
- sdk-ui-dashboard: Prevent crash when text filter used as parent.
- sdk-ui-all: Support text filters in drilling.
- sdk-ui-dashboard: Commands to better support text filters.
- Add generated Python TypedDict types from AAC JSON Schema
- add ENABLE_AI_ON_DATA toggle for organization settings
- fix(sdk-ui-geo): update opacity and highlight selected point(s) when cross-filtering
- Update minimal node to 24.12.0
- chore: Migrate vitest plugin to oxlint

## 11.28.0

Thu, 02 Apr 2026 12:48:18 GMT

### Updates

- Add @gooddata/sdk-code-schemas package
- Expand sdk-code-schemas and sdk-code-convertors API surface
- fix colorConfig.disabled inversion and source measure filter lookup
- Migrate code-convertors package into gdc-ui as SDK lib
- sdk-ui-dashboard: Fix automation error message for missing widget.
- sdk-ui-dashboard: Fixed recipient limit not respecting UnlimitedAutomationRecipients entitlement.
- sdk-ui-kit: Fix description panel icon shrinking.
- sdk-ui-kit: Introduce new `externalLink` icon
- sdk-ui-kit: Fix `UiMenu` icons shrinking.
- Introduce `enableParameters` feature flag.
- sdk-ui-kit: Introduce new `parameter` icon.
- sdk-ui-dashboard, sdk-backend-tiger, sdk-ui-ext: Reduce dashboard runtime console log noise.
- sdk-ui-all: adapt codebase to use updated visualization structure, use sdk-code-convertors for visualisation
- sdk-ui-gen-ai: fixed Save as New so the entered name is consistently saved and the UI properly clears the saving state when the operation completes.
- sdk-ui-catalog: replace dropdown menu with button in QualityScoreCard
- sdk-ui-gen-ai: update logic to ensure proper handling for both conversation and thread modes to ensure for backward compatibility
- Preserve export metadata, including selected tab, in PDF and PPT dashboard exports.
- sdk-backend-tiger: Added tiger-specific functions proxy and factory to SDK.
- sdk-backend-spi: Switched to new file uploading endpoints for AI knowledge.
- sdk-ui-all: Consider allowed selection type when working with filters.
- sdk-ui-all: Introduce configuration of text filter and improve its design.
- sdk-ui-all: Change default selection type behavior and other text filter improvements.
- sdk-ui-geo: for custom viewport, prefer bounds over center/zoom.
- sdk-ui-geo: improve accessiblity, add configuration options for basemap, add support to render sprite icons instead of circles for pushpins - static or based on geo icon label values.
- sdk-ui-dashboard: Introduce new Text Filters on Key Driver Analysis.
- sdk(gen-ai): AI Summaries from hamburger menu
- Add playwright tests for new new agentic ui

## 11.27.0

Thu, 26 Mar 2026 07:00:37 GMT

### Updates

- sdk-ui-all: Custom delimiter in CSV exports.
- sdk-ui-kit: Fix insight list item lock icon wrapping and add lock icon to description panel tooltip.
- sdk-ui-dashboard: Add back loading of filter views in export mode.
- sdk-ui-dashboard: Preserve dashboard attribute filter parent fields when converting to SDK filter.
- sdk-ui-filters: Removed `enableFilterAccessibility` feature flag.
- add data-testid in sdk-ui-kit and sdk-ui-filters for Playwright e2e tests
- sdk-ui-all: implementation and support of new agentic approach in chatbot
- sdk-ui-pivot: Bump aggrid version to 35.1.0.
- sdk-ui-dashboard: Use correct filter name in toooltip.
- sdk-ui-all: Support text filters in dashboard component.
- sdk-ui-all: Automation trigger.
- chore: Remove cypress lint variants from eslint-config and oxlint-config
- fix attribute filter focus retention inside filter group
- sdk-model, sdk-ui-theme-provider: Add abilty to theme application header (as an alpha feature)
- sdk-ui-dashboard: Do not sanitize attribute when drill to URL is enabled and drill down disabled to allow drill to URL to still work
- sdk-backend-spi: Introduce SPI for user data filters management

## 11.26.0

Thu, 19 Mar 2026 07:54:08 GMT

### Updates

- sdk-ui-all: Grand totals position in exports.
- sdk-backend-tiger: Parallelized independent API calls in `getSettingsForCurrentUser()` to reduce initial load time.
- sdk-ui-dashboard: Skip loading automations, notification channels, and filter views in export mode to reduce dashboard export render time.
- sdk-ui-gen-ai: different aproach of determining configured llm
- sdk-ui-semantic-search: added `useHybridSearch` hook for combining keyword and AI-powered semantic search.
- sdk-pluggable-application-model: Added currentApplicationScope to the platform context.
- Add more viewport configuration options for geo charts.
- sdk-backend-spi: Support for geo collections management.
- sdk-ui-filters: Improve handling of labels change in AF.
- sdk-ui-kit: Update Indigo icon font - add WOFF2, remove legacy formats (EOT, TTF, SVG).
- sdk-model: Introduce experimental pluggable application registry.
- sdk-pluggable-application-model: extend organization permissions
- sdk-ui-catalog: Extend drill filter config for drill to dashboard and drilldown.
- Fix search widget disappearing after reloading page

## 11.25.0

Thu, 12 Mar 2026 11:37:55 GMT

### Updates

- sdk-ui-dashboard: Updated "Learn more" docs link in metric filter.
- sdk-ui-kit: back button have property disabled
- sdk-backend-tiger: Turn on FF for Crate and Athena data source by default.
- sdk-ui-kit: Add minWidth prop to UiMenu
- sdk-ui-dashboard: Fixed page crashing when reloading the plugins.
- sdk-ui-semantic-search: support include and exclude tags in semantic search
- fix: sdk-ui-all: Improve text filters. Change textual representation of negative attribute filter.
- Dashboard now supports customizing the Drill Dialog Export dropdown through DrillDialogExportDropdownComponentProvider.
- Add data-testid attributes for drill filters config sections and submenu header
- sdk-ui-all: Add geo collections support.
- sdk-backend-tiger: Set enableNewScheduledExport feature flag default true.
- sdk-ui-dashboard: Introduce experimental dashboard layout density setting

## 11.24.0

Thu, 05 Mar 2026 08:43:40 GMT

### Updates

- sdk-ui-kit: Add FileUpload suite of components and utilities
- sdk-ui-dashboard: Fix race condition in dashboard title when saving.
- sdk-ui-dashboard: Apply schedule filters to all dashboard tabs.
- sdk-ui-pivot: Fix initial column width sync.
- sdk-ui-dashboard: Hidden attribute filters set to 'All values' are no longer shown in alert and schedule email notifications.
- sdk-model: Add `isAllValuesAttributeFilter` utility.
- sdk-ui-catalog: Add certification icon to analytics catalog table column.
- sdk-ui-catalog: Add certification tab to catalog detail.
- sdk-ui-kit: Add new certification icon.
- sdk-backend-tiger: Implementation of API related to LLM provider management.
- sdk-ui-catalog: lineage view implementation
- sdk-ui-all: Implement anomaly detection in gen ai chat
- sdk-ui-gen-ai: support clustering and SCATTER chart in gen ai
- sdk-ui-catalog: add certifiedBy field to certification details in catalog items
- sdk-ui-catalog: update design of lineage
- sdk-ui-dashboard: repair of crash when selectiong anomaly detection in alerts
- Added what-if analysis in AI Assistant UI
- Added support for metrics definitions override in visualizations
- sdk-ui-dashboard: Use global IDs when converting MVF dimensionality for alerts
- sdk-ui-all: Introduce new modes of attribute filter component.
- sdk-embedding: Support text filters in embedding.
- sdk-ui-all: Allow to hide total count in list.
- sdk-ui-filters: Improve date filter UI on mobile.
- sdk-ui-dashboard: Fix measures in alert definition.
- sdk-ui-catalog: Adding inlineTextGenerator
- sdk-ui-filters: Introduce All condition to new text filters.
- Fix filter group vertical alignment
- sdk-ui-ext: allow filtering of insights by include/exclude tags, same as catalog items
- sdk-ui-dashboards: Added new filter select subview in dashboard drill to insight configuration, allowing user to select filters transfered to the target visualization.
- analytics-catalog: add title generation to the object detail
- Added tredning and recommended objects to analytics catalog
- Fix crashing trending tab in analytics catalog

## 11.22.0

Thu, 19 Feb 2026 10:02:57 GMT

### Updates

- sdk-ui-dashboard: Fix drill modal width override by increasing drill dialog selector specificity.
- sdk-ui-gen-ai: Add forecasting support to AI assistant.
- sdk-backend-tiger: Transform compound filters for Tiger
- sdk-ui-filters: Move date filter exclude checkbox at the end of the form and hide if not applicable.
- sdk-ui-dashboard: Introduce empty values date filter configuration.
- fix unexpected closing of filter group and fix stuck filter group in loading state
- fix filter group loading UI
- bugfix, space key is not propagated to attribute filter search within filter group
- sdk-ui-ext: Implicit URL drill can be configured for every vis type in AD, associated feature flag has been enabled by default
- "gen-ai: Add AI-generated catalog description flow and Tiger support updates"

## 11.21.0

Thu, 12 Feb 2026 18:33:21 GMT

### Updates

- sdk-ui-filters: Accessible date filter with calendar tabs.
- sdk-ui-charts: Fix `Repeater` `growToFit` sizing.
- sdk-ui-gen-ai: accessibility repair on visualization menu
- api-client-tiger: Introduce new type of attribute filter.
- sdk-ui-pivot: Fix conditional formatting for null values.
- sdk-ui-ext: Persist grand total position.

## 11.20.0

Thu, 12 Feb 2026 08:00:41 GMT

### Updates

- Remove the last-child dependency so the show-all button is placed consistently and hidden only on small screens.
- sdk-ui-all: brace-expansion vulnerability fix
- sdk-ui: Add a React hook `useDebounce` that returns a stable debounced callback function.
- sdk-ui-pivot: Fix Pivot Table column width not persisting correctly.
- Upgrade @gooddata/fixtures@3.3.11
- sdk-ui-kit: added component for breadcrumb
- sdk-ui-dashboard: redesign of KDA dialog
- sdk-ui-kit: breadcrumb component redesign
- sdk-ui-dashboard: new alert trigger mode and interval duration selector in alerts
- sdk-ui-gen-ai: autocomplete in chatbot is clipped in additional description
- sdk-ui-all: prevent parent scroll when child scrollable area reaches end
- sdk-backend-all: Change getSettings to resolved API
- feat(sdk-backend-tiger): Decouple sdk-model and tiger types.
- Fix implicit drill to url default setting logic and AD save button enabling logic
- sdk-ui-filters: Defer MVF dimensionality catalog loading until picker opens and optimize catalog item picker data loading to not fail on too large requests
- sdk-ui-kit: Introduce SCSS variables with hardcoded colors for catalog item types icons and use them instead of hardcoded colors everywhere in the code across our libs and apps.

## 11.19.0

Fri, 06 Feb 2026 10:30:03 GMT

### Updates

- sdk-ui-all: Calendar tabs accessibility.
- sdk-ui-filters: Fix `DateFilter` state synchronization issue.
- sdk-ui-filters: Ensure `DateFilter` button label updates when `Exclude current period` adjusts a named `relativePreset`.
- Upgrage test fixtures to v3.3.5
- sdk-ui-catalog: improved status handling for semantic quality check when model updates are in progress
- sdk-ui-dashboard: disable date selector in KDA if there are no period available
- sdk-ui-kit: accessibility improvements for combobox
- sdk-ui-dashboard: option to allow override of automatic overly controller detection, disable this on dashboard
- sdk-ui-kit: table menu can be also opened on top direction if there is no space below.
- sdk-ui-kit: attribute popup can be setup by accesible config
- sdk-ui-all: accesibility updates to kda flow from dashboard
- sdk-ui-kit: added new icon "click"
- sdk-ui-dashboard: update design of kda dialog
- sdk-ui-dashboard: update the styling of the KDA floating bar
- sdk-ui-kit: add new variable into theme
- sdk-ui-kit: Allow setting fullWidthButton to UiDropdown
- sdk-ui-all: Added support for dashboard summaries.
- sdk-ui-dashboard: Feature flag enableFiscalCalendars set to true by default
- @gooddata/sdk-ui-all: all dropdowns migrated to new virtualized list implementation. Paging changes for dropdowns.
- add support for custom geo collection in AD
- Add CrateDB data source type support
- Respect null value in max zoom level for geo charts, null means unrestricted zoom level.
- chore: Replace eslint-plugin-import with eslint-plugin-import-x
- chore: Use project service in eslint
- chore: Remove tsOverride from eslint-config
- chore: Upgrade eslint-config to emit eslint v9 flat config
- chore: Decouple eslint and prettier
- chore: Move @gooddata/stylelint to this monorepo
- Fix enabled save button in AD when nothing changed in Drill to URL interactions config
- Show Drill to URL checkbox in table chart only
- Fix duplicated same URL drills in dashboard view mode
- sdk-ui-ext: sanitize dimensionality of metric value filter during drilling by migrating attributes identified by local id to obj ref when a linked attribute is removed from the insight buckets
- sdk-ui-charts, sdk-ui-pivot: feature flag enableDrillMenuPositioningAtCursor has been removed
- update fixture to 3.3.10

## 11.18.0

Thu, 29 Jan 2026 08:15:37 GMT

### Minor changes

- Promote the MapLibre-based geo charts (GeoChart/GeoAreaChart/GeoPushpinChart) to the public API, add documentation for the new geo chart types and layers, keep the legacy MapBox-based pushpin implementation available as LegacyGeoPushpinChart for now.

### Updates

- sdk-ui-dashboard: Fix toast visibility when KDA is minimized.
- sdk-ui-kit: Stabilize `UiButtonSegmentedControl` styling and add `layout="fill"` story coverage.
- sdk-ui-ext: disable key driver analysis for a specific metric in visualisation
- sdk-ui-all: Allow set hidden from KDA on metric in catalog, reflect this option in visualisation when adding metric to bucket
- sdk-ui-catalog: fix converting of object type for analytical catalog
- sdk-ui-all: Add support for measure value filter with multiple conditions.
- sdk-ui-filters: Improve handling of multiple conditions to prevent excessive height of content.
- Implement more features into Filter Groups like customazibility, mobile view, dependant, hidden and locked filters
- Use `application/json` in request headers instead of vendor-specific `vnd.gooddata.api+json`
- sdk-ui-filters: Do not display metric filter migration message needlessly when All operator is selected.
- sdk-ui-filters: Allow application of metric value filter with ranking value filter if a feature flag is enabled.

## 11.17.0

Thu, 22 Jan 2026 10:30:55 GMT

### Patches

- Fix Key Driver Analysis date formatting by normalizing server patterns to ISO week tokens.

### Updates

- sdk-ui-dashboard: Initialize new dashboard with default calendar.
- Fix `AppHeader` responsive measurement.
- sdk-ui-kit: Fix mobile `UiDrawer` layout to render full-width.
- sdk-ui-kit: Add `role` attribute to `Separator` component.
- sdk-ui-kit: Export `UiAsyncTable` menu column widths constants.
- sdk-backend-tiger: Fix missing attribute tags in Tiger metadata conversion.
- sdk-ui-gen-ai: Add tooltip for close button in AI assistant.
- sdk-ui-catalog: Fix catalog semantic quality gating for users without AI Assistant permission.
- sdk-client-tiger: Use PATCH endpoints for `attribute` and `fact` metadata updates.
- sdk-ui-kit: Add support for `data-testid` attribute to `Dialog` component.
- sdk-ui-dashboard: Add `data-testid` attributes to `KdaDialog` component.
- sdk-ui-all: Support anomaly detection in line visualization
- sdk-backend-tiger: add isLocked into memory item
- sdk-ui-catalog: Design changes and repairs based on latest design reviews
- sdk-ui-kit: New button component for copy paste content into clipboard
- sdk-ui-gen-ai: update fullscreen experience of ai chatbot
- sdk-ui-gen-ai: update markdown styling in chatbot messages
- Added support for tables in AI Asisstant response
- sdk-ui-kit: Enhance dropdown accessibility props.
- sdk-ui-dashboard: Add settings to tabular pdf scheduling option.
- sdk-ui: Extend dashboard url builders to accept isEmbedded option. Switch to single object argument.
- Add Amazon Athena data source support
- chore: Rename various @internal, @alpha and @beta interfaces to conform with naming standards (added I to start of names)
- chore: Remove barrel files from all packages
- Integrate new FilterGroup into a dashboard
- sdk-ui-filters: Allow metric value filter in headline visualization type and empty insights
- sdk-ui-ext: Enable enableImprovedAdFilters by default
- sdk-ui-gen-ai: Merging reasoning thoughts under steps
- sdk-ui-gen-ai: Change the logic for handling multiple interaction IDs in the assistant message stream.

## 11.16.0

Thu, 15 Jan 2026 09:13:41 GMT

### Patches

- Fix Key Driver Analysis date formatting by normalizing server patterns to ISO week tokens.

### Updates

-   - sdk-ui-ext: Introduce TypeScript strict mode.
- sdk-ui-kit: Fix `UiAsyncTable` tab stop when there are no sortable columns in the header.
- sdk-ui-kit: Make `EditableLabel` accessible by keyboard.
- sdk-ui-kit: Restore focus on `UiDrawer` close and add `returnFocusTo` option.
- sdk-ui-catalog: Enhance Analytics catalog and AI memory accessibility.
- AI assistant chat dialog status is stored in localStorage and use it to restore the dialog state when user render it in another app.
- Improved error state in Key Driver Analysis dialog with trace id and details
- sdk-ui-all: Upgrade CodeMirror to support ai assistant autocomplete hints accessibility
- sdk-ui-ext: add support for key driver analysis visibility to be configurable per visualization
- KDA respects tiering (includeObjectsWithTags, excludeObjectsWithTags)
- sdk-ui-gen-ai: Memoize drillable items to avoid unnecessary re-renders
- sdk-ui-gen-ai: Align chatbot error messaging design with other apps
- sdk-ui-dashboard: Remove the “Select all” checkbox from the attribute picker
- sdk-ui-kit: Setting testid on each UIListbox item is now supported.
- Add Analytics as Code (AAC) API support
- Expose AAC APIs via top-level api-client exports
- sdk-backend-tiger: Add support for fiscal granularity patterns
- sdk-ui-all: Fiscal calendars in date filter respecting settings.
- Keep measure value filters in more scenarios.
- Change handling of mesure value filter when switching vizualization type.
- sdk-ui-pivot: Enable image rendering in pivot table cells.
- sdk-ui-dashboard: Fix insight properties sync in drill dialog.
- sdk-ui-kit: Enhance Input component accessibility by providing proper prefix and suffix aria labels.
- sdk-ui-kit: Extend accessibility props in UiIcon component.
- sdk-ui-dashboards: Introduce disabled drill option e.g. for cases when drill to url attributes are missing
- Changed: Feature flag enableDashboardTabs has been removed
- sdk-ui-dashboard: Allow to hide 'Add Tab' button in dashboard edit mode
- Add FilterGroup component to sdk-ui-filters
- sdk-ui-filters: Shorten the long preview text in metric filter, align the preview with UX designs.
- sdk-ui-filters: Fixed date dataset dropdown clipping issue in mvf attribute picker (use overlay instead of absolutely positioned div)
- sdk-ui-charts, sdk-ui-dashboards: Open dashboard drilldown menu at the position of the click, not in the center of the insight
- sdk-ui-dashboard: Fix insight elements DOM order according to a11y findings. Visually unchanged.
- sdk-ui-gen-ai: Updating the logic for reasoning completion.

## 11.15.0

Thu, 08 Jan 2026 08:13:01 GMT

### Updates

- sdk-ui-filters: Add testable support for fiscal calendars.
- sdk-ui-charts: Introduce typescript strict mode.
- sdk-ui-kit: Add new `shrink` icon.
- sdk-ui-dashboard,sdk-ui-gen-ai: Introduce async Key Driver Analysis UX flow.
- sdk-ui-kit: Show `UiCombobox` `creatable` option only for multiple non-exact matches.
- Improved AI Assistant responsiveness on small screens by fixing chat overlay width, preventing mobile overflow, and restoring the mobile trigger button.
- sdk-ui-kit: Prevent jumping when scrolling UiPagedVirtualList.
- sdk-ui-filters: Allow dimensionality override in measure value filter.
- sdk-ui-filters: Fix Metric Value Filter's Apply button to being disabled when operator is ALL but dimensionality has changed, and fix blue backward compatibility message showing incorrectly after explicitly setting filter to ALL
- chore: Upgrade typescript to 5.9.3
- Add data-testId for search bar of mvf picker
- Changed: Feature flag enableChartAccessibilityFeatures has been removed.
- sdk-ui-filters: Add explanation message to metric value filter body to filters that have not been migrated to use dimensionality
- sdk-ui-loaders: Fix dashboard plugin loader to support both named and default exports from plugin entry point, restoring backward compatibility with plugins built before the 'Ban default exports' change
- sdk-ui-geo: Add support for measure drilling
- revert Crowdin structure to investigate blocker

## 11.14.0

Thu, 18 Dec 2025 07:14:24 GMT

### Updates

- sdk-model: Extend `IDataSetMetadataObject` with optional `isLocked` property.
- sdk-backend-tiger/spi: Add `getDataset()`, `updateDatasetMeta()`, and `getDatasetsQuery()` methods to the `IWorkspaceDatasetsService` interface. Introduce the `IDatasetsQuery` interface and its `DatasetsQuery` implementation.
- sdk-ui-catalog: Date datasets can now be managed and displayed directly in the catalog.
- sdk-model: Expose `attributes` property on `IDataSetMetadataObject` and introduce `IDataSetAttributeMetadataObject` type.
- sdk-ui-catalog: Show dataset date granularities in Analytics Catalog detail tab.
- sdk-ui-catalog: Add tooltips to catalog object type indicators.
- upgrade test fixture change primary attribute state to state_code
- Added feature flag and setting to configure aggregated data sharing with LLMs
- sdk-ui-kit: Introduce the UiDropdown component.
- Fix currency format presets and SDK translation integration
- sdk-ui-pivot: Fix formatting, labels and custom props preference in pivot table.
- sdk-ui-filters: Introduce logic for conditional showing of chackbox in MVF.
- Add support for multi layer legends in new geo charts.
- Add data-testId for measure value filter dropdown picker
- Add data-testId for measure value filter dropdown
- add datatestid for mvf dropdown button
- add data-testid for MVF dropdown
- sdk-ui-filters: Add DimensionalityItemType for date/attribute icon rendering in MVF dimensionality
- sdk-ui-kit: Change UiTag delete button color on hover
- sdk-ui-filters: Textual preview of measure value filter condition inside of the filter body
- sdk-ui-kit, sdk-ui-filters: Deduplicated measure value filter number formatter
- Added Reasoning to the chatbot

## 11.13.0

Thu, 11 Dec 2025 17:13:20 GMT

### Updates

- sdk-ui-filters: Make props totalElementsCount and totalElementsCountWithCurrentSettings optional in AttributeFilter components.
- sdk-ui-kit: Introduce TypeScript strict mode.
- sdk-ui-filters: Introduce TypeScript strict mode.
- sdk-ui-kit: Introduce a new composable combobox component that enables users to select from a filtered list of options.
- sdk-ui-kit: Add support for tags autocomplete in Analytics Catalog detail view.
- sdk-ui-catalog: Introduce a shared `CatalogResourceProvider` and `useCatalogTags` context so Analytics Catalog fetches tags once and reuses them instead of querying the backend per component.
- sdk-ui-semantic-search: Sort semantic search results based on score.
- sdk-ui-semantic-search: Make semantic search tree view accessible in the AI assistant chat.
- sdk-ui-all: Upgrade test fixture version.
- sdk-ui-dashboard: Preselect group by granularity in visualization.
- sdk-ui-dashboard: Fix KDA filter dropdown to restore focus to the add-filter trigger after closing.
- sdk-ui-kit: Allow InvertableSelect search fields to bubble Escape presses so dropdowns can close when focus returns.
- sdk-ui-dashboard: Gate anomaly alerts on AI permission.
- sdk-ui-semantic-search: Scope footer AI assistant button styles.
- sdk-ui-dashboard: Extend filter context command by tab identifier.
- sdk-ui-dashboard: Use proper selectors in case of filters per tab.
- sdk-ui-all: Add useMetricTypePresets hook for CURRENCY metric format support.
- sdk-ui-all: Add missing currency format preset translations for Analytics Catalog.
- sdk-ui-pivot: Add accessibility mode support to pivot table.
- sdk-ui-pivot: Fix bubbling events from pivot table.
- sdk-ui-ext: Enhance pivot table embedding support.
- sdk-ui-ext: Add support for multiple executions in pluggable visualizations.
- sdk-ui-geo: Add support for multiple layers in new geo charts implementation, currently in alpha stage.
- sdk-ui-all: Replace injectIntl usages with useIntl hook.
- sdk-ui-charts: Rewrite HighChartsRenderer as functional component.
- sdk-ui-ext: Rewrite LocalizedUnknownVisualizationClass as functional component.
- sdk-ui-kit: Rewrite InputWithNumberFormat as a functional component.
- sdk-ui-all: Disallow default exports internally, deprecate external-facing default exports.
- sdk-ui-all: Enable Dashboard Tabs feature.
- sdk-ui-dashboard: Support dashboard plugins on dashboards with tabs.
- sdk-ui-pivot: Support automatic drill into URL for all attributes with hyperlink label in pivot tables.
- sdk-ui-all: Add async loading of translations. en-US translations are linked statically, while other translations are loaded asynchronously.
- sdk-ui-charts: Enable enableHighchartsAccessibility feature flag by default.
- sdk-ui-ext: Add support for measure value filters for metrics not in the insight buckets.
- sdk-ui-dashboard: Enable enableCustomizedDashboardsWithoutPluginOverlay feature flag by default.
- sdk-backend-spi: Add support for measure value filter dimensionality.
- sdk-ui-ext: Swap invalidation ref for invalidation id in automations.
- sdk-ui-all: Add metric format override features, currency settings management, and Analytics Catalog enhancements.
- sdk-ui-dashboard: Fix Key Driver Analysis date formatting by normalizing server patterns to ISO week tokens.

## 11.12.0

Thu, 04 Dec 2025 08:44:09 GMT

### Updates

- sdk-backend-spi: Expose `QueryMethod` across workspace `I*Query` interfaces.
- sdk-backend-tiger: Add support for search endpoints across various query classes (Dashboards, Insights, Measures, Attributes, Facts) to support search functionality via POST requests.
- sdk-ui-catalog: Add support for search endpoints in catalog queries to avoid issues with URL character limits when filtering on large datasets.
- sdk-ui-gen-ai: Fix translation in semantic search tree view.
- sdk-ui-gen-ai: Ensure AI assistant auto-scroll waits for async content (semantic search).
- sdk-ui-kit: Update `checkCircle` icon.
- sdk-ui-catalog: Explicitly set `UiTabs` background to resolve default background color issue.
- sdk-ui-kit: Fix animation shift in the `LoadingSpinner` component.
- sdk-ui-dashboard: keep KDA attribute popovers anchored within dialog
- sdk-ui-kit: ensure users with WS.ANALYZE/VIEW only see the icon once a provider is set up
- sdk-ui-dashboard: align key driver dialog with latest design & accessibility guidance
- sdk-ui-gen-ai: manage users must see icon event when llm not defined
- sdk-ui-dashboard: update accesibility ond key driver analysis list
- sdk-ui-dashboard: Add the amount of found key driver to the attribute selection popup
- sdk-ui-gen-ai: Prevent the chatbot icon from showing to manage-only users without AI access
- sdk-ui-dashboard: Fix KDA year-over-year period comparison rendering.
- sdk-ui-dashboard: frontend integration for anomaly detection alerts
- sdk-ui-dashboard: make attribute selection in key driver analysis more convenient
- sdk-ui-gen-ai: headline in chat is shown by normal colors, not using kpi style colors
- sdk-ui-gen-ai: update design of escalation dialog to match latest's design
- sdk-ui-gen-ai: unify the key driver analysis naming
- sdk-ui-dashboard: filter out granularities that are lower than current schedule occurrence setting in org
- sdk-ui-all: Update visuals for menu components in tabs.
- sdk-backend-base: Add option to use TTL cache for executions (set as default in dashboards).
- sdk-ui-all: Improve keyboard navigation in tabs.
- sdk-ui-all: Support dashboard tabs in schedule dialog and in automations.
- sdk-ui-pivot: Fix double execution bug in PivotTableNext with initial sort.
- sdk-ui-pivot: Enhance pivot table loading readiness.
- sdk-ui-pivot: Introduce pagination to pivot table.
- sdk-ui: Communicate missing cache errors in charts with multiple result windows.
- add filter group item UI component to sdk-ui-kit
- sdk-ui-kit: Fix DropdownList No Data renderer to avoid invalid hook call order.
- Fix: Sanitize invalid parent filter links during filter override merge (serialized filters delivered via URL parameter)
- Added: Allow plugin customized dashboards to render without "Modify by plugin" overlays
- sdk-ui-dashboard: Disable alert option in widget context menu if user can't create automations and doesn't have any existing alerts.
- sdk-backend-tiger: Exclude alerts created on dashboard with evaluation frequency from schedule list.

## 11.11.0

Thu, 27 Nov 2025 07:59:24 GMT

### Updates

- sdk-ui-dashboard: Display location name for geochart as table.
- sdk-model: Introduce `semanticSearch` into `IGenAIChatInteraction`.
- sdk-ui-gen-ai: Introduce semantic search results rendering into the AI assistant.
- sdk-ui-gen-ai: Update suggestion and feedback button sizes
- sdk-ui-gen-ai: Remove the chatbot answer icon from the AI assistant.
- sdk-ui-gen-ai: Add semantic search header with icon above search results.
- sdk-ui-gen-ai: standalone embed gen-ai chat component wrongly load settings
- sdk-ui-dashboard: frontend integration for anomaly detection alerts
- sdk-ui-dashboard: The drill-down option is hidden when there are no items
- sdk-ui-dashboard: Adjust layout so attribute value labels no longer overlap axis labels
- sdk-ui-dashboard: Enable triggering the key driver analysis popup from chatbot tables
- api-client-tiger: update client specifications based on current definition in open spec doc
- sdk-ui-dashboard: align UI workflows with new anomaly detection alert granularity model, apply right date filter and filter out date filters
- sdk-ui-all: Improve design and behavior of tabs.
- sdk-ui-all: Improved tab renaming UX.
- sdk-ui-all: Use a placeholder tab variant when there is only one tab.
- sdk-ui-all: Improve design of tabs in dashboard dialogs
- sdk-ui-dashboard: Support alerts on dashboard tabs
- gdc-ui-all: Support export of dashboards with tabs.
- sdk-ui-pivot: Fix multiple grand total positioning issues.
- sdk-ui-dashboard: Fix app crashes caused by missing metric in alert creation.
- sdk-ui-pivot: Fix pivot table grand total top positioning data loading.
- sdk-ui-pivot: Fix pivot table with top grand total position and sorting.
- Add @alpha support for GeoJSON features retrieval in sdk-model, api-client-tiger, sdk-backend-spi, sdk-backend-base, sdk-backend-tiger and sdk-ui.
- Add @alpha support for GeoAreaChart.
- Add @alpha support for multiple execution layers in insight definition.
- gdc-ui-all: Introduce drill to specific tab on dashboards.
- sdk: Introduce Filter Views per Tab Identifier
- sdk-ui-dashboard: Update drill app state to be tab-aware
- sdk-ui-dashboard: New schedule export attachments and fixes.
- Added support for Slovenian language
- sdk-ui-gen-ai: fix accessibility issues with feedback

## 11.10.0

Thu, 20 Nov 2025 08:13:37 GMT

### Updates

- sdk-ui-dashboard: Fix date filter initialization from automation id.
- sdk-ui-pivot: Fix error handling in pivot table.
- sdk-ui-semantic-search: Add additional automation test IDs.
- sdk-ui-gen-ai: should disable KDA for the chart from chatbot using unsupported granularity
- sdk-ui-gen-ai: possible to define custom landing screen
- sdk-ui-gen-ai: repair of triggering KDA fails with “Invalid time value”
- sdk-ui-gen-ai: Visual formatting error when text starts with a hashtag (#)
- sdk-ui-gen-ai: can't open viz from chatbot if using this week date filter
- sdk-ui-gen-ai: ai chatbot hangs when clicking 'Reset' during response
- sdk-ui-dashboard: date period change in key driver analysis not work
- sdk-ui-dashboard: attribute filter is not display properly in chatbot
- sdk-ui-gen-ai: ai negative feedback textarea not rendered correctly
- sdk-ui-gen-ai: Adjust the SDK for AI Assistant to be able to define object types to be included in search UC
- sdk-ui-dashboard: Add ability to rename dashboard tabs.
- sdk-backend-tiger: All export types can now override the default timeout.
- sdk-backend-tiger: Make the export result timeout configurable
- api-client-tiger: Generated client now exports individual core API methods (e.g., EntitiesApi_GetEntityWorkspaceDataFilters, DashboardsApi_GetAllEntitiesAnalyticalDashboards) directly via the entry point. These core methods are tree-shakable and represent the preferred way to use the API. Factory methods (e.g., tigerEntitiesObjectsClientFactory) remain available for backward compatibility.
- api-client-tiger: Migrate enums from const objects to typed string unions. All enum types (e.g., ApiEntitlementNameEnum) are now defined as string union types (e.g., type Enum = "value1" | "value2") instead of const objects with derived types.
- sdk-ui-dashboard: Move filters to the second tab of Alert dialog
- gdc-ui-all: Handle missing date filter config in all cases
- sdk-ui-all: Rename two properties related to the dashboard tabs.
- sdk-ui-pivot: Introduce grand total rows position option to pivot table next.
- sdk-ui-dashboard: change dashboard component app state to reflect changes related to dashboard tabs
- sdk-backend-tiger: allow to save multiple filter context for dashboard tabs
- Change dashboard component app state to reflect changes related to the dashboard tabs
- AI feedback fixes

## 11.9.0

Thu, 13 Nov 2025 07:39:54 GMT

### Updates

- sdk-model: Add artificial `NONE` code to `SemanticQualityIssueCode` for frontend filtering purposes.
- sdk-ui-catalog: Implement artificial `Without issues` filtering option so that users can filter out objects without any semantic quality issues.
- sdk-ui-kit: Update empty state color in `UiAsyncTableEmptyState`.
- sdk-backend: Add `excludeStrategy` to `IMemoryItemsFilterOptions`.
- sdk-ui-gen-ai: Support KDA in chatbot visualisation drill, repair summary if no keys drivers
- sdk-ui-gen-ai: Key driver analysis use metric title and right granularity format, updated SDK client
- feat: Ability to create a new dashboard tab
- sdk-ui-dashboard: Add ability to delete dashboard tabs.
- sdk-ui-dashboard: Handle situation with custom date filter options
- sdk-ui-pivot: Do not use multi-sort in pivot table by default.
- sdk-ui-pivot: Add pivot table keyboard navigation.
- sdk-ui-pivot: Enhance keyboard navigation in pivot table - row/column selection and multi-sort on headers.
- sdk-ui-geo: Increase data points limit for geo charts from 25,000 to 50,000.
- sdk-ui-semantic-search: Migrate to css modules
- chore: Upgrade sass to 1.70.0
- sdk-ui-dashboard: Changed: Feature flag enableDashboardFiltersApplyModes has been removed. The "Apply all dashboard filter changes at once" is available to everyone by default.
- sdk-ui-kit: Fixing UIAsyncTable row height

## 11.8.0

Thu, 06 Nov 2025 08:32:11 GMT

### Updates

- sdk-ui-dashboard: filters config and date dataset selection for rich text
- sdk-ui-gen-ai: Do not show hidden objects in AI chat suggestions.
- sdk-model: Extend quality issue types with `attributeName` and `title`.
- sdk-ui-kit: Update `UiCard` and `UiDrawer` styles to match the latest design.
- sdk-ui-catalog: Implement catalog detail validations tab redesign with new interactions.
- sdk-ui-catalog: Redesign the filters.
- sdk-backend: Enhance `IFilterBaseOptions` with exclusion fields.
- sdk-ui-catalog: Filter queries now support excluding filter values when 'All except ...' option is selected.
- sdk-ui-catalog: Implement filter reset button allowing users to clear all applied filters with a single action.
- sdk-ui-kit: Add new `hiddenForAi` icon.
- sdk-ui-filters: turn on Date Filter Accessibility
- sdk-ui-dashboard: Cannot trigger KDA option from drill menu on certain charts.
- sdk-ui-dashboard: Cannot add filter via "Plus" button.
- sdk-ui-dashboard: Filter when drilling into driver is not behaving correctly
- sdk-ui-dashboard: update key drivers chart to show only attributes with same trend, support char single bar color to differentiate driver
- api-client-tiger: update client for new definition in ai chat bot
- sdk-ui-gen-ai: support key driver analysis in chatbot
- sdk-ui-dashboard: recalculate metric value when is not provided to key driver analysis dialog
- sdk-ui-dashboard: remove filters with ALL from KDA initial run
- sdk-ui-kit: Modularize UiTabs component
- sdk-ui-dashboard: Ability to reorder dashboard tabs
- sdk-ui-filters: Cleanup filter accessibility feature flag
- sdk-ui-dashboard: Redesign schedule dialog to support dashboard tabs
- sdk-ui-pivot: PivotTableNext is now enabled by default and promoted from @alpha to @public. This new pivot table component, built on AG Grid Enterprise, offers better performance, text wrapping, and cell selection capabilities. PivotTableNext will be exported as PivotTable in the next major release and thus replace the legacy PivotTable component. To try out new features, users should use PivotTableNext instead of PivotTable.
- sdk-ui-pivot: Fix initial grow to fit behaviour in new pivot tables
- sdk-ui-geo: Add @alpha support for geo area labels in sdk-model, sdk-backend-tiger and data modeler app.
- sdk-ui-charts: Fixed: Do not count "invisible" styling metrics in bucket item rules to not disable various chart controls that works only for limited number of rendered metrics.
- fix: prevent overriding selected dashboard filters with empty default value
- sdk-ui-kit: Add variant-delete class to ListItem component
- api-client-tiger: Updating OpenAPI client.
- sdk-ui-gen-ai: add chat feedback popup

## 11.7.1

Mon, 03 Nov 2025 08:30:02 GMT

_Version update only_

## 11.7.0

Thu, 30 Oct 2025 08:25:43 GMT

### Updates

- sdk-model: Add `isHidden` property to metadata objects.
- sdk-backend-tiger: Added support for reading and writing the `isHidden` property on metadata objects.
- sdk-ui-catalog: Introduce UI toggle for hiding objects from AI results
- api-client-tiger: Update generated client.
- sdk-model: Add `status` field to `ISemanticQualityReport` in order to track the status of the quality report calculation.
- sdk-backend-tiger: Add `AbortSignal` support to semantic quality service `getQualityReport` method.
- sdk-ui-catalog: Tweak the quality score card date display to show only the year, month, and day to prevent overly long date strings.
- sdk-backend: Add `isHidden` filter support to backend metadata queries.
- sdk-ui-catalog: Add support for AI visibility filtering.
- sdk-ui-kit: adding data-testid for some elements
- sdk-ui-catalog: fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- sdk-ui-catalog: Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- sdk-ui-gen-ai: AI chatbot UI shows Chatbot restart when backend return "Some terms weren't recognized"
- sdk-ui-dashboard: Use filters from dashboard and also drill (apply filter) on graph click
- sdk-ui-dashboard: fix error that appears when drilling into some drivers
- sdk-ui-dashboard: blank page appears when clicking on certain data points
- fix: Make menu items properly selectable to align with ARIA
- fix: Display focus outline on the "Only" filter option in Safari
- fix: Do not leak arrow key event from new filter creation popup
- sdk-ui-gen-ai: Fix AG grid token propagation for the new pivot table
- home-ui: Improving AI Memory UI
- sdk-ui-kit: Ability to specify to the header menu item use the starting path to check if the item is active.

## 11.6.0

Thu, 23 Oct 2025 07:42:08 GMT

### Updates

- sdk-ui-kit: Add `recommendation` icon.
- sdk-ui-catalog: Add support for filtering catalog items by semantic quality validations.
- sdk-model: Remove ERROR semantic quality issue severity and add severity order constant.
- sdk-ui-catalog: Introduce semantic quality issue grouping by code and severity.
- sdk-ui-catalog: Introduce `ISemanticQualityReport` interface with additional metadata like `updatedAt`.
- sdk-backend: Rename `getQualityIssues` to `getQualityReport`.
- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- [sdk-ui-gen-ai]: AI chatbot UI shows Chatbot restart when backend return "Some terms weren't recognized"
- [sdk-ui-dashboard] KDA Cannot Be Triggered When Visualization Is Sliced by Date–Week/Year, Support table chart for drill
- [sdk-ui-dashboard]: repair KDA graph to show relevant key drivers
- [api-client-tiger]: Update definition from new server openapi specs
- [sdk-ui-dashboard]: Update key driver analysis dialog to use new api + some minor fixes
- [sdk-ui-dashboard] Drivers Detail Chart - the columns don’t match the driver names for negative values. Cannot activate Year-over-Year option for chart sliced by Week.
- [sdk-ui-dashboard]: prepare for filters from dashboard, repairs for more slicing
- fix: Display focus outline on the "Only" filter option in Safari
- Improved focus handling in insights
- Bubble chart produces just single series to align its behavior with other charts and improve its accessibility
- Fix accessible tooltip on some charts
- sdk-ui-pivot: Fix bug when custom metric in transposed table has original title instead of provided title
- sdk-ui-pivot: Fix unexpected active/disabled pivot table menu wrapping items
- sdk-ui-dashboard: Fix dispatch of visualization properties in view mode for pivot table
- LDM Modeler: Added support for column description field from scan API
- Add new MapLibre-based geo pushpin chart implementation, currently exported as @alpha from @gooddata/sdk-ui-geo/next.
- [api-client-tiger]: update openapi spec to include new memory item endpoint
- [home-ui]: Add AI Memory to workspace catalog.
- Removing AI Memory POC UI

## 11.5.0

Fri, 17 Oct 2025 07:29:11 GMT

### Updates

- Introduce React compatibility testing app for dashboard plugins
- api-client-tiger: Expose quality issues API types.
- sdk-model: Introduce semantic quality domain model and feature flag.
- sdk-backend-tiger: Implement semantic quality service
- sdk-ui-catalog: Introduce semantic quality UI integration
- sdk-ui-catalog: Fix font styles for the embedding case
- sdk-ui-model: Introduce `ISemanticQualityIssuesCalculation` that represents the state of a semantic quality issues calculation.
- api-client-tiger: Expose semantic quality calculation endpoints.
- sdk-ui-catalog: Introduce semantic quality score card with capability to run a semantic quality check.
- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- [sdk-ui-gen-ai]: AI chatbot UI shows Chatbot restart when backend return "Some terms weren't recognized"
- [sdk-ui]: Support normalizedValue in execution, propagate into KDA dialog, update date formatter
- key driver analysis implementation, load from backend, update dialog
- [sdk-ui-dashboard]: Support for graph in key driver detail
- [sdk-ui-dashboard]: Ellipses in key driver list, Filter only supported attributes
- [sdk-backend-spi]: Rename kda => keyDriverAnalysis
- [sdk-api-client]: Update client by latest openapi specs
- [sdk-ui-dashboard] Period switch support, Internal definitions for attr filter update, Update design and logic of kda graph
- [sdk-ui-gen-ai] allow accessible tooltip in vis
- Fix: Close the drill window when a filter option is selected
- fix: Display drill menu above chart tooltips
- Improve accessibility of recipient list
- Fixed: Dashboard widget insight menu did not always fit into a mobile viewport.
- Fixed: Static descriptions of dashboard sections do not need to wait for filters to load.
- Added: Tiger API client has been updated to match the latest backend state.

## 11.4.0

Fri, 10 Oct 2025 08:42:12 GMT

### Updates

- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- [sdk-ui-gen-ai]: AI chatbot UI shows Chatbot restart when backend return "Some terms weren't recognized"
- [sdk-ui-kit]: Chatbot icon does not have enough contrast against the background
- [sdk-ui-kit]: Upgrade codemirror
- [sdk-ui-dashboard]: support KDA drill menu in graph with date attribute
- Improve single select attribute filter
- Fix issue with latest Safari not rendering dashboards visualizations.

## 11.3.0

Wed, 08 Oct 2025 11:02:53 GMT

### Updates

- sdk-ui-kit: Introduced optional `autoFocus` behavior to `UiTreeview` component so nothing is focused by default when `autoFocus` is disabled.
- sdk-ui-semantic-search: Disable initial `autoFocus` for history items.
- sdk-model: Introduced `SharePermission` and adds optional `sharePermissions` to `IAccessControlAware`.
- sdk-ui-spi: Add `withMetaInclude` to `IDashboardsQuery`.
- sdk-backend-tiger: Add support for `metaInclude` in dashboards query
- sdk-ui-catalog: Introduce `isEditable` property to `ICatalogItem`.
- sdk-ui-catalog: Disallow editing of dashboards without proper permissions.
- sdk-backend-spi: Add missing `IGetMeasureOptions` interface with `loadUserData` option.
- sdk-backend-tiger: Enhance `getMeasure` to accept `IGetMeasureOptions` with `loadUserData` option.
- sdk-backend-catalog: Load user data for measures in the detail view.
- sdk-ui-catalog: Fix incorrect import of the Intl provider in catalog detail.
- sdk-ui-catalog: Make the `objectId` and `objectType` props required in the public API of catalog detail components.
- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- [ui-sdk-gen-ai] Missing button tooltips on focus
- [sdk-ui-kit] Support badge on button
- [sdk-ui-gen-ai] Switch to table on every visualisation
- [sdk-ui-gen-ai]: Save button incorrectly available in AI chatbot when insight fails to render
- [sdk-ui-gen-ai]: AI chatbot UI shows Chatbot restart when backend return "Some terms weren't recognized"
- [sdk-ui-backend-tiger]: feature flag for enableChangeAnalysis
- Fix: Add proper a11y attributes to saved views
- Return default feature flags on FeatureHub request failure.
- Added validation to ensure plugin names use snake_case instead of kebab-case
- Improve accessibility of single select AF
- New iconButton variant. New submenu header component.
- Fix date filter accessibility issue
- Improve semantics of InvertableSelectAllCheckbox
- Improve bypass navigation
- Remove unused feature flag: enableEditInsightsFromKD
- Remove unused feature flag: enableAnalyticalDashboards
- Remove unused feature flag: enableAdDescriptionEdit
- Remove unused feature flag: enableDuplicatedLabelValuesInAttributeFilter
- Remove unused feature flag: enableNewNavigationForResponsiveUi

## 11.2.0

Thu, 02 Oct 2025 09:04:26 GMT

### Updates

- Remove unused feature flag: enableActiveFilterContext
- sdk-ui-kit: Add `aria-autocomplete` to accessibility configuration.
- sdk-ui-semantic-search: Improve semantic search accessibility attributes.
- api-client-tiger: Update client to include `tags`, `createdBy` and `getQualityIssues` endpoints
- sdk-backend-tiger: Add missing side-loaded data to metrics queries.
- sdk-backend: Added `getCreatedBy` method to `IAnalyticsCatalogService` for retrieving creator information.
- sdk-ui-kit: Add `renderActions` prop to `DropdownInvertableSelect` component.
- sdk-ui-catalog: Add support for created by filtering.
- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- [sdk-ui-kit]: sometimes tags additinal nubmer is hidden under cointainer box
- [sdk-ui-kit]: Update chip to support only disabled state, Update popover and tooltip behaviour
- [sdk-ui-dashboard]: Added attributes settings into footer + some minor changes
- [sdk-ui-dashboard] KDA dioalog: Empty page on design, Switch on filled trend if any
- [sdk-ui-gen-ai]: Chatbot accessibility repairs
- [sdk-ui-kit] Repair of UiFocusTrap to be albe react on props change
- Escape nonstandard characters in email
- sdk-ui-kit: Update `UiDate` so that relative timestamps under one minute use the localized `now` text instead of showing the number of seconds ago.
- Remove unused feature flag: enableInvalidValuesInAttributeFilter
- Enable automation management by default.
- Remove unused feature flag: ADCatalogGroupsExpanded
- Remove unused feature flag: ADMeasureValueFilterNullAsZeroOption
- Remove unused feature flag: activeFiltersByDefault
- Remove unused feature flag: analyticalDesigner
- Remove unused feature flag: cellMergedByDefault
- Remove unused feature flag: disableKpiDashboardHeadlineUnderline
- Remove unused feature flag: enableADMultipleDateFilters
- Remove unused feature flag: enableAdAdditionalDateAttributes
- Remove unused feature flag: enableAdCatalogRefresh
- Remove unused feature flag: enableAdRankingFilter
- Remove unused feature flag: enableAlternativeDisplayFormSelection
- Remove unused feature flag: enableAnalyticalDashboardPermissions
- Remove unused feature flag: enableAnalyticalDesignerExport
- Remove unused feature flag: enableApproxCount
- Remove unused feature flag: enableAttributeFilterValuesValidation
- Remove unused feature flag: enableAxisLabelFormat
- Remove unused feature flag: enableAxisNameConfiguration
- Remove unused feature flag: enableAxisNameViewByTwoAttributes
- Remove unused feature flag: enableChartsSorting
- Remove unused feature flag: enableClickableAttributeURL
- Remove unused feature flag: enableColumnHeadersPosition
- Remove unused feature flag: enableCompanyLogoInEmbeddedUI
- Remove unused feature flag: enableCsvUploader
- Remove unused feature flag: enableCustomColorPicker
- Remove unused feature flag: enableDataSampling
- Remove unused feature flag: enableDrilledInsightExport
- Remove unused feature flag: enableEmbedButtonInAD
- Remove unused feature flag: enableEmbedButtonInKD
- Remove unused feature flag: enableExploreInsightsFromKD
- Remove unused feature flag: enableHidingOfWidgetTitle
- Remove unused feature flag: enableInsightExportScheduling
- Remove unused feature flag: enableKDZooming
- Remove unused feature flag: enableKPIDashboardDeleteFilterButton
- Remove unused feature flag: enableKPIDashboardDrillFromAttribute
- Remove unused feature flag: enableKPIDashboardDrillToDashboard
- Remove unused feature flag: enableKPIDashboardDrillToInsight
- Remove unused feature flag: enableKPIDashboardDrillToURL
- Remove unused feature flag: enableKPIDashboardImplicitDrillDown
- Remove unused feature flag: enableKPIDashboardSaveAsNew
- Remove unused feature flag: enableKPIDashboardScheduleRecipients
- Remove unused feature flag: enableKPIDashboardSchedule
- Remove dead bear-related code
- Remove unused feature flag: enableLongitudeAndLatitudeLabels
- Remove unused feature flag: enableMeasureValueFilters
- Remove unused feature flag: enabledMetricDateFilter
- Remove unused feature flag: enableMultipleCSVs
- Remove unused feature flag: enableMultipleDates
- Remove unused feature flag: enableNewADFilterBar
- Remove unused feature flag: enablePdmRemovalDeprecationPhase
- Remove unused feature flag: enablePivotTableTransposition
- Remove unused feature flag: enablePixelPerfectExperience
- Remove unused feature flag: enableRenamingMeasureToMetric
- Remove unused feature flag: enableRenamingProjectToWorkspace
- Remove unused feature flag: enableReversedStacking
- Remove unused feature flag: enableSeparateTotalLabels
- Remove unused feature flag: enableSortingByTotalGroup
- Remove unused feature flag: enableUnavailableItemsVisible
- Remove unused feature flag: hidePixelPerfectExperience
- Remove unused feature flag: showHiddenCatalogItems
- Remove unused entitlements (all are now enabled by default): CustomTheming, UiLocalization, WhiteLabeling, PdfExports
- Update dashboard logo alt text to display organization name when custom logo is applied, for accessibility purposes.
- sdk-ui-filters: remove react-window library and let dropdowns with fixed item count render without it
- Fixed: UI Kit menu item must respect the width of its container
- create alert/schedule dialog accessibility, changes to sdk components

## 11.1.0

Thu, 25 Sep 2025 08:07:44 GMT

### Updates

- sdk-ui-dashboard: Added tabular PDF export option in drill down
- sdk-ui-dashboard: Settings for PDF tabular export
- sdk-ui-catalog: Filter by tag when a tag is clicked in the table. This enables quick drill into tagged items directly from the table without opening filter panel.
- sdk-backend-spi: Add full-text `search` to `IFilterBaseOptions`
- sdk-ui-catalog: Add full-text search to the catalog, temporarily replacing semantic search.
- sdk-ui-catalog: Show the total count of items by object type in the tooltip
- sdk-model: Introduce `dataSet` property to attribute `IAttributeMetadataObject` and fact `IFactMetadataObject` metadata objects.
- sdk-backend: Expose dataset metadata on attribute/fact builders and tiger converters.
- sdk-ui-catalog: Show dataset title in the catalog detail view for attributes and facts.
- [sdk-ui-catalog] Detail drawer is open fullscreen
- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- [sdk-ui-ext] Added KDA dialog component designs
- [sdk-ui-catalog] tags filter is not sorted alphabetically
- Added method for setting format locale to settings services
- UiAyncTable: general grid a11y, changes to table structure
- Improve accessibility of attribute filter
- Remove unused feature flag: enableBulletChart
- Remove unused feature flag: enableHidingOfDataPoints
- Remove unused feature flag: enablePushpinGeoChart
- Remove unused feature flag: enableTableColumnsAutoResizing
- Remove unused feature flag: enableTableColumnsGrowToFit
- Remove unused feature flag: enableTableColumnsManualResizing
- Remove unused feature flag: enableWeekFilters
- Remove unused feature flag: hideKpiDrillInEmbedded

## 11.0.0

Mon, 22 Sep 2025 08:18:19 GMT

### Minor changes

- Added GenAI Memory management types and interfaces - new IGenAIMemoryItem, IGenAIMemoryItemCreate, GenAIMemoryItemType from sdk-model and IMemoryService interface from sdk-backend-spi for CRUD operations on AI memory items

### Updates

- sdk-ui-catalog: Fix mismatch typo between `visualizationType` property and its type in the `ICatalogItem` interface
- sdk-backend: Implement GenAI Analytics Catalog service
- sdk-ui-catalog: Add support for tags filtering
- sdk-ui-catalog: Update the tooltip text content for the catalog help icon.
- sdk-ui-kit: Extend `DropdownInvertableSelect` with `header` prop to support custom header in the dropdown.
- sdk-ui-kit: Extend `DropdownInvertableSelect` with `renderNoData` prop
- sdk-ui-kit: Extend `DropdownInvertableSelect` with `alignPoints` prop to support custom alignment.
- sdk-ui-catalog: Improve responsiveness on smaller screens.
- sdk-ui-catalog: Render `createdAt` in the table as a fallback when `updatedAt` is not defined in the measure metadata object.
- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- sdk-ui-catalog: Update wording and detail page, Support [space] in tag management
- [sdk-ui-kit]: Update design of async table to match figma specifications
- [sdk-gen-ai]: Added sorting for top / bottom ranking filter
- [sdk-ui-kit]: Support override empty state in async table, default component exported
- [sdk-ui-catalog] Update designs of empty table
- [sdk-ui-catalog] Support theming in workspace catalog page
- [sdk-ui-gen-ai] Cannot move cursor back with keyboard after selecting an object from AutoComplete.
- [sdk-backend-tiger] Fix message resolution when reach limit size of request
- Improved accessibility of saved views and attribute filter
- Improve accessibility of the saved views list
- Use proper color for pattern fill chart tooltips
- Add cron-parser to sdk-ui-ext
- Remove code related to the obsolete enableKDWidgetCustomHeight setting
- remove legacy code related to the old layouting
- Prevent re-mounting of automation date filter button
- propagate properly onExportReady callback in Headline
- enable charts accessibility improvements by default
- Add support for React 19 and drop support for older React versions (16, 17). See [migration guide](https://www.gooddata.com/docs/gooddata-ui/latest/quick_start/#update-from-v10-to-v11).

## 10.43.0

Thu, 11 Sep 2025 07:36:12 GMT

### Updates

- sdk-ui-dashboard: Added evaluation mode checkbox to schedule exports dialog
- sdk-model: Introduced `isLocked` property in `IAttributeMetadataObject` and `IFactMetadataObject` interfaces.
- sdk-ui-catalog: Restrict updates for parent's workspace objects.
- sdk-ui-catalog: Sort catalog items based on search results score
- sdk-ui-catalog: Implement object type counter to display the number of occurrences for each object type in the results.
- New icons in kit, catalog icons update per type
- GDAI-625 - filter by PARENT | CHILD not working
- fe support for ranking filter in AI Assistant
- fix: [Catalog] User with ANALYZE workspace permission can NOT edit all visualization or Dashboard they have edit access to
- fix: [Catalog] Detail view - "Last modified by" show User Id when update by user Manage ws permission
- Can NOT remove the description of object detail, Object details - Visualization - Missing "Created by" and "Last modified by" after refresh page
- Suppress row click to open the tag component, Long object ID content overflows the infomation dialog.
- limit for ai assistant search in feature flag
- sdk-ui-catalog: design QA of Analytics Catalogue
- sdk-ui-catalog: design QA of Analytics Catalogue
- fe support for ranking filter in AI Assistant
- Updates to tooltip and popover components
- Update table component to support align and some css tune
- Improved the accessibility of attribute filter.
- Fixed dashboard charts flickering under specific conditions.
- Redesign Dashboard's Date filter for better accessibility
- Make description trigger better with screen reader
- Add identifier prop for description tooltip component
- Improve accessibility of switchToTable feature
- Improve support for Windows High Contrast Mode
- Make focus ring more visible on headline primary value
- Improve initial autofocus in date filter
- Improve disable export options with accessible tooltip
- Avoid double execution when rendering charts with InsightView
- Added: chart fill support for a bullet chart
- Changed: Chart fill patterns were updated for the better legibility on non-retina displays
- Fix: Render paragraph text in UiTooltip with the normal text color
- Added: data test id prop to SDK UI Kit Input component.

## 10.42.0

Thu, 04 Sep 2025 08:00:17 GMT

### Updates

- Introduced a help icon with tooltip in the header, providing users with information about the Analytics Catalog.
- Introduce optional `id` array field to `IFilterBaseOptions`
- Updated the `useSemanticSearch` hook to pass `deepSearch` boolean value. This fixes previous behavior when `true` value was always passed.
- Updated the `useSemanticSearch` hook to ignore state changes when the search request is aborted, ensuring that no updates occur after cancellation.
- Integrate the semantic search functionality into the Analytics Catalog.
- Show created by display name in Analytics Catalog when possible
- sdk-model: Added `ObjectOrigin` type to define the origin of objects for inheritance-based filtering.
- sdk-backend-spi/tiger: Add origin filtering to query interfaces
- sdk-catalog: Introduce filtering capabilities for object origins
- sdk-ui-catalog: Re-order object type selection
- Add suport for opening view details on catalog item. now empty
- Implement first version of catalog detail
- Support opening view details on catalog item when id is provided. Fill detail page of catalog item, now only in read only view.
- Analytics Catalog: Support for update title, description and tags on dashboard, vis and metric
- Support for update title, description and tags on facts and attributes
- Improve chart legends accessibility
- Respect the allowUnsafeFlexConnectEndpoints setting on the UI
- Fix reference workspace provisioning scripts
- Remove the enableNewUserCreationFlow feature flag and related code.
- Migrate to the latest OpenAPI generator version
- Allow customization of chart data labels by theme.Deprecate some theme.chart properties and replace them by more hierarchical equivalents. Eg. theme.chart.axisValueColor replaced by theme.chart.axis.valueColor
- Introduce configurable chart point shapes (square, triangle, triangle-down, diamond).
- feat: Add support for en-US-x-24h locale with timezone formatting
- Introduce configurable chart fill (solid, pattern, outline).
- Fixed: Postponed HighChart resizing till the chart is really mounted to prevent error when treemap and heatmap charts are initialy rendered or destroyed when pattern is applied.
- Added: Introduce a property to map the pattern fill per measure
- convert minute/hour granularities of en-US-x-24h locale to UTC before passing to formatInTimezone due to time conversion already happening on BE and then again within this function

## 10.41.0

Thu, 28 Aug 2025 07:43:12 GMT

### Updates

- Extend `IDashboardsQuery` and `IInsightsQuery` with additional filtering and include parameters capabilities.
- Update `createdBy` in `IFilterBaseOptions` to accept an array
- UiDrawer component
- GDAI-589 catalog list should be sorted alphabetically
- Propagate visualization title and description to chart accessibility
- Fix: Read the latest toast message even while a modal window is open
- Show as table/original visualization on drill dialog only affects this specific insight.

## 10.40.0

Thu, 21 Aug 2025 07:17:56 GMT

### Updates

- Add theme variables to control message styling
- Links rendered by the repeater visualization respect the theme now.
- Remove enableNewHeadline feature flag and old headline code

## 10.39.0

Thu, 14 Aug 2025 10:14:08 GMT

### Updates

- Improved accessibility of notification toast messages.
- UiIconButton now supports the tabIndex property.
- Improve keyboard navigation in drill dialog with table
- Increased contrast in the data picker component to make it more accessible.
- Introduce new icons into UiIcon component.
- Make various dashboard menu icons to respect the theme (schedules, drills, save dashboard as new).

## 10.38.0

Thu, 07 Aug 2025 08:23:00 GMT

_Version update only_

## 10.37.0

Thu, 31 Jul 2025 07:50:16 GMT

### Updates

- Fix focusing of hidden legend items

## 10.36.0

Tue, 29 Jul 2025 13:43:27 GMT

### Updates

- Fix keyboard navigation in chart legend

## 10.35.0

Thu, 24 Jul 2025 10:25:27 GMT

### Updates

- fix of selection mode switching. Allow propagation of invalid AF selection together with isInvalid flag. Dashboard component can now handle invalid state.
- Rewrite logic for withoutApply mode. Fixing child filter selection.
- Deprecate enableDashboardFiltersApplyModes prop and use only withoutApply.
- Upgrade typescript to version 5.8.3
- support threshold measure in combo chart & support excluding data series measures from being affected by threshold measure
- feat(api-client-tiger): upgrade the API client to match the latest backend REST API capabilities

## 10.34.0

Mon, 14 Jul 2025 09:23:49 GMT

### Updates

- remove obsolete UiMenu props
- fix(sdk-ui-dashboard): documentation link displayed in tooltip shown over the new Column container item of dashboard leads to the related part of documentation page now
- fix(sdk-ui-dashboard): render row end hotspot only when a widget is dragged to fix the row height resizer offset in the column container
- fix(sdk-ui-dashboard): make widget a width resizer the same thickness as a height resizer
- feat: introduce a new feature flag for pre-aggregated facts
- fix(sdk-ui-dashboard): introduce and use a new feature flag to enable Flexible Layout to not enable the uncomplete feature in previously released SDKs

## 10.33.0

Thu, 10 Jul 2025 06:54:29 GMT

### Updates

- Updated state management libraries, like @reduxjs/toolkit, immer, redux, reselect
- Exclude width resizer preview from auto scroll behavior. It prevents dashboard content from vertical scroll when only horizontal movement of resizer is happening
- Replace ~@gooddata/ imports in scss files with @gooddata/ to allow integration with next.js
- Enable flexible dashboard layouts with nesting support by default.
- Allow resizing of flexible layout containers with nested row containers inside of them.
- Make the last column drop zone in flexible layouts take all the remaining space of the column.
- Size flexible layout containers to full row height to have the last drop zone fill the remaining space of the column.
- Do not render the flexible layout previous row's row end drop zone.

## 10.32.0

Mon, 30 Jun 2025 11:32:45 GMT

_Version update only_

## 10.31.0

Mon, 16 Jun 2025 14:58:30 GMT

_Version update only_

## 10.30.0

Mon, 09 Jun 2025 16:54:46 GMT

### Updates

- Added method for setting metadata locale to settings services

## 10.29.0

Thu, 05 Jun 2025 07:23:01 GMT

_Version update only_

## 10.28.0

Thu, 29 May 2025 06:57:15 GMT

### Updates

- Introduced embeddable AI Assistant as part of public API
- fix attribute filter not reloading values after dropdown close when some search query is not empty
- fix failing storybook test for AttributeFilterStatusBar
- Change chart's X axis label autorotation value from -90° to -45°

## 10.27.0

Fri, 16 May 2025 08:01:14 GMT

### Updates

- Fix irrelevant values info in attribute filter when apply all at once is on

## 10.26.0

Mon, 05 May 2025 06:30:05 GMT

### Updates

- add property drillStep into InsightBody component so dashboard customizations can behave based on drill context

## 10.25.1

Wed, 23 Apr 2025 14:19:46 GMT

_Version update only_

## 10.25.0

Thu, 17 Apr 2025 06:58:58 GMT

### Updates

- Make relative range picker more accessible
- Make relative range picker more accessible

## 10.24.0

Thu, 03 Apr 2025 11:48:06 GMT

### Updates

- Update minimal node to 22.13.0
- Fix: Do not reset date filter on cancel click in apply all filters at once mode
- Bugfix of attribute filter. When together apply all filters and close values dropdown with filled search the app crashes.
- Dashboard execution and rendering is not blocked by loading of catalog

## 10.23.0

Thu, 20 Mar 2025 09:15:55 GMT

### Updates

- Update ag-grid-community and ag-grid-react library to latest version
- Add an option to specify chart tooltip class name
- Support of new filter mode Apply all at once in Dashboard

## 10.22.0

Thu, 06 Mar 2025 08:46:39 GMT

### Updates

- New helper factory createRedirectToTigerAuthenticationWithParams to create a parametrized redirectToTigerAuthentication handler. Useful in Federated Identity Management context.
- Add support for execution cancelling via AbortController.
- Support workspace and organization level setting for Dashboard filters apply mode
- Make DashboardAttributeFilter component customizable by prop
- Add support for enableDashboardFiltersApplyModes feature flag
- Update HighCharts library to latest version

## 10.20.0

Thu, 20 Feb 2025 08:45:08 GMT

_Version update only_

## 10.19.0

Thu, 06 Feb 2025 07:58:07 GMT

_Version update only_

## 10.18.0

Thu, 23 Jan 2025 08:58:58 GMT

### Updates

- Introduce NotificationPanel component.

## 10.17.0

Thu, 09 Jan 2025 09:00:05 GMT

_Version update only_

## 10.16.0

Thu, 12 Dec 2024 07:29:13 GMT

### Updates

- Add support for nested dashboard layouts (hidden behind a feature flag)

## 10.15.0

Thu, 28 Nov 2024 11:23:13 GMT

_Version update only_

## 10.14.0

Thu, 14 Nov 2024 11:46:42 GMT

_Version update only_

## 10.13.0

Thu, 31 Oct 2024 08:50:19 GMT

### Updates

- attribute filters now allow improved work with duplicate values by default
- Added new Visualization Switcher widget to render group of visualizations together on dashboard (available for GoodData.CN / GoodData Cloud only).

## 10.12.0

Thu, 17 Oct 2024 06:56:12 GMT

### Updates

- Introduce support for saved filter views on dashboards. It allows to customize filter context for individual user and dashboard and save it for later use.

## 10.11.0

Thu, 03 Oct 2024 07:11:15 GMT

### Updates

- Introduce support for saved filter views on dashboards. It allows to customize filter context for individual user and dashboard and save it for later use.

## 10.10.0

Thu, 19 Sep 2024 06:58:04 GMT

### Updates

- Improved Handling of Secondary Labels in AttributeFilter

## 10.9.0

Thu, 05 Sep 2024 08:14:25 GMT

### Updates

- Add possibility to ignore specified attributes in the drill down intersection. Modify addDrillDownForInsightWidget and modifyDrillDownForInsightWidget commands to be able to configure it (breaking).

## 10.8.0

Thu, 22 Aug 2024 07:33:19 GMT

### Updates

- Introduce user filter views to dashboard component

## 10.7.0

Thu, 08 Aug 2024 09:46:36 GMT

### Updates

- Introduced GenAI Service in sdk-backend-tiger to be able to consume semantic search feeds.
- Introduced @gooddata/sdk-ui-semantic-search package in alpha stage
- Top menu UI component now supports a new search button

## 10.6.0

Thu, 25 Jul 2024 08:35:32 GMT

_Version update only_

## 10.5.1

Fri, 12 Jul 2024 11:00:39 GMT

### Updates

- Fixed display of tooltips in drill dialog

## 10.5.0

Thu, 11 Jul 2024 08:01:45 GMT

### Updates

- Allow specifying returnTo parameter with backend deauthenticate
- Adjusted export function to support pdf options.
- Using visualizationObject whenever provided as alternative to executionResult for export.

## 10.4.0

Thu, 27 Jun 2024 08:11:53 GMT

_Version update only_

## 10.3.0

Thu, 13 Jun 2024 08:17:52 GMT

### Updates

- Allow different position of ellipsis in ShortenedText component
- F1-349 Implement webhooks api in tiger functions
- allow creating a workspace as a child

## 10.2.0

Thu, 30 May 2024 08:50:26 GMT

### Updates

- API method importCsv now returns update info about file
- Forecast implementation into line chart
- Include hierarchy data in workspace descriptor
- added filter for root workspaces only to workspaces query
- use only description attribute for workspace description
- Enhanced export function to support PDF format and added PDF configuration option.

## 10.1.0

Thu, 16 May 2024 08:08:00 GMT

### Updates

- Added a workspace service for working with export definitions metadata objects

## 10.0.0

Thu, 18 Apr 2024 08:07:32 GMT

### Updates

- Drop support for the GoodData Platform (Bear) in all packages.
- Removed the @gooddata/experimental-workspace and @gooddata/live-examples-workspace packages.
- Removed the sdk-examples package.
- Package @gooddata/reference-workspace migrated from GoodData Platform (Bear) to GoodData.CN (Panther/Tiger).
- Removed GoodData Platform (Bear) related packages: @gooddata/api-client-bear, @gooddata/sdk-backend-bear, @gooddata/api-model-bear.
- Introduced a new visualization type - Repeater, currently in the @beta stage.
- Introduce ability to limit attribute filter values by dependent date filters on GoodData Cloud dashboards.

## 9.9.3

Tue, 03 Nov 2026 09:53:01 GMT

### Updates

- Fix an infinite render loop on the dashboard when a visualization shows a custom error.
- Fix the raw (CSV) export of a dashboard visualization widget. The export now applies the dashboard filters.
- Register the visualization widgets for async rendering on mount, and count the visualization switcher widgets in the expected async render count.
- Fix translations.
- Upgrade axios to ^1.10.0 and axios-cache-interceptor to ^1.8.0.

## 9.9.2

Wed, 19 Mar 2025 11:50:06 GMT

### Updates

- Update ag-grid-community and ag-grid-react library to latest version

## 9.9.1

Thu, 18 Apr 2024 11:19:00 GMT

_Version update only_

## 9.9.0

Thu, 21 Mar 2024 09:56:41 GMT

### Updates

- To unify null values representation replace pattern fill by background color in Heatmap
- Introduce theme loading status with better information about state of theme loading
- Add tags to 'measure' objects

## 9.8.1

Fri, 15 Mar 2024 13:31:24 GMT

### Updates

- Introduce theme loading status with better information about state of theme loading

## 9.8.0

Thu, 07 Mar 2024 09:02:52 GMT

### Updates

- Rename word 'Insight' to 'Visualization'
- Add services to list insights and dashboards with paging

## 9.7.0

Thu, 22 Feb 2024 09:17:23 GMT

### Updates

- Added new RichText widget to render markdown on dashboard (available for GoodData.CN / GoodData Cloud only).
- Introduced possibility to use multiple date filters (available for GoodData.CN / GoodData Cloud only).
- Introduce ability to limit attribute filter values by metric on GoodData Cloud dashboards.

## 9.6.0

Thu, 25 Jan 2024 10:00:31 GMT

### Updates

- Deliver support for multiple date filters fully specified including date data set
- Introduce cross-filtering highlighting in charts.

## 9.5.0

Thu, 11 Jan 2024 12:13:13 GMT

### Updates

- Users can create multiple insight interactions per attribute/measure for the Panther environment.
- Users can create, edit, and delete attribute hierarchies in the UI. Additionally, they can view and interact with a list of drill-down interactions.
- Support for dependent filters on Tiger backend added. Attribute filter on Tiger can now be dependent on other filters which will effectively filter out some of its elements. It supports circular dependencies in filters, keeping selected values when parent filter changes and showing/clearing of filtered out elements.
- Introduce cross-filtering for GoodData Cloud
- Dashboard plugins no longer support version lock of the GoodData.UI dependencies. Since now, all GoodData.UI dependencies will be injected to the plugin in their latest version at runtime. Also improve way to specify compatibility of the plugin.
- Add support for attribute filter selection in drill to custom url.
- Enable decorating attribute filters in plugins customization API.
- Enable decorating dashboard content in plugins customization API.

## 9.4.0

Thu, 30 Nov 2023 11:57:11 GMT

### Updates

- Users can configure the dashboard filter to be interactive, locked, or hidden.
- Remove `isDomainAdmin` method from Bear Legacy Functions.

## 9.3.0

Thu, 02 Nov 2023 11:25:49 GMT

### Updates

- The headline allows two secondary measures to be displayed as the headline values.
- The headline allows for the customization of comparison values and styles using the comparison config.
- Introduce possibility to cache client calls

## 9.2.0

Fri, 06 Oct 2023 13:12:04 GMT

### Updates

- Supporting to share the dashboard with all workspace users.
- Introduce new attribute hierarchy catalog entity which is used for implicit drill-down in dashboards.

## 9.1.0

Fri, 08 Sep 2023 07:19:23 GMT

### Updates

- Added support for pivot tables, allowing you to transpose column headers to rows for more flexible data analysis.
- The pivot table allows metrics to be placed in rows instead of columns.
- Optimized attribute filter to fetch element counts only for child filters, reducing overhead and improving performance by not fetching the total count of elements by default.
- Sdk-backend-tiger now supports the following entity properties: createdAt, createdBy, modifiedAt, modifedBy for the following analytical objects: insight, analytical dashboard, dashboard plugin, metric.
- Sdk-backend-tiger now supports JWT authentication.
- Added support for Waterfall chart visualizations.

## 9.0.1

Thu, 17 Aug 2023 13:20:29 GMT

_Version update only_

## 9.0.0

Thu, 27 Jul 2023 12:35:32 GMT

### Updates

- catalog-export: unified the way configuration is loaded for tiger and bear
- sdk-backend-tiger: add apis to config localization, timezone for organization
- Change build target of all libraries to ES2017
- update minimal node version to 16.20.0
- Single selection variant of Attribute Filter component
- Remove all enzyme related packages and rewrite tests to react testing library.
- Upgrade TypeScript to v5.
- Add Dependency wheel chart visualizations.
- Add Sankey chart visualizations.
- Add @gooddata/app-toolkit as replacement for @gooddata/create-gooddata-react-app
- Deprecated APIs were removed.
- Attribute Filter Dropdown button supports description customisation in form of tooltip
- Add Funnel chart and Pyramid chart visualizations.
- The new SPI export methods for downloading of insight and dashboard export data were added. The methods attach exported data as a blob to current browser window instance and return Object URL pointing to the blob and name of the downloaded file. There is no need to export data manually via URI. The dashboard component uses these new methods now. This means that export from dashboard component works even when provided backend uses Tiger token authentication.
- Make it possible to hide/show on demand the web components tab on embedding dialogs
- Add the continuous line configuration for the Line, Area and Combo charts

## 8.12.3

Thu, 05 Oct 2023 07:58:45 GMT

### Updates

- Use @gooddata/number-formatter instead of @gooddata/numberjs library

## 8.12.2

Wed, 19 Jul 2023 14:12:54 GMT

### Updates

- The new SPI export methods for downloading of insight and dashboard export data were added. The methods attach exported data as a blob to current browser window instance and return Object URL pointing to the blob and name of the downloaded file. There is no need to export data manually via URI. The dashboard component uses these new methods now. This means that export from dashboard component works even when provided backend uses Tiger token authentication.

## 8.12.1

Mon, 17 Apr 2023 08:24:37 GMT

### Updates

- Add fallback for unknown visualization types of insights

## 8.12.0

Thu, 09 Mar 2023 08:43:20 GMT

### Updates

- Dashboard component and dashboard plugins now supports edit mode.
- Insights and dashboard widgets now allow to specify description in form of tooltips.
- Analytical dashboards created in GoodData Cloud are now created as private visible only to the creator and to all organization and workspace administrators. SDK allows granular sharing of any dashboard with selected users and user groups. Dashboard permissions can be managed via SPI library and are fully integrated into the Dashboard component.
- Export permissions have been made more granular and the EXPORT permission now includes both EXPORT_TABULAR and EXPORT_PDF. Export permissions can also be set individually to allow exports to certain formats only.
- Improved GoodData Cloud formatting of date attributes based on locale user setting and defined formatting pattern.
- Add support for PDF export for GoodData Cloud.
- Support Geo Pushpin chart for GoodData Cloud.

## 8.11.0

Thu, 20 Oct 2022 09:18:18 GMT

### Updates

- Improved custom attribute filters were added. We added support for customization of the AttributeFilter and AttributeFilterButton components and new features, such as static and hidden elements.
- Dashboard plugins APIs to customize attribute filters were added. You can now customize the attribute filters with dashboard plugins.
- Core API for attribute filter components was added. These components now allow implementation of custom attribute filters.
- SDK SPI ability for white-labeling was added. You can enable white-labeling for your organization.
- Mapbox token React provider was added.
- The withCaching backend decorator has been made public. RecommendedCachingConfiguration from @gooddata/sdk-backend-base can be used to configure backend caching.

## 8.10.0

Thu, 14 Jul 2022 08:56:22 GMT

### Updates

- DashboardView component was removed. Use Dashboard component from @gooddata/sdk-ui-dashboard instead.
- Support for GoodData Cloud was added.
- Dashboard filterContext selectors are public now.
- Dashboard component user and permissions selectors are public now.
- Catalog load is now more optimized for GoodData Platform.
- Model interfaces from @gooddata/sdk-backend-spi were moved to @gooddata/sdk-model.
- Global Dashboard CSS styles were removed.
- SVG and CSS imports in typescript files were removed, GoodData.UI can be used without an additional bundler setup now
- Execution definition by slices/series can be now used without React. You can use the DataViewLoader @alpha version from @gooddata/sdk-ui.
- The useDashboardAsyncRender hook and related commands and events that inform about the dashboard rendering status are now public.

## 8.9.0

Thu, 17 Mar 2022 12:48:39 GMT

### Updates

- The dashboard commands and events related to filter modification were included in the public API.
- The general dashboard events (such as DashboardSaved) were included in the public API.
- The useDispatchDashboardCommand hook was added to make dispatching of the Dashboard commands easier.
- The DashboardStoreAccessor, SingleDashboardStoreAccessor and DashboardStoreAccessorRepository classes were added to enable handling of the state of the Dashboard component outside the component itself.

## 8.8.0

Thu, 27 Jan 2022 08:25:24 GMT

### Updates

- Support for React 17 was added. React 16 is still supported as well.
- UI controls for sharing a dashboard with other users were added.
- The SPI was extended with the option for managing access permissions of a metadata object.
- The SPI was extended with the option for querying user groups in a workspace.
- The workspace user service was extended with the option for querying users per page.
- The workspace dashboard service was extended with the option for querying dashboards that are accessible only via their URL.
- The workspace dashboard interface was extended with information about sharing status and access control mode.
- The IListedDashboard interface was extended with the "availability" field.
- The bug with dashboardPluginHosts validation was fixed.
- Geo pushpin charts no longer support Internet Explorer 11.
- The option for setting compatibility of dashboard plugins with the minEngineVersion and maxEngineVersion properties was added.

## 8.7.1

Tue, 14 Dec 2021 13:31:37 GMT

### Updates

- Fixed bug with dashboardPluginHosts validation

## 8.7.0

Thu, 02 Dec 2021 08:24:11 GMT

### Updates

- Dashboard, a component for embedding dashboards created in KPI Dashboards, is added in the beta stage.

## 8.6.0

Thu, 07 Oct 2021 11:37:01 GMT

### Updates

- Opt-in support for loading user information when loading insights and dashboards was added.
- Support for data sampling in the charts and the DashboardView component through execution configuration was added (available only in GoodData.CN for Vertica).

## 8.5.1

Thu, 26 Aug 2021 13:55:29 GMT

### Updates

- Some redundant token requests prevented.

## 8.5.0

Thu, 08 Jul 2021 09:09:51 GMT

### Updates

- Support for the data sampling feature of GoodData.CN is added.
- Support for approximate count aggregation in GoodData.CN is added.
- The AttributeFilterButton component with DateFilter-like styles was added.
- Support for parent-child filtering was added to the AttributeFilter and AttributeFilterButton components.

## 8.4.0

Thu, 03 Jun 2021 09:24:58 GMT

### Updates

- The DateFilter component is no longer in beta and is considered stable.
- In the DateFilter component, the availableGranularities property of relativeForm is deprecated. Use availableGranularities instead.
- The option to disable tooltips in charts is added.
- The showTitle property and the onInsightLoaded property are added to the InsightView component.
- Visualization definition placeholders are added.
- The option to make the legend appear as a popup if the visualization is rendered in a too small container is added.
- The includeDateGranularities parameter is added to the loadDateDateDataSets request payload.
- The Execute components are extended to support LoadingComponent and ErrorComponent.
- The layout customizations of the DashboardView component are supported in GoodData.CN.
- The useBackendStrict and useWorkspaceStrict hooks are added for better developer experience.

## 8.3.1

Fri, 14 May 2021 12:00:31 GMT

### Updates

- Fixed logout flow on Tiger >=1.1

## 8.3.0

Wed, 14 Apr 2021 11:56:54 GMT

### Updates

- DateFilter now hides options with visible: false.
- DateFilter now respects name property in AbsoluteForm, RelativeForm and AllTime options.
- Highcharts dependency upgraded from version 7.1.1 to 8.2.2
- Date bucket items no longer removed from request body in loadDateDataset (api-client-bear). If you need to remove bucket date items from the request, you have to filter them manually.
- GoodData.CN compatibility - this version is the first version fully compatible with GoodData.CN backend

## 8.2.0

Thu, 11 Mar 2021 10:47:16 GMT

### Updates

- The ThemeProvider component is no longer in beta and is considered stable.
- DashboardView, a component for embedding dashboards created in KPI Dashboards, is added in the beta stage.
- The capability to validate URLs against an organization’s whitelist is added to the backend. Currently, the implementation supports only the sdk-backend-bear package backend. The sdk-backend-tiger package backend considers all validation requests valid. The responses from the backend are cached by the decorated caching backend layer.

## 8.1.0

Thu, 03 Dec 2020 09:40:04 GMT

### Updates

- The dateFormat property from a BaseVisualization is passed to the definition of an IPreparedExecution and is transformed in the BearDataView so that the dates in the AFM execution response can be displayed in the desired format.
- The catalog-export tool generates comprehensive DateDataset mapping.
- ESM builds are added to allow the bundlers supporting them to employ tree shaking and reduce the size of the bundles.
- The sdk-ui-theme-provider library containing the ThemeProvider component is added. The component fetches the selected theme object, parses it, and injects the generated CSS variables into the document body to theme the wrapped application.
- The date format settings are loaded from the backend to the InsightView component.
- A tooltip is added to the value of a ranking filter.
- The date format option is added to the Date Filter component.
- Hook alternatives for the Execute component (useCancelablePromise, useDataView, useExecution, and useDataExport) are added.

## 8.0.0

Thu, 08 Oct 2020 07:51:36 GMT

_Initial release_
