// (C) 2026 GoodData Corporation

import { type DateAttributeGranularity, type DateFormatOverrideGranularity } from "@gooddata/sdk-model";

import { createDateValueFormatter } from "../convertors/fromBackend/dateFormatting/dateValueFormatter.js";
import { serializeDateValue } from "../convertors/fromBackend/dateFormatting/dateValueParser.js";
import {
    type FormattingLocale,
    defaultDateFormatter,
} from "../convertors/fromBackend/dateFormatting/defaultDateFormatter.js";
import { toSdkGranularity } from "../convertors/fromBackend/dateGranularityConversions.js";

const formatValue = createDateValueFormatter(defaultDateFormatter);

// The backend sends the day of week as 0-6. serializeDateValue writes it as 1-7.
const toBackendValue = (value: Date, granularity: DateAttributeGranularity): string =>
    granularity === "GDC.time.day_in_week"
        ? String(value.getUTCDay())
        : serializeDateValue(value, granularity);

/**
 * Formats a date by a custom date pattern the same way dashboards render values of the granularity.
 * Returns undefined when the pattern cannot be rendered.
 *
 * @alpha
 */
export function formatDateFormatOverrideSample(
    granularity: DateFormatOverrideGranularity,
    pattern: string,
    locale: string,
    value: Date,
    timezone?: string,
): string | undefined {
    try {
        const sdkGranularity = toSdkGranularity(granularity);
        return formatValue(
            toBackendValue(value, sdkGranularity),
            sdkGranularity,
            locale as FormattingLocale,
            pattern,
            timezone,
        );
    } catch {
        return undefined;
    }
}
