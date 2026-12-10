// (C) 2026 GoodData Corporation

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import {
    selectAllCatalogDateDatasetsMap,
    selectCatalogAttributesWithComputed,
} from "../../../model/store/catalog/catalogSelectors.js";
import { selectActiveTabLocalIdentifier } from "../../../model/store/tabs/tabsSelectors.js";
import { selectSelectedFilterIndex } from "../../../model/store/ui/uiSelectors.js";

import { useFiltersWithAddedPlaceholder } from "./useFiltersWithAddedPlaceholder.js";

const state = vi.hoisted(() => ({ activeTab: "tab-1" }));

vi.mock("../../../model/react/DashboardStoreProvider.js", () => ({
    useDashboardSelector: (selector: unknown) => {
        if (selector === selectActiveTabLocalIdentifier) {
            return state.activeTab;
        }
        if (selector === selectSelectedFilterIndex) {
            return 0;
        }
        if (selector === selectCatalogAttributesWithComputed) {
            return [];
        }
        if (selector === selectAllCatalogDateDatasetsMap) {
            return { get: () => undefined };
        }
        return undefined;
    },
    useDashboardDispatch: () => vi.fn(),
}));

vi.mock("../../../model/store/_infra/dispatchAndWaitFor.js", () => ({
    dispatchAndWaitFor: () => new Promise(() => {}),
}));

const closedDate = idRef("dt_closedate_timestamp", "dataSet");
const city = idRef("label.city", "displayForm");

describe("useFiltersWithAddedPlaceholder", () => {
    beforeEach(() => {
        state.activeTab = "tab-1";
    });

    function renderAndAdd(ref: typeof closedDate, selectionType?: "dateDataset") {
        const hook = renderHook(() => useFiltersWithAddedPlaceholder([]));
        act(() => {
            hook.result.current[1].selectDraggableFilter(ref, selectionType);
        });
        return hook;
    }

    it.each([
        ["date", closedDate, "dateDataset" as const],
        ["attribute", city, undefined],
    ])("does not reopen a new %s filter left open after a tab switch", (_, ref, selectionType) => {
        const { result, rerender } = renderAndAdd(ref, selectionType);
        expect(result.current[0].autoOpenFilter).toEqual(ref);

        state.activeTab = "tab-2";
        rerender();
        expect(result.current[0].autoOpenFilter).toBeUndefined();

        state.activeTab = "tab-1";
        rerender();
        expect(result.current[0].autoOpenFilter).toBeUndefined();
    });

    it("keeps the filter set to open while its tab stays active", () => {
        const { result, rerender } = renderAndAdd(closedDate, "dateDataset");

        rerender();

        expect(result.current[0].autoOpenFilter).toEqual(closedDate);
    });
});
