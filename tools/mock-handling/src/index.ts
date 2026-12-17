#!/usr/bin/env node
// (C) 2007-2026 GoodData Corporation

// oxlint-disable no-barrel-files/no-barrel-files

import * as path from "node:path";
import * as process from "node:process";

import chalk from "chalk";
import { program } from "commander";
import ora from "ora";
import pmap from "p-map";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";

import { LIB_VERSION } from "./__version.js";
import { getOrInitBackend } from "./backend.js";
import { getConfigFromConfigFile, getConfigFromOptions } from "./base/config.js";
import { DEFAULT_CONFIG_FILE_NAME, DEFAULT_HOSTNAME } from "./base/constants.js";
import { type DataRecorderConfig, DataRecorderError, isDataRecorderError } from "./base/types.js";
import { clearLine, clearTerminal } from "./cli/clear.js";
import { log, logError, logInfo, logSuccess } from "./cli/loggers.js";
import { promptProjectId, promptTigerToken } from "./cli/prompts.js";
import { generateAllFiles } from "./codegen/index.js";
import { discoverCatalogRecordings } from "./recordings/catalogRepository.js";
import { discoverCollectionItemsRecordings } from "./recordings/collectionItemsRepository.js";
import { type IRecording } from "./recordings/common.js";
import { discoverDashboardRecordings } from "./recordings/dashboardsRepository.js";
import { discoverDisplayFormRecordings } from "./recordings/displayFormsRepository.js";
import { discoverExecutionRecordings } from "./recordings/executionRepository.js";
import { discoverInsightRecordings } from "./recordings/insightsRepository.js";
import { discoverVisClassesRecordings } from "./recordings/visClassesRepository.js";

program
    .version(LIB_VERSION)
    .option("--recordingDir <path>", "Directory with recording inputs and outputs")
    .option("--project-id <id>", "Project id from which you want to capture mock data")
    .option("--tigerToken <token>", "GoodData tiger platform auth token.")
    .option("--hostname <url>", `Instance of the backend. The default is ${DEFAULT_HOSTNAME}`)
    .option("--config <path>", `Custom config file (default ${DEFAULT_CONFIG_FILE_NAME})`)
    .option(
        "--replace-project-id <id>",
        `Replace projectId with this value when writing out recordings. By default not specified and projectId will stay in recordings as-is.`,
    )
    .option("--accept-untrusted-ssl", "Allows to run the tool with host, that has untrusted ssl certificate")
    .parse(process.argv);

async function promptForMissingConfig(config: DataRecorderConfig): Promise<DataRecorderConfig> {
    const { hostname } = config;
    let { projectId, tigerToken } = config;

    const logInSpinner = ora();
    try {
        tigerToken = tigerToken || (await promptTigerToken());

        logInSpinner.start("Logging in...");

        getOrInitBackend(tigerToken, hostname || DEFAULT_HOSTNAME);
        logInSpinner.succeed();
        clearLine();
    } catch (err) {
        logInSpinner.fail();
        clearLine();
        logError(`Unable to log in to platform. The error was: ${err}`);

        if ((err as Error).message?.search(/.*(certificate|self-signed).*/) > -1) {
            logError(
                "It seems that this error is due to invalid certificates used on the server. " +
                    "If you trust the server, you can use the --accept-untrusted-ssl option " +
                    "to turn off certificate validation.",
            );
        }

        throw new DataRecorderError("Authentication failed", 1);
    }

    console.log("Project ID", projectId);

    if (projectId) {
        log("Project ID", projectId);
    } else {
        projectId = await promptProjectId();
    }

    return {
        ...config,
        projectId,
        tigerToken,
    };
}

