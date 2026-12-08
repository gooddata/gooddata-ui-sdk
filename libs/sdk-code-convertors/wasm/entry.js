// (C) 2026 GoodData Corporation

// WASM entry point: reads JSON from stdin, runs conversion, writes JSON to stdout
// Protocol: { "function": "yamlDatasetToDeclarative", "args": [...] }, or a batch: { "calls": [...] }

import { getRandomValues, randomUUID } from "./crypto-shim.js";

// QuickJS has no global Web Crypto API. Some bundled deps (e.g. uuid's browser build)
// read `crypto.getRandomValues` as a bare global rather than importing it, so the
// --alias:crypto esbuild redirect (which only catches `import ... from "crypto"`) can't
// reach them. Install the shim as the global before any converter code runs.
if (typeof globalThis.crypto === "undefined") {
    globalThis.crypto = { getRandomValues, randomUUID };
}

import {
    buildAfmExecution,
    buildAfmFilters,
    declarativeAttributeHierarchyToYaml,
    declarativeDashboardToYaml,
    declarativeComputedAttributeToYaml,
    declarativeDatasetToYaml,
    declarativeDateInstanceToYaml,
    declarativeMetricToYaml,
    declarativeParameterToYaml,
    declarativePluginToYaml,
    declarativePublisherDocumentToYaml,
    declarativePublisherDocumentTemplateToYamlV2,
    declarativePublisherDocumentToYamlV2,
    declarativePublisherPageTemplateToYamlV2,
    declarativeVisualisationToYaml,
    yamlAttributeHierarchyToDeclarative,
    yamlComputedAttributeToDeclarative,
    yamlDashboardToDeclarative,
    yamlDatasetToDeclarative,
    yamlDateDatesetToDeclarative,
    yamlMetricToDeclarative,
    yamlParameterToDeclarative,
    yamlPluginToDeclarative,
    yamlPublisherDocumentToDeclarative,
    yamlPublisherDocumentTemplateToDeclarativeV2,
    yamlPublisherDocumentToDeclarativeV2,
    yamlPublisherPageTemplateToDeclarativeV2,
    yamlVisualisationToDeclarative,
    fillPublisherIdsV2,
} from "../esm/index.js";
import { validateDeclarativePublisherEntityWithOptionalKindV2 } from "../esm/validateDeclarativePublisherEntityV2.js";

const converters = {
    yamlDatasetToDeclarative,
    yamlDateDatesetToDeclarative,
    yamlMetricToDeclarative,
    yamlComputedAttributeToDeclarative,
    yamlVisualisationToDeclarative,
    yamlDashboardToDeclarative,
    yamlParameterToDeclarative,
    yamlPluginToDeclarative,
    yamlAttributeHierarchyToDeclarative,
    yamlPublisherDocumentToDeclarative,
    yamlPublisherDocumentToDeclarativeV2,
    yamlPublisherDocumentTemplateToDeclarativeV2,
    yamlPublisherPageTemplateToDeclarativeV2,
    declarativeDatasetToYaml,
    declarativeDateInstanceToYaml,
    declarativeMetricToYaml,
    declarativeComputedAttributeToYaml,
    declarativeVisualisationToYaml,
    declarativeDashboardToYaml,
    declarativeParameterToYaml,
    declarativePluginToYaml,
    declarativeAttributeHierarchyToYaml,
    declarativePublisherDocumentToYaml,
    declarativePublisherDocumentToYamlV2,
    declarativePublisherDocumentTemplateToYamlV2,
    declarativePublisherPageTemplateToYamlV2,
    validateDeclarativePublisherEntityV2: validateDeclarativePublisherEntityWithOptionalKindV2,
    fillPublisherIdsV2,
    buildAfmExecution,
    buildAfmFilters,
};

// Read all stdin
const chunks = [];
const buffer = new Uint8Array(4096);
while (true) {
    /* oxlint-disable-next-line eslint(no-undef) */
    const bytesRead = Javy.IO.readSync(0, buffer);
    if (bytesRead <= 0) break;
    chunks.push(buffer.slice(0, bytesRead));
}

const inputBytes = new Uint8Array(chunks.reduce((acc, c) => acc + c.length, 0));
let offset = 0;
for (const chunk of chunks) {
    inputBytes.set(chunk, offset);
    offset += chunk.length;
}

const input = JSON.parse(new TextDecoder().decode(inputBytes));

// Returns the call's response as JSON text. The result is serialised inside the try, so a
// result JSON cannot carry (a cycle, a BigInt, a throwing toJSON) is this call's error
// instead of a crash that loses every response of a batch.
function run(call) {
    const fn = converters[call.function];
    if (!fn) {
        return JSON.stringify({
            error: `Unknown function: ${call.function}`,
            available: Object.keys(converters),
        });
    }
    try {
        return JSON.stringify({ result: fn(...(call.args || [])) });
    } catch (e) {
        return JSON.stringify({ error: e.message, stack: e.stack });
    }
}

// Starting the runtime costs far more than a conversion, so a caller with several
// conversions sends them in one run: { "calls": [{ "function": ..., "args": [...] }, ...] }
// gets { "results": [<the single-call response of each call>, ...] }, in order.
const output = Array.isArray(input.calls) ? `{"results":[${input.calls.map(run).join(",")}]}` : run(input);
/* oxlint-disable-next-line eslint(no-undef) */
Javy.IO.writeSync(1, new TextEncoder().encode(output));
