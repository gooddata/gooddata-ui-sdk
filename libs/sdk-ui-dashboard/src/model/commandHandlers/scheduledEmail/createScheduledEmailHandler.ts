// (C) 2021-2026 GoodData Corporation

import { type SagaIterator } from "redux-saga";
import { type SagaReturnType, call } from "redux-saga/effects";

import { type AutomationRawExportExecutions } from "@gooddata/sdk-backend-spi";
import {
    type IAutomationMetadataObject,
    type IAutomationMetadataObjectDefinition,
} from "@gooddata/sdk-model";

import { type ICreateScheduledEmail } from "../../commands/scheduledEmail.js";
import { type IDashboardScheduledEmailCreated, scheduledEmailCreated } from "../../events/scheduledEmail.js";
import { type DashboardContext } from "../../types/commonTypes.js";
import { type PromiseFnReturnType } from "../../types/sagas.js";

import { prepareRawExportExecutions } from "./rawExportExecutions.js";

function createScheduledEmail(
    ctx: DashboardContext,
    scheduledEmail: IAutomationMetadataObjectDefinition,
    rawExportExecutions: AutomationRawExportExecutions,
): Promise<IAutomationMetadataObject> {
    const { backend, workspace } = ctx;

    return backend
        .workspace(workspace)
        .automations()
        .createAutomation(scheduledEmail, undefined, rawExportExecutions);
}

export function* createScheduledEmailHandler(
    ctx: DashboardContext,
    cmd: ICreateScheduledEmail,
): SagaIterator<IDashboardScheduledEmailCreated> {
    const rawExportExecutions: SagaReturnType<typeof prepareRawExportExecutions> = yield call(
        prepareRawExportExecutions,
        ctx,
        cmd.payload.scheduledEmail.exportDefinitions,
    );

    const scheduledEmail: PromiseFnReturnType<typeof createScheduledEmail> = yield call(
        createScheduledEmail,
        ctx,
        cmd.payload.scheduledEmail,
        rawExportExecutions,
    );

    return scheduledEmailCreated(ctx, scheduledEmail, cmd.correlationId);
}
