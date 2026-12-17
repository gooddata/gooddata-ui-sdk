// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));

const NOT_OPEN = ":not(";

function rulePreludes(css: string): string[] {
    return css
        .split("{")
        .slice(0, -1)
        .map((chunk) => chunk.split(/[;}]/).pop()?.trim() ?? "")
        .filter((prelude) => prelude !== "" && !prelude.startsWith("@"));
}

function closingParenIndex(text: string, openIndex: number): number {
    let depth = 0;
    for (let index = openIndex; index < text.length; index++) {
        if (text[index] === "(") {
            depth++;
        } else if (text[index] === ")" && --depth === 0) {
            return index;
        }
    }
    throw new Error(`Unbalanced parentheses in "${text}"`);
}

function splitTopLevelCommas(text: string): string[] {
    const parts: string[] = [];
    let depth = 0;
    let start = 0;
    for (let index = 0; index < text.length; index++) {
        if (text[index] === "(") {
            depth++;
        } else if (text[index] === ")") {
            depth--;
        } else if (text[index] === "," && depth === 0) {
            parts.push(text.slice(start, index).trim());
            start = index + 1;
        }
    }
    return [...parts, text.slice(start).trim()];
}

function separateNotGroups(selector: string): { own: string; notGroups: string[] } {
    let own = "";
    const notGroups: string[] = [];
    let index = 0;
    while (index < selector.length) {
        if (selector.startsWith(NOT_OPEN, index)) {
            const openIndex = index + NOT_OPEN.length - 1;
            const closeIndex = closingParenIndex(selector, openIndex);
            notGroups.push(selector.slice(openIndex + 1, closeIndex));
            own += ":not()";
            index = closeIndex + 1;
        } else {
            own += selector[index];
            index++;
        }
    }
    return { own, notGroups };
}

// An empty compound is the bare `:not(:disabled, .modifier)` form. Other elements' buttons have no
// disabled modifier to pair with.
function unpairedDisabledSelectors(selectorList: string[], element: string): string[] {
    const separated = selectorList.map(separateNotGroups);
    const ownSelectors = separated.map(({ own }) => own);
    const unpaired = ownSelectors
        .flatMap((own) =>
            [...own.matchAll(/([\w.-]*(?::where\([^)]*\))?):disabled/g)].map(([, compound]) => compound),
        )
        .filter((compound) => compound === "" || compound.includes(`.${element}`))
        .filter(
            (compound) => !ownSelectors.some((own) => own.includes(`${compound}.${element}--isDisabled`)),
        );
    const unpairedInNotGroups = separated
        .flatMap(({ notGroups }) => notGroups)
        .flatMap((group) => unpairedDisabledSelectors(splitTopLevelCommas(group), element));
    return [...unpaired, ...unpairedInNotGroups];
}

function forcedColorsCss(css: string): string {
    return [...css.matchAll(/@media \(forced-colors: active\)\s*\{/g)]
        .map((match) => {
            const openIndex = match.index + match[0].length - 1;
            return css.slice(openIndex, closingBraceIndex(css, openIndex));
        })
        .join("\n");
}

function closingBraceIndex(text: string, openIndex: number): number {
    let depth = 0;
    for (let index = openIndex; index < text.length; index++) {
        if (text[index] === "{") {
            depth++;
        } else if (text[index] === "}" && --depth === 0) {
            return index;
        }
    }
    throw new Error("Unbalanced braces");
}

const compile = (file: string) => sass.compile(resolve(here, file)).css;

describe.each([
    ["UiButton", "../UiButton/UiButton.scss", "gd-ui-kit-button", ""],
    ["UiIconButton", "../UiIconButton/UiIconButton.scss", "gd-ui-kit-icon-button", ""],
    [
        "UiPaginationButton",
        "../UiPaginationButton/UiPaginationButton.scss",
        "gd-ui-kit-pagination-button",
        "",
    ],
    ["UiTag", "../UiTag/UiTag.scss", "gd-ui-kit-tag__trigger", ":where(button)"],
    ["UiChip", "../UiChip/UiChip.scss", "gd-ui-kit-chip__trigger", ""],
    [
        "ExpandPill",
        "../UiStackedDisclosure/UiStackedDisclosure.scss",
        "gd-ui-kit-stacked-disclosure__toggle",
        "",
    ],
])("%s disabled look", (_, file, element, elementFilter) => {
    const css = compile(file);
    const disabled = `.${element}${elementFilter}.${element}--isDisabled`;

    it("is keyed on the disabled modifier, which a pending button never carries", () => {
        expect(css).not.toMatch(/aria-disabled/);
        expect(css).toContain(disabled);
    });

    it("pairs every native :disabled selector with the modifier in the same selector list", () => {
        const preludes = rulePreludes(css);
        const unpaired = preludes.flatMap((prelude) =>
            unpairedDisabledSelectors(splitTopLevelCommas(prelude), element),
        );

        expect(preludes.filter((prelude) => prelude.includes(":disabled")).length).toBeGreaterThan(0);
        expect(unpaired).toEqual([]);
    });

    it("greys a disabled button out in forced colours", () => {
        const declarationsOf = (selector: string) =>
            [...forcedColorsCss(css).matchAll(/([^{}]+)\{([^{}]*)\}/g)]
                .filter(([, prelude]) =>
                    splitTopLevelCommas(prelude).some((own) => own.replace(/\s+/g, " ").endsWith(selector)),
                )
                .map(([, , body]) => body.replace(/\s+/g, " ").trim());

        expect(declarationsOf(disabled)).toContain("color: GrayText; border-color: GrayText;");
        expect(declarationsOf(`${disabled} svg *`)).toContain("fill: GrayText;");
    });
});

describe("UiTag disabled look", () => {
    it("keeps the specificity of a native disabled label and leaves a span label alone", () => {
        expect(rulePreludes(compile("../UiTag/UiTag.scss"))).toContain(
            ".gd-ui-kit-tag__trigger:where(button):disabled, .gd-ui-kit-tag__trigger:where(button).gd-ui-kit-tag__trigger--isDisabled",
        );
    });
});
