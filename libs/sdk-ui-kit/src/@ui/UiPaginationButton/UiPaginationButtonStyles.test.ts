// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { describe, expect, it } from "vitest";

const css = sass.compile(resolve(dirname(fileURLToPath(import.meta.url)), "UiPaginationButton.scss")).css;

const backgroundOf = (selector: string) =>
    [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .filter(([, prelude]) => prelude.split(",").some((own) => own.trim() === selector))
        .flatMap(([, , body]) => [...body.matchAll(/background-color: ([^;]+);/g)].map(([, value]) => value));

describe("UiPaginationButton disabled look", () => {
    it.each([
        [
            "at rest",
            ".gd-ui-kit-pagination-button.gd-ui-kit-pagination-button--isDisabled",
            "complementary-2",
        ],
        [
            "while active",
            ".gd-ui-kit-pagination-button.gd-ui-kit-pagination-button--isDisabled.gd-ui-kit-pagination-button--isActive",
            "complementary-5",
        ],
    ])("dims its own background %s", (_, selector, palette) => {
        expect(backgroundOf(selector)).toEqual([
            `color-mix(in srgb, var(--gd-palette-${palette}) 50%, transparent)`,
        ]);
    });
});
