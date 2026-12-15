// (C) 2026 GoodData Corporation

import { fireEvent, render, waitFor } from "@testing-library/react";
import { type UnknownAction } from "redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { newCatalogMeasure } from "@gooddata/sdk-backend-base";
import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import { type ICatalogCollectionRoot, type ICatalogMeasure, idRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { dateDatasetsUpdated } from "../../actions/data_actions.js";
import { combinedRootReducer } from "../../reducers/combined_root_reducer.js";
import {
    setCatalogItems,
    setCatalogItemsAvailability,
    setLoadingItems,
} from "../../store/catalog/catalog_store_actions.js";
import { type IAppState } from "../../store/types.js";
import { buildAttributeHierarchyMock } from "../../tests/catalog_attribute_hierarchy.test.helpers.js";
import { activityDateDataset } from "../../tests/constants.test.helpers.js";
import { withDragDrop } from "../../utils/with_drag_drop_context.js";
import { withIntl } from "../../utils/with_intl.js";
import { withRedux } from "../../utils/with_redux.js";

import { CollectionCatalog } from "./CollectionCatalog.js";

const revenue = createMeasure("revenue", "Revenue");
const margin = createMeasure("margin", "Margin");
const costs = createMeasure("costs", "Costs");
const profit = createMeasure("profit", "Profit");

const collection: ICatalogCollectionRoot = {
    ref: idRef("sales", "catalogCollection"),
    title: "Sales",
    catchAll: false,
    items: [
        {
            ref: idRef("finance", "catalogCollection"),
            title: "Finance",
            items: [
                { ref: { identifier: "revenue", type: "measure" } },
                {
                    ref: idRef("pnl", "catalogCollection"),
                    title: "P&L",
                    items: [{ ref: { identifier: "margin", type: "measure" } }],
                },
            ],
        },
        { ref: { identifier: "costs", type: "measure" } },
    ],
};

const loadedCatalog: UnknownAction[] = [
    dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
    setCatalogItems([costs, margin, revenue]),
];

const withUnavailableProfit: UnknownAction[] = [
    dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
    setCatalogItems([costs, margin, revenue, profit]),
    setCatalogItemsAvailability(["uri/costs", "uri/margin", "uri/revenue"]),
];

describe("CollectionCatalog", () => {
    beforeEach(() => {
        // AutoSizer reads the parent width. vitest.setup.ts gives only a height.
        vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
    });

    it("renders nested folders and items in server order, indented by depth", () => {
        const { container } = renderCollectionCatalog(loadedCatalog);

        expect(getTreeRows(container)).toEqual([
            "Finance 0px",
            "Revenue 16px",
            "P&L 16px",
            "Margin 32px",
            "Costs 0px",
        ]);
    });

    it("renders the Date row above the tree", () => {
        const { container } = renderCollectionCatalog(loadedCatalog);

        const [firstRow, secondRow] = container.querySelectorAll(".s-catalog-group, .s-catalog-item");

        expect(firstRow).toHaveClass("type-date");
        expect(secondRow).toHaveClass("s-catalog-group-finance");
    });

    it("shows the spinner, not the tree, while the catalog items still load", () => {
        const { container } = renderCollectionCatalog([...loadedCatalog, setLoadingItems(true)]);

        expect(container.querySelector(".adi-catalog-loading-group")).toBeInTheDocument();
        expect(container.querySelector(".s-catalog-group")).not.toBeInTheDocument();
    });

    it("does not count an unavailable attribute hierarchy as a hidden item", () => {
        const { container } = renderCollectionCatalog([
            dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
            setCatalogItems([costs, margin, revenue, buildAttributeHierarchyMock()]),
            setCatalogItemsAvailability(["uri/costs", "uri/margin", "uri/revenue"]),
        ]);

        expect(container.querySelector(".s-catalog-group")).toBeInTheDocument();
        expect(container.querySelector(".s-unavailable-items-matched")).not.toBeInTheDocument();
    });

    it("renders unplaced items under an Ungrouped header after the folders, sorted by title", () => {
        const { container } = renderCollectionCatalog(
            [
                dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
                setCatalogItems([revenue, margin, costs]),
            ],
            {
                ...collection,
                catchAll: true,
                items: [
                    {
                        ref: idRef("finance", "catalogCollection"),
                        title: "Finance",
                        items: [{ ref: { identifier: "revenue", type: "measure" } }],
                    },
                ],
            },
        );

        expect(getTreeRows(container)).toEqual([
            "Finance 0px",
            "Revenue 16px",
            "Ungrouped 0px",
            "Costs 16px",
            "Margin 16px",
        ]);
    });

    it("does not render an unplaced attribute hierarchy under the Ungrouped header", () => {
        const { container } = renderCollectionCatalog(
            [
                dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
                setCatalogItems([revenue, costs, buildAttributeHierarchyMock()]),
            ],
            {
                ...collection,
                catchAll: true,
                items: [
                    {
                        ref: idRef("finance", "catalogCollection"),
                        title: "Finance",
                        items: [{ ref: { identifier: "revenue", type: "measure" } }],
                    },
                ],
            },
        );

        expect(getTreeRows(container)).toEqual([
            "Finance 0px",
            "Revenue 16px",
            "Ungrouped 0px",
            "Costs 16px",
        ]);
    });

    it("renders the items of a collection that places nothing at root, sorted by title, with no header", () => {
        const { container } = renderCollectionCatalog(
            [
                dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
                setCatalogItems([revenue, margin, costs]),
            ],
            { ...collection, catchAll: true, items: [] },
        );

        expect(getTreeRows(container)).toEqual(["Costs 0px", "Margin 0px", "Revenue 0px"]);
    });

    it("does not show or count as hidden an unplaced item when catch-all is off", () => {
        const { container } = renderCollectionCatalog(withUnavailableProfit);

        expect(getTreeRows(container)).toEqual([
            "Finance 0px",
            "Revenue 16px",
            "P&L 16px",
            "Margin 32px",
            "Costs 0px",
        ]);
        expect(container.querySelector(".s-unavailable-items-matched")).not.toBeInTheDocument();
    });

    it("counts an unavailable unplaced item as hidden when catch-all is on", () => {
        const { container } = renderCollectionCatalog(withUnavailableProfit, {
            ...collection,
            catchAll: true,
        });

        expect(container.querySelector(".s-unavailable-items-matched")).toBeInTheDocument();
    });

    it("finds nothing when searching for an unplaced item with catch-all off", async () => {
        const { container } = renderCollectionCatalog([
            dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
            setCatalogItems([costs, margin, revenue, profit]),
        ]);

        fireEvent.change(container.querySelector(".s-catalogue-search input"), {
            target: { value: "Profit" },
        });

        await waitFor(() => {
            expect(container.querySelector(".s-not-matching-message")).toBeInTheDocument();
        });
        expect(getTreeRows(container)).toEqual([]);
    });
});

function renderCollectionCatalog(
    actions: UnknownAction[],
    catalogCollection: ICatalogCollectionRoot = collection,
) {
    const Wrapped = withDragDrop(
        withRedux(withIntl(CollectionCatalog), (state) => applyActions(state, actions)),
    );

    return render(
        <BackendProvider backend={dummyBackend()}>
            <WorkspaceProvider workspace="test-workspace">
                <Wrapped collection={catalogCollection} />
            </WorkspaceProvider>
        </BackendProvider>,
    );
}

function getTreeRows(container: HTMLElement): string[] {
    const rows: string[] = [];
    for (const row of container.querySelectorAll<HTMLElement>(
        ".s-catalog-group, .s-catalog-item:not(.type-date)",
    )) {
        const indent = row.closest<HTMLElement>("[style*='padding-left']").style.paddingLeft;
        rows.push(`${row.textContent} ${indent}`);
    }
    return rows;
}

function applyActions(state: IAppState, actions: UnknownAction[]): IAppState {
    let result = state;
    for (const action of actions) {
        result = combinedRootReducer(result, action);
    }
    return result;
}

function createMeasure(id: string, title: string): ICatalogMeasure {
    return newCatalogMeasure((catalogMeasure) =>
        catalogMeasure.measure(idRef(id, "measure"), (measure) =>
            measure.id(id).uri(`uri/${id}`).title(title).expression("").format(""),
        ),
    );
}
