// (C) 2026 GoodData Corporation

import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers";
import { select } from "redux-saga/effects";
import { describe, expect, it, vi } from "vitest";

import { idRef, uriRef } from "@gooddata/sdk-model";

import { getIsEmbedded } from "../../selectors/meta_selector.js";
import { activityDateDataset, setupAppStateWithDateDatasets } from "../../tests/constants.test.helpers.js";
import { getInitializedState } from "../../tests/state.test.helpers.js";

import { type IUpdateDateFilterActionPayload, storeUpdateDateFilter } from "./bucket_filters_actions.js";
import {
    mapDateFilterIdToExternalDateFilter,
    postFilterContextChangedWithAvailableCommands,
    updateDateFilter,
} from "./bucket_filters_sagas.js";

describe("a date filter with a period in embedded Analytical Designer", () => {
    const payload: IUpdateDateFilterActionPayload = {
        localIdentifier: "period-filter",
        filterConfig: { type: "parameterized", parameterRef: idRef("lastQuarter", "parameter") },
        dateDatasetRef: activityDateDataset.ref,
        emptyDateValuesFilter: "exclude",
    };

    const externalFilter = {
        parameterizedDateFilter: {
            dataSet: activityDateDataset.ref,
            parameter: { identifier: "lastQuarter", type: "parameter" },
            emptyValueHandling: "exclude",
        },
        localIdentifier: "period-filter",
    };

    it("is told in the filter context change as the setFilterContext command takes it", () => {
        expect(mapDateFilterIdToExternalDateFilter(payload)).toEqual(externalFilter);
    });

    it("is told without empty date values when it does not say", () => {
        const { emptyDateValuesFilter: _omitted, ...withoutEmptyValues } = payload;

        expect(mapDateFilterIdToExternalDateFilter(withoutEmptyValues)).toEqual({
            parameterizedDateFilter: {
                dataSet: activityDateDataset.ref,
                parameter: { identifier: "lastQuarter", type: "parameter" },
            },
            localIdentifier: "period-filter",
        });
    });

    it("is left out with a warning when the period is not referenced by an identifier", () => {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

        expect(
            mapDateFilterIdToExternalDateFilter({
                ...payload,
                filterConfig: { type: "parameterized", parameterRef: uriRef("/parameters/lastQuarter") },
            }),
        ).toBeUndefined();
        expect(warnSpy).toHaveBeenCalledTimes(1);
        warnSpy.mockRestore();
    });

    it("posts the filter context change and stores the filter", async () => {
        await expectSaga(updateDateFilter, payload)
            .withState(setupAppStateWithDateDatasets(getInitializedState()))
            .provide([
                [select(getIsEmbedded), true],
                [matchers.call.fn(postFilterContextChangedWithAvailableCommands), undefined],
            ])
            .call(postFilterContextChangedWithAvailableCommands, externalFilter)
            .put(storeUpdateDateFilter(payload))
            .run();
    });
});
