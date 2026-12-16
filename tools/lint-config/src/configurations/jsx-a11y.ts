// (C) 2026 GoodData Corporation

import { Rules } from "../types.js";

/**
 * SonarQube-mapped jsx-a11y rules; OxLint supports all of them natively.
 */
export const jsxA11yRulesNativeSupported: Rules<"jsx-a11y"> = {
    "jsx-a11y/alt-text": "error",
    "jsx-a11y/anchor-has-content": "error",
    "jsx-a11y/aria-activedescendant-has-tabindex": "error",
    "jsx-a11y/aria-props": "error",
    "jsx-a11y/aria-proptypes": "error",
    "jsx-a11y/aria-role": "error",
    "jsx-a11y/aria-unsupported-elements": "error",
    "jsx-a11y/autocomplete-valid": "error",
    "jsx-a11y/heading-has-content": "error",
    "jsx-a11y/html-has-lang": "error",
    "jsx-a11y/iframe-has-title": "error",
    "jsx-a11y/img-redundant-alt": "error",
    "jsx-a11y/lang": "error",
    "jsx-a11y/media-has-caption": "error",
    "jsx-a11y/no-access-key": "error",
};

export const jsxA11yRules: Rules<"jsx-a11y"> = {
    ...jsxA11yRulesNativeSupported,
};
