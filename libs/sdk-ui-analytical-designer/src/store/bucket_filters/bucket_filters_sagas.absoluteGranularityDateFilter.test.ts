// (C) 2026 GoodData Corporation

import { expectSaga } from "redux-saga-test-plan";
import * as matchers from "redux-saga-test-plan/matchers";
import { select } from "redux-saga/effects";
import { describe, expect, it, vi } from "vitest";

import { idRef } from "@gooddata/sdk-model";

import { type IDateFilterOption } from "../../components/filterBar/dateFilter/dateFilterOptionFactory.js";
import { getIsEmbedded } from "../../selectors/meta_selector.js";
import { getInitializedState } from "../../tests/state.test.helpers.js";
import { type IRawBucketItem } from "../../typings/buckets.js";

import {
    type IMetricDateFilterApplyPayload,
    type IUpdateDateFilterActionPayload,
    setBucketItemApplyMetricDateFilter as setBucketItemApplyMetricDateFilterAction,
    storeSetBucketItemApplyMetricDateFilter,
} from "./bucket_filters_actions.js";
import {
    mapDateFilterIdToExternalDateFilter,
    postFilterContextChangedWithAvailableCommands,
    setBucketItemApplyMetricDateFilter,
    updateDateFilter,
} from "./bucket_filters_sagas.js";

describe("a date filter on whole periods of a granularity in embedded Analytical Designer", () => {
    const payload: IUpdateDateFilterActionPayload = {
        localIdentifier: "months-filter",
        filterConfig: {
            type: "absoluteGranularity",
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
        },
        dateDatasetRef: idRef("closed", "dataSet"),
    };

    const externalFilter = {
        absoluteGranularityDateFilter: {
            dataSet: idRef("closed", "dataSet"),
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
        },
        localIdentifier: "months-filter",
    };

    it("is told in the filter context change with its granularity and range, not as a filter of days", () => {
        expect(mapDateFilterIdToExternalDateFilter(payload)).toEqual(externalFilter);
    });

    it("is told with how it treats empty date values, when it says so", () => {
        expect(mapDateFilterIdToExternalDateFilter({ ...payload, emptyDateValuesFilter: "exclude" })).toEqual(
            {
                ...externalFilter,
                absoluteGranularityDateFilter: {
                    ...externalFilter.absoluteGranularityDateFilter,
                    emptyValueHandling: "exclude",
                },
            },
        );
    });

    it("keeps a range open at one end open", () => {
        expect(
            mapDateFilterIdToExternalDateFilter({
                ...payload,
                filterConfig: { type: "absoluteGranularity", granularity: "GDC.time.year", to: "2026" },
            }),
        ).toEqual({
            absoluteGranularityDateFilter: {
                dataSet: idRef("closed", "dataSet"),
                granularity: "GDC.time.year",
                to: "2026",
            },
            localIdentifier: "months-filter",
        });
    });

    it("is left out with a warning when its range has no end", () => {
        const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);

        expect(
            mapDateFilterIdToExternalDateFilter({
                ...payload,
                filterConfig: { type: "absoluteGranularity", granularity: "GDC.time.month" },
            }),
        ).toBeUndefined();
        expect(warnSpy).toHaveBeenCalledTimes(1);
        warnSpy.mockRestore();
    });

    it("posts the filter context change", async () => {
        await expectSaga(updateDateFilter, payload)
            .withState(getInitializedState())
            .provide([
                [select(getIsEmbedded), true],
                [matchers.call.fn(postFilterContextChangedWithAvailableCommands), undefined],
            ])
            .call(postFilterContextChangedWithAvailableCommands, externalFilter)
            .run();
    });
});

describe("a metric date filter on whole periods of a granularity", () => {
    const item = { localIdentifier: "m1" } as IRawBucketItem;
    const wholeQuarters: IDateFilterOption = {
        filterOption: {
            localIdentifier: "ABSOLUTE_FORM",
            type: "absoluteGranularityForm",
            name: "",
            visible: true,
            granularity: "GDC.time.quarter",
            from: "2026-1",
            to: "2026-2",
        },
        excludeCurrentPeriod: false,
    };
    const stored = {
        localIdentifier: "metric-filter",
        interval: {
            type: "absoluteGranularity",
            granularity: "GDC.time.month",
            from: "2026-01",
            to: "2026-03",
            localIdentifier: "stored-months",
        },
    };

    it("stores the picked whole periods and keeps the local identifier the stored filter has", async () => {
        const payload: Omit<IMetricDateFilterApplyPayload, "dateFilterOption"> = {
            dateFilter: stored,
            dateDatasetIdentifier: "closed",
            additionalDateFilters: [],
        };

        await expectSaga(
            setBucketItemApplyMetricDateFilter,
            setBucketItemApplyMetricDateFilterAction(item, { ...payload, dateFilterOption: wholeQuarters }),
        )
            .put(
                storeSetBucketItemApplyMetricDateFilter(item, {
                    ...payload,
                    interval: {
                        type: "absoluteGranularity",
                        granularity: "GDC.time.quarter",
                        from: "2026-1",
                        to: "2026-2",
                        localIdentifier: "stored-months",
                    },
                }),
            )
            .run();
    });
});
