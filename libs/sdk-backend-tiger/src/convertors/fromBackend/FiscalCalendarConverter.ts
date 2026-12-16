// (C) 2026 GoodData Corporation

import { type JsonApiFiscalCalendarOutWithLinks } from "@gooddata/api-client-tiger";
import { UnexpectedError } from "@gooddata/sdk-backend-spi";
import { type IFiscalCalendar } from "@gooddata/sdk-model";

import { convertCalendarDefinition } from "./DeclarativeModelConverter.js";

/**
 * Converts a fiscal calendar entity to the calendar of the logical data model.
 */
export function convertFiscalCalendar(calendar: JsonApiFiscalCalendarOutWithLinks): IFiscalCalendar {
    const { id, attributes } = calendar;
    if (!attributes?.definition) {
        throw new UnexpectedError(`Fiscal calendar "${id}" has no definition.`);
    }
    const { definition, description, enabledGranularities, title } = attributes;
    return {
        id,
        name: title ?? id,
        ...(description === undefined ? {} : { description }),
        enabledGranularities: (enabledGranularities ?? []).map(({ granularity, prefix }) => ({
            granularity,
            prefix,
        })),
        definition: convertCalendarDefinition(definition),
    };
}
