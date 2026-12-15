// (C) 2026 GoodData Corporation

import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import * as sass from "sass";
import { beforeAll, describe, expect, it } from "vitest";

const SCSS_FILE = resolve(dirname(fileURLToPath(import.meta.url)), "UiChip.scss");

const REST_SELECTOR = ".gd-ui-kit-chip__icon-chevron";
const TRANSITION_KEYWORDS = new Set([
    "ease",
    "ease-in",
    "ease-out",
    "ease-in-out",
    "linear",
    "step-start",
    "step-end",
    "normal",
    "allow-discrete",
    "initial",
    "inherit",
    "unset",
    "revert",
]);

// Match only blocks without nested braces. Then the rules inside @media and @supports are found too.
const chevronRules = (css: string) =>
    [...css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .map(([, selector, body]) => ({
            selector: selector.slice(selector.lastIndexOf(";") + 1).trim(),
            body,
        }))
        .filter(({ selector }) => selector.includes("__icon-chevron"));

const declarations = (body: string, property: string) =>
    [...body.matchAll(new RegExp(`(?:^|;)\\s*${property}\\s*:([^;]*)`, "g"))].map(([, value]) =>
        value.replace(/!important/, "").trim(),
    );

const isTransitionProperty = (token: string) =>
    /^[a-z-]+$/i.test(token) &&
    !TRANSITION_KEYWORDS.has(token) &&
    !/^(?:cubic-bezier|steps|var)$/.test(token);

const transitionedProperties = (body: string) => [
    ...declarations(body, "transition-property").flatMap((value) =>
        value.split(",").map((item) => item.trim()),
    ),
    ...declarations(body, "transition").flatMap((value) =>
        value
            .replace(/\([^)]*\)/g, "")
            .split(",")
            .map((item) => item.trim().split(/\s+/).find(isTransitionProperty) ?? "all"),
    ),
];

describe("UiChip chevron styles", () => {
    let rules: ReturnType<typeof chevronRules>;
    beforeAll(() => {
        rules = chevronRules(sass.compile(SCSS_FILE).css);
    });

    it("keeps the hidden chevron in the layout at rest", () => {
        const rest = rules.find(({ selector }) => selector === REST_SELECTOR);

        expect(rest?.body).toMatch(/display:\s*flex/);
        expect(rest?.body).toMatch(/visibility:\s*hidden/);
    });

    it("toggles only chevron visibility on hover, press, keyboard focus and active, never display", () => {
        const shown = rules.filter(({ body }) => /visibility:\s*visible/.test(body));
        const selectors = shown.map(({ selector }) => selector).join(",");

        expect(selectors).toContain(".gd-ui-kit-chip:hover .gd-ui-kit-chip__icon-chevron");
        expect(selectors).toContain(".gd-ui-kit-chip:active .gd-ui-kit-chip__icon-chevron");
        expect(selectors).toContain(
            ".gd-ui-kit-chip:has(.gd-ui-kit-chip__trigger:focus-visible) .gd-ui-kit-chip__icon-chevron",
        );
        expect(selectors).toContain(".gd-ui-kit-chip__icon-chevron--isActive");
        expect(
            rules.filter(({ body }) => /display:\s*none/.test(body)).map(({ selector }) => selector),
        ).toEqual([]);
    });

    it("does not animate the chevron visibility at rest", () => {
        const restRules = rules.filter(({ selector }) =>
            selector.split(",").some((part) => part.trim() === REST_SELECTOR),
        );
        const animated = restRules.flatMap(({ body }) => transitionedProperties(body));

        expect(restRules).not.toEqual([]);
        expect(animated).not.toContain("visibility");
        expect(animated).not.toContain("all");
    });
});
