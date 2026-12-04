// (C) 2026 GoodData Corporation

import type {
    PublisherPeriodV2 as AacPublisherPeriodV2,
    PublisherRelativePeriodV2,
} from "@gooddata/sdk-code-schemas/v1";
import { type DateFilterGranularity, type PublisherPeriodV2 } from "@gooddata/sdk-model";

import {
    isYamlPeriodGranularity,
    readAbsoluteGranularityDateFilter,
    yamlPeriodGranularity,
} from "./absoluteGranularityDateFilter.js";
import { describeValue } from "./describeValue.js";
import { CoreErrorCode, type IErrorContext, newError, updateErrorContext } from "./errors.js";

type YamlPeriodGranularity = PublisherRelativePeriodV2["granularity"];

const OFFSET_HINT =
    "an offset such as -1; whole periods take WEEK, MONTH, QUARTER or YEAR, and a range of days takes no granularity";

const storedGranularities = {
    SECOND: "GDC.time.second",
    MINUTE: "GDC.time.minute",
    HOUR: "GDC.time.hour",
    DAY: "GDC.time.date",
    WEEK: "GDC.time.week_us",
    WEEK_US: "GDC.time.week_us",
    MONTH: "GDC.time.month",
    QUARTER: "GDC.time.quarter",
    YEAR: "GDC.time.year",
    FISCAL_YEAR: "GDC.time.fiscal_year",
    FISCAL_QUARTER: "GDC.time.fiscal_quarter",
    FISCAL_MONTH: "GDC.time.fiscal_month",
} as const satisfies Record<YamlPeriodGranularity, DateFilterGranularity>;

const yamlGranularities = Object.fromEntries(
    Object.entries(storedGranularities)
        .filter(([yaml]) => yaml !== "WEEK")
        .map(([yaml, stored]) => [stored, yaml] as const),
) as Record<DateFilterGranularity, Exclude<YamlPeriodGranularity, "WEEK">>;

/** @internal */
export function assertPublisherGranularityV2(
    granularity: unknown,
    errorContext: IErrorContext | undefined,
): asserts granularity is YamlPeriodGranularity {
    if (typeof granularity === "string" && Object.hasOwn(storedGranularities, granularity)) {
        return;
    }
    throw newError(
        CoreErrorCode.UnsupportedGranularity,
        [describeValue(granularity), Object.keys(storedGranularities).join(", ")],
        updateErrorContext(errorContext, { path: ["granularity"] }),
    );
}

/** @internal */
export function periodToDeclarativeV2(
    period: AacPublisherPeriodV2,
    errorContext: IErrorContext | undefined,
): PublisherPeriodV2 {
    if ("granularity" in period) {
        const { granularity, from, to } = period;
        assertPublisherGranularityV2(granularity, errorContext);
        if (!isYamlPeriodGranularity(granularity) && (typeof from === "string" || typeof to === "string")) {
            const edge = typeof from === "string" ? "from" : "to";
            throw newError(
                CoreErrorCode.InvalidDatePeriodLiteral,
                [describeValue(period[edge]), granularity, OFFSET_HINT],
                updateErrorContext(errorContext, { path: [edge] }),
            );
        }
        const edges = readAbsoluteGranularityDateFilter(period, errorContext);
        if (edges !== undefined) {
            if (edges.from === undefined || edges.to === undefined) {
                throw newError(
                    CoreErrorCode.MissingRequiredKey,
                    [edges.from === undefined ? "from" : "to"],
                    errorContext,
                );
            }
            return {
                type: "absoluteGranularity",
                granularity: edges.granularity,
                from: edges.from,
                to: edges.to,
            };
        }
        if (typeof from !== "number" || typeof to !== "number") {
            throw newError(
                CoreErrorCode.InvalidDatePeriodLiteral,
                [describeValue(typeof from === "number" ? to : from), granularity, OFFSET_HINT],
                updateErrorContext(errorContext, { path: [typeof from === "number" ? "to" : "from"] }),
            );
        }
        return { type: "relative", granularity: storedGranularities[granularity], from, to };
    }
    return { type: "absolute", granularity: "GDC.time.date", from: period.from, to: period.to };
}

/** @internal */
export function periodToYamlV2(period: PublisherPeriodV2): AacPublisherPeriodV2 {
    if (period.type === "relative") {
        return { granularity: yamlGranularities[period.granularity], from: period.from, to: period.to };
    }
    if (period.type === "absoluteGranularity") {
        return { granularity: yamlPeriodGranularity(period.granularity), from: period.from, to: period.to };
    }
    return { from: period.from, to: period.to };
}
