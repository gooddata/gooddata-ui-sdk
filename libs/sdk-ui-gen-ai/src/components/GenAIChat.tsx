// (C) 2024-2026 GoodData Corporation

import { BackendProvider, WorkspaceProvider, useBackendStrict, useWorkspaceStrict } from "@gooddata/sdk-ui";
import { type DashboardSelectorEvaluator } from "@gooddata/sdk-ui-dashboard";
import { OverlayAlignOnParentScrollProvider } from "@gooddata/sdk-ui-kit";

import { useDashboardAmbientContext } from "../context/hooks/useDashboardAmbientContext.js";
import { IntlWrapper } from "../localization/IntlWrapper.js";
import { PermissionsProvider } from "../permissions/PermissionsContext.js";
import { usePermissions } from "../permissions/usePermissions.js";

import {
    ConfigProvider,
    type ExternalLinkHandlerEvent,
    type GenAIAssistantInputVariant,
    type GenAIAssistantMode,
    type LinkHandlerEvent,
} from "./ConfigContext.js";
import { CustomizationProvider } from "./CustomizationProvider.js";
import { type IGenAIAssistantSlots } from "./customized/types.js";
import { GenAIChatWrapper } from "./GenAIChatWrapper.js";
import { GenAiStore, type GenAiStoreProps } from "./GenAiStore.js";
import { useDataLoad } from "./hooks/useDataLoad.js";
import { useEventHandlersWithModeChange } from "./hooks/useEventHandlersWithModeChange.js";

/**
 * Properties for the GenAIAssistant component.
 * @public
 */
export type GenAIAssistantProps = Omit<GenAiStoreProps, "children"> & {
    /**
     * The locale to use for the chat UI.
     */
    locale?: string;
    /**
     * Placeholder text for the chat input. Defaults to the bundled localized placeholder when omitted.
     * The supplied text is used as-is and is not translated.
     */
    inputPlaceholder?: string;
    /**
     * When provided, references to the metadata objects will be rendered as clickable links.
     * Otherwise, the metadata objects will be rendered as plain text (using object title).
     */
    onLinkClick?: (linkClickEvent: LinkHandlerEvent) => string | undefined;

    /**
     * URL prefixes that allow links to external sites in assistant answers to be clickable.
     * Matching is case-sensitive and uses plain string prefix matching; the first matching prefix
     * is passed to `onExternalLinkHandler`. Empty prefixes are ignored. For a hostname prefix, use
     * a trailing slash to avoid matching longer hostnames. Only absolute HTTP(S) URLs are eligible.
     */
    allowedExternalLinkPrefixes?: string[];

    /**
     * Called with the link URL, matched prefix, workspace ID, and click controls when a user opens an allowed external link.
     * The browser's default navigation proceeds unless the handler calls `preventDefault`.
     */
    onExternalLinkHandler?: (event: ExternalLinkHandlerEvent) => void;

    /**
     * When true, allows the chat to render links that open in a new tab or window. This
     * is handy only when embedding the chat in same environment where GD platform is running because
     * chat always create full URLs to the links.
     */
    allowNativeLinks?: boolean;

    /**
     * This will disable manage permissions for the user even if the user has them defined.
     */
    disableManage?: boolean;

    /**
     * This will disable analyze permissions for the user even if the user has them defined.
     */
    disableAnalyze?: boolean;

    /**
     * This will disable full control permissions for the user even if the user has them defined.
     */
    disableFullControl?: boolean;

    /**
     * Selector that is used to automatically build ambient context for the chat.
     * If its provided, the chat will automatically load the dashboards and related data
     * from it.
     */
    dashboardSelector?: DashboardSelectorEvaluator | null;

    /**
     * Customizations for the Gen AI assistant.
     */
    slots?: IGenAIAssistantSlots;

    /**
     * Additional class name applied to the root element.
     */
    className?: string;

    /**
     * Display mode of the assistant. Adapts the internal layout to a narrow or to a wide container;
     * the assistant always fills its parent element, so this does not resize it.
     * On small screens the fullscreen layout is always used.
     */
    mode?: GenAIAssistantMode;

    /**
     * Called when the display mode changes on its own, e.g. after `setFullscreenAction` is dispatched,
     * so that the embedding application can keep its own chrome in sync.
     */
    onModeChange?: (mode: GenAIAssistantMode) => void;

    /**
     * Appearance of the chat input. Defaults to `default`.
     */
    inputVariant?: GenAIAssistantInputVariant;
};

