// (C) 2026 GoodData Corporation

import { isDashboardParameterizedDateFilter } from "@gooddata/sdk-model";

import { useDashboardSelector } from "../../../../model/react/DashboardStoreProvider.js";
import {
    selectFilterContextFilters,
    selectFiltersByTab,
} from "../../../../model/store/tabs/filterContext/filterContextSelectors.js";
import { type ExtendedDashboardWidget } from "../../../../model/types/layoutTypes.js";
import { removeIgnoredWidgetFilters } from "../../../../model/utils/widgetFilters.js";

/**
 * Whether the filters the automation dialog would use contain a date filter set to a period, which
 * automations do not support yet. A widget automation uses the active tab without the filters its widget
 * ignores, a dashboard export any tab.
 *
 * @internal
 */
export function useParameterizedDateFilterBlocksAutomation(
    isDashboardExport: boolean,
    widget?: ExtendedDashboardWidget,
): boolean {
    const activeTabFilters = useDashboardSelector(selectFilterContextFilters);
    const filtersByTab = useDashboardSelector(selectFiltersByTab);
    const filters = isDashboardExport
        ? Object.values(filtersByTab).flat()
        : removeIgnoredWidgetFilters(activeTabFilters, widget);

    return filters.some(isDashboardParameterizedDateFilter);
}
