// (C) 2022-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { type SagaReturnType, call, cancelled, put, select, takeLatest } from "redux-saga/effects";

import { type GoodDataSdkError, convertError } from "@gooddata/sdk-ui";

import { getAttributeFilterContext } from "../common/sagas.js";
import { elementsSaga } from "../elements/elementsSaga.js";
import { selectCacheId, selectLoadElementsOptions } from "../elements/elementsSelectors.js";
import { actions } from "../store/slice.js";

import { loadLimitingAttributeFiltersAttributes } from "./loadLimitingAttributeFiltersAttributes.js";

/**
 * @internal
 */
export function* loadInitialElementsPageWorker(): SagaIterator<void> {
    yield takeLatest(
        [actions.loadInitialElementsPageRequest.match, actions.loadInitialElementsPageCancelRequest.match],
        loadInitialElementsPageSaga,
    );
}

/**
 * @internal
 */
export function* loadInitialElementsPageSaga(
    action:
        | ReturnType<typeof actions.loadInitialElementsPageRequest>
        | ReturnType<typeof actions.loadInitialElementsPageCancelRequest>,
): SagaIterator<void> {
    // oxlint-disable-next-line unicorn/prefer-regexp-test -- RTK action matcher, not String#match
    if (actions.loadInitialElementsPageCancelRequest.match(action)) {
        // Saga was triggered by cancel request - do nothing - do nothing, finally statement was already called, because takeLatest can run only one saga at a time === the previous one was canceled
        return;
    }

    const context: SagaReturnType<typeof getAttributeFilterContext> = yield call(getAttributeFilterContext);
    const abortController = new AbortController();

    const {
        payload: { correlation },
    } = action;

    try {
        yield put(actions.loadInitialElementsPageStart({ correlation }));

        const loadOptions: ReturnType<typeof selectLoadElementsOptions> =
            yield select(selectLoadElementsOptions);

        const cacheId: ReturnType<typeof selectCacheId> = yield select(selectCacheId);

        const loadOptionsWithExcludePrimaryLabel: Parameters<typeof elementsSaga>[0] = {
            ...loadOptions,
            signal: abortController.signal,
            excludePrimaryLabel: false,
        };

        const result: SagaReturnType<typeof elementsSaga> = yield call(
            elementsSaga,
            loadOptionsWithExcludePrimaryLabel,
            cacheId,
        );
        const limitingAttributeFiltersAttributes = yield call(
            loadLimitingAttributeFiltersAttributes,
            context,
            loadOptions.limitingAttributeFilters ?? [],
        );

        yield put(
            actions.setLimitingAttributeFiltersAttributes({ attributes: limitingAttributeFiltersAttributes }),
        );
        yield put(actions.setCacheId({ cacheId: result.cacheId }));
        yield put(
            actions.loadInitialElementsPageSuccess({
                ...result,
                correlation,
            }),
        );
    } catch (error) {
        const convertedError: GoodDataSdkError = convertError(error);
        yield put(
            actions.loadInitialElementsPageError({
                error: convertedError,
                correlation,
            }),
        );
    } finally {
        if (yield cancelled()) {
            abortController.abort();
            yield put(actions.loadInitialElementsPageCancel({ correlation }));
        }
    }
}
