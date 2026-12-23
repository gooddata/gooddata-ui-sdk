// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { getAllowedUrlSchemes, isAllowedUrlScheme } from "./urlSchemes.js";

describe("isAllowedUrlScheme", () => {
    it.each([
        ["HTTPS://example.com"],
        ["http://example.com"],
        ["mailto:a@example.com"],
        ["tel:+420123"],
        ["https://example.com/?next=javascript:alert(1)"],
        ["/relative/path"],
        ["www.example.com/path"],
        ["Report : 2026"],
    ])("should allow %j", (url) => {
        expect(isAllowedUrlScheme(url)).toBe(true);
    });

    it.each([
        ["JaVaScRiPt:alert(1)"],
        [" java\tscript:alert(1)"],
        ["data:text/html,x"],
        ["vbscript:x"],
        ["file:///etc/passwd"],
        ["pca://listen/x"],
        ["localhost:8080/x"],
    ])("should refuse %j", (url) => {
        expect(isAllowedUrlScheme(url)).toBe(false);
    });

    it("should allow an additional scheme in any letter case", () => {
        expect(isAllowedUrlScheme("PCA://listen/x", ["pca"])).toBe(true);
        expect(isAllowedUrlScheme("pca://listen/x", ["PCA"])).toBe(true);
        expect(isAllowedUrlScheme("ftp://example.com", ["pca"])).toBe(false);
    });

    it.each([["javascript:alert(1)"], ["vbscript:x"], ["data:text/html,x"]])(
        "should refuse %j also when the additional schemes list its scheme",
        (url) => {
            expect(isAllowedUrlScheme(url, ["javascript", "VBScript", "data"])).toBe(false);
        },
    );
});

describe("getAllowedUrlSchemes", () => {
    it("should give the built-in schemes when there are no additional schemes", () => {
        expect(getAllowedUrlSchemes()).toEqual(["https", "http", "mailto", "tel"]);
    });

    it("should add the additional schemes in lower case, with no duplicates and no forbidden schemes", () => {
        expect(getAllowedUrlSchemes(["PCA", "pca", "https", "javascript"])).toEqual([
            "https",
            "http",
            "mailto",
            "tel",
            "pca",
        ]);
    });

    it("should ignore a value that is not an array of strings", () => {
        expect(getAllowedUrlSchemes("pca" as unknown as string[])).toEqual([
            "https",
            "http",
            "mailto",
            "tel",
        ]);
        expect(getAllowedUrlSchemes([1, null, "pca"] as unknown as string[])).toEqual([
            "https",
            "http",
            "mailto",
            "tel",
            "pca",
        ]);
    });
});
