// (C) 2007-2026 GoodData Corporation

import * as path from "node:path";

import { findFiles } from "../base/utils.js";
import { logWarn } from "../cli/loggers.js";

import { CatalogDefinition, CatalogRecording } from "./catalog.js";
import { type IRecording, isNonNullRecording } from "./common.js";

function createRecording(directory: string): IRecording | null {
    try {
        return new CatalogRecording(directory);
    } catch (e) {
        logWarn(
            `An error has occurred while loading catalog recording from directory ${directory}: ${e} - the recording will not be included in further processing.`,
        );

        return null;
    }
}

function loadRecordings(recordingDefinition: string): IRecording[] {
    const directory = path.dirname(recordingDefinition);

    return [createRecording(directory)].filter(isNonNullRecording);
}

export function discoverCatalogRecordings(recordingDir: string): IRecording[] {
    return findFiles(recordingDir, CatalogDefinition).flatMap(loadRecordings);
}
