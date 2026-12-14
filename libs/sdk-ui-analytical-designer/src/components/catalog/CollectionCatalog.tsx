// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { type ICatalogCollectionRoot } from "@gooddata/sdk-model";
import { buildCatalogCollectionTree } from "@gooddata/sdk-ui-ext";

import { CatalogList } from "./CatalogList.js";
import { CatalogVisual } from "./CatalogVisual.js";
import { createCollectionTreeRows } from "./CollectionTreeRows.js";
import { useCatalogSearch, useCatalogSearchResults } from "./hooks/CatalogSearchHook.js";

interface ICollectionCatalogProps {
    collection: ICatalogCollectionRoot;
}

export function CollectionCatalog({ collection }: ICollectionCatalogProps) {
    const catalogSearch = useCatalogSearch();
    const { visibleItems, visualProps, listProps } = useCatalogSearchResults(catalogSearch);

    const bodyRows = useMemo(
        () => createCollectionTreeRows(buildCatalogCollectionTree(collection, visibleItems)),
        [collection, visibleItems],
    );
    const isLoading = catalogSearch.isLoadingGroups || catalogSearch.isLoadingItems;

    return (
        <CatalogVisual {...visualProps}>
            <CatalogList {...listProps} bodyRows={bodyRows} isLoading={isLoading} />
        </CatalogVisual>
    );
}
