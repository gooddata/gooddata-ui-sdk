// (C) 2026 GoodData Corporation

import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { type UnknownAction } from "redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { newCatalogAttribute, newCatalogMeasure } from "@gooddata/sdk-backend-base";
import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import { type IAnalyticalBackend, type ISemanticSearchQuery } from "@gooddata/sdk-backend-spi";
import {
    type CatalogItem,
    type ICatalogAttribute,
    type ICatalogCollectionRoot,
    type ICatalogMeasure,
    type ISemanticSearchResultItem,
    type ISettings,
    idRef,
} from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { dateDatasetsUpdated } from "../../actions/data_actions.js";
import { setFeatureFlagsItems } from "../../actions/featureFlags_actions.js";
import { createStore } from "../../create_store.js";
import {
    setCatalogItems,
    setCatalogItemsAvailability,
    setLoadingItems,
    toggleUnavailableItemsVisibility,
} from "../../store/catalog/catalog_store_actions.js";
import { setCatalogCollectionResolution } from "../../store/catalog_collection/catalog_collection_actions.js";
import { buildAttributeHierarchyMock } from "../../tests/catalog_attribute_hierarchy.test.helpers.js";
import { activityDateDataset } from "../../tests/constants.test.helpers.js";
import { userSettings } from "../../tests/feature_flags.test.helpers.js";
import { withDragDrop } from "../../utils/with_drag_drop_context.js";
import { withIntl } from "../../utils/with_intl.js";

import { CollectionCatalog } from "./CollectionCatalog.js";

const revenue = createMeasure("revenue", "Revenue");
const margin = createMeasure("margin", "Margin");
const costs = createMeasure("costs", "Costs");
const profit = createMeasure("profit", "Profit");
const region = createAttribute("region", "Region");
const city = createAttribute("city", "City");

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

const mixedCollection: ICatalogCollectionRoot = {
    ...collection,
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
                {
                    ref: idRef("regions", "catalogCollection"),
                    title: "Regions",
                    items: [{ ref: { identifier: "city", type: "attribute" } }],
                },
            ],
        },
        {
            ref: idRef("customers", "catalogCollection"),
            title: "Customers",
            items: [{ ref: { identifier: "region", type: "attribute" } }],
        },
        { ref: { identifier: "costs", type: "measure" } },
    ],
};

const mixedItems = [costs, margin, revenue, region, city];
const mixedCatalog = catalogOf(mixedItems);

const allMixedRows = [
    "Finance 0px",
    "Revenue 16px",
    "P&L 16px",
    "Margin 32px",
    "Regions 16px",
    "City 32px",
    "Customers 0px",
    "Region 16px",
    "Costs 0px",
];

const loadedCatalog = catalogOf([costs, margin, revenue]);

const withUnavailableProfit: UnknownAction[] = [
    ...catalogOf([costs, margin, revenue, profit]),
    setCatalogItemsAvailability(["uri/costs", "uri/margin", "uri/revenue"]),
];

