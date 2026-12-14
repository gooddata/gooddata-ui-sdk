// (C) 2026 GoodData Corporation

import { createSlice } from "@reduxjs/toolkit";
import { type Reducer } from "redux";

import { setCatalogCollectionResolution } from "./catalog_collection_actions.js";
import { type ICatalogCollectionState, catalogCollectionInitialState } from "./catalog_collection_state.js";

const catalogCollectionSlice = createSlice({
    name: "catalogCollection",
    initialState: catalogCollectionInitialState,
    reducers: {},
    extraReducers: (builder) => {
        builder.addCase(
            setCatalogCollectionResolution,
            (_state, action): ICatalogCollectionState => action.payload,
        );
    },
});

export const catalogCollectionSliceReducer: Reducer<ICatalogCollectionState> = catalogCollectionSlice.reducer;
