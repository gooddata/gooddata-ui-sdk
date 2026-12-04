// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { tokenizeIcuPattern } from "./icuPatternTokenizer.js";

describe("tokenizeIcuPattern", () => {
    it("should split runs of letters into fields with 1-based positions", () => {
        expect(tokenizeIcuPattern("yyyy-MM-dd").tokens).toEqual([
            { type: "field", letter: "y", count: 4, position: 1 },
            { type: "literal", source: "-" },
            { type: "field", letter: "M", count: 2, position: 6 },
            { type: "literal", source: "-" },
            { type: "field", letter: "d", count: 2, position: 9 },
        ]);
    });

    it("should keep quoted text and escaped quotes as literals", () => {
        const { tokens, fields, unclosedQuoteAt } = tokenizeIcuPattern("'Week ''w''' w");
        expect(tokens).toEqual([
            { type: "literal", source: "'Week ''w''' " },
            { type: "field", letter: "w", count: 1, position: 14 },
        ]);
        expect(fields).toHaveLength(1);
        expect(unclosedQuoteAt).toBeUndefined();
    });

    it("should treat non-ASCII letters as literals", () => {
        expect(tokenizeIcuPattern("y年M月").fields.map((field) => field.letter)).toEqual(["y", "M"]);
    });

    it("should report the position of an unclosed quote", () => {
        expect(tokenizeIcuPattern("d 'of MMM").unclosedQuoteAt).toBe(3);
    });

    it("should join back into the same pattern", () => {
        const pattern = "EEEE, dd.MM.yyyy 'at' HH:mm ''";
        const joined = tokenizeIcuPattern(pattern)
            .tokens.map((token) =>
                token.type === "literal" ? token.source : token.letter.repeat(token.count),
            )
            .join("");
        expect(joined).toBe(pattern);
    });
});
