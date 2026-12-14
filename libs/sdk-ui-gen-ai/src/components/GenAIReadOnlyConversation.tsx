// (C) 2026 GoodData Corporation

import { useCallback, useMemo } from "react";

import cx from "classnames";
import { Provider as StoreProvider, useDispatch } from "react-redux";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { BackendProvider, WorkspaceProvider, useBackendStrict, useWorkspaceStrict } from "@gooddata/sdk-ui";
import { OverlayAlignOnParentScrollProvider } from "@gooddata/sdk-ui-kit";

import { IntlWrapper } from "../localization/IntlWrapper.js";
import { PermissionsProvider } from "../permissions/PermissionsContext.js";
import { usePermissions } from "../permissions/usePermissions.js";
import { EventDispatcher } from "../store/events.js";
import { cancelAsyncAction, loadThreadAction } from "../store/messages/messagesSlice.js";
import { OptionsDispatcher } from "../store/options.js";
import { type IGenAIConversationLoader } from "../store/sideEffects/conversationReadOnly.js";
import { getStore } from "../store/store.js";

import { ConfigProvider } from "./ConfigContext.js";
import { CustomizationProvider } from "./CustomizationProvider.js";
import { ErrorBoundary } from "./ErrorBoundary.js";
import { useDataLoad } from "./hooks/useDataLoad.js";
import { useThreadLoading } from "./hooks/useThreadLoading.js";
import { Messages } from "./Messages.js";

/**
 * Properties for the {@link GenAIReadOnlyConversation} component.
 * @internal
 */
export interface IGenAIReadOnlyConversationProps {
    /**
     * Backend to render the conversation with. Taken from the context when omitted.
     */
    backend?: IAnalyticalBackend;
    /**
     * Workspace the conversation belongs to. Taken from the context when omitted.
     */
    workspace?: string;
    /**
     * Loads the conversation. Keep it stable: a new loader loads the conversation again.
     */
    loader: IGenAIConversationLoader;
    /**
     * The locale to use for the UI.
     */
    locale?: string;
    /**
     * Additional class name applied to the root element.
     */
    className?: string;
}

/**
 * Renders a stored conversation the way the Gen AI assistant shows it, with no prompt and nothing
 * that would continue or change the conversation.
 * @internal
 */
export function GenAIReadOnlyConversation({
    backend,
    workspace,
    loader,
    locale,
    className,
}: IGenAIReadOnlyConversationProps) {
    const effectiveBackend = useBackendStrict(backend);
    const effectiveWorkspace = useWorkspaceStrict(workspace);

    // An own store, so the conversation never mixes with a Gen AI store of the user's own chat.
    const store = useMemo(
        () =>
            getStore(
                effectiveBackend,
                effectiveWorkspace,
                new EventDispatcher(),
                new OptionsDispatcher(),
                false,
                false,
                loader,
            ),
        [effectiveBackend, effectiveWorkspace, loader],
    );

    return (
        <IntlWrapper locale={locale}>
            <StoreProvider store={store}>
                <BackendProvider backend={effectiveBackend}>
                    <WorkspaceProvider workspace={effectiveWorkspace}>
                        <PermissionsProvider>
                            <ReadOnlyConversationContent className={className} />
                        </PermissionsProvider>
                    </WorkspaceProvider>
                </BackendProvider>
            </StoreProvider>
        </IntlWrapper>
    );
}

function ReadOnlyConversationContent({ className }: { className?: string }) {
    const dispatch = useDispatch();
    const { permissions, loading } = usePermissions();

    const loadThread = useCallback(() => dispatch(loadThreadAction()), [dispatch]);
    const cancelLoading = useCallback(() => dispatch(cancelAsyncAction()), [dispatch]);

    useDataLoad();
    useThreadLoading({ initializing: loading, loadThread, cancelLoading });

    const canManage = permissions.canManageProject ?? false;

    return (
        <ConfigProvider
            readOnly
            canFullControl={canManage}
            canManage={canManage}
            canAnalyze={permissions.canAnalyzeWorkspace ?? false}
            canCreateDocument={permissions.canCreateDocument ?? canManage}
        >
            <CustomizationProvider>
                <OverlayAlignOnParentScrollProvider>
                    <ErrorBoundary>
                        <div className={cx("gd-gen-ai-chat", "gd-gen-ai-chat--read-only", className)}>
                            <Messages initializing={loading} />
                        </div>
                    </ErrorBoundary>
                </OverlayAlignOnParentScrollProvider>
            </CustomizationProvider>
        </ConfigProvider>
    );
}
