// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { unwrapSettingContent } from "../../convertors/fromBackend/SettingsConverter.js";

import { mapTypeToKey } from "./mapping.js";

describe("settings mapping", () => {
    it("should map EXPORT_CSV_CUSTOM_DELIMITER to exportCsvCustomDelimiter", () => {
        expect(mapTypeToKey("EXPORT_CSV_CUSTOM_DELIMITER")).toBe("exportCsvCustomDelimiter");
    });

    it("should map CONVERSATION_EXPLORER to conversationExplorer", () => {
        expect(mapTypeToKey("CONVERSATION_EXPLORER")).toBe("conversationExplorer");
    });

    it("should map CONVERSATION_RETENTION_DAYS to conversationRetentionDays", () => {
        expect(mapTypeToKey("CONVERSATION_RETENTION_DAYS")).toBe("conversationRetentionDays");
    });

    it("should map DATE_FORMAT_OVERRIDE to dateFormatOverride", () => {
        expect(mapTypeToKey("DATE_FORMAT_OVERRIDE")).toBe("dateFormatOverride");
    });

    it("should keep the whole formats map of DATE_FORMAT_OVERRIDE content", () => {
        const content = { formats: { DAY: "dd.MM.yyyy", WEEK: "'W'w/YYYY" } };

        expect(unwrapSettingContent(content)).toEqual(content);
    });

    it("should keep an empty formats map of DATE_FORMAT_OVERRIDE content", () => {
        expect(unwrapSettingContent({ formats: {} })).toEqual({ formats: {} });
    });

    it("should map FISCAL_YEAR to fiscalYear", () => {
        expect(mapTypeToKey("FISCAL_YEAR")).toBe("fiscalYear");
    });

    it("should keep both shapes of FISCAL_YEAR content, with the prefixes next to either", () => {
        const monthOffset = { monthOffset: 3, yearPrefix: "FY", quarterPrefix: "Q", monthPrefix: "P" };
        const customCalendar = { defaultCalendar: "retail_454", yearPrefix: "FY" };

        expect(unwrapSettingContent(monthOffset)).toEqual(monthOffset);
        expect(unwrapSettingContent(customCalendar)).toEqual(customCalendar);
    });

    it("should map ADDITIONAL_DRILL_URL_SCHEMES to additionalDrillUrlSchemes", () => {
        expect(mapTypeToKey("ADDITIONAL_DRILL_URL_SCHEMES")).toBe("additionalDrillUrlSchemes");
    });
});
