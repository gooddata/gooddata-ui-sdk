// (C) 2019-2026 GoodData Corporation

import { type ReactNode } from "react";

import { render, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { DATE_DATASET_ATTRIBUTE } from "../../models/date_item.js";
import { type IOrganizedCatalogItem } from "../../typings/catalog.js";
import { getIntlOptions, mockIntlProp, withIntl } from "../../utils/with_intl.js";

import {
    CatalogList,
    type ICatalogListProps,
    createDateItem,
    useVirtualizedCatalogList,
} from "./CatalogList.js";
import { CatalogListItemContainer } from "./item/CatalogListItemContainer.js";
import { TabNames } from "./model/catalogFilter.js";

const customTranslations = {
    date: "Translated date title",
    "dashboard.catalog_item.common_date_description": "Translated date summary",
};

describe("CatalogList", () => {
    const renderComponent = (props = {}) => {
        const Wrapped = withIntl(CatalogList, getIntlOptions(customTranslations));
        return render(<Wrapped {...testCatalogProps} {...props} />);
    };

    const testCatalogProps: ICatalogListProps = {
        showDateItem: false,
        bodyRows: [],
        isLoading: false,
        searchQuery: "",
        isRelatedLoading: false,
        relatedItems: [],
        isWorkspaceEmpty: false,
        hiddenItemsCount: 0,
        canManageProject: true,
        selectedTabNames: TabNames.ALL_TAB_NAME,
    };

    const expectedDateItem: IOrganizedCatalogItem = {
        type: "date",
        title: "Translated date title",
        ref: {
            identifier: DATE_DATASET_ATTRIBUTE,
        },
        identifier: DATE_DATASET_ATTRIBUTE,
        summary: "Represents all your dates in workspace. Can group by Day, Week, Month, Quarter & Year.",
        available: true,
        uri: "attr.datedataset",
    };

    const mockIntl = mockIntlProp(customTranslations);

    it("should render only EmptyCatalogWarning component if there is no date item nor group nor item", () => {
        const { container } = renderComponent();

        const nothingFound = container.querySelectorAll(".s-no-objects-found");
        const catalogEmpty = container.querySelectorAll(".s-adi-no-items");
        expect(nothingFound).toHaveLength(1);
        expect(catalogEmpty).toHaveLength(0);
    });

    it(
        "should render only CatalogEmpty component if there is no date item nor group nor item" +
            "and search phrase is not empty",
        () => {
            const { container } = renderComponent({ searchQuery: "search query" });

            const nothingFound = container.querySelectorAll(".s-no-objects-found");
            const catalogEmpty = container.querySelectorAll(".s-adi-no-items");
            expect(nothingFound).toHaveLength(0);
            expect(catalogEmpty).toHaveLength(1);
        },
    );

    describe("loading", () => {
        it("should not render when isLoading prop is falsy", () => {
            const { container } = renderComponent({ isLoading: false });

            const loadingElement = container.querySelectorAll(".adi-catalog-loading-group");

            expect(loadingElement).toHaveLength(0);
        });

        it("should render when isLoading prop is truthy", () => {
            const { container } = renderComponent({ isLoading: true });

            const loadingElement = container.querySelectorAll(".adi-catalog-loading-group");

            expect(loadingElement).toHaveLength(1);
        });
    });

    describe("useVirtualizedCatalogList", () => {
        const wrapper = ({ children }: { children: ReactNode }) => {
            const IntlWrapper = withIntl(
                ({ children }: { children: ReactNode }) => <>{children}</>,
                getIntlOptions(customTranslations),
            );
            return <IntlWrapper>{children}</IntlWrapper>;
        };

        it("should not render the date item when the showDateItem is false", () => {
            const { result } = renderHook(
                () => useVirtualizedCatalogList({ ...testCatalogProps, showDateItem: false }),
                { wrapper },
            );
            expect(result.current.list.map((row) => row.key)).not.toContain("date_item");
        });

        it("should render the date item with the workspace tooltip description", () => {
            const { result } = renderHook(
                () =>
                    useVirtualizedCatalogList({
                        ...testCatalogProps,
                        showDateItem: true,
                    }),
                { wrapper },
            );
            expect(result.current.list).toContainEqual({
                key: "date_item",
                element: expect.objectContaining({
                    type: CatalogListItemContainer,
                    props: { item: createDateItem(mockIntl) },
                }),
            });
        });

        it("should render the date item when the showDateItem property is true", () => {
            const { result } = renderHook(
                () => useVirtualizedCatalogList({ ...testCatalogProps, showDateItem: true }),
                { wrapper },
            );
            expect(result.current.list[0].key).toEqual("date_item");
            expect(result.current.list[0].element).toMatchObject({ props: { item: expectedDateItem } });
        });

        it("should put the body rows between the date item and the suggestions", () => {
            const relatedItem: IOrganizedCatalogItem = {
                type: "attribute",
                title: "Related",
                ref: { identifier: "related" },
                identifier: "related",
                available: true,
            };
            const { result } = renderHook(
                () =>
                    useVirtualizedCatalogList({
                        ...testCatalogProps,
                        showDateItem: true,
                        bodyRows: [
                            { key: "first", element: null },
                            { key: "second", element: null },
                        ],
                        relatedItems: [relatedItem],
                    }),
                { wrapper },
            );
            expect(result.current.list.map((row) => row.key)).toEqual([
                "date_item",
                "first",
                "second",
                "suggestions",
                "suggestions_related",
            ]);
        });
    });
});
