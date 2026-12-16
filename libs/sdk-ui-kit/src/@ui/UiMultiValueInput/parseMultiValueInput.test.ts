// (C) 2007-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { parseMultiValueInput } from "./parseMultiValueInput.js";

const EMPTY_VALUE = "(empty value)";

describe("parseMultiValueInput", () => {
    it("should parse comma-separated values", () => {
        expect(parseMultiValueInput("Berlin, Prague, Brno", EMPTY_VALUE)).toEqual([
            "Berlin",
            "Prague",
            "Brno",
        ]);
    });

    it("should parse newline-separated values", () => {
        expect(parseMultiValueInput("Berlin\nPrague\nBrno", EMPTY_VALUE)).toEqual([
            "Berlin",
            "Prague",
            "Brno",
        ]);
    });

    it("should parse mixed comma and newline separators", () => {
        expect(parseMultiValueInput("Berlin, Prague\nBrno", EMPTY_VALUE)).toEqual([
            "Berlin",
            "Prague",
            "Brno",
        ]);
    });

    it("should support double-quoted values with commas", () => {
        expect(parseMultiValueInput('Berlin, "Prague, Brno", Vienna', EMPTY_VALUE)).toEqual([
            "Berlin",
            "Prague, Brno",
            "Vienna",
        ]);
    });

    it("should support escaped quote inside quotes", () => {
        expect(parseMultiValueInput('Berlin, "say \\"hello\\"", Prague', EMPTY_VALUE)).toEqual([
            "Berlin",
            'say "hello"',
            "Prague",
        ]);
    });

    it("should support escaped backslash inside quotes", () => {
        expect(parseMultiValueInput('"path\\\\dir", Prague', EMPTY_VALUE)).toEqual(["path\\dir", "Prague"]);
    });

    it("should keep backslash before non-special characters inside quotes", () => {
        expect(parseMultiValueInput('"hello\\nworld"', EMPTY_VALUE)).toEqual(["hello\\nworld"]);
    });

    it("should support escaped quote outside quotes", () => {
        expect(parseMultiValueInput('say \\"hello\\", Prague', EMPTY_VALUE)).toEqual([
            'say "hello"',
            "Prague",
        ]);
    });

    it("should support escaped backslash outside quotes", () => {
        expect(parseMultiValueInput("path\\\\dir, Prague", EMPTY_VALUE)).toEqual(["path\\dir", "Prague"]);
    });

    it("should convert empty value display to null", () => {
        expect(parseMultiValueInput("Berlin, (empty value), Prague", EMPTY_VALUE)).toEqual([
            "Berlin",
            null,
            "Prague",
        ]);
    });

    it("should convert explicit empty quotes to empty string", () => {
        expect(parseMultiValueInput('Berlin, "", Prague', EMPTY_VALUE)).toEqual(["Berlin", "", "Prague"]);
    });

    it("should handle standalone explicit empty quotes", () => {
        expect(parseMultiValueInput('""', EMPTY_VALUE)).toEqual([""]);
    });

    it("should handle empty quotes at end of input", () => {
        expect(parseMultiValueInput('Berlin, ""', EMPTY_VALUE)).toEqual(["Berlin", ""]);
    });

    it("should trim whitespace", () => {
        expect(parseMultiValueInput("  Berlin  ,  Prague  ", EMPTY_VALUE)).toEqual(["Berlin", "Prague"]);
    });

    it("should return empty array for empty input", () => {
        expect(parseMultiValueInput("", EMPTY_VALUE)).toEqual([]);
        expect(parseMultiValueInput("   ", EMPTY_VALUE)).toEqual([]);
    });

    it("should keep a value equal to the empty value label when no label is provided", () => {
        expect(parseMultiValueInput("Berlin, (empty value)")).toEqual(["Berlin", "(empty value)"]);
    });
});
