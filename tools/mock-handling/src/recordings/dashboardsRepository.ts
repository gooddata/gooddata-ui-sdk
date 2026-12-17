// (C) 2007-2026 GoodData Corporation

import * as path from "node:path";

import { findFiles } from "../base/utils.js";
import { logWarn } from "../cli/loggers.js";

import { type IRecording, isNonNullRecording, readJsonSync } from "./common.js";
import { DashboardRecording } from "./dashboards.js";
import { DashboardsDefinition } from "./displayForms.js";

function createRecording(
    directory: string,
    dashboard: string,
    dashboardRecordingMeta: any,
): IRecording | null {
    try {
        return new DashboardRecording(directory, dashboard, dashboardRecordingMeta);
    } catch (e) {
        logWarn(
            `An error has occurred while loading dashboard recording from directory ${directory} and dashboard ${dashboard}: ${e} - the recording will not be included in further processing.`,
        );

        return null;
    }
}

function loadRecordings(recordingDefinition: string): IRecording[] {
    const directory = path.dirname(recordingDefinition);
    const requestedDashboards = readJsonSync(recordingDefinition);

    return Object.entries(requestedDashboards)
        .map(([dashboard, dashboardRecordingMeta]) =>
            createRecording(directory, dashboard, dashboardRecordingMeta),
        )
        .filter(isNonNullRecording);
}

export function discoverDashboardRecordings(recordingDir: string): IRecording[] {
    return findFiles(recordingDir, DashboardsDefinition).flatMap(loadRecordings);
}
