// (C) 2025-2026 GoodData Corporation

import { TZDate, tz } from "@date-fns/tz";
import { format } from "date-fns";
import { format as formatWithTimeZoneTokens } from "date-fns-tz";
import { invariant } from "ts-invariant";

import { ClientFormatterFacade, type ISeparators } from "@gooddata/number-formatter";
import {
    type DashboardAttributeFilterItem,
    type DateAttributeGranularity,
    type ICatalogAttribute,
    type IDashboardAttributeFilter,
    type ObjRef,
    areObjRefsEqual,
    dashboardAttributeFilterItemDisplayForm,
    isAttributeElementsByRef,
    isDashboardArbitraryAttributeFilter,
    isDashboardAttributeFilter,
    isDashboardMatchAttributeFilter,
    objRefToString,
} from "@gooddata/sdk-model";
import {
    ICU_DATE_PATTERN_FORMAT_OPTIONS,
    getDefaultIcuDatePattern,
    getFallbackIcuDatePattern,
    hasTimeZoneTokens,
    stripTimeZoneTokens,
    tokenizeIcuPattern,
    translateIcuDatePattern,
} from "@gooddata/sdk-model/internal";
import { convertLocale } from "@gooddata/sdk-ui-filters/internal";

import { DEFAULT_MEASURE_FORMAT } from "./const.js";
import { type IKdaState } from "./internalTypes.js";
import { type DeepReadonly, type IKdaDataPoint, type IKdaDefinition } from "./types.js";

//Format value

export function formatValue(
    definition: DeepReadonly<IKdaDefinition>,
    value: number,
    separators?: ISeparators,
) {
    const val = ClientFormatterFacade.formatValue(
        value,
        definition.metric.measure.format ?? DEFAULT_MEASURE_FORMAT,
        separators,
    );

    return val.formattedValue;
}

//Format title

const utc = tz("UTC");
const LAST_RESORT_PATTERN = "y-MM-dd";

function hasWeekFields(pattern: string): boolean {
    return tokenizeIcuPattern(pattern).fields.some(({ letter }) => letter === "w" || letter === "Y");
}

function resolveGranularity(
    pattern: string,
    granularity: DateAttributeGranularity | undefined,
): DateAttributeGranularity {
    // Execution sends ISO week numbers for both week granularities. The translator knows only the first one.
    if (granularity === "GDC.time.week") {
        return "GDC.time.week_us";
    }
    if (granularity) {
        return granularity;
    }
    return hasWeekFields(pattern) ? "GDC.time.week_us" : "GDC.time.date";
}

function formatByDateFnsPattern(
    value: Date,
    pattern: string,
    locale: string | undefined,
    timezone: string | undefined,
): string {
    const options = { in: utc, locale: convertLocale(locale), ...ICU_DATE_PATTERN_FORMAT_OPTIONS } as const;

    if (!hasTimeZoneTokens(pattern)) {
        return format(value, pattern, options);
    }

    // The timezone tokens need the instant that the wall-clock denotes in the backend timezone.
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
    // A timezone that the browser does not know makes the TZDate invalid.
    if (!instant || Number.isNaN(instant.getTime())) {
        return format(value, stripTimeZoneTokens(pattern), options);
    }
    return formatWithTimeZoneTokens(value, pattern, {
        ...options,
        timeZone: timezone,
        originalDate: instant.getTime(),
    });
}

function formatDataPointDate(
    point: DeepReadonly<IKdaDataPoint>,
    format: DeepReadonly<IKdaDataPoint>["format"],
    locale: string | undefined,
    granularity: DateAttributeGranularity | undefined,
): string {
    const resolvedGranularity = resolveGranularity(format?.pattern ?? LAST_RESORT_PATTERN, granularity);
    const pattern =
        format?.pattern ??
        (granularity ? getDefaultIcuDatePattern(resolvedGranularity) : undefined) ??
        LAST_RESORT_PATTERN;
    const patterns = [
        pattern,
        getFallbackIcuDatePattern(resolvedGranularity) ?? getDefaultIcuDatePattern(resolvedGranularity),
        LAST_RESORT_PATTERN,
    ];
    // The date carries the backend wall-clock in UTC (see IKdaDataPoint.date).
    const value = new Date(point.date);

    for (const icuPattern of patterns) {
        const dateFnsPattern = icuPattern && translateIcuDatePattern(icuPattern, resolvedGranularity);
        if (!dateFnsPattern) {
            continue;
        }
        try {
            return formatByDateFnsPattern(value, dateFnsPattern, format?.locale ?? locale, format?.timezone);
        } catch {
            // The next pattern is tried.
        }
    }
    return point.date;
}

