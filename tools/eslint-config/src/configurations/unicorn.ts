// (C) 2026 GoodData Corporation

import { type IPackage, unicornRules, unicornRulesLegacySupported } from "@gooddata/lint-config";

import type { IConfiguration } from "../types.js";

/**
 * Latest eslint-plugin-unicorn supporting ESLint 8 (57+ requires ESLint 9).
 */
const unicornPluginV8: IPackage = {
    name: "eslint-plugin-unicorn",
    version: "56.0.1",
};

/**
 * Latest eslint-plugin-unicorn supporting ESLint 9 (65.x requires eslint \>=9.38; 66+ requires ESLint 10).
 */
const unicornPluginV9: IPackage = {
    name: "eslint-plugin-unicorn",
    version: "65.0.1",
};

const unicornPluginV10: IPackage = {
    name: "eslint-plugin-unicorn",
    version: "81.0.2",
};

const v9 = {
    packages: [unicornPluginV9],
    plugins: { unicorn: unicornPluginV9 },
    rules: unicornRules,
};

const v10 = {
    packages: [unicornPluginV10],
    plugins: { unicorn: unicornPluginV10 },
    rules: unicornRules,
};

export const unicorn: IConfiguration<"unicorn"> = {
    legacy: {
        packages: [unicornPluginV8],
        plugins: ["unicorn"],
        rules: unicornRulesLegacySupported,
    },
    // OxLint supports all of these rules natively, so the OxLint variants need nothing from ESLint
    flat: { v9, v9ox: {}, v10, v10ox: {} },
};
