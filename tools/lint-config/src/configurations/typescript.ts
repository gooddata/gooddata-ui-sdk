// (C) 2026 GoodData Corporation

import { IOverride, OverrideFiles, Rules } from "../types.js";

export const typescriptConflictsNativeSupported: Rules = {
    "constructor-super": "off",
    "getter-return": "off",
    "no-class-assign": "off",
    "no-const-assign": "off",
    "no-dupe-class-members": "off",
    "no-dupe-keys": "off",
    "no-func-assign": "off",
    "no-import-assign": "off",
    "no-new-native-nonconstructor": "off",
    "no-obj-calls": "off",
    "no-redeclare": "off",
    "no-setter-return": "off",
    "no-this-before-super": "off",
    "no-undef": "off",
    "no-unreachable": "off",
    "no-unsafe-negation": "off",
    "no-var": "error",
    "no-with": "off",
    "prefer-const": "error",
    "prefer-rest-params": "error",
    "prefer-spread": "error",
    "no-array-constructor": "off",
    "no-unused-vars": "off",
};

const typescriptConflictsNativeNotSupported: Rules = {
    "no-dupe-args": "off",
    "no-new-symbol": "off",
};

export const typescriptConflicts: Rules = {
    ...typescriptConflictsNativeSupported,
    ...typescriptConflictsNativeNotSupported,
};

const consistentTypeImportsOptions = {
    prefer: "type-imports",
    fixStyle: "inline-type-imports",
};

const typescriptRulesCommon: Rules<"@typescript-eslint"> = {
    "@typescript-eslint/no-array-constructor": "error",
    "@typescript-eslint/no-duplicate-enum-values": "error",
    "@typescript-eslint/no-empty-object-type": "error",
    "@typescript-eslint/no-extra-non-null-assertion": "error",
    "@typescript-eslint/no-misused-new": "error",
    "@typescript-eslint/no-namespace": "error",
    "@typescript-eslint/no-non-null-asserted-optional-chain": "error",
    "@typescript-eslint/no-require-imports": "error",
    "@typescript-eslint/no-this-alias": "error",
    "@typescript-eslint/no-unnecessary-type-constraint": "error",
    "@typescript-eslint/no-unsafe-declaration-merging": "error",
    "@typescript-eslint/prefer-as-const": "error",
    "@typescript-eslint/prefer-namespace-keyword": "error",
    "@typescript-eslint/triple-slash-reference": "error",

    "@typescript-eslint/explicit-function-return-type": "off",
    "@typescript-eslint/no-use-before-define": "off",
    "@typescript-eslint/no-empty-function": "off",
    "@typescript-eslint/no-unused-vars": [
        "error",
        { varsIgnorePattern: "^_.*$", argsIgnorePattern: "^_.*$" },
    ],
    "@typescript-eslint/no-explicit-any": "error",

    "@typescript-eslint/array-type": "off",
    "@typescript-eslint/ban-ts-comment": ["error", { "ts-expect-error": "allow-with-description" }],
    "@typescript-eslint/no-wrapper-object-types": "error",
    "@typescript-eslint/no-unsafe-function-type": "error",
    "@typescript-eslint/no-restricted-types": [
        "error",
        {
            types: {
                String: {
                    message: "Use 'string' instead",
                    fixWith: "string",
                },
                Number: {
                    message: "Use 'number' instead",
                    fixWith: "number",
                },
                Boolean: {
                    message: "Use 'boolean' instead",
                    fixWith: "boolean",
                },
                Symbol: {
                    message: "Use 'symbol' instead",
                    fixWith: "symbol",
                },
            },
        },
    ],
    "@typescript-eslint/no-inferrable-types": "off",
    "@typescript-eslint/no-non-null-assertion": "off",

    "@typescript-eslint/consistent-type-imports": ["error", consistentTypeImportsOptions],
    "@typescript-eslint/prefer-optional-chain": "error",
    "@typescript-eslint/consistent-type-exports": [
        "error",
        { fixMixedExportsWithInlineTypeSpecifier: false },
    ],
};

export const typescriptRulesNativeSupported: Rules<"@typescript-eslint"> = {
    ...typescriptRulesCommon,
};

// todo:
//  https://github.com/oxc-project/oxc/issues/2180
//  https://github.com/oxc-project/tsgolint/issues/186
export const typescriptRulesNativeNotSupported: Rules<"@typescript-eslint"> = {
    "@typescript-eslint/naming-convention": [
        "error",
        {
            selector: "interface",
            format: ["PascalCase"],
            custom: {
                regex: "^I[A-Z]",
                match: true,
            },
        },
    ],
};

export const typescriptRules: Rules<"@typescript-eslint"> = {
    ...typescriptRulesNativeSupported,
    ...typescriptRulesNativeNotSupported,
};

export const typescriptOverrideFiles: OverrideFiles = ["**/*.ts", "**/*.tsx", "**/*.mts", "**/*.cts"];

export const testFiles: OverrideFiles = [
    "**/*.test.ts",
    "**/*.test.tsx",
    "**/*.test.utils.ts",
    "**/*.test.utils.tsx",
    "**/*.test.helpers.ts",
    "**/*.test.helpers.tsx",
];

export const isolatedTestFiles = testFiles.map((pattern) => pattern.replace("*.test.", "*.isolated.test."));

/**
 * Isolated tests may type a mocked module's original as `typeof import("./module.js")`. Must come after
 * the override that applies the TypeScript rules, so that it takes their place.
 */
export const typescriptIsolatedTestOverride: IOverride<"@typescript-eslint"> = {
    files: isolatedTestFiles,
    rules: {
        "@typescript-eslint/consistent-type-imports": [
            "error",
            { ...consistentTypeImportsOptions, disallowTypeAnnotations: false },
        ],
    },
};
