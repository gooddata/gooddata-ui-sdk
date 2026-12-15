// (C) 2021-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { type SagaReturnType, call } from "redux-saga/effects";

import { type AutomationRawExportExecutions } from "@gooddata/sdk-backend-spi";
import { type IAutomationMetadataObject, isObjRef } from "@gooddata/sdk-model";

import { type ISaveScheduledEmail } from "../../commands/scheduledEmail.js";
import { type IDashboardScheduledEmailSaved, scheduledEmailSaved } from "../../events/scheduledEmail.js";
import { type DashboardContext } from "../../types/commonTypes.js";

import { prepareRawExportExecutions } from "./rawExportExecutions.js";

function saveScheduledEmail(
    ctx: DashboardContext,
    scheduledEmail: IAutomationMetadataObject,
    rawExportExecutions: AutomationRawExportExecutions,
): Promise<IAutomationMetadataObject> {
    const { backend, workspace } = ctx;
    if (!isObjRef(scheduledEmail)) {
        throw new Error("Cannot save schedule not referencing to an persisted object");
    }
    return backend
        .workspace(workspace)
        .automations()
        .updateAutomation(scheduledEmail, undefined, rawExportExecutions);
}

export function* saveScheduledEmailHandler(
    ctx: DashboardContext,
    cmd: ISaveScheduledEmail,
): SagaIterator<IDashboardScheduledEmailSaved> {
    const { scheduledEmail, rawExportWidgetIds } = cmd.payload;
    // A raw export that gets no execution here is kept by the backend as it is stored.
    const rawExportExecutions: SagaReturnType<typeof prepareRawExportExecutions> = yield call(
        prepareRawExportExecutions,
        ctx,
        scheduledEmail.exportDefinitions,
        {
            skipUnavailableWidgets: true,
            // the command documents that a save without the list covers the open tab only
            openTabOnly: !rawExportWidgetIds,
            widgetIds: rawExportWidgetIds,
        },
    );

    yield call(saveScheduledEmail, ctx, scheduledEmail, rawExportExecutions);

    return scheduledEmailSaved(ctx, cmd.correlationId);
}
