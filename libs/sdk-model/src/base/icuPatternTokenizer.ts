// (C) 2026 GoodData Corporation

const QUOTE = "'";

/**
 * Letters that are date fields in ICU patterns. ICU reserves the other ASCII letters.
 */
export const ICU_FIELD_LETTERS: ReadonlySet<string> = new Set("GyYuUrQqMLlwWdDFgEecabBhHKkmsSAzZOvVXx");

/**
 * One run of the same pattern letter, such as "yyyy", at its 1-based position.
 */
export interface IIcuPatternField {
    type: "field";
    letter: string;
    count: number;
    position: number;
}

/**
 * Pattern text printed as it is: quoted text, an escaped quote or a character that is not an ASCII letter.
 * The source keeps the quotes, so a pattern joins back from its tokens unchanged.
 */
export interface IIcuPatternLiteral {
    type: "literal";
    source: string;
}

export type IcuPatternToken = IIcuPatternField | IIcuPatternLiteral;

export interface IIcuTokenizedPattern {
    tokens: IcuPatternToken[];
    fields: IIcuPatternField[];
    /**
     * 1-based position of a quote that is never closed.
     */
    unclosedQuoteAt?: number;
}

const isAsciiLetter = (char: string) => (char >= "a" && char <= "z") || (char >= "A" && char <= "Z");

/**
 * Splits an ICU date pattern into fields and literals, the same way as the backend validation does.
 */
export function tokenizeIcuPattern(pattern: string): IIcuTokenizedPattern {
    const tokens: IcuPatternToken[] = [];
    let unclosedQuoteAt: number | undefined;
    let literal = "";

    const flushLiteral = () => {
        if (literal) {
            tokens.push({ type: "literal", source: literal });
            literal = "";
        }
    };

    let index = 0;
    while (index < pattern.length) {
        const char = pattern[index];
        if (char === QUOTE && pattern[index + 1] === QUOTE) {
            literal += "''";
            index += 2;
        } else if (char === QUOTE) {
            unclosedQuoteAt = unclosedQuoteAt === undefined ? index + 1 : undefined;
            literal += char;
            index++;
        } else if (unclosedQuoteAt === undefined && isAsciiLetter(char)) {
            flushLiteral();
            let end = index;
            while (end < pattern.length && pattern[end] === char) {
                end++;
            }
            tokens.push({ type: "field", letter: char, count: end - index, position: index + 1 });
            index = end;
        } else {
            literal += char;
            index++;
        }
    }
    flushLiteral();

    return {
        tokens,
        fields: tokens.filter((token): token is IIcuPatternField => token.type === "field"),
        unclosedQuoteAt,
    };
}
