// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { beforeAll, describe, expect, it } from "vitest";

const SCSS_FILE = resolve(dirname(fileURLToPath(import.meta.url)), "UiPagedVirtualList.scss");

const ROOT = "gd-ui-kit-paged-virtual-list";
// happy-dom does not match :focus-visible, so a class marks the focused element.
const FOCUS_VISIBLE = "focus-visible-fixture";

const ringSelectors = (css: string): string[] =>
    Array.from(css.matchAll(/([^{}@]+)\{/g), ([, selector]) => selector.trim())
        .filter((selector) => selector.includes(`${ROOT}__item--isFocused`) || selector.includes(":has("))
        .map((selector) => selector.replaceAll(":focus-visible", `.${FOCUS_VISIBLE}`));

const renderParent = (role: string, rootClassName: string) => {
    document.body.innerHTML = `
        <div class="parent ${FOCUS_VISIBLE}" role="${role}" aria-activedescendant="row-1" tabindex="0">
            <div class="${rootClassName}">
                <div class="${ROOT}__scroll-container">
                    <div class="${ROOT}__list" role="presentation">
                        <div class="${ROOT}__item ${ROOT}__item--isFocused"></div>
                    </div>
                </div>
            </div>
        </div>`;
    return {
        parent: document.querySelector(".parent")!,
        row: document.querySelector(`.${ROOT}__item--isFocused`)!,
    };
};

const matchedSelectors = (selectors: string[], parent: Element, row: Element) =>
    selectors.filter((selector) => row.matches(selector) || parent.matches(selector));

describe("UiPagedVirtualList focus ring", () => {
    let selectors: string[];

    beforeAll(() => {
        selectors = ringSelectors(sass.compile(SCSS_FILE).css);
    });

    it("does not ring a row of a grid that drives its list by aria-activedescendant", () => {
        const { parent, row } = renderParent("grid", ROOT);

        expect(matchedSelectors(selectors, parent, row)).toEqual([]);
    });

    it("rings the active row of a list whose parent drives it by aria-activedescendant", () => {
        const { parent, row } = renderParent("menu", `${ROOT} ${ROOT}--hasParentActiveDescendant`);

        expect(selectors.some((selector) => row.matches(selector))).toBe(true);
        expect(selectors.some((selector) => parent.matches(selector))).toBe(true);
    });
});
