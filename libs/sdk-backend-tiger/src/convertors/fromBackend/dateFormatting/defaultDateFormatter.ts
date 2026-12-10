// (C) 2020-2026 GoodData Corporation

import { TZDate, tz } from "@date-fns/tz";
import { format } from "date-fns";
import { format as formatWithTimeZoneTokens } from "date-fns-tz";
import {
    cs,
    de,
    enAU,
    enGB,
    enUS,
    es,
    fi,
    fr,
    frCA,
    id,
    it,
    ja,
    ko,
    nl,
    pl,
    pt,
    ptBR,
    ru,
    sl,
    th,
    tr,
    uk,
    vi,
    zhCN,
} from "date-fns/locale";

import { UnexpectedError } from "@gooddata/sdk-backend-spi";
import { type DateAttributeGranularity } from "@gooddata/sdk-model";
import {
    ICU_DATE_PATTERN_FORMAT_OPTIONS,
    getDefaultIcuDatePattern,
    hasTimeZoneTokens,
    stripTimeZoneTokens,
    translateIcuDatePattern,
} from "@gooddata/sdk-model/internal";

const defaultLocaleCode = "en-US";

const localeConversions = {
    "en-US": enUS,
    "en-US-x-24h": enUS, // use same locale as en-US, patterns come from backend
    "en-GB": enGB,
    "cs-CZ": cs,
    "de-DE": de,
    "es-ES": es,
    "fr-FR": fr,
    "ja-JP": ja,
    "nl-NL": nl,
    "pt-BR": ptBR,
    "pt-PT": pt,
    "zh-Hans": zhCN,
    "ru-RU": ru,
    "it-IT": it,
    "es-419": es,
    "fr-CA": frCA,
    "zh-Hant": zhCN,
    "en-AU": enAU,
    "fi-FI": fi,
    "zh-HK": zhCN,
    "tr-TR": tr,
    "vi-VN": vi,
    "id-ID": id,
    "th-TH": th,
    "pl-PL": pl,
    "ko-KR": ko,
    "sl-SI": sl,
    "uk-UA": uk,
};

export type FormattingLocale = keyof typeof localeConversions;

const utc = tz("UTC");

/**
 * Date formatter capable of formatting dates by an ICU formatting pattern, which is translated for date-fns
 * by {@link translateIcuDatePattern}. When no pattern is provided, formatter will use granularity to find
 * the default formatting pattern. It throws for a pattern with fields date-fns can't render, so that
 * the caller decides what to show. Formatted date is also translated based on the provided locale.
 * Default locale is 'en-US' with corresponding default formatting patterns.
 *
 * @remarks
 * The date is floating: its UTC fields are the wall-clock the backend computed in its timezone, so they are
 * formatted as they are, independently of the browser timezone. The timezone is only needed to render
 * the timezone tokens of the pattern (z, O, x, X); they show the timezone the backend computed the value in.
 * Values in the repeated hour of a daylight saving transition are ambiguous there and may render the
 * name of either offset.
 *
 * @param value - date to be formatted; its UTC fields are formatted
 * @param granularity - date attribute granularity for default patterns
 * @param pattern - ICU date pattern
 * @param locale - code of locale for dynamic values translation
 * @param timezone - timezone the backend computed the value in, rendered by the timezone tokens of the pattern
 * @alpha
 */
export const defaultDateFormatter = (
    value: Date,
    granularity: DateAttributeGranularity,
    locale: FormattingLocale = defaultLocaleCode,
    pattern?: string,
    timezone?: string,
) => {
    let convertedLocale = localeConversions[locale];
    const formatPattern = pattern ?? getDefaultIcuDatePattern(granularity);

    if (!convertedLocale) {
        // Fallback to default locale for unsupported locale codes.
        // Note: we intentionally keep the backend's format pattern (if provided) rather than
        // resetting it to the default. The pattern may contain locale-independent parts like
        // custom fiscal prefixes (e.g., "'FYCUS'y") that must be preserved regardless of locale.
        convertedLocale = localeConversions[defaultLocaleCode];
    }

    if (!formatPattern) {
        throw new UnexpectedError(`No format pattern for the "${granularity}" granularity available.`);
    }

    const datePattern = translateIcuDatePattern(formatPattern, granularity);
    if (datePattern === undefined) {
        throw new UnexpectedError(`Unable to format date by "${formatPattern}" formatting pattern.`);
    }

    const formatOptions = {
        in: utc,
        locale: convertedLocale,
        ...ICU_DATE_PATTERN_FORMAT_OPTIONS,
    } as const;

    try {
        if (hasTimeZoneTokens(datePattern)) {
            // The timezone tokens need the instant the wall-clock denotes in the backend timezone. It is
            // computed from the fields by TZDate, never from a browser-local Date, which could not represent
            // a wall-clock falling into the daylight saving gap of the browser timezone.
            const instant =
                timezone &&
                new TZDate(
                    value.getUTCFullYear(),
                    value.getUTCMonth(),
                    value.getUTCDate(),
                    value.getUTCHours(),
                    value.getUTCMinutes(),
                    value.getUTCSeconds(),
                    value.getUTCMilliseconds(),
                    timezone,
                );
            if (!instant || Number.isNaN(instant.getTime())) {
                // Without a timezone (or with one the browser does not know, which makes the TZDate invalid)
                // the tokens cannot be rendered; the value is shown without them rather than in a wrong zone.
                return format(value, stripTimeZoneTokens(datePattern), formatOptions);
            }
            return formatWithTimeZoneTokens(value, datePattern, {
                ...formatOptions,
                timeZone: timezone,
                originalDate: instant.getTime(),
            });
        }

        return format(value, datePattern, formatOptions);
    } catch {
        throw new UnexpectedError(`Unable to format date by "${datePattern}" formatting pattern.`);
    }
};
