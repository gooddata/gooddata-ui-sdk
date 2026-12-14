// (C) 2026 GoodData Corporation

import { type ICatalogCollectionRoot } from "@gooddata/sdk-model";

import { type IAppState } from "../types.js";

export const getActiveCatalogCollection = (state: IAppState): ICatalogCollectionRoot | undefined =>
    state.data.catalogCollection?.activeCollection;
