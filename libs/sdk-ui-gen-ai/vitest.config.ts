// (C) 2023-2026 GoodData Corporation

import { configDefaults, defineConfig } from "vitest/config";

// Redux invariant checks measure wall-clock time, which varies with CI runner load.
const reduxTimingWarning = new RegExp(
    [
        String.raw`(?:Serializable|Immutable)StateInvariantMiddleware took \d+ms, which is more than the warning threshold of \d+ms\.`,
        String.raw`If your state or actions are very large, you may want to disable the middleware as it might cause too much of a slowdown in development mode\. See https://redux-toolkit\.js\.org/api/getDefaultMiddleware for instructions\.`,
        String.raw`It is disabled in production builds, so you don't need to worry about that\.`,
    ].join(String.raw`\s+`),
    "g",
);

export default defineConfig({
    resolve: {
        preserveSymlinks: true,
    },
    test: {
        // Use happy-dom for faster performance than jsdom
        environment: "happy-dom",
        reporters: ["default"],
        onConsoleLog(log, type) {
            if (type === "stderr") {
                const remaining = log.replace(reduxTimingWarning, "");
                // Vitest can batch messages: preserve the entire batch if it contains another diagnostic.
                if (remaining !== log && remaining.trim() === "") {
                    return false;
                }
            }
            return true;
        },
        setupFiles: "./vitest.setup.ts",
        pool: "threads",
        maxWorkers: 8, // Thread count for CI
        // Improve performance with these options
        restoreMocks: true,
        unstubEnvs: true,
        unstubGlobals: true,
        maxConcurrency: 8, // Concurrency for CI
        // Speed up test runs by avoiding unnecessary operations
        environmentOptions: {
            "happy-dom": {
                url: "http://localhost",
                // Disable features not needed for tests
                features: {
                    FetchAPI: false,
                    WebSocket: false,
                    ProcessExternalResources: false,
                },
            },
        },
        projects: [
            {
                extends: true,
                test: {
                    name: "non-isolated",
                    include: ["**/*.{test,spec}.?(c|m)[jt]s?(x)"],
                    exclude: [...configDefaults.exclude, "**/*.isolated.{test,spec}.?(c|m)[jt]s?(x)"],
                    isolate: false,
                },
            },
            {
                extends: true,
                test: {
                    name: "isolated",
                    include: ["**/*.isolated.{test,spec}.?(c|m)[jt]s?(x)"],
                    isolate: true,
                },
            },
        ],
    },
});
