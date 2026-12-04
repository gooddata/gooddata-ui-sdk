// (C) 2026 GoodData Corporation

import { useCallback, useMemo } from "react";

import { type IntlShape, useIntl } from "react-intl";
import { useDispatch, useSelector } from "react-redux";

import { type IGenAIUserContext, type ObjRef, serializeObjRef } from "@gooddata/sdk-model";

import {
    collectAvailableReferences,
    collectContextReferences,
} from "../../context/collectContextReferences.js";
import { documentPageReferences } from "../../context/documentPages.js";
import { viewObjectId } from "../../context/viewedPublisherDocument.js";
import {
    contextObjectsSearchSelector,
    contextObjectsSelector,
    selectedContextSelector,
} from "../../store/chatWindow/chatWindowSelectors.js";
import {
    loadContextObjectsNextPageAction,
    setContextObjectsSearchAction,
} from "../../store/chatWindow/chatWindowSlice.js";
import {
    type ContextObjectKind,
    type ContextObjectListState,
    type IGenAIContextListItem,
    type IGenAIContextObject,
    type SelectedContext,
} from "../../types.js";
import { type ContextChooserItemData } from "../GenAiChatContextChooserBody.js";
import { pageListLabel } from "../utils/pageLabels.js";

export function useUserContextItems(
    ambientContext: IGenAIUserContext | undefined,
    selectedContext: SelectedContext | undefined,
    activeContext: IGenAIUserContext | undefined,
) {
    const intl = useIntl();
    const dispatch = useDispatch();
    const emptyReferenceLabel = intl.formatMessage({ id: "gd.gen-ai.context.untitled" });
    const contextObjects = useSelector(contextObjectsSelector);
    const search = useSelector(contextObjectsSearchSelector);
    const dashboards = contextObjects.dashboard;
    const visualizations = contextObjects.visualization;

    const items = useMemo(() => {
        const matchesSearch = titleMatcher(search);
        const selectedReferences = collectContextReferences(
            activeContext,
            selectedContext,
            emptyReferenceLabel,
        );

        const offered = new Set<string>();
        collectAvailableReferences(ambientContext, emptyReferenceLabel).forEach((reference) => {
            if (reference.ref) {
                offered.add(serializeObjRef(reference.ref));
            }
            if (reference.insightRef) {
                offered.add(serializeObjRef(reference.insightRef));
            }
        });

        const workspaceReferences = [
            ...searchable(dashboards, "dashboard", emptyReferenceLabel, matchesSearch),
            ...searchable(visualizations, "visualization", emptyReferenceLabel, matchesSearch),
        ].filter((reference) => !reference.ref || !offered.has(serializeObjRef(reference.ref)));

        return workspaceReferences.filter(
            (reference) =>
                !selectedReferences.some((selectedReference) => isSameObject(selectedReference, reference)),
        );
    }, [
        search,
        ambientContext,
        emptyReferenceLabel,
        activeContext,
        selectedContext,
        dashboards,
        visualizations,
    ]);

    const setSearch = useCallback(
        (value: string) => {
            if (value === search) {
                return;
            }

            dispatch(setContextObjectsSearchAction({ search: value }));
        },
        [dispatch, search],
    );

    const nextPageKind: ContextObjectKind | undefined = dashboards.hasNextPage
        ? "dashboard"
        : visualizations.hasNextPage
          ? "visualization"
          : undefined;

    const loadNextPage = useCallback(() => {
        if (!nextPageKind) {
            return;
        }

        dispatch(loadContextObjectsNextPageAction({ kind: nextPageKind }));
    }, [dispatch, nextPageKind]);

    return {
        items,
        search,
        setSearch,
        isLoading: dashboards.isLoading || visualizations.isLoading,
        hasNextPage: nextPageKind !== undefined,
        loadNextPage,
    };
}