describe("CollectionCatalog", () => {
    beforeEach(() => {
        // AutoSizer reads the parent width. vitest.setup.ts gives only a height.
        vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
        // CellMeasurer reads each row's offsetHeight. With the 300px of vitest.setup.ts for every row,
        // a list that becomes shorter after a folder collapses keeps a scroll offset past its first rows.
        vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(getOffsetHeight);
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
            ...catalogOf([costs, margin, revenue, buildAttributeHierarchyMock()]),
            setCatalogItemsAvailability(["uri/costs", "uri/margin", "uri/revenue"]),
        ]);

        expect(container.querySelector(".s-catalog-group")).toBeInTheDocument();
        expect(container.querySelector(".s-unavailable-items-matched")).not.toBeInTheDocument();
    });

    it("renders unplaced items under an Ungrouped header after the folders, sorted by title", () => {
        const { container } = renderCollectionCatalog(catalogOf([revenue, margin, costs]), {
            ...collection,
            catchAll: true,
            items: [
                {
                    ref: idRef("finance", "catalogCollection"),
                    title: "Finance",
                    items: [{ ref: { identifier: "revenue", type: "measure" } }],
                },
            ],
        });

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
            catalogOf([revenue, costs, buildAttributeHierarchyMock()]),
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
        const { container } = renderCollectionCatalog(catalogOf([revenue, margin, costs]), {
            ...collection,
            catchAll: true,
            items: [],
        });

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
        const { container } = renderCollectionCatalog(withUnavailableProfit);

        search(container, "prof");

        await waitFor(() => {
            expect(container.querySelector(".s-not-matching-message")).toBeInTheDocument();
        });
        expect(getTreeRows(container)).toEqual([]);
        expect(container.querySelector(".s-unavailable-items-matched")).not.toBeInTheDocument();
    });

    it("hides folders with no item in the selected tab, nested ones too, and restores them", () => {
        const { container } = renderCollectionCatalog(mixedCatalog, mixedCollection);

        clickTab(container, "metrics");
        expect(getTreeRows(container)).toEqual([
            "Finance 0px",
            "Revenue 16px",
            "P&L 16px",
            "Margin 32px",
            "Costs 0px",
        ]);

        clickTab(container, "attributes");
        expect(getTreeRows(container)).toEqual([
            "Finance 0px",
            "Regions 16px",
            "City 32px",
            "Customers 0px",
            "Region 16px",
        ]);

        clickTab(container, "attributes");
        expect(getTreeRows(container)).toEqual(allMixedRows);
    });

    describe("expand state", () => {
        const catchAllCollection: ICatalogCollectionRoot = { ...mixedCollection, catchAll: true };
        const catalogWithUnplacedProfit = catalogOf([costs, margin, revenue, profit, region, city], {
            ADCatalogGroupsExpanded: false,
        });

        it("collapses every folder level and Ungrouped when ADCatalogGroupsExpanded is off", () => {
            const { container } = renderCollectionCatalog(catalogWithUnplacedProfit, catchAllCollection);

            expect(getTreeRows(container)).toEqual([
                "Finance 0px",
                "Customers 0px",
                "Costs 0px",
                "Ungrouped 0px",
            ]);

            clickFolder(container, "Finance");
            expect(getTreeRows(container)).toEqual([
                "Finance 0px",
                "Revenue 16px",
                "P&L 16px",
                "Regions 16px",
                "Customers 0px",
                "Costs 0px",
                "Ungrouped 0px",
            ]);

            clickFolder(container, "Ungrouped");
            expect(getTreeRows(container)).toContain("Profit 16px");
        });

        it("collapses an expanded folder on click", () => {
            const { container } = renderCollectionCatalog(mixedCatalog, mixedCollection);

            clickFolder(container, "Finance");

            expect(getTreeRows(container)).toEqual([
                "Finance 0px",
                "Customers 0px",
                "Region 16px",
                "Costs 0px",
            ]);
        });

        it("keeps a toggled folder collapsed after a catalog refresh", () => {
            const { container, dispatch } = renderCollectionCatalog(mixedCatalog, mixedCollection);
            clickFolder(container, "P&L");

            dispatch(setLoadingItems(true));
            dispatch(setCatalogItems([]));
            dispatch(setCatalogItems(mixedItems.map((item) => ({ ...item }))));
            dispatch(setLoadingItems(false));

            expect(getTreeRows(container)).toEqual(allMixedRows.filter((row) => row !== "Margin 32px"));
        });

        it("keeps a toggled folder collapsed after a tab switch", () => {
            const { container } = renderCollectionCatalog(mixedCatalog, mixedCollection);
            clickFolder(container, "P&L");

            clickTab(container, "metrics");
            expect(getTreeRows(container)).toEqual(["Finance 0px", "Revenue 16px", "P&L 16px", "Costs 0px"]);

            clickTab(container, "metrics");
            expect(getTreeRows(container)).toEqual(allMixedRows.filter((row) => row !== "Margin 32px"));
        });

        it("shows the items of a collection that places nothing when ADCatalogGroupsExpanded is off", () => {
            const { container } = renderCollectionCatalog(
                catalogOf([revenue, margin, costs], { ADCatalogGroupsExpanded: false }),
                {
                    ...collection,
                    catchAll: true,
                    items: [],
                },
            );

            expect(getTreeRows(container)).toEqual(["Costs 0px", "Margin 0px", "Revenue 0px"]);
        });
    });

    it("hides unrelated items and a folder with only unrelated items until the toggle shows them", () => {
        const { container, dispatch } = renderCollectionCatalog(
            [
                ...catalogOf([revenue, margin, profit], {
                    ADCatalogGroupsExpanded: true,
                    showHiddenCatalogItems: true,
                }),
                setCatalogItemsAvailability(["uri/revenue"]),
            ],
            {
                ...collection,
                items: [
                    {
                        ref: idRef("finance", "catalogCollection"),
                        title: "Finance",
                        items: [
                            { ref: { identifier: "revenue", type: "measure" } },
                            { ref: { identifier: "margin", type: "measure" } },
                        ],
                    },
                    {
                        ref: idRef("budget", "catalogCollection"),
                        title: "Budget",
                        items: [{ ref: { identifier: "profit", type: "measure" } }],
                    },
                ],
            },
        );

        expect(getTreeRows(container)).toEqual(["Finance 0px", "Revenue 16px"]);
        expect(container.querySelector(".s-unavailable-items-matched")).toHaveTextContent(
            "2 unrelated data items hidden.",
        );

        dispatch(toggleUnavailableItemsVisibility(true));

        expect(getTreeRows(container)).toEqual([
            "Finance 0px",
            "Revenue 16px",
            "Margin 16px",
            "Budget 0px",
            "Profit 16px",
        ]);
        expect(container.querySelector(".s-unavailable-items-matched")).toHaveTextContent(
            "2 unrelated data items visible.",
        );
    });

    describe("search", () => {
        it("keeps a matching item inside its folder path", () => {
            const { container } = renderCollectionCatalog(mixedCatalog, mixedCollection);

            search(container, "marg");

            expect(getTreeRows(container)).toEqual(["Finance 0px", "P&L 16px", "Margin 32px"]);
        });

        it("shows the whole subtree of a folder whose title matches, with sub-folders without a match collapsed", () => {
            const { container } = renderCollectionCatalog(mixedCatalog, mixedCollection);

            search(container, "fin");

            expect(getTreeRows(container)).toEqual([
                "Finance 0px",
                "Revenue 16px",
                "P&L 16px",
                "Regions 16px",
            ]);
        });

        it("opens the folders on the match path when ADCatalogGroupsExpanded is off", () => {
            const { container } = renderCollectionCatalog(
                catalogOf(mixedItems, { ADCatalogGroupsExpanded: false }),
                mixedCollection,
            );

            search(container, "marg");

            expect(getTreeRows(container)).toEqual(["Finance 0px", "P&L 16px", "Margin 32px"]);
        });

        it("opens a folder collapsed before search and restores it collapsed when search is cleared", () => {
            const { container } = renderCollectionCatalog(mixedCatalog, mixedCollection);
            clickFolder(container, "P&L");

            search(container, "marg");
            expect(getTreeRows(container)).toEqual(["Finance 0px", "P&L 16px", "Margin 32px"]);

            search(container, "");
            expect(getTreeRows(container)).toEqual(allMixedRows.filter((row) => row !== "Margin 32px"));
        });

        it("toggles a folder during search until the query changes, also when the query returns", () => {
            const { container } = renderCollectionCatalog(mixedCatalog, mixedCollection);

            search(container, "marg");
            clickFolder(container, "P&L");
            expect(getTreeRows(container)).toEqual(["Finance 0px", "P&L 16px"]);

            search(container, "margi");
            expect(getTreeRows(container)).toEqual(["Finance 0px", "P&L 16px", "Margin 32px"]);

            search(container, "marg");
            expect(getTreeRows(container)).toEqual(["Finance 0px", "P&L 16px", "Margin 32px"]);

            clickFolder(container, "P&L");
            search(container, "");
            expect(getTreeRows(container)).toEqual(allMixedRows);

            search(container, "marg");
            expect(getTreeRows(container)).toEqual(["Finance 0px", "P&L 16px", "Margin 32px"]);
        });

        it("shows a matching unplaced item under an open Ungrouped header, but not the header for its title", () => {
            const { container } = renderCollectionCatalog(
                catalogOf([...mixedItems, profit], { ADCatalogGroupsExpanded: false }),
                { ...mixedCollection, catchAll: true },
            );

            search(container, "ungrouped");
            expect(getTreeRows(container)).toEqual([]);

            search(container, "prof");
            expect(getTreeRows(container)).toEqual(["Ungrouped 0px", "Profit 16px"]);
        });

        it("shows the matches of a collection that places nothing at root, with no header", () => {
            const { container } = renderCollectionCatalog(
                catalogOf([revenue, margin, costs], { ADCatalogGroupsExpanded: false }),
                { ...collection, catchAll: true, items: [] },
            );

            search(container, "r");

            expect(getTreeRows(container)).toEqual(["Margin 0px", "Revenue 0px"]);
        });

        it("shows the Date row only when the query matches Date", () => {
            const { container } = renderCollectionCatalog(loadedCatalog);

            search(container, "a");
            const [firstRow, secondRow] = container.querySelectorAll(".s-catalog-group, .s-catalog-item");
            expect(firstRow).toHaveClass("type-date");
            expect(secondRow).toHaveClass("s-catalog-group-finance");

            search(container, "marg");
            expect(container.querySelector(".s-catalog-item.type-date")).not.toBeInTheDocument();
        });

        it("suggests only collection items below the tree, and shows the empty search state", async () => {
            const { container } = renderCollectionCatalog(
                catalogOf([costs, margin, revenue, profit], {
                    ADCatalogGroupsExpanded: true,
                    enableCatalogSmartSearchResults: true,
                }),
                collection,
                semanticSearchBackend([semanticSearchResult("margin"), semanticSearchResult("profit")]),
            );

            search(container, "rev");

            await waitFor(() => {
                expect(getSuggestions(container)).toEqual(["Margin"]);
            });
            const [revenueRow] = container.querySelectorAll(".s-catalog-item:not(.type-date)");
            expect(revenueRow).toHaveTextContent("Revenue");
            const suggestion = container.querySelector(".s-catalog-suggestions-group-item");
            expect(revenueRow.compareDocumentPosition(suggestion)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

            search(container, "xyz");

            await waitFor(() => {
                expect(getSuggestions(container)).toEqual(["Margin"]);
            });
            expect(container.querySelector(".s-not-matching-message")).toBeInTheDocument();
        });

        it("does not suggest an item that the search finds under a matching folder", async () => {
            const { container } = renderCollectionCatalog(
                [
                    ...catalogOf([costs, margin, revenue], {
                        ADCatalogGroupsExpanded: true,
                        enableCatalogSmartSearchResults: true,
                    }),
                    setCatalogItemsAvailability(["uri/costs", "uri/revenue"]),
                ],
                collection,
                semanticSearchBackend([
                    semanticSearchResult("revenue"),
                    semanticSearchResult("margin"),
                    semanticSearchResult("costs"),
                ]),
            );

            search(container, "fin");

            await waitFor(() => {
                expect(getSuggestions(container)).toEqual(["Costs"]);
            });
        });

        it("counts only the matching unrelated items as hidden", async () => {
            const { container } = renderCollectionCatalog(withUnavailableProfit, {
                ...collection,
                catchAll: true,
            });

            search(container, "marg");
            await waitFor(() => {
                expect(container.querySelector(".s-unavailable-items-matched")).not.toBeInTheDocument();
            });

            search(container, "prof");
            await waitFor(() => {
                expect(container.querySelector(".s-unavailable-items-matched")).toHaveTextContent(
                    "1 unrelated data item hidden.",
                );
            });
        });

        it("counts an unrelated item in a folder whose title matches", async () => {
            const { container, dispatch } = renderCollectionCatalog(
                [
                    ...catalogOf([revenue, margin, costs], {
                        ADCatalogGroupsExpanded: true,
                        showHiddenCatalogItems: true,
                    }),
                    setCatalogItemsAvailability(["uri/revenue"]),
                ],
                {
                    ...collection,
                    items: [
                        {
                            ref: idRef("finance", "catalogCollection"),
                            title: "Finance",
                            items: [
                                { ref: { identifier: "revenue", type: "measure" } },
                                { ref: { identifier: "margin", type: "measure" } },
                            ],
                        },
                        { ref: { identifier: "costs", type: "measure" } },
                    ],
                },
            );

            search(container, "fin");

            await waitFor(() => {
                expect(container.querySelector(".s-unavailable-items-matched")).toHaveTextContent(
                    "1 unrelated data item hidden.",
                );
            });
            expect(getTreeRows(container)).toEqual(["Finance 0px", "Revenue 16px"]);

            dispatch(toggleUnavailableItemsVisibility(true));

            expect(getTreeRows(container)).toEqual(["Finance 0px", "Revenue 16px", "Margin 16px"]);
            expect(container.querySelector(".s-unavailable-items-matched")).toHaveTextContent(
                "1 unrelated data item visible.",
            );
        });
    });
});

