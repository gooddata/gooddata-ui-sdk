// (C) 2026 GoodData Corporation

import { Rules } from "../types.js";

/**
 * SonarQube-mapped unicorn rules available in the latest eslint-plugin-unicorn supporting ESLint 8 (56.x).
 */
export const unicornRulesLegacySupported: Rules<"unicorn"> = {
    "unicorn/consistent-empty-array-spread": "error",
    "unicorn/new-for-builtins": "error",
    "unicorn/no-invalid-fetch-options": "error",
    "unicorn/no-negation-in-equality-check": "error",
    "unicorn/no-single-promise-in-promise-methods": "error",
    "unicorn/no-thenable": "error",
    "unicorn/no-unreadable-iife": "error",
    "unicorn/no-useless-fallback-in-spread": "error",
    "unicorn/no-useless-length-check": "error",
    "unicorn/no-useless-promise-resolve-reject": "error",
    "unicorn/no-useless-spread": "error",
    "unicorn/no-zero-fractions": "error",
    "unicorn/prefer-array-flat-map": "error",
    "unicorn/prefer-array-some": "error",
    "unicorn/prefer-blob-reading-methods": "error",
    "unicorn/prefer-date-now": "error",
    "unicorn/prefer-includes": "error",
    "unicorn/prefer-math-trunc": "error",
    "unicorn/prefer-modern-math-apis": "error",
    "unicorn/prefer-node-protocol": "error",
    "unicorn/prefer-prototype-methods": "error",
    "unicorn/prefer-regexp-test": "error",
    "unicorn/prefer-set-size": "error",
    "unicorn/prefer-string-trim-start-end": "error",
};

/**
 * SonarQube-mapped unicorn rules missing from the latest eslint-plugin-unicorn supporting ESLint 8 (56.x).
 */
export const unicornRulesLegacyNotSupported: Rules<"unicorn"> = {
    "unicorn/consistent-date-clone": "error",
    "unicorn/no-accessor-recursion": "error",
    "unicorn/no-instanceof-builtins": "error",
};

/**
 * SonarQube-mapped unicorn rules supported natively by OxLint.
 */
export const unicornRulesNativeSupported: Rules<"unicorn"> = {
    ...unicornRulesLegacySupported,
    ...unicornRulesLegacyNotSupported,
};

export const unicornRules: Rules<"unicorn"> = {
    ...unicornRulesNativeSupported,
};