export function useAmbientContextItems(ambientContext: IGenAIUserContext | undefined) {
    const intl = useIntl();
    const dispatch = useDispatch();
    const emptyReferenceLabel = intl.formatMessage({ id: "gd.gen-ai.context.untitled" });
    const thisDashboardLabel = intl.formatMessage({ id: "gd.gen-ai.context.this" });
    const wholeDocumentLabel = intl.formatMessage({ id: "gd.gen-ai.context.whole_document" });
    const search = useSelector(contextObjectsSearchSelector);
    const selected = useSelector(selectedContextSelector);

    const items = useMemo(() => {
        const matchesSearch = titleMatcher(search);
        const dashboardItems = collectAvailableReferences(ambientContext, emptyReferenceLabel)
            .map((item) => {
                if (item.type === "dashboard") {
                    return {
                        ...item,
                        alternativeTitle: thisDashboardLabel,
                    };
                }
                return item;
            })
            .filter(matchesSearch);
        const documentItems = documentFocusItems(
            ambientContext,
            emptyReferenceLabel,
            wholeDocumentLabel,
            intl,
        ).filter((item) =>
            // A page is found by its number or its title, which its label in the list holds.
            matchesSearch(
                item.type === "page" ? { ...item, title: item.alternativeTitle ?? item.title } : item,
            ),
        );
        return [...dashboardItems, ...documentItems];
    }, [search, ambientContext, emptyReferenceLabel, thisDashboardLabel, wholeDocumentLabel, intl]);

    const setSearch = useCallback(
        (value: string) => {
            if (value === search) {
                return;
            }

            dispatch(setContextObjectsSearchAction({ search: value }));
        },
        [dispatch, search],
    );

    return {
        items,
        search,
        setSearch,
        selectedIds: focusedRefs(selected),
    };
}

function focusedRefs(selected: SelectedContext | undefined): ObjRef[] {
    if (selected?.publisherDocument) {
        return [selected.page?.ref ?? selected.publisherDocument.ref].filter(Boolean) as ObjRef[];
    }
    return [selected?.visualization?.ref ? selected?.visualization?.ref : selected?.dashboard?.ref].filter(
        Boolean,
    ) as ObjRef[];
}

/**
 * The whole open document, then its pages in reading order, the hidden ones last and not selectable.
 */
function documentFocusItems(
    ambientContext: IGenAIUserContext | undefined,
    emptyReferenceLabel: string,
    wholeDocumentLabel: string,
    intl: IntlShape,
): FocusOption[] {
    const publisherDocument = ambientContext?.view?.publisherDocumentV2;
    if (!publisherDocument) {
        return [];
    }

    const pages = documentPageReferences(ambientContext.view);
    const visiblePages = pages.filter((page) => page.pageNumber !== undefined);
    const hiddenPages = pages.filter((page) => page.pageNumber === undefined);

    return [
        {
            id: viewObjectId(publisherDocument.ref),
            ref: publisherDocument.ref,
            type: "publisherDocument",
            where: "view.publisherDocument",
            nesting: 0,
            title: publisherDocument.title || emptyReferenceLabel,
            alternativeTitle: wholeDocumentLabel,
        },
        ...visiblePages.map((page) => ({
            ...page,
            alternativeTitle: pageListLabel(page, intl),
        })),
        ...hiddenPages.map((page) => ({
            ...page,
            alternativeTitle: pageListLabel(page, intl),
            isDisabled: true,
        })),
    ];
}

type FocusOption = ContextChooserItemData;

function titleMatcher(search: string | undefined): (reference: IGenAIContextObject) => boolean {
    const normalized = (search || "").trim().toLowerCase();

    return normalized ? (reference) => reference.title.toLowerCase().includes(normalized) : () => true;
}

function searchable(
    list: ContextObjectListState,
    type: ContextObjectKind,
    emptyReferenceLabel: string,
    matchesSearch: (reference: IGenAIContextObject) => boolean,
): IGenAIContextObject[] {
    const references = toContextObjects(list.items, type, emptyReferenceLabel);

    return list.isExternal ? references.filter(matchesSearch) : references;
}

function toContextObjects(
    items: IGenAIContextListItem[],
    type: ContextObjectKind,
    emptyReferenceLabel: string,
): IGenAIContextObject[] {
    return items.map((item): IGenAIContextObject => ({
        id: item.id,
        ref: item.ref,
        type,
        where: "referencedObjects",
        title: item.title || emptyReferenceLabel || item.id,
        nesting: 1,
        ...(item.visualizationUrl ? { visualizationUrl: item.visualizationUrl } : {}),
    }));
}

function isSameObject(a: IGenAIContextObject, b: IGenAIContextObject): boolean {
    return a.id === b.id && normalizeType(a.type) === normalizeType(b.type);
}

function normalizeType(type: IGenAIContextObject["type"]): IGenAIContextObject["type"] {
    return type === "widget" ? "visualization" : type;
}
