// (C) 2026 GoodData Corporation

import { createAction } from "@reduxjs/toolkit";

import { type ICatalogCollectionState } from "./catalog_collection_state.js";

export const setCatalogCollectionResolution = createAction<ICatalogCollectionState>(
    "catalogCollection/setResolution",
);
