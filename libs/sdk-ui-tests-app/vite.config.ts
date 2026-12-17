// (C) 2021-2026 GoodData Corporation

import * as path from "node:path";

import react from "@vitejs/plugin-react";
import { type Connect, type Plugin, defineConfig, loadEnv } from "vite";

/**
 * Injects a <script src="./config.js"></script> tag into the built HTML in production mode.
 * This allows runtime configuration (e.g. WORKSPACE_ID) to be provided via a config.js file
 * generated before packaging, instead of being baked into the bundle at build time.
 */
function runtimeConfigPlugin(): Plugin {
    return {
        name: "runtime-config",
        apply: "build",
        transformIndexHtml() {
            return [
                {
                    tag: "script",
                    attrs: { src: "./config.js" },
                    injectTo: "head",
                },
            ];
        },
    };
}

const packagesWithoutStyles = [
    "@gooddata/sdk-model",
    "@gooddata/sdk-backend-base",
    "@gooddata/sdk-backend-spi",
    "@gooddata/sdk-backend-tiger",
    "@gooddata/sdk-ui-loaders",
    "@gooddata/sdk-ui-theme-provider",
    "@gooddata/sdk-embedding",
];

const packagesWithStyles = [
    "@gooddata/sdk-ui-dashboard",
    "@gooddata/sdk-ui-ext",
    "@gooddata/sdk-ui",
    "@gooddata/sdk-ui-charts",
    "@gooddata/sdk-ui-filters",
    "@gooddata/sdk-ui-geo",
    "@gooddata/sdk-ui-pivot",
    "@gooddata/sdk-ui-kit",
    "@gooddata/sdk-ui-vis-commons",
];

function makePackageEsmAlias(packageName: string) {
    // In scss file there are links to esm files, this fix icon loading
    // for these icon imports
    // @example
    // background-image: url("@gooddata/sdk-ui-kit/esm/assets/loading.svg");
    return {
        find: `${packageName}/esm`,
        replacement: path.resolve(import.meta.dirname, `./../${packageName.split("/")[1]}/esm`),
    };
}

function makePackageSourceAlias(packageName: string) {
    return {
        find: packageName,
        replacement: path.resolve(import.meta.dirname, `./../${packageName.split("/")[1]}/src`),
    };
}

function makePackageStylesAlias(packageName: string) {
    return {
        find: `${packageName}/styles`,
        replacement: path.resolve(import.meta.dirname, `./../${packageName.split("/")[1]}/styles`),
    };
}

function getDevelopmentAliases() {
    return [
        // This is required to make fonts work
        {
            find: "@gooddata/sdk-ui-kit/src/@ui",
            replacement: path.resolve(import.meta.dirname, "../sdk-ui-kit/src/@ui"),
        },
        ...packagesWithoutStyles.map(makePackageSourceAlias),
        ...packagesWithStyles.flatMap((pkg) => [
            makePackageEsmAlias(pkg),
            makePackageStylesAlias(pkg),
            makePackageSourceAlias(pkg),
        ]),
    ];
}

function getProductionAliases() {
    return [
        // This is required to make fonts work
        {
            find: "@gooddata/sdk-ui-kit/src/@ui",
            replacement: path.resolve(import.meta.dirname, "../../sdk-ui-kit/src/@ui"),
        },
    ];
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, path.resolve(import.meta.dirname), "");
    // Fallback to process.env if not found in .env file
    const backendUrl = env["BACKEND_URL"] || process.env["BACKEND_URL"] || "";
    const workspace = env["TEST_WORKSPACE_ID"] || process.env["TEST_WORKSPACE_ID"] || "";
    // TODO: basePath seems to be unused, no references found in src/
    const basePath = env["basePath"] || process.env["basePath"] || "";
    const authToken = env["TIGER_API_TOKEN"];

    if (!backendUrl && mode === "development") {
        process.stderr.write("BACKEND_URL needs to be provided in .env\n");
        process.exit(1);
    }

    if (!workspace && mode === "development") {
        process.stderr.write("TEST_WORKSPACE_ID needs to be provided in .env\n");
        process.exit(1);
    }

    if (backendUrl || workspace) {
        // oxlint-disable-next-line eslint-js/no-console
        console.log("Backend URI:", backendUrl, ", ", "Workspace to use:", workspace);
    }

    return {
        plugins: [react(), runtimeConfigPlugin()],
        root: path.resolve(import.meta.dirname),
        publicDir: "public",
        base: mode === "production" ? "./" : "/",
        build: {
            outDir: "dist",
            emptyOutDir: true,
            chunkSizeWarningLimit: 20000, // Increased to suppress warnings for large chunks
            sourcemap: mode !== "production",
            rolldownOptions: {
                onLog(logLevel, warning, warn) {
                    if (
                        warning.message?.includes(
                            'is not exported by "../sdk-ui-tests-reference-workspace/esm/goodsales/',
                        )
                    ) {
                        return;
                    }
                    warn(logLevel, warning);
                },
                checks: {
                    pluginTimings: false,
                    moduleLevelDirective: false,
                },
            },
        },
        define: {
            BACKEND_URL: JSON.stringify(backendUrl),
            WORKSPACE_ID: JSON.stringify(workspace),
            // Tiger token is provided only for development mode to allow local development from .env file
            TIGER_API_TOKEN: mode === "development" ? JSON.stringify(authToken) : JSON.stringify(""),
            // TODO: BASEPATH seems to be unused, no references found in src/
            BASEPATH: JSON.stringify(basePath),
            // TODO: BUILTIN_MAPBOX_TOKEN seems to be unused, no references found in src/
            BUILTIN_MAPBOX_TOKEN: JSON.stringify(env["EXAMPLE_MAPBOX_ACCESS_TOKEN"] || ""),
        },
        resolve: {
            alias: mode === "development" ? getDevelopmentAliases() : getProductionAliases(),
        },
        server: {
            port: 9600,
            fs: {
                strict: false,
            },
            proxy: {
                "/api": {
                    changeOrigin: true,
                    cookieDomainRewrite: "localhost",
                    secure: false,
                    target: backendUrl,
                    headers: {
                        host: backendUrl,
                        // This is essential for Tiger backends. To ensure 401 flies when not authenticated and using proxy
                        "X-Requested-With": "XMLHttpRequest",
                    },
                    configure: (proxy) => {
                        proxy.on("proxyReq", (proxyReq) => {
                            // changeOrigin: true does not work well for POST requests, so remove origin like this to be safe
                            proxyReq.removeHeader("origin");
                            proxyReq.setHeader("accept-encoding", "identity");
                        });
                    },
                },
            },
            configure: (app: Connect.Server) => {
                // Handle /gooddata-ui-sdk path by rewriting to root
                app.use(
                    "/gooddata-ui-sdk",
                    (req: Connect.IncomingMessage, _res: unknown, next: Connect.NextFunction) => {
                        req.url = req.url?.replace(/^\/gooddata-ui-sdk/, "") || "/";
                        next();
                    },
                );
            },
        },
    };
});
