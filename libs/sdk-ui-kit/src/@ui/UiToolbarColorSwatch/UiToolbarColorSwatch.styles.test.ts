// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { describe, expect, it } from "vitest";

const css = sass.compile(resolve(dirname(fileURLToPath(import.meta.url)), "UiToolbarColorSwatch.scss")).css;

function forcedColorsRules(): Array<{ selectors: string[]; body: string }> {
    const media = css.match(/@media \(forced-colors: active\)\s*\{([\s\S]*?\})\s*\}/);
    if (media === null) {
        return [];
    }
    return [...media[1].matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selectors, body]) => ({
        selectors: selectors.split(",").map((selector) => selector.trim()),
        body,
    }));
}

describe("UiToolbarColorSwatch in forced colours", () => {
    const ruleOf = (part: string) =>
        forcedColorsRules().find(({ selectors }) =>
            selectors.includes(`.gd-ui-kit-toolbar-color-swatch__${part}`),
        );

    it.each(["fill", "bar", "transparent"])("keeps the colour of its %s and outlines it inside", (part) => {
        const body = ruleOf(part)?.body;

        expect(body).toMatch(/forced-color-adjust:\s*none/);
        expect(body).toMatch(/outline:\s*1px solid CanvasText/);
        expect(body).toMatch(/outline-offset:\s*-1px\s*;/);
    });
});
