// (C) 2026 GoodData Corporation

import { generateDateFilterLocalIdentifier } from "@gooddata/sdk-backend-base";
import {
    type FilterContextItem,
    dashboardFilterLocalIdentifier,
    isDashboardCommonDateFilterOfAnyType,
} from "@gooddata/sdk-model";

import { withCommonDateFilterLocalIdentifier } from "../../model/store/tabs/filterContext/filterSync.js";

/**
 * The local identifier of the dashboard's common date filter that has none. The dashboard gives it the same
 * one when it saves its filter context, where the common date filter comes first.
 */
export const COMMON_DATE_FILTER_FALLBACK_LOCAL_IDENTIFIER = generateDateFilterLocalIdentifier(0);

/**
 * Returns the filters with the dashboard's common date filter given
 * {@link COMMON_DATE_FILTER_FALLBACK_LOCAL_IDENTIFIER} when it has no local identifier.
 */
export function ensureCommonDateFilterLocalIdentifier(filters: FilterContextItem[]): FilterContextItem[] {
    return filters.map((filter) =>
        isDashboardCommonDateFilterOfAnyType(filter) && !dashboardFilterLocalIdentifier(filter)
            ? withCommonDateFilterLocalIdentifier(filter, COMMON_DATE_FILTER_FALLBACK_LOCAL_IDENTIFIER)
            : filter,
    );
}
