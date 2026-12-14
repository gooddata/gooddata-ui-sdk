// (C) 2024-2026 GoodData Corporation

import { useEffect, useMemo } from "react";

import { type EnhancedStore } from "@reduxjs/toolkit";

import { type IAnalyticalBackend, type IUserWorkspaceSettings } from "@gooddata/sdk-backend-spi";
import {
    type CatalogItem,
    type GenAIObjectType,
    type IColorPalette,
    type IInsight,
    type IListedDashboard,
    insightRef,
    insightTitle,
} from "@gooddata/sdk-model";

import type { GenAIAssistantMode, LinkHandlerEvent } from "../components/ConfigContext.js";
import {
    setCatalogItemsActions,
    setColorPaletteAction,
    setContextObjectsAction,
    setFullscreenAction,
    setIsPreviewAction,
    setObjectTypesAction,
    setSettingsAction,
    setTagsAction,
} from "../store/chatWindow/chatWindowSlice.js";
import { type ChatEventHandler, EventDispatcher } from "../store/events.js";
import { OptionsDispatcher } from "../store/options.js";
import { getStore } from "../store/store.js";
import { toContextListItem } from "../utils.js";

export const useGenAIStore = (
    backend: IAnalyticalBackend,
    workspace: string,
    opts: {
        eventHandlers?: ChatEventHandler[];
        colorPalette?: IColorPalette;
        settings?: IUserWorkspaceSettings;
        objectTypes?: GenAIObjectType[];
        includeTags?: string[];
        excludeTags?: string[];
        catalogItems?: CatalogItem[];
        dashboards?: IListedDashboard[];
        visualizations?: IInsight[];
        isPreview?: boolean;
        allowInteractionIntelligence?: boolean;
        onLinkClick?: (linkClickEvent: LinkHandlerEvent) => string | undefined;
        allowNativeLinks?: boolean;
        mode?: GenAIAssistantMode;
    },
): EnhancedStore => {
    const {
        eventHandlers,
        colorPalette,
        settings,
        objectTypes,
        includeTags,
        excludeTags,
        catalogItems,
        dashboards,
        visualizations,
        isPreview,
        allowInteractionIntelligence,
        onLinkClick,
        allowNativeLinks,
        mode,
    } = opts;

    // Instantiate EventDispatcher. It's a designed to hold a reference to the handlers, so that
    // we don't update the context every time a new array of handlers is passed.
    // Similar to how React handles event listeners.
    const eventDispatcher = useMemo(() => new EventDispatcher(), []);
    // Instantiate OptionsDispatcher. It's a designed to hold a reference to external options
    const optionsDispatcher = useMemo(() => new OptionsDispatcher(), []);

    // Initialize new Redux Store for each instance of GenAI Chat
    // It OK to discard the store when backend or workspace changes
    const store = useMemo(() => {
        return getStore(
            backend,
            workspace,
            eventDispatcher,
            optionsDispatcher,
            isPreview,
            allowInteractionIntelligence,
        );
    }, [backend, workspace, eventDispatcher, optionsDispatcher, isPreview, allowInteractionIntelligence]);

    useEffect(() => {
        if (colorPalette) {
            optionsDispatcher.setColorPalette(colorPalette);
            store.dispatch(
                setColorPaletteAction({
                    colorPalette,
                }),
            );
        }
    }, [colorPalette, optionsDispatcher, store]);

    useEffect(() => {
        optionsDispatcher.setOnLinkClick(onLinkClick, allowNativeLinks);
    }, [allowNativeLinks, colorPalette, onLinkClick, optionsDispatcher, store]);

    useEffect(() => {
        if (settings) {
            optionsDispatcher.setSettings(settings);
            store.dispatch(
                setSettingsAction({
                    settings,
                }),
            );
        }
    }, [settings, optionsDispatcher, store]);

    useEffect(() => {
        store.dispatch(setIsPreviewAction({ isPreview }));
    }, [isPreview, store]);

    useEffect(() => {
        if (objectTypes) {
            optionsDispatcher.setObjectTypes(objectTypes);
            store.dispatch(
                setObjectTypesAction({
                    objectTypes,
                }),
            );
        }
    }, [objectTypes, optionsDispatcher, store]);

    useEffect(() => {
        // Always sync, including when both are undefined: clearing the scope (e.g. the host shell
        // switching to an app with no tag filter) must reset the store, otherwise object search
        // keeps the previous tag filter (LX-2544). `undefined` means "no filter".
        optionsDispatcher.setTags(includeTags, excludeTags);
        store.dispatch(
            setTagsAction({
                includeTags,
                excludeTags,
            }),
        );
    }, [includeTags, excludeTags, optionsDispatcher, store]);

    useEffect(() => {
        if (catalogItems) {
            optionsDispatcher.setCatalogItems(catalogItems);
            store.dispatch(setCatalogItemsActions(catalogItems));
        }
    }, [eventHandlers, eventDispatcher, catalogItems, optionsDispatcher, store]);

    useEffect(() => {
        if (dashboards) {
            optionsDispatcher.setDashboards(dashboards);
            store.dispatch(
                setContextObjectsAction({
                    kind: "dashboard",
                    items: dashboards.map((dashboard) => toContextListItem(dashboard.ref, dashboard.title)),
                }),
            );
        }
    }, [dashboards, optionsDispatcher, store]);

    useEffect(() => {
        if (visualizations) {
            optionsDispatcher.setVisualizations(visualizations);
            store.dispatch(
                setContextObjectsAction({
                    kind: "visualization",
                    items: visualizations.map((insight) =>
                        toContextListItem(insightRef(insight), insightTitle(insight)),
                    ),
                }),
            );
        }
    }, [visualizations, optionsDispatcher, store]);

    // A new store starts docked. This effect must run before the effect that applies the mode prop.
    useEffect(() => {
        optionsDispatcher.setMode(undefined);
    }, [optionsDispatcher, store]);

    useEffect(() => {
        if (mode && mode !== optionsDispatcher.getMode()) {
            optionsDispatcher.setMode(mode);
            store.dispatch(setFullscreenAction({ isFullscreen: mode === "fullscreen" }));
        }
        // The options also hold a mode that the assistant changed. Only a new mode prop applies again.
    }, [optionsDispatcher, store, mode]);

    useEffect(() => {
        if (eventHandlers) {
            eventDispatcher.setHandlers(eventHandlers);
        }
    }, [eventHandlers, eventDispatcher]);

    return store;
};
