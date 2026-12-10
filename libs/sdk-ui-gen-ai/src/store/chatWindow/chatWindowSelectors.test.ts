// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";
import { type IGenAIUserContext, idRef } from "@gooddata/sdk-model";

import { messagesSliceReducer } from "../messages/messagesSlice.js";
import { type RootState } from "../types.js";

import {
    agentSwitchingActiveSelector,
    allowInteractionIntelligenceSelector,
    ambientContextSelector,
    hasPinnedContextSelector,
    interactionIntelligenceEnabledSelector,
    isKeyDriverAnalysisMountedSelector,
    isPreviewSelector,
    reasoningEffortEnabledSelector,
    userContextSelector,
} from "./chatWindowSelectors.js";
import {
    addContextReferenceAction,
    chatWindowSliceName,
    chatWindowSliceReducer,
    getInitialChatWindowState,
    setAmbientUserContextAction,
    setUserContextAction,
} from "./chatWindowSlice.js";

const makeState = (isPreview?: boolean): RootState => ({
    messages: messagesSliceReducer(undefined, { type: "test/init" }),
    [chatWindowSliceName]: {
        ...getInitialChatWindowState({ isPreview }),
    },
});

describe("chatWindowSelectors", () => {
    it("should initialize preview mode before side effects read selectors", () => {
        const state = makeState(true);

        expect(isPreviewSelector(state)).toBe(true);
        expect(agentSwitchingActiveSelector(state)).toBe(false);
    });

    it("should keep agent switching active outside of preview mode", () => {
        expect(agentSwitchingActiveSelector(makeState(false))).toBe(true);
    });

    it("should return whether KeyDriverAnalysis is mounted", () => {
        const state = makeState();
        expect(isKeyDriverAnalysisMountedSelector(state)).toBe(false);

        const mountedState: RootState = {
            ...state,
            [chatWindowSliceName]: {
                ...state[chatWindowSliceName],
                isKeyDriverAnalysisMounted: true,
            },
        };
        expect(isKeyDriverAnalysisMountedSelector(mountedState)).toBe(true);
    });
});

describe("interactionIntelligenceEnabledSelector", () => {
    const stateWith = (
        allowInteractionIntelligence: boolean | undefined,
        settings: IUserWorkspaceSettings,
    ): RootState => ({
        messages: messagesSliceReducer(undefined, { type: "test/init" }),
        // The prop seeds the store at creation rather than being dispatched — it is a mount-time
        // switch between two usages of the assistant, not something that changes.
        [chatWindowSliceName]: {
            ...getInitialChatWindowState({ allowInteractionIntelligence }),
            settings,
        },
    });

    it("should be disabled when the prop is off and the flag is on", () => {
        const state = stateWith(false, {
            enableGenAiInteractionIntelligence: true,
        } as IUserWorkspaceSettings);

        expect(allowInteractionIntelligenceSelector(state)).toBe(false);
        expect(interactionIntelligenceEnabledSelector(state)).toBe(false);
    });

    it("should be disabled when the prop is on and the flag is off", () => {
        const state = stateWith(true, {
            enableGenAiInteractionIntelligence: false,
        } as IUserWorkspaceSettings);

        expect(allowInteractionIntelligenceSelector(state)).toBe(true);
        expect(interactionIntelligenceEnabledSelector(state)).toBe(false);
    });

    it("should be disabled when both the prop and the flag are off", () => {
        const state = stateWith(false, {
            enableGenAiInteractionIntelligence: false,
        } as IUserWorkspaceSettings);

        expect(interactionIntelligenceEnabledSelector(state)).toBe(false);
    });

    it("should be enabled only when both the prop and the flag are on", () => {
        const state = stateWith(true, { enableGenAiInteractionIntelligence: true } as IUserWorkspaceSettings);

        expect(interactionIntelligenceEnabledSelector(state)).toBe(true);
    });

    it("should treat an unset prop as disabled", () => {
        const state = stateWith(undefined, {
            enableGenAiInteractionIntelligence: true,
        } as IUserWorkspaceSettings);

        expect(allowInteractionIntelligenceSelector(state)).toBe(false);
        expect(interactionIntelligenceEnabledSelector(state)).toBe(false);
    });
});

