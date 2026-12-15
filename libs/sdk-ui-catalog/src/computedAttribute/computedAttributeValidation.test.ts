// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { validateComputedAttributeYaml } from "./computedAttributeValidation.js";

const MAQL = 'SELECT CASE WHEN {metric/won_activities} > 50 THEN "High" ELSE "Low" END';

describe("validateComputedAttributeYaml", () => {
    it("parses a valid computed attribute definition", () => {
        const result = validateComputedAttributeYaml(`type: computed_attribute
id: rep_performance
title: Rep Performance
description: Sales rep performance band
tags:
  - sales

maql: ${MAQL}
locale: en-US
`);

        expect(result).toEqual({
            isValid: true,
            computedAttribute: {
                type: "computedAttribute",
                id: "rep_performance",
                title: "Rep Performance",
                description: "Sales rep performance band",
                tags: ["sales"],
                expression: MAQL,
                locale: "en-US",
            },
        });
    });

    it("parses a minimal definition with only maql", () => {
        expect(validateComputedAttributeYaml(`maql: SELECT 1`)).toEqual({
            isValid: true,
            computedAttribute: {
                type: "computedAttribute",
                title: "",
                description: "",
                tags: [],
                expression: "SELECT 1",
            },
        });
    });

    it.each([`id:`, `id: `, `id: "   "`])(
        "ignores a blank id (%s), leaving the identity to the server",
        (idLine) => {
            const result = validateComputedAttributeYaml(`${idLine}\nmaql: SELECT 1`);

            expect(result.isValid).toBe(true);
            expect(result.isValid && result.computedAttribute).not.toHaveProperty("id");
        },
    );

    it("rejects an empty definition", () => {
        expect(validateComputedAttributeYaml("   ")).toEqual({ isValid: false, errorCode: "empty" });
    });

    it("rejects invalid YAML syntax", () => {
        expect(validateComputedAttributeYaml("maql: [unclosed")).toMatchObject({
            isValid: false,
            errorCode: "syntax",
            syntaxError: { line: 1, column: 16 },
        });
    });

    it("rejects a definition missing maql", () => {
        expect(validateComputedAttributeYaml(`title: No expression`)).toEqual({
            isValid: false,
            errorCode: "missingMaql",
            path: ["maql"],
        });
    });

    it.each(["computedAttribute", "computed attribute", "metric"])(
        "names the expected type when the author mistypes it as %s",
        (type) => {
            expect(validateComputedAttributeYaml(`type: ${type}\nmaql: SELECT 1`)).toEqual({
                isValid: false,
                errorCode: "invalidType",
                path: ["type"],
            });
        },
    );

    it("reports a blank maql line - the create template's state - as missing, not malformed", () => {
        expect(validateComputedAttributeYaml(`title: Draft\ndescription: ""\nmaql:`)).toEqual({
            isValid: false,
            errorCode: "missingMaql",
            path: ["maql"],
        });
        expect(validateComputedAttributeYaml(`title: Draft\ndescription: ""\nmaql: `)).toEqual({
            isValid: false,
            errorCode: "missingMaql",
            path: ["maql"],
        });
    });

    it("rejects a present but non-string maql as a structural error rather than missing", () => {
        expect(validateComputedAttributeYaml(`maql:\n  nested: value`)).toEqual({
            isValid: false,
            errorCode: "invalidStructure",
            path: ["maql"],
        });
    });

    it("rejects non-string tags", () => {
        expect(validateComputedAttributeYaml(`maql: SELECT 1\ntags: 5`)).toEqual({
            isValid: false,
            errorCode: "invalidTags",
            path: ["tags"],
        });
    });

    it("points at the offending tag entry", () => {
        expect(validateComputedAttributeYaml(`maql: SELECT 1\ntags:\n  - sales\n  - 5`)).toEqual({
            isValid: false,
            errorCode: "invalidTags",
            path: ["tags", 1],
        });
    });

    // The bucketing sugar the design mocked up (using/buckets) is not part of the entity, so it must
    // not silently pass through as an unknown field.
    it("rejects unknown fields and marks the unknown key", () => {
        expect(validateComputedAttributeYaml(`maql: SELECT 1\nusing: customer_age`)).toStrictEqual({
            isValid: false,
            errorCode: "invalidStructure",
            path: ["using"],
            target: "key",
        });
    });

    it("accepts the value-shaping fields the analytics-as-code schema defines", () => {
        expect(
            validateComputedAttributeYaml(`maql: SELECT 1
format: "#,##0.00"
metric_type: CURRENCY
data_type: NUMERIC
value_type: HYPERLINK
is_nullable: true
null_value_join_replacement: N/A
show_in_ai_results: false
locale: cs-CZ-u-kn-true`),
        ).toEqual({
            isValid: true,
            computedAttribute: {
                type: "computedAttribute",
                title: "",
                description: "",
                tags: [],
                expression: "SELECT 1",
                format: "#,##0.00",
                metricType: "CURRENCY",
                dataType: "NUMERIC",
                valueType: "HYPERLINK",
                isNullable: true,
                nullValue: "N/A",
                isHidden: true,
                locale: "cs-CZ-u-kn-true",
            },
        });
    });

    it.each(["not a locale", "e", "en_US"])("rejects a locale that is not BCP 47 (%s)", (locale) => {
        expect(validateComputedAttributeYaml(`maql: SELECT 1\nlocale: ${locale}`)).toEqual({
            isValid: false,
            errorCode: "invalidLocale",
            path: ["locale"],
        });
    });

    it.each([
        ["data_type", "TEXT", "invalidDataType"],
        ["value_type", "STRING", "invalidValueType"],
        ["metric_type", "MONEY", "invalidMetricType"],
    ])("names the field when %s has a value outside its enum", (key, value, errorCode) => {
        expect(validateComputedAttributeYaml(`maql: SELECT 1\n${key}: ${value}`)).toEqual({
            isValid: false,
            errorCode,
            path: [key],
        });
    });

    it("rejects changing a fixed identifier in edit mode", () => {
        expect(
            validateComputedAttributeYaml(`id: changed\nmaql: SELECT 1`, {
                fixedIdentifier: "original",
            }),
        ).toEqual({ isValid: false, errorCode: "idImmutable", path: ["id"] });
    });

    it("accepts an unchanged fixed identifier in edit mode", () => {
        expect(
            validateComputedAttributeYaml(`id: original\nmaql: SELECT 1`, {
                fixedIdentifier: "original",
            }).isValid,
        ).toBe(true);
    });
});
