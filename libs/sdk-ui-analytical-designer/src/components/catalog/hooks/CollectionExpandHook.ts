// (C) 2026 GoodData Corporation

import { useCallback, useState } from "react";

import { useSelector } from "react-redux";

import { getCatalogGroupsExpanded } from "../../../selectors/feature_flag_selector.js";
import { CATCH_ALL_KEY } from "../CollectionTreeRows.js";

export function useCollectionExpand(query: string, openFolderKeys: ReadonlySet<string>) {
    const defaultExpanded = useSelector(getCatalogGroupsExpanded);
    const [browseToggles, setBrowseToggles] = useState<Record<string, boolean>>({});
    const [searchToggles, setSearchToggles] = useState<Record<string, boolean>>({});
    const [searchTogglesQuery, setSearchTogglesQuery] = useState(query);
    if (searchTogglesQuery !== query) {
        setSearchTogglesQuery(query);
        setSearchToggles({});
    }

    const isSearch = query !== "";
    const toggles = isSearch ? searchToggles : browseToggles;
    const setToggles = isSearch ? setSearchToggles : setBrowseToggles;

    const isFolderExpanded = useCallback(
        (folderKey: string) =>
            toggles[folderKey] ??
            (isSearch ? folderKey === CATCH_ALL_KEY || openFolderKeys.has(folderKey) : defaultExpanded),
        [toggles, isSearch, openFolderKeys, defaultExpanded],
    );

    const onFolderExpandChange = useCallback(
        (folderKey: string, isExpanded: boolean) =>
            setToggles((previous) => ({ ...previous, [folderKey]: isExpanded })),
        [setToggles],
    );

    return { isFolderExpanded, onFolderExpandChange };
}
