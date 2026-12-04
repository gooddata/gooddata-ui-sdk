// (C) 2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type DateAttributeGranularity } from "./dateGranularities.js";
import { translateIcuDatePattern } from "./icuDatePatternTranslator.js";

describe("translateIcuDatePattern", () => {
    it.each<[string, DateAttributeGranularity, string]>([
        ["yyyy-MM-dd", "GDC.time.date", "yyyy-MM-dd"],
        ["w/Y", "GDC.time.week_us", "I/R"],
        ["'W'ww/YYYY", "GDC.time.week_us", "'W'II/RRRR"],
        ["w", "GDC.time.week_in_year", "I"],
        ["'Week of' d MMM yyyy", "GDC.time.week_us", "'Week of' d MMM yyyy"],
        ["'yyyy''s' y", "GDC.time.year", "'yyyy''s' y"],
        ["EEEE, dd.MM.yyyy", "GDC.time.date", "EEEE, dd.MM.yyyy"],
        ["y'年'M'月'd'日'", "GDC.time.date", "y'年'M'月'd'日'"],
        ["MM/dd/y, HH:mm:ss z", "GDC.time.second", "MM/dd/y, HH:mm:ss z"],
        ["HH:mm Z", "GDC.time.minute", "HH:mm xx"],
        ["HH:mm ZZZZ", "GDC.time.minute", "HH:mm OOOO"],
        ["HH:mm ZZZZZ", "GDC.time.minute", "HH:mm XXX"],
        ["QQQ y", "GDC.time.quarter", "QQQ y"],
        ["cccccc", "GDC.time.day_in_week", "cccccc"],
        ["h:mm aaa", "GDC.time.minute", "h:mm a"],
        ["h:mm aaaa", "GDC.time.minute", "h:mm a"],
        ["h:mm aaaaa", "GDC.time.minute", "h:mm aaaaa"],
    ])("should translate %s on %s to %s", (pattern, granularity, expected) => {
        expect(translateIcuDatePattern(pattern, granularity)).toBe(expected);
    });

    it.each<[string, DateAttributeGranularity]>([
        ["EEEE '#'F 'in' MMMM", "GDC.time.date"],
        ["W", "GDC.time.date"],
        ["e", "GDC.time.day_in_week"],
        ["cc", "GDC.time.day_in_week"],
        ["HH:mm VV", "GDC.time.minute"],
        ["HH:mm v", "GDC.time.minute"],
        ["A", "GDC.time.second"],
        ["U", "GDC.time.year"],
        ["r", "GDC.time.year"],
        ["g", "GDC.time.date"],
        ["l", "GDC.time.date"],
        ["d 'of MMM", "GDC.time.date"],
        ["'W'w/YY", "GDC.time.week_us"],
        ["h:mm b", "GDC.time.minute"],
        ["do MMM", "GDC.time.date"],
        ["Pp", "GDC.time.minute"],
        ["ppp", "GDC.time.second"],
        ["t", "GDC.time.second"],
        ["T", "GDC.time.second"],
        ["II/RRRR", "GDC.time.week_us"],
        ["j:mm", "GDC.time.minute"],
    ])("should not translate %s on %s", (pattern, granularity) => {
        expect(translateIcuDatePattern(pattern, granularity)).toBeUndefined();
    });
});
