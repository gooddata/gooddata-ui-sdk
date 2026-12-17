// (C) 2025-2026 GoodData Corporation

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";

import { createServer } from "vite";

import { storiesToScenarios } from "./scenarios.config.js";
import "./mockWindow.js";

// Parse optional --filter arg (comma-delimited story file paths from goodchanges detections)
const filterArg = process.argv.find((arg) => arg.startsWith("--filter="));
const filterFiles = filterArg ? filterArg.replace("--filter=", "").split(",").filter(Boolean) : undefined;

// Create vite server in middleware mode for SSR
const server = await createServer({
    server: { middlewareMode: true },
    configFile: "./vite.config.ts",
});

try {
    // Import your existing toBackstopJson function via Vite's SSR loader
    const modulePath = resolve(import.meta.dirname, "../stories/_infra/toBackstop.ts");
    const toBackstop = await server.ssrLoadModule(modulePath);

    // Call the function exactly as before
    const stories = await toBackstop["toBackstopJson"](filterFiles);

    const scenarios = storiesToScenarios(stories);

    writeFileSync("./neobackstop/scenarios.json", JSON.stringify(scenarios, null, 4), "utf-8");

    await server.close();
    process.exit(0);
} catch (err) {
    console.error("❌ Failed to extract stories to JSON:", err);
    await server.close();
    process.exit(1);
}
