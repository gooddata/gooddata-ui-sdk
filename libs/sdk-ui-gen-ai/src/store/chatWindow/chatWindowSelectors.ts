// (C) 2024-2026 GoodData Corporation

import { createSelector } from "@reduxjs/toolkit";

import { type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";
import {
    type CatalogItem,
    type GenAIObjectType,
    type IAllowedRelationshipType,
    type IColorPalette,
    type IGenAIUserContext,
    areObjRefsEqual,
    isIdentifierRef,
} from "@gooddata/sdk-model";
import type { IKdaDefinition } from "@gooddata/sdk-ui-dashboard";

import {
    isSameViewedPublisherDocument,
    viewedPublisherDocument,
} from "../../context/viewedPublisherDocument.js";
import { type ContextObjectsState, type SelectedContext } from "../../types.js";
import { type RootState } from "../types.js";

import { chatWindowSliceName } from "./chatWindowSlice.js";

const chatWindowSliceSelector = (state: RootState) => state[chatWindowSliceName];

export const isOpenSelector: (state: RootState) => boolean = createSelector(
    chatWindowSliceSelector,
    (state) => state.isOpen,
);

export const isFullscreenSelector: (state: RootState) => boolean = createSelector(
    chatWindowSliceSelector,
    (state) => state.isFullscreen,
);

export const isHistorySelector: (state: RootState) => boolean = createSelector(
    chatWindowSliceSelector,
    (state) => state.isHistory,
);

export const colorPaletteSelector: (state: RootState) => IColorPalette | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.colorPalette,
);

export const settingsSelector: (state: RootState) => IUserWorkspaceSettings | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.settings,
);

export const isPreviewSelector: (state: RootState) => boolean = createSelector(
    chatWindowSliceSelector,
    (state) => state.isPreview === true,
);

export const contextSetupEnabledSelector: (state: RootState) => boolean = createSelector(
    settingsSelector,
    (settings) => settings?.enableAiContextSetup === true,
);

// Whether the active LLM provider accepts a reasoning effort. When it does not, the chat neither
// offers the effort setting nor sends a picked effort.
export const llmProviderTypeSelector: (state: RootState) => string | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.llmProviderType,
);

// GoodData.AI native inference takes no reasoning effort. An unknown provider type (not loaded
// yet, or an older backend) counts as supported.
export const reasoningEffortSupportedSelector: (state: RootState) => boolean = createSelector(
    llmProviderTypeSelector,
    (type) => type !== "GOODDATA_AI",
);

// Whether the effort setting (Quick / Thinking) is shown.
export const reasoningEffortEnabledSelector: (state: RootState) => boolean = createSelector(
    settingsSelector,
    reasoningEffortSupportedSelector,
    (settings, supported) => settings?.["enableGenAiReasoningEffort"] === true && supported,
);

// Whether the agent switcher is usable in the current chat context. It is never usable in preview
// mode: the assistant is pinned to the single preview agent being built, so the switcher stays
// hidden and the legacy input is used.
export const agentSwitchingActiveSelector: (state: RootState) => boolean = createSelector(
    isPreviewSelector,
    (isPreview) => !isPreview,
);

export const allowInteractionIntelligenceSelector: (state: RootState) => boolean = createSelector(
    chatWindowSliceSelector,
    (state) => state.allowInteractionIntelligence === true,
);

// Whether the Interaction Intelligence panel is enabled in the current chat context.
// Requires both the plug-in instance to allow it (agent builder passes `allowInteractionIntelligence`)
// and the workspace-level feature flag to be on.
export const interactionIntelligenceEnabledSelector: (state: RootState) => boolean = createSelector(
    allowInteractionIntelligenceSelector,
    settingsSelector,
    (allowInteractionIntelligence, settings) =>
        allowInteractionIntelligence && settings?.["enableGenAiInteractionIntelligence"] === true,
);

