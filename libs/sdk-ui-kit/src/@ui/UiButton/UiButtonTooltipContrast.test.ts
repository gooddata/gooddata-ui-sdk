// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { beforeAll, describe, expect, it } from "vitest";

const SCSS_FILE = resolve(dirname(fileURLToPath(import.meta.url)), "UiButton.scss");

/** Returns the body of the top-level rule with exactly the given selector. */
const ruleBody = (css: string, selector: string): string => {
    const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
    const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const match = new RegExp(`(?:^|})\\s*${escaped}\\s*\\{([^}]*)\\}`).exec(stripped);
    if (!match) {
        throw new Error(`Rule ${selector} not found`);
    }
    return match[1];
};

const channel = (c: number): number => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
};
const luminance = ([r, g, b]: number[]): number =>
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const contrast = (a: number[], b: number[]): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

describe("UiButton tooltip variant text contrast", () => {
    let css: string;
    beforeAll(() => {
        css = sass.compile(SCSS_FILE).css;
    });

    it("does not dim the text at rest: white text over a #007a5e bar reaches 4.5:1", () => {
        const body = ruleBody(css, ".gd-ui-kit-button--variant-tooltip");
        const opacity = Number(/(?:^|[;\s])opacity:\s*([\d.]+)/.exec(body)?.[1] ?? "1");
        // #007a5e is the bar colour of the CI workspace theme, not a default theme token; the default-theme
        // toast backgrounds are a separate follow-up. The white fixture stands for the theme token the rule must use as its text colour
        expect(body).toMatch(/(?:^|[;\s])color:\s*var\(--gd-palette-complementary-0\)/);
        const white = [255, 255, 255];
        const bar = [0, 122, 94];
        const effective = white.map((w, i) => w * opacity + bar[i] * (1 - opacity));

        expect(contrast(effective, bar)).toBeGreaterThanOrEqual(4.5);
    });

    it("dims the content of a disabled tooltip button but not its focus ring", () => {
        const button = ruleBody(
            css,
            ".gd-ui-kit-button--variant-tooltip:disabled, .gd-ui-kit-button--variant-tooltip.gd-ui-kit-button--isDisabled",
        );
        const content = ruleBody(
            css,
            ".gd-ui-kit-button--variant-tooltip:disabled > *, .gd-ui-kit-button--variant-tooltip.gd-ui-kit-button--isDisabled > *",
        );
        expect(button).not.toMatch(/opacity/);
        expect(content).toMatch(/opacity:\s*0\.5/);
    });

    it("marks hover, focus and active without relying on opacity", () => {
        const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
        const rules = [...stripped.matchAll(/([^{}]*variant-tooltip:not[^{}]*)\{([^}]*)\}/g)];
        const states = [":hover", ":focus-visible", ":active", "--isSelected"];

        for (const state of states) {
            const rule = rules.find(([, selectors]) => selectors.includes(state));
            expect(rule, `no tooltip rule for ${state}`).toBeDefined();
            expect(rule?.[2]).toMatch(/text-decoration-thickness:\s*2px/);
            expect(rule?.[2]).not.toMatch(/opacity/);
        }
    });
});