async function captureRecordings(
    recordings: IRecording[],
    backend: IAnalyticalBackend,
    config: DataRecorderConfig,
): Promise<IRecording[]> {
    const executionSpinner = ora();
    let successes = 0;
    executionSpinner.start("Running and capturing executions");

    const onCaptured = (_: IRecording, err?: string): void => {
        if (err) {
            executionSpinner.info(`${chalk.red(err)}`);
            return;
        }

        successes++;
        executionSpinner.info(`Processed ${successes}/${recordings.length} execution(s)`);
    };

    const results = await pmap(
        recordings,
        (rec) => {
            return rec
                .makeRecording(backend, config.projectId!, config.replaceProjectId ?? undefined)
                .then((_) => {
                    onCaptured(rec);

                    return rec;
                })
                .catch((err) => {
                    onCaptured(
                        rec,
                        `An error '${err}' has occurred while obtaining data for recording in ${rec.directory}; it is highly likely that the recording definition is semantically incorrect.`,
                    );

                    return rec;
                });
        },
        { concurrency: 4 },
    );

    if (successes < recordings.length) {
        executionSpinner.warn("Not all recordings were successfully captured. See previous messages.");
    } else {
        executionSpinner.succeed("All recordings were successfully captured.");
    }

    return results;
}

async function run() {
    clearTerminal();
    logInfo(`GoodData Mock Handling Tool v${LIB_VERSION}`);

    const options = program.opts();
    if (options.acceptUntrustedSsl) {
        process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
    }

    const configFilePath = options.config || DEFAULT_CONFIG_FILE_NAME;

    logInfo(`Reading config from ${configFilePath}`);

    const partialConfig = getConfigFromConfigFile(configFilePath, getConfigFromOptions(options));
    const { recordingDir } = partialConfig;

    if (!recordingDir) {
        logError("Please specify directory that should contain the recordings.");

        process.exit(1);
        return;
    }

    const absoluteRecordingDir = path.resolve(recordingDir);
    const recordings = [
        ...discoverExecutionRecordings(absoluteRecordingDir),
        ...discoverCollectionItemsRecordings(absoluteRecordingDir),
        ...discoverDisplayFormRecordings(absoluteRecordingDir),
        ...discoverInsightRecordings(absoluteRecordingDir),
        ...discoverCatalogRecordings(absoluteRecordingDir),
        ...discoverVisClassesRecordings(absoluteRecordingDir),
        ...discoverDashboardRecordings(absoluteRecordingDir),
    ];

    const incompleteRecordings = recordings.filter((e) => !e.isComplete() || e.alwaysRefresh());

    logInfo(
        `Discovered ${recordings.length} recordings; out of these ${incompleteRecordings.length} are missing recorded data.`,
    );

    let recordingsToIndex = recordings.filter((e) => e.isComplete());

    if (incompleteRecordings.length) {
        /*
         * So there is stuff to do; first make sure tool has complete config, prompt user for anything that was
         * not on file or as CLI tool args.
         */
        const fullConfig = await promptForMissingConfig(partialConfig);

        /*
         * Instantiate analytical backend to run requests against; it is enough to do this once for the whole
         * run.
         */
        const backend = getOrInitBackend(fullConfig.tigerToken!, options.hostname || DEFAULT_HOSTNAME);

        const newRecordings = await captureRecordings(incompleteRecordings, backend, fullConfig);

        recordingsToIndex = recordingsToIndex.concat(newRecordings.filter((e) => e.isComplete()));

        /*
         * Some recordings (notably collectionItems) can be created as a side-effect while capturing executions.
         * Those are not part of the initial discovery set, so re-discover them here to make sure they are indexed
         * in the same run.
         */
        const refreshedCollectionItems = discoverCollectionItemsRecordings(absoluteRecordingDir).filter((e) =>
            e.isComplete(),
        );
        const byName = new Map(recordingsToIndex.map((r) => [r.getRecordingName(), r]));
        refreshedCollectionItems.forEach((r) => byName.set(r.getRecordingName(), r));
        recordingsToIndex = Array.from(byName.values());
    }

    logInfo(`Building recording index for all executions with captured data in ${absoluteRecordingDir}`);

    generateAllFiles(recordingsToIndex, absoluteRecordingDir);

    logSuccess("Done");

    process.exit(0);
}

run().catch((err) => {
    if (isDataRecorderError(err)) {
        process.exit(err.rc);
    } else {
        logError(`An unexpected error has occurred: ${err}`);
        console.error(err);

        process.exit(1);
    }
});

//
// Type exports
//

export {
    type DataViewRequests,
    type RequestedWindow,
    type ScenarioDescriptor,
    type InsightRecordingSpec,
    RecordingFiles,
    requestPages,
} from "./interface.js";
