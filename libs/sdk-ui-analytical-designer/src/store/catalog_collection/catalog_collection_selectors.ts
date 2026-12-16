// (C) 2026 GoodData Corporation

import { createSelector } from "reselect";

import { type CatalogCollectionObjectType, type ICatalogCollectionRoot } from "@gooddata/sdk-model";

import { enableComputedAttributes } from "../../selectors/feature_flag_selector.js";
import { type IAppState } from "../types.js";

export const getActiveCatalogCollection = (state: IAppState): ICatalogCollectionRoot | undefined =>
    state.data.catalogCollection?.activeCollection;

export const getCatalogCollectionTypes = createSelector(
    enableComputedAttributes,
    (isComputedAttributesEnabled): CatalogCollectionObjectType[] =>
        // The backend rejects the whole request for computedAttribute when the flag is off.
        isComputedAttributesEnabled
            ? ["attribute", "computedAttribute", "fact", "measure"]
            : ["attribute", "fact", "measure"],
);