function search(container: HTMLElement, query: string) {
    fireEvent.change(container.querySelector(".s-catalogue-search input"), {
        target: { value: query },
    });
}

function clickTab(container: HTMLElement, tabName: string) {
    fireEvent.click(container.querySelector(`.s-filter-${tabName}`));
}

function clickFolder(container: HTMLElement, title: string) {
    fireEvent.click(container.querySelector(`.s-catalog-group-label[title="${title}"]`));
}

function renderCollectionCatalog(
    actions: UnknownAction[],
    catalogCollection: ICatalogCollectionRoot = collection,
    backend: IAnalyticalBackend = dummyBackend(),
) {
    const { store } = createStore();
    for (const action of actions) {
        store.dispatch(action);
    }
    store.dispatch(
        setCatalogCollectionResolution({ activeCollection: catalogCollection, availableCollections: [] }),
    );
    const Wrapped = withDragDrop(withIntl(CollectionCatalog));

    const result = render(
        <Provider store={store}>
            <BackendProvider backend={backend}>
                <WorkspaceProvider workspace="test-workspace">
                    <Wrapped collection={catalogCollection} />
                </WorkspaceProvider>
            </BackendProvider>
        </Provider>,
    );

    function dispatch(action: UnknownAction) {
        act(() => {
            store.dispatch(action);
        });
    }

    return { ...result, dispatch };
}

