// (C) 2007-2026 GoodData Corporation

import { type ReactElement } from "react";

import { type ConnectDropTarget, type DropTargetMonitor } from "@evil-internetmann/react-dnd";
import { render } from "@testing-library/react";
import { type UnknownAction } from "redux";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { newCatalogMeasure } from "@gooddata/sdk-backend-base";
import { dummyBackend } from "@gooddata/sdk-backend-mockingbird";
import { type ICatalogCollectionResolution, idRef } from "@gooddata/sdk-model";
import { BackendProvider, WorkspaceProvider } from "@gooddata/sdk-ui";

import { dateDatasetsUpdated } from "../actions/data_actions.js";
import { setFeatureFlagsItems } from "../actions/featureFlags_actions.js";
import { DATE } from "../constants/bucket.js";
import { FILTER_ITEM } from "../constants/drag_item_types.js";
import { combinedRootReducer } from "../reducers/combined_root_reducer.js";
import { setCatalogGroups, setCatalogItems } from "../store/catalog/catalog_store_actions.js";
import { setCatalogCollectionResolution } from "../store/catalog_collection/catalog_collection_actions.js";
import { type IAppState } from "../store/types.js";
import { activityDateDataset } from "../tests/constants.test.helpers.js";
import { type IDragFilterItem } from "../typings/drag_and_drop.js";
import { withDragDrop } from "../utils/with_drag_drop_context.js";
import { withIntl } from "../utils/with_intl.js";
import { withRedux } from "../utils/with_redux.js";

import { CatalogPanelBase, type ICatalogPanelProps, dropConfig } from "./CatalogPanel.js";

