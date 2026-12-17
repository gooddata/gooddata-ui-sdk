// (C) 2021-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { type SagaReturnType, call, select } from "redux-saga/effects";

import {
    type IFilter,
    type ObjRef,
    isAttributeFilter,
    isDashboardFilterOfAnyType,
    isDateFilterOfAnyType,
    isMeasureValueFilter,
    isParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { queryWidgetFilters } from "../../queries/widgets.js";
import { query } from "../../store/_infra/queryCall.js";
import { selectCatalogDateRangeParameters } from "../../store/catalog/catalogSelectors.js";
import {
    selectEnableFilterValuesResolutionInDrillEvents,
    selectWeekStart,
} from "../../store/config/configSelectors.js";
import { selectExecutionTimezone } from "../../store/meta/metaSelectors.js";
import { selectExecutionTimestamp } from "../../store/ui/uiSelectors.js";
import { type DashboardContext, type FiltersInfo, type ResolvableFilter } from "../../types/commonTypes.js";

import { resolveFilterValues } from "./common/filterValuesResolver.js";
import {
    executionDay,
    toPeriodDaysFilter,
    toPeriodRangeFilter,
    withOpenEndAt,
} from "./common/periodFilterValues.js";

export function* getDrillToUrlFiltersWithResolvedValues(
    ctx: DashboardContext,
    widgetRef: ObjRef,
): SagaIterator<FiltersInfo> {
    // override all insight filters by passing null as insight
    const effectiveFilters: IFilter[] = yield call(query, queryWidgetFilters(widgetRef, null));
    // Measure value filters are not part of the drill-to-URL payload in this iteration —
    // downstream consumers (e.g. mapDashboardFiltersToEmbeddedFilters in gdc-dashboards) only
    // know about attribute and date filters and throw on anything else.
    // TODO INE: revisit when MVFs become part of the drill payload in
    // https://gooddata.atlassian.net/browse/CQ-2286.
    const widgetFilters = effectiveFilters
        .filter(isDashboardFilterOfAnyType)
        .filter((f) => !isMeasureValueFilter(f));
    const loadedPeriods: SagaReturnType<typeof selectCatalogDateRangeParameters> = widgetFilters.some(
        isParameterizedDateFilter,
    )
        ? yield select(selectCatalogDateRangeParameters)
        : [];
    const weekStart: SagaReturnType<typeof selectWeekStart> = yield select(selectWeekStart);
    const executionTimestamp: SagaReturnType<typeof selectExecutionTimestamp> =
        yield select(selectExecutionTimestamp);
    const timezone: SagaReturnType<typeof selectExecutionTimezone> = yield select(selectExecutionTimezone);
    const day = executionDay(executionTimestamp, timezone, new Date());
    // the widgets show the periods as the backend reads them on the execution day
    const periods = loadedPeriods.map((period) => withOpenEndAt(period, weekStart, day));
    const filters = widgetFilters.map((f) =>
        isParameterizedDateFilter(f) ? toPeriodDaysFilter(f, periods, weekStart) : f,
    );

    const enableFilterValuesResolutionInDrillEvents: SagaReturnType<
        typeof selectEnableFilterValuesResolutionInDrillEvents
    > = yield select(selectEnableFilterValuesResolutionInDrillEvents);

    if (enableFilterValuesResolutionInDrillEvents) {
        const resolvableFilters: ResolvableFilter[] = filters
            .filter((f): f is ResolvableFilter => isAttributeFilter(f) || isDateFilterOfAnyType(f))
            .map((f) => (isParameterizedDateFilter(f) ? toPeriodRangeFilter(f, periods) : f));
        try {
            const resolvedFilterValues: SagaReturnType<typeof resolveFilterValues> = yield call(
                resolveFilterValues,
                resolvableFilters,
                ctx.backend,
                ctx.workspace,
                { weekStart },
            );

            return { filters, resolvedFilterValues };
        } catch (error) {
            // Deliberately fail the drill rather than open it: if the filter values cannot be resolved
            // (e.g. a bounded "month to date" date filter the backend cannot resolve), the target page
            // would receive incomplete/incorrect filtering and could send the user somewhere wrong.
            // Log the cause for diagnosability, then re-throw so the redirect is blocked.
            console.error(
                "Drill to URL: failed to resolve filter values; the drill will not open to avoid navigating to an incorrectly filtered page.",
                error,
            );
            throw error;
        }
    }

    return { filters };
}
