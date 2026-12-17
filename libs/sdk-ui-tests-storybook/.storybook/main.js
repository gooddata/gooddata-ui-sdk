// (C) 2025-2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { mergeConfig } from "vite";
import { viteStaticCopy } from "vite-plugin-static-copy";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const packagesWithoutStyles = [
    "@gooddata/sdk-model",
    "@gooddata/sdk-backend-base",
    "@gooddata/sdk-backend-spi",
    "@gooddata/sdk-backend-mockingbird",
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
    "@gooddata/sdk-ui-gen-ai",
    "@gooddata/sdk-ui-geo",
    "@gooddata/sdk-ui-pivot",
    "@gooddata/sdk-ui-semantic-search",
    "@gooddata/sdk-ui-kit",
    "@gooddata/sdk-ui-vis-commons",
    "@gooddata/sdk-ui-web-components",
];

function makePackageEsmAlias(packageName) {
    // In scss file there are links to esm files, this fix icon loading
    // for these icon imports
    // @example
    // background-image: url("@gooddata/sdk-ui-kit/esm/assets/loading.svg");
    return {
        find: `${packageName}/esm`,
        replacement: resolve(__dirname, `./../../${packageName.split("/")[1]}/esm`),
    };
}

function makePackageSourceAlias(packageName) {
    return {
        find: packageName,
        replacement: resolve(__dirname, `./../../${packageName.split("/")[1]}/src`),
    };
}

function makePackageStylesAlias(packageName) {
    return {
        find: `${packageName}/styles`,
        replacement: resolve(__dirname, `./../../${packageName.split("/")[1]}/styles`),
    };
}

// oxlint-disable-next-line eslint-js/no-restricted-exports
export default {
    stories: ["../stories/**/*.stories.@(ts|tsx)"],
    addons: ["@storybook/addon-a11y"],
    features: {
        addons: true,
    },
    core: {
        builder: "@storybook/builder-vite",
    },
    framework: {
        name: "@storybook/react-vite",
        options: { fastRefresh: true },
    },
    async viteFinal(config) {
        const isDevelopment = process.env.NODE_ENV === "development";

        // In development mode, use source files for hot-reload
        // In production mode, use built ESM files
        const aliases = isDevelopment
            ? [
                  // This is required to make fonts work
                  {
                      find: "@gooddata/sdk-ui-kit/src/@ui",
                      replacement: resolve(__dirname, "./../../sdk-ui-kit/src/@ui"),
                  },
                  // fixes internal exports from sdk-ui-ext
                  {
                      find: "@gooddata/sdk-ui-ext/internal",
                      replacement: resolve(__dirname, "./../../sdk-ui-ext/src/internal"),
                  },
                  ...packagesWithoutStyles.map(makePackageSourceAlias),
                  ...packagesWithStyles.flatMap((pkg) => [
                      makePackageEsmAlias(pkg),
                      makePackageStylesAlias(pkg),
                      makePackageSourceAlias(pkg),
                  ]),
              ]
            : [
                  // fixes internal exports from sdk-ui-ext in production
                  {
                      find: "@gooddata/sdk-ui-ext/internal",
                      replacement: resolve("./node_modules/@gooddata/sdk-ui-ext/esm/internal"),
                  },
              ];

        // In development mode, exclude workspace packages from optimization
        // In production mode, only exclude "module"
        const optimizeDepsExclude = isDevelopment
            ? ["module", ...packagesWithoutStyles, ...packagesWithStyles]
            : ["module"];

        return mergeConfig(config, {
            resolve: {
                alias: aliases,
            },
            server: {
                fs: {
                    allow: [resolve(__dirname, "../../../")],
                },
            },
            plugins: [
                viteStaticCopy({
                    targets: [
                        // vite-plugin-static-copy v4 always preserves the source directory
                        // structure, so the source path prefix must be stripped to keep the
                        // assets directly under the configured dest (e.g. /geo-assets/glyphs/...,
                        // /web-components/*.js) as before. stripBase counts the number of leading
                        // source directory segments to remove.
                        {
                            src: "./stories/geo-assets/**/*",
                            dest: "geo-assets",
                            // strips "stories/geo-assets"
                            rename: { stripBase: 2 },
                        },
                        {
                            src: "./node_modules/@gooddata/sdk-ui-web-components/esm/**/*",
                            dest: "web-components",
                            // strips "node_modules/@gooddata/sdk-ui-web-components/esm"
                            rename: { stripBase: 4 },
                        },
                    ],
                    hook: "buildStart",
                }),
            ],
            optimizeDeps: {
                exclude: optimizeDepsExclude,
            },
            build: {
                sourcemap: true,
            },
            define: {
                "process.env": process.env,
                process: {},
            },
        });
    },
};
