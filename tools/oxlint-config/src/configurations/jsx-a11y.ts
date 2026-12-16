// (C) 2026 GoodData Corporation

import { jsxA11yRulesNativeSupported } from "@gooddata/lint-config";

import { type IConfiguration } from "../types.js";

export const jsxA11y: IConfiguration<"jsx-a11y"> = {
    plugins: ["jsx-a11y"],
    rules: jsxA11yRulesNativeSupported,
};
