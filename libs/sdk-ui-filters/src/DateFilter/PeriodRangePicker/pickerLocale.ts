// (C) 2026 GoodData Corporation

import { type ComponentProps } from "react";

import * as rcDeDE from "@rc-component/picker/locale/de_DE";
import * as rcEnGB from "@rc-component/picker/locale/en_GB";
import * as rcEnUS from "@rc-component/picker/locale/en_US";
import * as rcEsES from "@rc-component/picker/locale/es_ES";
import * as rcFiFI from "@rc-component/picker/locale/fi_FI";
import * as rcFrCA from "@rc-component/picker/locale/fr_CA";
import * as rcFrFR from "@rc-component/picker/locale/fr_FR";
import * as rcIdID from "@rc-component/picker/locale/id_ID";
import * as rcItIT from "@rc-component/picker/locale/it_IT";
import * as rcJaJP from "@rc-component/picker/locale/ja_JP";
import * as rcKoKR from "@rc-component/picker/locale/ko_KR";
import * as rcNlNL from "@rc-component/picker/locale/nl_NL";
import * as rcPlPL from "@rc-component/picker/locale/pl_PL";
import * as rcPtBR from "@rc-component/picker/locale/pt_BR";
import * as rcPtPT from "@rc-component/picker/locale/pt_PT";
import * as rcRuRU from "@rc-component/picker/locale/ru_RU";
import * as rcSlSI from "@rc-component/picker/locale/sl_SI";
import * as rcThTH from "@rc-component/picker/locale/th_TH";
import * as rcTrTR from "@rc-component/picker/locale/tr_TR";
import * as rcUkUA from "@rc-component/picker/locale/uk_UA";
import * as rcViVN from "@rc-component/picker/locale/vi_VN";
import * as rcZhCN from "@rc-component/picker/locale/zh_CN";
import * as rcZhTW from "@rc-component/picker/locale/zh_TW";
import { defaultImport } from "default-import";

import { type ILocale } from "@gooddata/sdk-ui";

import { type DateFnsRangePicker } from "./dateFnsRangePicker.js";

export type PickerLocale = NonNullable<ComponentProps<typeof DateFnsRangePicker>["locale"]>;

// rc-picker is date-library agnostic and keeps its own field/header/cell format defaults in moment
// notation (see its `fillLocale`, mirrored in the comment on the guard test in
// tests/PeriodRangePicker.test.tsx). Since some tokens (e.g. "D", "Y") are legal in both moment and
// date-fns notation with different meanings, no static rewrite of an arbitrary format string can safely
// tell which notation it's already in - so every field rc-picker would otherwise default is pinned here,
// in date-fns notation, making all of them unambiguously ours. Spread into every locale via
// getPickerLocale below.
//
// Deliberately also overrides the few values rc-picker's own locale files provide
// (ja/ko/zh `yearFormat: 'YYYY年'`/`'YYYY년'`, fr `dayFormat: 'DD'`): one predictable format set
// everywhere beats per-locale chrome, at the cost of the year-panel suffix and French zero-padding.
export const DATE_FNS_PICKER_FORMATS = {
    fieldDateFormat: "yyyy-MM-dd",
    // Week-numbering year, not the calendar "yyyy": date-fns throws when a week-of-year token is
    // combined with the calendar year, and needs its additional week-year tokens enabled for this one.
    // The year, not the period, is what stays zero-padded: a half-typed year would otherwise parse and get
    // re-spelled under the caret.
    fieldWeekFormat: "w/YYYY",
    fieldMonthFormat: "M/yyyy",
    fieldQuarterFormat: "QQQ/yyyy",
    fieldYearFormat: "yyyy",
    // Never rendered (no time picker mode) but pinned anyway for a clean sweep - see the guard test.
    fieldDateTimeFormat: "yyyy-MM-dd HH:mm",
    fieldTimeFormat: "HH:mm",
    yearFormat: "yyyy",
    cellYearFormat: "yyyy",
    cellQuarterFormat: "QQQ",
    cellDateFormat: "d",
    dayFormat: "d",
    cellMeridiemFormat: "a",
} as const;

// rc-picker's locale files carry the same ESM-`export default`-without-`"type": "module"` packaging quirk as
// its `generate/dateFns` module (see dateFnsRangePicker.tsx), so the default export is unwrapped via
// `defaultImport`, which tolerates both interop shapes these modules can be loaded through.
const pickerLocale = (localeModule: unknown): PickerLocale =>
    defaultImport(localeModule as { default: PickerLocale });

type RcPickerLocales = {
    [locale in ILocale]: PickerLocale;
};

// Mirrors DatePicker.tsx's `convertedLocales`, narrowed to whichever rc-picker bundles under sdk-ui-filters's
// supported intl locale list. rc-picker has no dedicated zh_HK date-picker locale or
// en_AU — both fall back to their closest sibling (zh_TW, en_GB respectively).
const RC_PICKER_LOCALES: RcPickerLocales = {
    "en-US": pickerLocale(rcEnUS),
    "en-US-x-24h": pickerLocale(rcEnUS),
    "de-DE": pickerLocale(rcDeDE),
    "es-ES": pickerLocale(rcEsES),
    "fr-FR": pickerLocale(rcFrFR),
    "ja-JP": pickerLocale(rcJaJP),
    "nl-NL": pickerLocale(rcNlNL),
    "pt-BR": pickerLocale(rcPtBR),
    "pt-PT": pickerLocale(rcPtPT),
    "zh-Hans": pickerLocale(rcZhCN),
    "ru-RU": pickerLocale(rcRuRU),
    "it-IT": pickerLocale(rcItIT),
    "es-419": pickerLocale(rcEsES),
    "en-GB": pickerLocale(rcEnGB),
    "fr-CA": pickerLocale(rcFrCA),
    "zh-Hant": pickerLocale(rcZhTW),
    "en-AU": pickerLocale(rcEnGB),
    "fi-FI": pickerLocale(rcFiFI),
    "zh-HK": pickerLocale(rcZhTW),
    "tr-TR": pickerLocale(rcTrTR),
    "pl-PL": pickerLocale(rcPlPL),
    "ko-KR": pickerLocale(rcKoKR),
    "sl-SI": pickerLocale(rcSlSI),
    "id-ID": pickerLocale(rcIdID),
    "th-TH": pickerLocale(rcThTH),
    "uk-UA": pickerLocale(rcUkUA),
    "vi-VN": pickerLocale(rcViVN),
};

export function getPickerLocale(intlLocale: ILocale): PickerLocale {
    return {
        ...(RC_PICKER_LOCALES[intlLocale] ?? RC_PICKER_LOCALES["en-US"]),
        ...DATE_FNS_PICKER_FORMATS,
    };
}