// Whether the timeline bar is shown inside the (already gated) Interaction Intelligence panel.
export const interactionIntelligenceTimelineEnabledSelector: (state: RootState) => boolean = createSelector(
    settingsSelector,
    (settings) => settings?.["enableGenAiInteractionIntelligence_timeline"] === true,
);

export const objectTypesSelector: (state: RootState) => GenAIObjectType[] | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.objectTypes,
);

export const allowedRelationshipTypesSelector: (state: RootState) => IAllowedRelationshipType[] | undefined =
    createSelector(chatWindowSliceSelector, (state) => state.allowedRelationshipTypes);

export const tagsSelector: (state: RootState) => {
    includeTags: string[] | undefined;
    excludeTags: string[] | undefined;
} = createSelector(chatWindowSliceSelector, (state) => {
    return {
        includeTags: state.includeTags,
        excludeTags: state.excludeTags,
    };
});

export const catalogItemsSelector: (state: RootState) => CatalogItem[] = createSelector(
    chatWindowSliceSelector,
    (state) => {
        return state.catalogItems ?? [];
    },
);

export const catalogItemsStateSelector: (state: RootState) => RootState["chatWindow"]["catalogItemsState"] =
    createSelector(chatWindowSliceSelector, (state) => {
        return state.catalogItemsState;
    });

export const contextObjectsSelector: (state: RootState) => ContextObjectsState = createSelector(
    chatWindowSliceSelector,
    (state) => state.contextObjects,
);

export const contextObjectsSearchSelector: (state: RootState) => string = createSelector(
    chatWindowSliceSelector,
    (state) => state.contextObjectsSearch,
);

export const inputValueSelector: (state: RootState) => string = createSelector(
    chatWindowSliceSelector,
    (state) => state.inputValue,
);

export const keyDriverAnalysisSelector: (state: RootState) => IKdaDefinition | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.keyDriverAnalysis,
);

export const keyDriverAnalysisMinimizedSelector: (state: RootState) => boolean | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.keyDriverAnalysisMinimized,
);

export const isKeyDriverAnalysisMountedSelector: (state: RootState) => boolean = createSelector(
    chatWindowSliceSelector,
    (state) => state.isKeyDriverAnalysisMounted ?? false,
);

export const userContextSelector: (state: RootState) => IGenAIUserContext | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.context.active,
);

export const ambientContextSelector: (state: RootState) => IGenAIUserContext | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.context.ambient,
);

/**
 * The id of the Publisher v2 document the host relays as open, never one the user pinned. Absent while no
 * document is open or the open one was never saved. Publisher names its documents by identifier, the id a
 * draft card's link carries, so a uri reference names none.
 */
export const openPublisherDocumentV2IdSelector: (state: RootState) => string | undefined = createSelector(
    ambientContextSelector,
    (ambient) => {
        const ref = ambient?.view?.publisherDocumentV2?.ref;
        return ref && isIdentifierRef(ref) ? ref.identifier : undefined;
    },
);

export const selectedContextSelector: (state: RootState) => SelectedContext | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.context.ambientSelected,
);

export const ambientContextLoadingSelector: (state: RootState) => boolean | undefined = createSelector(
    chatWindowSliceSelector,
    (state) => state.context.ambientLoading,
);

export const hasPinnedContextSelector: (state: RootState) => boolean = createSelector(
    userContextSelector,
    ambientContextSelector,
    (active, ambient) => {
        if (!active) {
            return false;
        }
        if (active.referencedObjects?.length || active.activeObject) {
            return true;
        }

        const dashboardRef = active.view?.dashboard?.ref;
        const publisherDocument = viewedPublisherDocument(active.view);

        return (
            (Boolean(dashboardRef) && !areObjRefsEqual(dashboardRef, ambient?.view?.dashboard?.ref)) ||
            (Boolean(publisherDocument) &&
                !isSameViewedPublisherDocument(publisherDocument, viewedPublisherDocument(ambient?.view)))
        );
    },
);
