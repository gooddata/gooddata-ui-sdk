// (C) 2024-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { call, select } from "redux-saga/effects";

import { type ICatalogDateDataset } from "@gooddata/sdk-model";

import { dashboardCatalogOptions } from "../../_staging/catalog/dashboardCatalogOptions.js";
import { type IQueryAvailableDatasetsForItems } from "../queries/availableDatasetsForItems.js";
import { createQueryService } from "../store/_infra/queryService.js";
import { selectObjectAvailabilityConfig } from "../store/config/configSelectors.js";
import { type DashboardContext } from "../types/commonTypes.js";
import { type PromiseFnReturnType } from "../types/sagas.js";

export const QueryAvailableDatasetForItemsService = createQueryService(
    "GDC.DASH/QUERY.AVAILABLE.DATA.SETS.FOR.ITEMS",
    queryService,
);

function* queryService(
    ctx: DashboardContext,
    query: IQueryAvailableDatasetsForItems,
): SagaIterator<ICatalogDateDataset[]> {
    const {
        payload: { items },
    } = query;

    const { backend, workspace } = ctx;
    const availability: ReturnType<typeof selectObjectAvailabilityConfig> = yield select(
        selectObjectAvailabilityConfig,
    );

    // the options of the catalog loaded at initialization, so that the caching backend serves it
    const catalogLoader = backend
        .workspace(workspace)
        .catalog()
        .withOptions(dashboardCatalogOptions(availability));
    const catalog: PromiseFnReturnType<typeof catalogLoader.load> = yield call([
        catalogLoader,
        catalogLoader.load,
    ]);

    const availableDateDataSetsLoader = catalog.availableItems().forItems(items);

    const loadedAvailableDateDataSets: PromiseFnReturnType<typeof availableDateDataSetsLoader.load> =
        yield call([availableDateDataSetsLoader, availableDateDataSetsLoader.load]);

    return loadedAvailableDateDataSets.availableDateDatasets();
}
