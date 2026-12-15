// (C) 2019-2026 GoodData Corporation

import { afterEach, describe, expect, it } from "vitest";

import { type ITheme } from "@gooddata/sdk-model";

import {
    type ParserFunction,
    clearCssProperties,
    generateShadowColor,
    handleUnits,
    parseThemeToCssProperties,
    setCssProperties,
} from "./cssProperties.js";

describe("cssProperties", () => {
    describe("parseThemeToCssProperties", () => {
        it("should return css properties with the correct keys and values", () => {
            const theme: ITheme = {
                palette: {
                    primary: {
                        base: "#14b2e2",
                        contrast: "#fff",
                    },
                },
                modal: {
                    title: {
                        color: "#14b2e2",
                    },
                },
            };
            const cssProperties = parseThemeToCssProperties(theme);
            expect(cssProperties).toEqual([
                {
                    key: "--gd-palette-primary-base",
                    value: "#14b2e2",
                },
                {
                    key: "--gd-palette-primary-contrast",
                    value: "#fff",
                },
                {
                    key: "--gd-modal-title-color",
                    value: "#14b2e2",
                },
            ]);
        });

        it("should name the variables of the shared scales after their theme path", () => {
            const theme: ITheme = {
                radius: { surfaceLarge: "16px" },
                elevation: { level1: "0 1px 2px #000" },
                motion: {
                    duration: { fast: "80ms" },
                    easing: { out: "ease-out" },
                    pressScale: { control: "0.97" },
                },
            };

            expect(parseThemeToCssProperties(theme)).toEqual([
                { key: "--gd-radius-surfaceLarge", value: "16px" },
                { key: "--gd-elevation-level1", value: "0 1px 2px #000" },
                { key: "--gd-motion-duration-fast", value: "80ms" },
                { key: "--gd-motion-easing-out", value: "ease-out" },
                { key: "--gd-motion-pressScale-control", value: "0.97" },
            ]);
        });

        it("should return css property parsed with custom parser", () => {
            const theme: ITheme = {
                palette: {
                    primary: {
                        base: "#14b2e2",
                    },
                },
            };
            const customParserFn: ParserFunction = {
                key: "--gd-palette-primary-base",
                fn: (value) => `//${value}//`,
            };
            const cssProperties = parseThemeToCssProperties(theme, [customParserFn]);
            expect(cssProperties).toEqual([
                {
                    key: "--gd-palette-primary-base",
                    value: "//#14b2e2//",
                },
            ]);
        });

        it("should return css properties with a custom prefix", () => {
            const theme: ITheme = {
                palette: {
                    primary: {
                        base: "#14b2e2",
                    },
                },
            };
            const cssProperties = parseThemeToCssProperties(theme, undefined, "--custom-prefix");
            expect(cssProperties).toEqual([
                {
                    key: "--custom-prefix-palette-primary-base",
                    value: "#14b2e2",
                },
            ]);
        });
    });

    describe("clearCssProperties", () => {
        it("should remove properties and custom font style elements from head", () => {
            const propertiesTagIdentifier = "gdc-theme-properties";
            const propertiesTag = document.createElement("style");
            propertiesTag.id = propertiesTagIdentifier;
            document.head.appendChild(propertiesTag);

            const customFontTagIdentifier = "gdc-theme-custom-font";
            const customFontTag = document.createElement("style");
            customFontTag.id = customFontTagIdentifier;
            document.head.appendChild(customFontTag);

            expect(document.getElementById(propertiesTagIdentifier)).not.toEqual(null);
            expect(document.getElementById(customFontTagIdentifier)).not.toEqual(null);

            clearCssProperties();

            expect(document.getElementById(propertiesTagIdentifier)).toEqual(null);
            expect(document.getElementById(customFontTagIdentifier)).toEqual(null);
        });
    });

    describe("setCssProperties", () => {
        // Cleanup runs unconditionally so a failing assertion can't leak the injected
        // <style> tag into sibling tests' DOM state.
        afterEach(() => {
            clearCssProperties();
        });

        it("should scope the global theme variables to a doubled :root selector so they win over the plain :root {} light defaults shipped in app bundles regardless of DOM order (LX-2608)", () => {
            setCssProperties({ palette: { primary: { base: "#14b2e2" } } }, true);

            const tag = document.getElementById("gdc-theme-properties");
            expect(tag).not.toEqual(null);
            expect(tag?.textContent).toContain(":root:root {");
            expect(tag?.textContent).toContain("color-scheme: dark;");
        });

        it("should skip the theme parts that are not CSS", () => {
            setCssProperties(
                {
                    version: "2",
                    palette: { primary: { base: "#14b2e2" } },
                    assets: { logos: [{ id: "logo", url: "https://cdn.example.com/logo.svg" }] },
                },
                false,
            );

            const css = document.getElementById("gdc-theme-properties")?.textContent ?? "";
            expect(css).toContain("--gd-palette-primary-base: #14b2e2;");
            expect(css).not.toContain("--gd-version");
            expect(css).not.toContain("--gd-assets");
            expect(css).not.toMatch(/: ;/);
        });
    });

    describe("handleUnits", () => {
        it("should add px to the number", () => {
            expect(handleUnits("15.5")).toBe("15.5px");
        });
        it("should let through number with unit", () => {
            expect(handleUnits("15.5%")).toBe("15.5%");
        });
        it("should work with undefined", () => {
            expect(handleUnits(undefined as unknown as string)).toBeUndefined();
        });
        it("should work with non numeric value", () => {
            expect(handleUnits("right")).toBe("right");
        });
        it("should work with NaN value", () => {
            expect(handleUnits("NaN")).toBe("NaN");
        });
    });

    describe("generateShadowColor", () => {
        const theme: ITheme = {
            palette: {
                complementary: {
                    c0: "#fff",
                    c8: "#222",
                    c9: "#000",
                },
            },
        };

        it("should return '--gd-shadow-color' css property with black color if theme is dark", () => {
            expect(generateShadowColor(theme.palette!, true)).toEqual([
                {
                    key: "--gd-shadow-color",
                    value: "rgba(0,0,0,0.5)",
                },
            ]);
        });

        it("should return '--gd-shadow-color' css property with 8th color from complementary palette if theme is light", () => {
            expect(generateShadowColor(theme.palette!, false)).toEqual([
                {
                    key: "--gd-shadow-color",
                    value: "rgba(34,34,34,0.2)",
                },
            ]);
        });
        it("should return nothing if complementary palette is not provided", () => {
            expect(generateShadowColor({}, true)).toEqual([]);
        });
    });
});
