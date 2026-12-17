// (C) 2007-2026 GoodData Corporation

import * as path from "node:path";

import { findFiles } from "../base/utils.js";
import { logWarn } from "../cli/loggers.js";
import { RecordingFiles } from "../interface.js";

import { type IRecording, isNonNullRecording, readJsonSync } from "./common.js";
import { InsightRecording } from "./insights.js";

function createRecording(directory: string, insightId: string, insightRecordingSpec: any): IRecording | null {
    try {
        return new InsightRecording(directory, insightId, insightRecordingSpec);
    } catch (e) {
        logWarn(
            `An error has occurred while loading insight recording from directory ${directory} and insight ${insightId}: ${e} - the recording will not be included in further processing.`,
        );

        return null;
    }
}

function loadRecordings(recordingDefinition: string): IRecording[] {
    const directory = path.dirname(recordingDefinition);
    const requestedInsights = readJsonSync(recordingDefinition);

    return Object.entries(requestedInsights)
        .map(([insightId, insightRecordingSpec]) =>
            createRecording(directory, insightId, insightRecordingSpec),
        )
        .filter(isNonNullRecording);
}

export function discoverInsightRecordings(recordingDir: string): IRecording[] {
    return findFiles(recordingDir, RecordingFiles.Insights.Index).flatMap(loadRecordings);
}
