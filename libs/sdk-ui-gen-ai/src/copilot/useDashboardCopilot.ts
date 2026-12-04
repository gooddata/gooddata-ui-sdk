// (C) 2026 GoodData Corporation

import { useCallback, useEffect, useMemo, useState } from "react";

import { type EnhancedStore } from "@reduxjs/toolkit";

import {
    type DashboardDispatch,
    type DashboardSelectorEvaluator,
    type IDashboardProps,
    anyDashboardEventHandler,
    changeDashboardDefinition,
    isDashboardCommandFailed,
    isDashboardCommandRejected,
    isDashboardDefinitionChanged,
    isDashboardDeinitialized,
    isDashboardSaved,
    selectDashboardId,
    selectDashboardLoading,
    selectIsInEditMode,
} from "@gooddata/sdk-ui-dashboard";

import { type LinkHandlerEvent, isDashboardProposalOpenEvent } from "../components/ConfigContext.js";
import { type GenAIAssistantProps } from "../components/GenAIChat.js";
import { type GenAiStoreProps } from "../components/GenAiStore.js";
import { makeUserItem } from "../model.js";
import { type ChatEvent, type ChatEventHandler } from "../store/events.js";
import {
    activateConversationAction,
    dashboardSavedAction,
    newMessageAction,
    startNewConversationAction,
} from "../store/messages/messagesSlice.js";

import { CopilotHandler } from "./CopilotHandler.js";
import { type ICopilotInteractionComposingWithHandlerProps } from "./CopilotInteractionComposingWithHandler.js";
import { selectCopilotReplyThreadId } from "./selectors.js";
import { CopilotBuildType, type ICopilotScope, type ICopilotTarget } from "./types.js";
import { useCopilotSnapshot } from "./useCopilotSnapshot.js";

/** Props and actions connecting one dashboard to a shared assistant store. @public */
export interface IUseDashboardCopilotResult {
    /** Hook-owned workflow handler, also usable by custom progress presentations. */
    copilot: CopilotHandler;
    /**
     * Get props for the outer GenAiStore, not the nested assistant. Appends application event handlers
     * after internal handlers and calls the internal onDispatcher before the application callback.
     * Other props pass through unchanged. Call without arguments for the default connection.
     */
    genAiStoreProps: (props?: Omit<GenAiStoreProps, "children">) => Omit<GenAiStoreProps, "children">;
    /**
     * Get props for Dashboard. Appends application event handlers after internal handlers and calls
     * the internal onStateChange before the application callback. Merges config while keeping aiMode
     * controlled by the copilot. After a definition is applied, AI mode stays active until a successful
     * save, cancellation, or dashboard disconnection. Work ending without an applied definition clears
     * AI mode; other props pass through unchanged. Call without arguments for defaults.
     */
    dashboardProps: (props?: IDashboardProps) => IDashboardProps;
    /**
     * Get props for the assistant inside the shared GenAiStore. Keeps dashboardSelector controlled by
     * the hook to maintain ambient context. Composes onLinkClick to remember a handled dashboard
     * proposal's originating conversation for save synchronization; it does not prevent navigation or
     * change the application's return value. Other props pass through unchanged. Attach chat event
     * handlers to the outer store using genAiStoreProps. Call without arguments for defaults.
     */
    assistantProps: (props?: GenAIAssistantProps) => GenAIAssistantProps;
    /** Pass to CopilotInteractionComposingWithHandler around the dashboard. */
    composingProps: Omit<ICopilotInteractionComposingWithHandlerProps, "children">;
    /** Send a message in the current conversation. Ignored until the shared store is ready. */
    sendMessage: (message: string) => void;
    /**
     * Start a new conversation and generate into a new, empty dashboard in edit mode.
     * Dashboard building must be enabled by the integrator. Generation progress is cancelled if an
     * assistant message identifies an agent without any registered dashboard skills; chat continues normally.
     */
    generateDashboard: (message: string) => void;
    /**
     * Prevent new definition applications for pending dashboard creation or edits and clear persistent AI mode.
     *
     * @remarks
     * Does not stop the assistant stream or undo applied changes. A definition application already started
     * is not interrupted and may still complete or be acknowledged after cancellation.
     */
    cancelGeneration: () => void;
    /** Select the waiting workflow's originating conversation in the shared assistant. */
    replyInChat: () => void;
}

