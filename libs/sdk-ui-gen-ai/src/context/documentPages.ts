// (C) 2026 GoodData Corporation

import {
    type IGenAIPublisherDocumentContextV2,
    type IGenAIUIContext,
    areObjRefsEqual,
    idRef,
} from "@gooddata/sdk-model";

import { type IGenAIContextObject } from "../types.js";

/**
 * The pages of the open document the user can focus the assistant on, in reading order.
 */
export function documentPageReferences(view: IGenAIUIContext | undefined): IGenAIContextObject[] {
    return (view?.publisherDocumentV2?.pages ?? []).map((page): IGenAIContextObject => ({
        id: page.id,
        ref: idRef(page.id),
        type: "page",
        where: "referencedObjects",
        nesting: 1,
        title: page.title ?? "",
        ...(page.number === undefined ? {} : { pageNumber: page.number }),
    }));
}

/**
 * The page the focus stays on after the open document changed: the focused page while the document shows
 * it, else the page the change brought in at its place, such as the page the assistant rebuilt or the one
 * Cancel brought back. Without either the focus moves to the whole document. A hidden page is never focused.
 */
export function focusedPageAfterChange(
    focused: IGenAIContextObject | undefined,
    previousView: IGenAIUIContext | undefined,
    nextView: IGenAIUIContext | undefined,
): IGenAIContextObject | undefined {
    if (!focused || !isSameDocument(previousView?.publisherDocumentV2, nextView?.publisherDocumentV2)) {
        return undefined;
    }

    const pages = documentPageReferences(nextView);
    const samePage = pages.find((page) => page.id === focused.id);
    if (samePage) {
        return isShown(samePage) ? samePage : undefined;
    }

    const previousPages = documentPageReferences(previousView);
    const replacement = pages[previousPages.findIndex((page) => page.id === focused.id)];
    if (!replacement || !isShown(replacement) || previousPages.some((page) => page.id === replacement.id)) {
        return undefined;
    }
    return replacement;
}

// Only a hidden page has no number.
function isShown(page: IGenAIContextObject): boolean {
    return page.pageNumber !== undefined;
}

function isSameDocument(
    previous: IGenAIPublisherDocumentContextV2 | undefined,
    next: IGenAIPublisherDocumentContextV2 | undefined,
): boolean {
    if (!previous || !next) {
        return false;
    }
    // The first save gives the document its reference; it is still the document the user edits.
    if (previous.ref === undefined) {
        return true;
    }
    return areObjRefsEqual(previous.ref, next.ref);
}
