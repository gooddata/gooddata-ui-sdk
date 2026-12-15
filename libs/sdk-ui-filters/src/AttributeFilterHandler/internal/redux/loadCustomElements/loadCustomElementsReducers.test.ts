// (C) 2026 GoodData Corporation

import { type AnyAction } from "@reduxjs/toolkit";
import { describe, expect, it } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import { type ILoadElementsResult } from "../../../types/elementsLoader.js";
import { INIT_SELECTION_PREFIX } from "../constants.js";
import { actions, sliceReducer } from "../store/slice.js";
import { type IAttributeFilterState, initialState } from "../store/state.js";

const stateWithSelection = (keys: string[]): IAttributeFilterState =>
    ({
        ...initialState,
        displayFormRef: idRef("issuer_country", "displayForm"),
        elementsForm: "uris",
        initialization: { status: "loading" },
        selection: {
            ...initialState.selection,
            working: { keys, isInverted: false },
            commited: { keys, isInverted: false },
        },
    }) as IAttributeFilterState;

const reduce = (current: IAttributeFilterState, action: AnyAction) =>
    sliceReducer(current, action) as IAttributeFilterState;

const initSelectionSuccess = (
    requestedUris: string[],
    returnedElements: Array<{ title: string; uri: string }>,
): ILoadElementsResult & { correlation: string } => ({
    elements: returnedElements,
    totalCount: returnedElements.length,
    options: { elements: { uris: requestedUris } },
    correlation: `${INIT_SELECTION_PREFIX}1`,
});

describe("loadCustomElementsSuccess init selection remap", () => {
    it("keeps original selection keys when none of the requested elements resolve", () => {
        const next = reduce(
            stateWithSelection(["SRI LANKA"]),
            actions.loadCustomElementsSuccess(initSelectionSuccess(["SRI LANKA"], [])),
        );

        expect(next.selection.working.keys).toEqual(["SRI LANKA"]);
        expect(next.selection.commited.keys).toEqual(["SRI LANKA"]);
    });

    it("keeps unavailable uri keys and remaps resolved ones when the result is partial", () => {
        const next = reduce(
            stateWithSelection(["MALDIVES", "SRI LANKA"]),
            actions.loadCustomElementsSuccess(
                initSelectionSuccess(["MALDIVES", "SRI LANKA"], [{ title: "MALDIVES", uri: "uri-maldives" }]),
            ),
        );

        expect(next.selection.working.keys).toEqual(["uri-maldives", "SRI LANKA"]);
        expect(next.selection.commited.keys).toEqual(["uri-maldives", "SRI LANKA"]);
        expect(next.elements.cache["uri-maldives"]).toEqual({
            title: "MALDIVES",
            uri: "uri-maldives",
        });
    });

    it("remaps selection keys when every requested element resolves", () => {
        const next = reduce(
            stateWithSelection(["title-a"]),
            actions.loadCustomElementsSuccess(
                initSelectionSuccess(["title-a"], [{ title: "title-a", uri: "uri-a" }]),
            ),
        );

        expect(next.selection.working.keys).toEqual(["uri-a"]);
        expect(next.selection.commited.keys).toEqual(["uri-a"]);
    });
});
