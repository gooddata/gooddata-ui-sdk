// (C) 2026 GoodData Corporation

import { unicornRulesNativeSupported } from "@gooddata/lint-config";

import { type IConfiguration } from "../types.js";

export const unicorn: IConfiguration<"unicorn"> = {
    plugins: ["unicorn"],
    rules: unicornRulesNativeSupported,
};