/**
 * Connect a dashboard and assistant using one CopilotHandler and one outer GenAiStore.
 *
 * @remarks
 * Call once per dashboard/assistant pair. Call `dashboardProps`, `genAiStoreProps`, and `assistantProps` with optional
 * application props, then spread their results onto the respective components. These getters compose
 * event handlers and connection callbacks so application customizations do not replace internal wiring.
 * Spread `composingProps` directly;
 * keep the assistant beside the dashboard and wrap only the dashboard in the composing presentation.
 * Definitions are applied only to an initialized dashboard in edit mode. To generate a new dashboard,
 * mount an empty Dashboard in edit mode before calling `generateDashboard`; this hook does not navigate
 * or replace an existing saved dashboard. Remount the pair when changing backend or workspace.
 * To open a proposal, handle `onLinkClick` through `assistantProps` and pass its dashboard to Dashboard's
 * `dashboard` prop with `config.aiMode: "active"` and `config.references` set to
 * `{ insights: event.insights, plugins: [] }`. Apply the active-mode fallback after composing
 * `dashboardProps`, which controls AI workflow modes and otherwise returns an undefined mode when idle.
 * The host opens the proposal; this hook does not navigate. Saves with a matching original dashboard ID
 * are synchronized to the proposal's originating conversation when no hook-applied definition supplies the source.
 *
 * @returns Component props and actions for the connected dashboard and assistant.
 * @public
 */
export function useDashboardCopilot(): IUseDashboardCopilotResult {
    const [dashboardSelector, setDashboardSelector] = useState<DashboardSelectorEvaluator | null>(null);
    const [isAiMode, setIsAiMode] = useState(false);
    const connection = useMemo(() => createDashboardConnection(setDashboardSelector, setIsAiMode), []);
    const getDashboardEventHandlers = useMemo(
        () => createEventHandlersGetter(connection.dashboardProps.eventHandlers),
        [connection],
    );
    const getChatEventHandlers = useMemo(
        () => createEventHandlersGetter(connection.genAiStoreProps.eventHandlers),
        [connection],
    );
    const { copilot } = connection;
    const snapshot = useCopilotSnapshot(copilot);
    const scope: ICopilotScope = {
        type: CopilotBuildType.Dashboard,
        objectId: snapshot.context.objectId,
        isEditing: snapshot.context.isEditing,
    };
    const status = copilot.getStatus(scope);

    const genAiStoreProps = useCallback<IUseDashboardCopilotResult["genAiStoreProps"]>(
        (props = {}) => ({
            ...props,
            eventHandlers: getChatEventHandlers(props.eventHandlers),
            onDispatcher: props.onDispatcher
                ? (dispatch) => {
                      connection.genAiStoreProps.onDispatcher(dispatch);
                      props.onDispatcher?.(dispatch);
                  }
                : connection.genAiStoreProps.onDispatcher,
        }),
        [connection, getChatEventHandlers],
    );

    const dashboardProps = useCallback<IUseDashboardCopilotResult["dashboardProps"]>(
        (props = {}) => ({
            ...props,
            eventHandlers: getDashboardEventHandlers(props.eventHandlers),
            onStateChange: props.onStateChange
                ? (state, dispatch) => {
                      connection.dashboardProps.onStateChange(state, dispatch);
                      props.onStateChange?.(state, dispatch);
                  }
                : connection.dashboardProps.onStateChange,
            config: {
                ...props.config,
                aiMode: status === "idle" ? (isAiMode ? "active" : undefined) : status,
            },
        }),
        [connection, getDashboardEventHandlers, isAiMode, status],
    );

    const assistantProps = useCallback<IUseDashboardCopilotResult["assistantProps"]>(
        (props = {}) => ({
            ...props,
            dashboardSelector,
            ...(props.onLinkClick
                ? {
                      onLinkClick: (event: LinkHandlerEvent) => {
                          const result = props.onLinkClick!(event);
                          connection.proposalOpened(event);
                          return result;
                      },
                  }
                : {}),
        }),
        [connection, dashboardSelector],
    );

    useEffect(() => {
        connection.activate();
        return connection.deactivate;
    }, [connection]);

    return {
        copilot,
        genAiStoreProps,
        dashboardProps,
        assistantProps,
        composingProps: { copilot, scope, onReplyInChat: connection.replyInChat },
        sendMessage: connection.sendMessage,
        generateDashboard: connection.generateDashboard,
        cancelGeneration: connection.cancelGeneration,
        replyInChat: connection.replyInChat,
    };
}