/**
 * Formats the analysis dates the same way as the chart they come from.
 *
 * @remarks
 * The pattern, the locale and the timezone come from the format of the first date. A pattern that cannot
 * be applied is replaced by the built-in pattern of the granularity. Dates with the same text are printed
 * once.
 *
 * @param range - analysis date range
 * @param splitter - separator between range endpoints
 * @param locale - locale to use when the range has none; defaults to English
 * @param granularity - granularity of the dates; when missing, a pattern with week fields means weeks
 * @beta
 */
export function formatKeyDriverAnalysisDateRange(
    range: DeepReadonly<[IKdaDataPoint, IKdaDataPoint]> | undefined,
    splitter: string,
    locale?: string,
    granularity?: DateAttributeGranularity,
): string {
    const [from, to] = range ?? [null, null];

    // Not defined
    if (!from || !to) {
        return " - ";
    }

    const fromTitle = formatDataPointDate(from, from.format, locale, granularity);
    const toTitle = formatDataPointDate(to, from.format, locale, granularity);

    return fromTitle === toTitle ? fromTitle : `${fromTitle} ${splitter} ${toTitle}`;
}

//Attribute filters

export function getOnlyRelevantFilters(
    all: DashboardAttributeFilterItem[],
    relevantAttrs: ICatalogAttribute[],
) {
    return all.filter((f) => {
        const displayForm = dashboardAttributeFilterItemDisplayForm(f);
        return relevantAttrs.some(
            (r) =>
                areObjRefsEqual(displayForm, r.attribute) ||
                r.displayForms.some((df) => areObjRefsEqual(displayForm, df.ref)),
        );
    });
}

export function createNewAttributeFilter(
    attr: ICatalogAttribute,
    displayForm: ObjRef,
    id: string,
    value?: string,
) {
    const displayFormOf = attr.displayForms.find((df) => areObjRefsEqual(df.ref, displayForm));
    invariant(displayFormOf);

    const dashboardFilter: IDashboardAttributeFilter = {
        attributeFilter: {
            displayForm: displayFormOf.ref,
            negativeSelection: !value,
            attributeElements: {
                values: value ? [value] : [],
            },
            localIdentifier: `${objRefToString(displayFormOf.ref)}_${id}`,
            title: displayFormOf.title,
            selectionMode: "multi",
        },
    };

    return dashboardFilter;
}

export function updateExistingAttributeFilter(
    f: DashboardAttributeFilterItem,
    val: string,
    primaryDisplayForm?: ObjRef,
): DashboardAttributeFilterItem {
    if (isDashboardAttributeFilter(f)) {
        const attributeElements = isAttributeElementsByRef(f.attributeFilter.attributeElements)
            ? { uris: [val] }
            : { values: [val] };
        return {
            ...f,
            attributeFilter: {
                ...f.attributeFilter,
                negativeSelection: false,
                attributeElements,
            },
        };
    }

    if (isDashboardArbitraryAttributeFilter(f)) {
        return {
            attributeFilter: {
                displayForm: primaryDisplayForm ?? f.arbitraryAttributeFilter.displayForm,
                negativeSelection: false,
                attributeElements: { uris: [val] },
                localIdentifier: f.arbitraryAttributeFilter.localIdentifier,
                title: f.arbitraryAttributeFilter.title,
                selectionMode: "multi",
            },
        };
    }

    if (isDashboardMatchAttributeFilter(f)) {
        return {
            attributeFilter: {
                displayForm: primaryDisplayForm ?? f.matchAttributeFilter.displayForm,
                negativeSelection: false,
                attributeElements: { uris: [val] },
                localIdentifier: f.matchAttributeFilter.localIdentifier,
                title: f.matchAttributeFilter.title,
                selectionMode: "multi",
            },
        };
    }

    return f;
}

export function clearSummaryValue(definition: DeepReadonly<IKdaDefinition> | null): Partial<IKdaState> {
    return definition
        ? {
              fromValue: { ...definition?.range[0], value: undefined },
              toValue: { ...definition?.range[1], value: undefined },
          }
        : {};
}
