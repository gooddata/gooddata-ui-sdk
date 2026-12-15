// (C) 2026 GoodData Corporation

// Client projects compile with TypeScript 6 (CLIENT_TYPESCRIPT_VERSION), the templates with TypeScript 7.
// TODO ATEAM-287: remove this check when client projects move to TypeScript 7.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const tsc = join(dirname(require.resolve("typescript-6/package.json")), "bin", "tsc");
const templatesRoot = join(dirname(fileURLToPath(import.meta.url)), "../../../templates/pluggable-module");

const templates = readdirSync(templatesRoot).filter((name) =>
    existsSync(join(templatesRoot, name, "tsconfig.json")),
);
if (templates.length === 0) {
    console.error(`No templates found in ${templatesRoot}.`);
    process.exit(1);
}

let failed = false;
for (const name of templates) {
    const result = spawnSync(
        process.execPath,
        [tsc, "-p", join(templatesRoot, name, "tsconfig.json"), "--noEmit"],
        {
            stdio: "inherit",
        },
    );
    if (result.status !== 0) {
        console.error(`Template ${name} does not compile with TypeScript 6.`);
        failed = true;
    }
}
process.exit(failed ? 1 : 0);