/**
 * Properties for the GenAIChat component.
 * @deprecated This is an old name. Use {@link GenAIAssistantProps} instead.
 * @public
 */
export type GenAIChatProps = GenAIAssistantProps;

/**
 * UI component that renders the Gen AI assistant.
 * @public
 */
export function GenAIAssistant(props: GenAIAssistantProps) {
    const {
        backend,
        workspace,
        locale,
        colorPalette,
        eventHandlers,
        settings,
        objectTypes,
        catalogItems,
        dashboards,
        visualizations,
        includeTags,
        excludeTags,
        isPreview,
        allowInteractionIntelligence,
        providedStore,
        onDispatcher,
        onLinkClick,
        mode,
        onModeChange,
        allowNativeLinks,
        isLinkEnabled,
    } = props;
    const effectiveBackend = useBackendStrict(backend);
    const effectiveWorkspace = useWorkspaceStrict(workspace);
    const effectiveEventHandlers = useEventHandlersWithModeChange(eventHandlers, onModeChange);

    return (
        <IntlWrapper locale={locale}>
            <GenAiStore
                backend={effectiveBackend}
                workspace={effectiveWorkspace}
                onDispatcher={onDispatcher}
                colorPalette={colorPalette}
                mode={mode}
                eventHandlers={effectiveEventHandlers}
                allowNativeLinks={allowNativeLinks}
                isLinkEnabled={isLinkEnabled}
                onLinkClick={onLinkClick}
                settings={settings}
                objectTypes={objectTypes}
                includeTags={includeTags}
                excludeTags={excludeTags}
                catalogItems={catalogItems}
                dashboards={dashboards}
                visualizations={visualizations}
                isPreview={isPreview}
                allowInteractionIntelligence={allowInteractionIntelligence}
                providedStore={providedStore}
            >
                <BackendProvider backend={effectiveBackend}>
                    <WorkspaceProvider workspace={effectiveWorkspace}>
                        <PermissionsProvider>
                            <GenAIContent {...props} />
                        </PermissionsProvider>
                    </WorkspaceProvider>
                </BackendProvider>
            </GenAiStore>
        </IntlWrapper>
    );
}

/**
 * UI component that renders the Gen AI chat.
 * @deprecated This is an old name. Use {@link GenAIAssistant} instead.
 * @public
 */
export const GenAIChat = GenAIAssistant;

function GenAIContent(props: GenAIChatProps) {
    const { slots, dashboardSelector, className, catalogItems } = props;
    const { permissions, loading } = usePermissions();

    useDashboardAmbientContext(dashboardSelector);
    useDataLoad();

    const canManage = props.disableManage ? false : (permissions.canManageProject ?? false);

    return (
        <ConfigProvider
            catalogItems={catalogItems}
            inputPlaceholder={props.inputPlaceholder}
            inputVariant={props.inputVariant}
            canFullControl={props.disableFullControl ? false : (permissions.canManageProject ?? false)}
            canManage={canManage}
            canAnalyze={props.disableAnalyze ? false : (permissions.canAnalyzeWorkspace ?? false)}
            canCreateDocument={permissions.canCreateDocument ?? canManage}
            allowedExternalLinkPrefixes={props.allowedExternalLinkPrefixes}
            onExternalLinkHandler={props.onExternalLinkHandler}
        >
            <CustomizationProvider slots={slots}>
                <OverlayAlignOnParentScrollProvider>
                    <GenAIChatWrapper initializing={loading} className={className} autofocus />
                </OverlayAlignOnParentScrollProvider>
            </CustomizationProvider>
        </ConfigProvider>
    );
}
