// (C) 2026 GoodData Corporation

import { createIntl } from "react-intl";
import { describe, expect, it } from "vitest";

import type { ICatalogItem } from "../../catalogItem/types.js";
import { DEFAULT_LANGUAGE, DEFAULT_MESSAGES } from "../../localization/translations.js";

import { titleColumn } from "./TitleColumn.js";

const intl = createIntl({ locale: DEFAULT_LANGUAGE, messages: DEFAULT_MESSAGES[DEFAULT_LANGUAGE] });
const column = titleColumn(intl, 400);

const parameter: ICatalogItem = {
    type: "parameter",
    identifier: "period",
    title: "",
    description: "",
    tags: [],
    createdBy: "",
    updatedBy: "",
    createdAt: null,
    updatedAt: null,
    isLocked: false,
    isEditable: true,
    definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.month", from: "2026-01" } },
};

describe("titleColumn", () => {
    it("shows the id of an item without a title", () => {
        expect(column.getTextContent?.(parameter)).toBe("period");
        expect(column.getTextTitle?.(parameter)).toBe("period");
    });

    it("shows the title when there is one", () => {
        const titled = { ...parameter, title: "Period" };

        expect(column.getTextContent?.(titled)).toBe("Period");
        expect(column.getTextTitle?.(titled)).toBe("Period");
    });
});