function createEventHandlersGetter<T>(internalHandlers: T[]) {
    const cache = new WeakMap<T[], T[]>();
    return (handlers?: T[]): T[] => {
        if (!handlers) {
            return internalHandlers;
        }
        let combined = cache.get(handlers);
        if (!combined) {
            combined = [...internalHandlers, ...handlers];
            cache.set(handlers, combined);
        }
        return combined;
    };
}

function createDashboardConnection(
    onSelectorChange: (selector: () => DashboardSelectorEvaluator | null) => void,
    onAiModeChange: (isAiMode: boolean) => void,
) {
    const type = CopilotBuildType.Dashboard;
    let active = true;
    let wasWorking = false;
    let workAppliedDefinition = false;
    let dashboardDispatch: DashboardDispatch | undefined;
    let chatDispatch: EnhancedStore["dispatch"] | undefined;
    const applications = new Map<string, ICopilotTarget>();
    const proposalSources = new Map<string, string>();

    const copilot = new CopilotHandler({
        registrations: [
            {
                type,
                skills: ["dashboard_builder", "dashboard_editor"],
                resolveDefinition: (event, context, snapshot) => {
                    if (
                        !dashboardDispatch ||
                        !context.isEditing ||
                        event.definitionType !== "dashboard" ||
                        !event.dashboard
                    ) {
                        return undefined;
                    }
                    const ownsGeneration = snapshot.requests.some(
                        (request) =>
                            !request.superseded &&
                            request.revision > (snapshot.generationRevision ?? 0) &&
                            request.conversationId === event.conversationId &&
                            (request.generation === type ||
                                (request.type === type && request.intent === "create")),
                    );
                    return event.dashboard.identifier === context.objectId || ownsGeneration
                        ? { type, objectId: event.dashboard.identifier }
                        : undefined;
                },
                onApplyDefinition: (event, applicationId, target) => {
                    applications.set(applicationId, target);
                    try {
                        dashboardDispatch!(
                            changeDashboardDefinition(
                                event.dashboard!,
                                { insights: event.insights ?? [] },
                                applicationId,
                            ),
                        );
                    } catch (error) {
                        applications.delete(applicationId);
                        throw error;
                    }
                },
            },
        ],
        onClarificationQuestions: () => replyInChat(),
    });

    copilot.subscribe(() => {
        const { context } = copilot.getSnapshot();
        const isWorking = copilot.getStatus({ ...context, type }) !== "idle";
        // After cancellation, ongoing work must not reactivate AI mode.
        if (active && isWorking && !wasWorking) {
            workAppliedDefinition = false;
            onAiModeChange(true);
        } else if (active && !isWorking && wasWorking && !workAppliedDefinition) {
            onAiModeChange(false);
        }
        wasWorking = isWorking;
    });

    function interruptApplications() {
        for (const id of applications.keys()) {
            copilot.definitionApplicationInterrupted(id);
        }
        applications.clear();
    }

    function disconnectDashboard() {
        dashboardDispatch = undefined;
        interruptApplications();
        copilot.resetInteraction();
        copilot.cancelGeneration(type);
        copilot.setContext({});
        onAiModeChange(false);
        onSelectorChange(() => null);
    }

    function replyInChat() {
        if (!active) {
            return;
        }
        const snapshot = copilot.getSnapshot();
        const conversationId = selectCopilotReplyThreadId(snapshot, { type, ...snapshot.context });
        if (conversationId) {
            chatDispatch?.(activateConversationAction({ conversationId }));
        }
    }

    function sendMessage(message: string) {
        if (active && message.trim()) {
            chatDispatch?.(newMessageAction(makeUserItem({ type: "text", text: message })));
        }
    }

    const chatEventHandler: ChatEventHandler<ChatEvent> = {
        eval: (event): event is ChatEvent => event !== undefined,
        handler: (event) => {
            if (active) {
                copilot.handleEvent(event);
            }
        },
    };

    return {
        copilot,
        proposalOpened: (event: LinkHandlerEvent) => {
            if (active && isDashboardProposalOpenEvent(event) && event.conversationId) {
                proposalSources.set(event.dashboard.identifier, event.conversationId);
            }
        },
        genAiStoreProps: {
            eventHandlers: [chatEventHandler],
            onDispatcher: (dispatch: EnhancedStore["dispatch"]) => {
                chatDispatch = dispatch;
            },
        },
        dashboardProps: {
            onStateChange: (state, dispatch) => {
                if (!active) {
                    return;
                }
                const loading = selectDashboardLoading(state);
                if (loading.loading || !loading.result) {
                    if (dashboardDispatch) {
                        disconnectDashboard();
                    }
                    return;
                }
                if (dashboardDispatch && dashboardDispatch !== dispatch) {
                    disconnectDashboard();
                }
                dashboardDispatch = dispatch;
                const selector: DashboardSelectorEvaluator = (select) => select(state);
                copilot.setContext({
                    type,
                    objectId: selectDashboardId(state),
                    isEditing: selectIsInEditMode(state),
                });
                onSelectorChange(() => selector);
            },
            eventHandlers: [
                anyDashboardEventHandler((event) => {
                    if (!active) {
                        return;
                    }
                    if (isDashboardDeinitialized(event)) {
                        disconnectDashboard();
                        return;
                    }
                    const target = event.correlationId ? applications.get(event.correlationId) : undefined;
                    if (target && event.correlationId) {
                        if (isDashboardDefinitionChanged(event)) {
                            applications.delete(event.correlationId);
                            workAppliedDefinition = true;
                            copilot.definitionApplied(event.correlationId, target);
                        } else if (isDashboardCommandFailed(event) || isDashboardCommandRejected(event)) {
                            applications.delete(event.correlationId);
                            copilot.definitionApplicationInterrupted(event.correlationId);
                        }
                    }
                    if (isDashboardSaved(event)) {
                        onAiModeChange(false);
                        const { dashboard, originalDashboardId, savedInsights } = event.payload;
                        const source =
                            copilot.getAppliedSource({
                                type,
                                objectId: originalDashboardId ?? dashboard.identifier,
                            }) ??
                            (originalDashboardId
                                ? { conversationId: proposalSources.get(originalDashboardId) }
                                : undefined);
                        if (source?.conversationId) {
                            chatDispatch?.(
                                dashboardSavedAction({
                                    conversationId: source.conversationId,
                                    originalDashboardId: originalDashboardId ?? dashboard.identifier,
                                    savedDashboardId: dashboard.identifier,
                                    savedInsights: savedInsights ?? [],
                                }),
                            );
                        }
                    }
                }),
            ],
        } satisfies Pick<IDashboardProps, "onStateChange" | "eventHandlers">,
        sendMessage,
        generateDashboard: (message: string) => {
            if (!active || !chatDispatch || !dashboardDispatch || !message.trim()) {
                return;
            }
            const { context } = copilot.getSnapshot();
            if (!context.isEditing || context.objectId) {
                return;
            }
            copilot.startGeneration(type);
            chatDispatch(startNewConversationAction());
            sendMessage(message);
        },
        cancelGeneration: () => {
            if (!active) {
                return;
            }
            copilot.cancelGeneration(type);
            onAiModeChange(false);
        },
        replyInChat,
        activate: () => {
            active = true;
        },
        deactivate: () => {
            active = false;
            interruptApplications();
            // React StrictMode replays effects before this microtask; do not dispose a reactivated instance.
            queueMicrotask(() => {
                if (!active) {
                    copilot.dispose();
                }
            });
        },
    };
}