function semanticSearchBackend(results: ISemanticSearchResultItem[]): IAnalyticalBackend {
    const backend = dummyBackend();
    return {
        ...backend,
        workspace(workspaceId) {
            const workspace = backend.workspace(workspaceId);
            return {
                ...workspace,
                genAI: () => ({
                    ...workspace.genAI(),
                    getSemanticSearchQuery: () => semanticSearchQuery(results),
                }),
            };
        },
    };
}

function semanticSearchQuery(results: ISemanticSearchResultItem[]): ISemanticSearchQuery {
    const query: ISemanticSearchQuery = {
        withQuestion: () => query,
        withLimit: () => query,
        withObjectTypes: () => query,
        withDeepSearch: () => query,
        withAllowedRelationshipTypes: () => query,
        withIncludeTags: () => query,
        withExcludeTags: () => query,
        query: async () => ({ results, relationships: [] }),
    };
    return query;
}

function semanticSearchResult(id: string): ISemanticSearchResultItem {
    return { id, type: "metric", workspaceId: "test-workspace", title: id };
}

function getSuggestions(container: HTMLElement): string[] {
    const suggestions: string[] = [];
    for (const suggestion of container.querySelectorAll(".s-catalog-suggestions-group-item")) {
        suggestions.push(suggestion.textContent);
    }
    return suggestions;
}

function catalogOf(
    items: CatalogItem[],
    flags: ISettings = { ADCatalogGroupsExpanded: true },
): UnknownAction[] {
    return [
        setFeatureFlagsItems(userSettings(flags)),
        dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
        setCatalogItems(items),
    ];
}

function getOffsetHeight(this: HTMLElement): number {
    return this.classList.contains("adi-catalog-list") ? 300 : 28;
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

function createMeasure(id: string, title: string): ICatalogMeasure {
    return newCatalogMeasure((catalogMeasure) =>
        catalogMeasure.measure(idRef(id, "measure"), (measure) =>
            measure.id(id).uri(`uri/${id}`).title(title).expression("").format(""),
        ),
    );
}

function createAttribute(id: string, title: string): ICatalogAttribute {
    return newCatalogAttribute((catalogAttribute) =>
        catalogAttribute
            .attribute(idRef(id, "attribute"), (attribute) => attribute.id(id).title(title))
            .defaultDisplayForm(idRef(`${id}.label`, "displayForm"))
            .geoPinDisplayForms([]),
    );
}