describe("Catalog Panel", () => {
    const backend = dummyBackend();
    const workspace = "test-workspace";

    const defaultProps: ICatalogPanelProps = {
        canUserCreateMetric: false,
        connectDropTarget: ((v) => v) as ConnectDropTarget,
        onDropBucketItem: (v) => v,
        onDropFilterItem: (v) => v,
        isDragging: false,
        isOver: false,
        noData: false,
        isEnhancedInsightPickerEnabled: false,
    };
    const WrappedCatalog = withDragDrop(withRedux(withIntl(CatalogPanelBase)));

    const renderComponent = (customProps: Partial<ICatalogPanelProps>) =>
        render(
            <BackendProvider backend={backend}>
                <WorkspaceProvider workspace={workspace}>
                    <WrappedCatalog {...defaultProps} {...customProps} />
                </WorkspaceProvider>
            </BackendProvider>,
        );

    describe("#isDragging", () => {
        // catalog would loose scroll position
        it("should keep both CatalogList and Trash in DOM", () => {
            const props: Partial<ICatalogPanelProps> = { isDragging: true };
            const { container } = renderComponent(props);

            expect(container.querySelectorAll(".s-trash")).toHaveLength(1);
            expect(container.querySelectorAll(".s-organized-catalog")).toHaveLength(1);
        });

        it("should display trash when dragging bucket item", () => {
            const props = { isDragging: true };
            const { container } = renderComponent(props);

            const catalogPanel = container.querySelector(".adi-catalog-panel");
            const trash = container.querySelector(".adi-trash-panel");

            expect(catalogPanel.className).toContain("transparent");
            expect(trash.className).not.toContain("invisible");
        });

        it("should display catalog when not dragging bucket item", () => {
            const props = { isDragging: false };
            const { container } = renderComponent(props);

            const catalogPanel = container.querySelector(".adi-catalog-panel");
            const trash = container.querySelector(".adi-trash-panel");

            expect(catalogPanel.className).not.toContain("transparent");
            expect(trash.className).toContain("invisible");
        });
    });

    describe("#isOver", () => {
        // catalog would loose scroll position
        it("should add hover class to trash", () => {
            const props = { isDragging: true, isOver: true };
            const { container } = renderComponent(props);

            expect(container.querySelector(".s-adi-droppable-hover")).toBeInTheDocument();
        });
    });

    describe("#drop", () => {
        const { drop } = dropConfig;

        it("should provide onDropBucketItem with item from dragged data", () => {
            const bucketItem = { isFilter: false };

            const onDropBucketItem = vi.fn();

            const monitor = {
                getItem: () => ({ bucketItem }),
            } as DropTargetMonitor;

            drop({ ...defaultProps, onDropBucketItem }, monitor);

            expect(onDropBucketItem).toHaveBeenCalledWith(bucketItem, undefined, undefined);
        });

        it("should provide onDropFilterItem with item from dragged data", () => {
            const onDropFilterItem = vi.fn();
            const filter: IDragFilterItem = {
                itemType: DATE,
                itemLocalIdentifier: "d1",
                dragItemType: FILTER_ITEM,
                renderDraggedItemElement: (v?: ReactElement) => v,
            };

            const monitor = {
                getItem: () => ({ ...filter }),
            } as DropTargetMonitor;

            drop({ ...defaultProps, onDropFilterItem }, monitor);

            expect(onDropFilterItem).toHaveBeenCalledWith("d1", DATE);
        });
    });

    describe("Create metric button", () => {
        it("should render the button when the user is allowed to create metrics", () => {
            const { container } = renderComponent({ canUserCreateMetric: true });
            expect(container.querySelector(".adi-catalog-create_metric_button")).toBeInTheDocument();
        });

        it("should not render the button when the user is not allowed to create metrics", () => {
            const { container } = renderComponent({ canUserCreateMetric: false });
            expect(container.querySelector(".adi-catalog-create_metric_button")).not.toBeInTheDocument();
        });
    });

    describe("catalog collection", () => {
        const revenue = newCatalogMeasure((catalogMeasure) =>
            catalogMeasure
                .measure(idRef("revenue", "measure"), (measure) =>
                    measure.id("revenue").uri("uri/revenue").title("Revenue").expression("").format(""),
                )
                .groups([idRef("marketing", "tag")]),
        );
        const resolution: ICatalogCollectionResolution = {
            activeCollection: {
                ref: idRef("sales", "catalogCollection"),
                title: "Sales",
                catchAll: false,
                items: [
                    {
                        ref: idRef("finance", "catalogCollection"),
                        title: "Finance",
                        items: [{ ref: { identifier: "revenue", type: "measure" } }],
                    },
                ],
            },
            availableCollections: [{ ref: idRef("sales", "catalogCollection"), title: "Sales" }],
        };
        const loadedCatalog: UnknownAction[] = [
            dateDatasetsUpdated({ available: [activityDateDataset], unavailable: 0 }),
            setCatalogItems([revenue]),
            setCatalogGroups([{ title: "Marketing", tag: idRef("marketing", "tag") }]),
        ];

        beforeEach(() => {
            // AutoSizer reads the parent width. vitest.setup.ts gives only a height.
            vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
        });

        it("should render the collection folders instead of the tag groups with an active collection", () => {
            const { container } = renderWithActions([
                ...loadedCatalog,
                setCatalogCollectionResolution(resolution),
            ]);

            expect(container.querySelector(".s-catalog-group-finance")).toBeInTheDocument();
            expect(container.querySelector(".s-catalog-group-marketing")).not.toBeInTheDocument();
        });

        it("should render the tag groups without an active collection", () => {
            const { container } = renderWithActions(loadedCatalog);

            expect(container.querySelector(".s-catalog-group-marketing")).toBeInTheDocument();
            expect(container.querySelector(".s-catalog-group-finance")).not.toBeInTheDocument();
        });

        it("should render today's panel when the flag is on and the resolution has no active collection", () => {
            const { container: todayContainer } = renderWithActions(loadedCatalog);
            const { container } = renderWithActions([
                setFeatureFlagsItems({
                    userId: "user-id",
                    workspace: workspace,
                    locale: "en-US",
                    separators: { thousand: ",", decimal: "." },
                    enableCatalogCollections: true,
                }),
                ...loadedCatalog,
                setCatalogCollectionResolution({ availableCollections: [] }),
            ]);

            expect(withoutGeneratedIds(container.innerHTML)).toEqual(
                withoutGeneratedIds(todayContainer.innerHTML),
            );
        });

        function renderWithActions(actions: UnknownAction[]) {
            const Wrapped = withDragDrop(
                withRedux(withIntl(CatalogPanelBase), (state) => applyActions(state, actions)),
            );
            return render(
                <BackendProvider backend={backend}>
                    <WorkspaceProvider workspace={workspace}>
                        <Wrapped {...defaultProps} />
                    </WorkspaceProvider>
                </BackendProvider>,
            );
        }
    });
});

function applyActions(state: IAppState, actions: UnknownAction[]): IAppState {
    let result = state;
    for (const action of actions) {
        result = combinedRootReducer(result, action);
    }
    return result;
}

function withoutGeneratedIds(html: string): string {
    return html.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "generated-id");
}
