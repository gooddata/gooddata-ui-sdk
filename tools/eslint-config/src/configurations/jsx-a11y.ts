// (C) 2026 GoodData Corporation

import { type IPackage, jsxA11yRules } from "@gooddata/lint-config";

import type { IConfiguration } from "../types.js";

const jsxA11yPlugin: IPackage = {
    name: "eslint-plugin-jsx-a11y",
    version: "6.10.2",
};

const commonConfiguration = {
    packages: [jsxA11yPlugin],
    rules: jsxA11yRules,
};

const flat = {
    ...commonConfiguration,
    plugins: { "jsx-a11y": jsxA11yPlugin },
};

export const jsxA11y: IConfiguration<"jsx-a11y"> = {
    legacy: {
        ...commonConfiguration,
        plugins: ["jsx-a11y"],
    },
    /**
     * OxLint supports all jsx-a11y rules natively, so the OxLint variants need nothing from ESLint.
     * eslint-plugin-jsx-a11y does not support ESLint 10 yet (peer: eslint ^9 at most), same as eslint-plugin-react.
     */
    flat: { v9: flat, v9ox: {}, v10: {}, v10ox: {} },
};
