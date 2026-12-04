// (C) 2026 GoodData Corporation

import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";

import { type IGenAIContextObject } from "../../types.js";

import { pageChipLabel, pageListLabel } from "./pageLabels.js";

const intl = createIntl({
    locale: "en-US",
    messages: {
        "gd.gen-ai.context.page": "Page {number}",
        "gd.gen-ai.context.page.titled": "Page {number}: {title}",
        "gd.gen-ai.context.page.untitled": "Page {number}: No title",
        "gd.gen-ai.context.page.noTitle": "No title",
    },
});

function page(title: string, pageNumber?: number): IGenAIContextObject {
    return {
        id: "p",
        title,
        type: "page",
        where: "referencedObjects",
        nesting: 1,
        ...(pageNumber === undefined ? {} : { pageNumber }),
    };
}

describe("page labels", () => {
    it.each([
        ["a titled page", page("Women", 1), "Page 1: Women", "Page 1"],
        ["a page without a title", page("", 3), "Page 3: No title", "Page 3"],
        ["a hidden page", page("Appendix"), "Appendix", "Appendix"],
        ["a hidden page without a title", page(""), "No title", "No title"],
    ])("names %s", (_case, object, listLabel, chipLabel) => {
        expect(pageListLabel(object, intl)).toBe(listLabel);
        expect(pageChipLabel(object, intl)).toBe(chipLabel);
    });
});