describe("ambientContextSelector", () => {
    it("keeps the conversation draft the open document is shown from", () => {
        const userContext: IGenAIUserContext = {
            view: { publisherDocument: { title: "Q1", draftRef: "report_1" } },
        };
        const state: RootState = {
            messages: messagesSliceReducer(undefined, { type: "test/init" }),
            [chatWindowSliceName]: chatWindowSliceReducer(
                {
                    ...getInitialChatWindowState(),
                    settings: { enableAiContextSetup: true } as IUserWorkspaceSettings,
                },
                setAmbientUserContextAction({ userContext }),
            ),
        };

        expect(ambientContextSelector(state)?.view?.publisherDocument?.draftRef).toBe("report_1");
    });
});

describe("effectiveUserContextSelector", () => {
    const oneShotContext: IGenAIUserContext = {
        view: { dashboard: { ref: idRef("one-shot", "analyticalDashboard"), widgets: [] } },
    };
    const ambientContext: IGenAIUserContext = {
        view: {
            dashboard: {
                ref: idRef("ambient", "analyticalDashboard"),
                title: "Revenue Dashboard",
                widgets: [],
                filters: [
                    {
                        type: "attribute_filter",
                        using: "label.region",
                        state: { include: ["Europe"] },
                        title: "Region",
                    },
                ],
            },
        },
    };

    const stateWith = (...actions: Parameters<typeof chatWindowSliceReducer>[1][]): RootState => ({
        messages: messagesSliceReducer(undefined, { type: "test/init" }),
        [chatWindowSliceName]: actions.reduce(chatWindowSliceReducer, {
            ...getInitialChatWindowState(),
            settings: {
                enableAiContextSetup: true,
            } as IUserWorkspaceSettings,
        }),
    });

    it("should return undefined without any context", () => {
        expect(userContextSelector(stateWith({ type: "test/init" }))).toBeUndefined();
    });

    it("should return the ambient context when no one-shot context is set", () => {
        const state = stateWith(setAmbientUserContextAction({ userContext: ambientContext }));

        expect(userContextSelector(state)).toEqual(ambientContext);
    });

    it("should prefer the one-shot context over the ambient context", () => {
        const state = stateWith(
            setAmbientUserContextAction({ userContext: ambientContext }),
            setUserContextAction({ userContext: oneShotContext }),
        );

        expect(userContextSelector(state)).toEqual(oneShotContext);
    });

    it("should clear the ambient context when the host reports undefined", () => {
        const state = stateWith(
            setAmbientUserContextAction({ userContext: ambientContext }),
            setAmbientUserContextAction({ userContext: undefined }),
        );

        // The ambient context was merged into the active one, so clearing it has to subtract it
        // again - otherwise the dashboard the user just left keeps being sent with every request.
        expect(userContextSelector(state)).toBeUndefined();
    });

    it("should update active context via addContextReferenceAction when it matches ambient", () => {
        const state = stateWith(
            setAmbientUserContextAction({ userContext: ambientContext }),
            addContextReferenceAction({
                object: {
                    id: "ambient",
                    ref: idRef("ambient", "analyticalDashboard"),
                    title: "Revenue Dashboard",
                    type: "dashboard",
                    where: "view.dashboard",
                    nesting: 0,
                },
            }),
        );

        expect(userContextSelector(state)).toEqual(ambientContext);
    });
});

