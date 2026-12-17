// (C) 2026 GoodData Corporation

import { DATE_FNS_PICKER_FORMATS } from "./pickerLocale.js";
import { type PeriodRangePickerGranularity } from "./types.js";

export const GRANULARITY_TO_PICKER_MODE: Record<
    PeriodRangePickerGranularity,
    "date" | "week" | "month" | "quarter" | "year"
> = {
    "GDC.time.date": "date",
    "GDC.time.week": "week",
    "GDC.time.month": "month",
    "GDC.time.quarter": "quarter",
    "GDC.time.year": "year",
};

// What each period field accepts when typed, handed to rc-picker as its `format` prop, which takes a
// list and outranks the locale's own per-granularity format. Only entry [0] is ever displayed - it is
// how a committed value is spelled and what the field snaps back to; the rest are parse-only
// alternates, tried in order.
//
// The displayed spelling is unpadded, the same way the backend spells these periods, so a field and a chart
// axis never name the same period differently. The alternates keep the padded spelling from being rejected
// outright; Quarter's runs the other way, accepting the bare quarter number. Quarter gets no "QQ/yyyy"
// alternate, so that a month typed into a quarter field errors instead of committing a different range.
//
// No alternate may pair a week-of-year token with a calendar year: date-fns throws on that combination
// and the parse loop has no try/catch, so one such entry would break parsing for that granularity's field.
export const GRANULARITY_TO_FIELD_FORMATS: Record<
    Exclude<PeriodRangePickerGranularity, "GDC.time.date">,
    string[]
> = {
    "GDC.time.week": [DATE_FNS_PICKER_FORMATS.fieldWeekFormat, "ww/YYYY"],
    "GDC.time.month": [DATE_FNS_PICKER_FORMATS.fieldMonthFormat, "MM/yyyy"],
    "GDC.time.quarter": [DATE_FNS_PICKER_FORMATS.fieldQuarterFormat, "Q/yyyy"],
    "GDC.time.year": [DATE_FNS_PICKER_FORMATS.fieldYearFormat],
};

// The format shown to the user, in the hint panel, the fields' placeholder and the "invalid" error message,
// for granularities that have no user-configurable date format. These are the user-facing spellings from the
// MC-5452 design, not date-fns tokens - they must never reach `format`/`parse`. Some deliberately differ from
// what the field above actually parses: Quarter shows "Q" but the field spells "QQQ" (e.g. "Q1").
export const GRANULARITY_TO_DISPLAY_FORMAT: Record<
    Exclude<PeriodRangePickerGranularity, "GDC.time.date">,
    string
> = {
    "GDC.time.week": "W/YYYY",
    "GDC.time.month": "M/YYYY",
    "GDC.time.quarter": "Q/YYYY",
    "GDC.time.year": "YYYY",
};
