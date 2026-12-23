// (C) 2021-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { type SagaReturnType, all, call, put, select } from "redux-saga/effects";

import { type IDrillToCustomUrl } from "../../commands/drill.js";
import {
    type IDashboardDrillToCustomUrlResolved,
    drillToCustomUrlRequested,
    drillToCustomUrlResolved,
} from "../../events/drill.js";
import { selectSettings } from "../../store/config/configSelectors.js";
import { type DashboardContext } from "../../types/commonTypes.js";

import { assertSafeDrillUrl } from "./assertSafeDrillUrl.js";
import { getDrillToUrlFiltersWithResolvedValues } from "./getDrillToUrlFilters.js";
import { resolveDrillToCustomUrl } from "./resolveDrillToCustomUrl.js";
import { validateDrillAccess } from "./validateDrillAccess.js";

export function* drillToCustomUrlHandler(
    ctx: DashboardContext,
    cmd: IDrillToCustomUrl,
): SagaIterator<IDashboardDrillToCustomUrlResolved> {
    yield call(validateDrillAccess, ctx, cmd, cmd.payload.drillDefinition);
    yield put(
        drillToCustomUrlRequested(
            ctx,
            cmd.payload.drillDefinition,
            cmd.payload.drillEvent,
            cmd.correlationId,
        ),
    );

    const [resolvedUrl, filtersInfo]: [
        SagaReturnType<typeof resolveDrillToCustomUrl>,
        SagaReturnType<typeof getDrillToUrlFiltersWithResolvedValues>,
    ] = yield all([
        call(
            resolveDrillToCustomUrl,
            cmd.payload.drillDefinition,
            cmd.payload.drillEvent.widgetRef!,
            cmd.payload.drillEvent,
            ctx,
            cmd,
        ),
        call(getDrillToUrlFiltersWithResolvedValues, ctx, cmd.payload.drillEvent.widgetRef!),
    ]);
    const settings: SagaReturnType<typeof selectSettings> = yield select(selectSettings);
    assertSafeDrillUrl(ctx, cmd, resolvedUrl, settings);

    return drillToCustomUrlResolved(
        ctx,
        resolvedUrl,
        cmd.payload.drillDefinition,
        cmd.payload.drillEvent,
        filtersInfo,
        cmd.correlationId,
    );
}