describe("hasPinnedContextSelector", () => {
    const ambientContext: IGenAIUserContext = {
        view: { dashboard: { ref: idRef("ambient", "analyticalDashboard"), title: "2. Sales", widgets: [] } },
    };

    const stateWith = (
        settings: Partial<IUserWorkspaceSettings>,
        ...actions: Parameters<typeof chatWindowSliceReducer>[1][]
    ): RootState => ({
        messages: messagesSliceReducer(undefined, { type: "test/init" }),
        [chatWindowSliceName]: actions.reduce(chatWindowSliceReducer, {
            ...getInitialChatWindowState(),
            settings: settings as IUserWorkspaceSettings,
        }),
    });

    it("should be false without any context", () => {
        expect(hasPinnedContextSelector(stateWith({ enableAiContextSetup: true }))).toBe(false);
    });

    it("should be false for the ambient context alone", () => {
        const state = stateWith(
            { enableAiContextSetup: true },
            setAmbientUserContextAction({ userContext: ambientContext }),
        );

        expect(hasPinnedContextSelector(state)).toBe(false);
    });

    it("should be false for an open document that is not saved yet", () => {
        const state = stateWith(
            { enableAiContextSetup: true },
            setAmbientUserContextAction({ userContext: { view: { publisherDocument: { title: "Draft" } } } }),
        );

        expect(hasPinnedContextSelector(state)).toBe(false);
    });

    it("should be true for a document that is not saved yet while another document is open", () => {
        const state = stateWith(
            { enableAiContextSetup: false },
            setAmbientUserContextAction({
                userContext: { view: { publisherDocument: { ref: idRef("q1", "report"), title: "Q1" } } },
            }),
            setUserContextAction({ userContext: { view: { publisherDocument: { title: "Draft" } } } }),
        );

        expect(hasPinnedContextSelector(state)).toBe(true);
    });

    it("should be true for an object pinned from the ambient dashboard", () => {
        const state = stateWith(
            { enableAiContextSetup: true },
            setAmbientUserContextAction({ userContext: ambientContext }),
            addContextReferenceAction({
                object: {
                    id: "net-sales",
                    ref: idRef("net-sales", "insight"),
                    title: "Net Sales Over Time",
                    type: "widget",
                    where: "referencedObjects",
                    context: {
                        ref: idRef("ambient", "analyticalDashboard"),
                        title: "2. Sales",
                        type: "DASHBOARD",
                    },
                    nesting: 1,
                },
            }),
        );

        expect(hasPinnedContextSelector(state)).toBe(true);
    });

    it("should be true for a context attached while the chips are hidden", () => {
        const state = stateWith(
            { enableAiContextSetup: false },
            setUserContextAction({ userContext: ambientContext }),
        );

        expect(hasPinnedContextSelector(state)).toBe(true);
    });

    describe("with an open document", () => {
        const documentContext = (identifier: string): IGenAIUserContext => ({
            view: { publisherDocument: { ref: idRef(identifier, "report"), title: identifier } },
        });

        it("should be false for the ambient document alone", () => {
            const state = stateWith(
                { enableAiContextSetup: true },
                setAmbientUserContextAction({ userContext: documentContext("q1") }),
            );

            expect(hasPinnedContextSelector(state)).toBe(false);
        });

        it("should be false for the ambient v2 document alone", () => {
            const state = stateWith(
                { enableAiContextSetup: true },
                setAmbientUserContextAction({
                    userContext: { view: { publisherDocumentV2: { ref: idRef("d1"), title: "D1" } } },
                }),
            );

            expect(hasPinnedContextSelector(state)).toBe(false);
        });

        it("should be true for a document other than the ambient one", () => {
            const state = stateWith(
                { enableAiContextSetup: true },
                setAmbientUserContextAction({ userContext: documentContext("q1") }),
                setUserContextAction({ userContext: documentContext("q2") }),
            );

            expect(hasPinnedContextSelector(state)).toBe(true);
        });
    });

    describe("reasoning effort", () => {
        const withState = (enableGenAiReasoningEffort: boolean, llmProviderType?: string): RootState => {
            const state = makeState();
            return {
                ...state,
                [chatWindowSliceName]: {
                    ...state[chatWindowSliceName],
                    settings: { enableGenAiReasoningEffort } as IUserWorkspaceSettings,
                    llmProviderType,
                },
            };
        };

        it("shows the setting when the flag is on and the provider supports effort", () => {
            expect(reasoningEffortEnabledSelector(withState(true, "OPENAI"))).toBe(true);
        });

        it("shows the setting while the provider type is unknown", () => {
            expect(reasoningEffortEnabledSelector(withState(true))).toBe(true);
        });

        it("hides the setting for the GoodData.AI native provider", () => {
            expect(reasoningEffortEnabledSelector(withState(true, "GOODDATA_AI"))).toBe(false);
        });

        it("hides the setting when the flag is off", () => {
            expect(reasoningEffortEnabledSelector(withState(false, "OPENAI"))).toBe(false);
        });
    });
});
