// (C) 2024-2026 GoodData Corporation

import { useMemo } from "react";

import { type IntlShape } from "react-intl";

import {
    type DashboardDateFilterOfAnyType,
    areObjRefsEqual,
    dashboardFilterObjRef,
    serializeObjRef,
} from "@gooddata/sdk-model";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";

export const useDateFiltersTitles = (filters: DashboardDateFilterOfAnyType[], intl: IntlShape) => {
    const { catalogDateDatasets: allDateDatasets, dateFilterConfigs: allDateOverrides } =
        useAutomationsContext();

    return useMemo(
        () =>
            filters.reduce(
                (acc, filter) => {
                    const dataSet = dashboardFilterObjRef(filter);
                    if (!dataSet) {
                        return acc;
                    }
                    const key = serializeObjRef(dataSet);

                    const customFilterName = allDateOverrides.find((config) =>
                        areObjRefsEqual(config.dateDataSet, dataSet),
                    )?.config?.filterName;
                    const dateDataSetName = allDateDatasets.find((ds) =>
                        areObjRefsEqual(ds.dataSet.ref, dataSet),
                    )?.dataSet?.title;

                    const title =
                        customFilterName ||
                        dateDataSetName ||
                        intl.formatMessage({ id: "dateFilterDropdown.title" });

                    if (title) {
                        acc[key] = title;
                    }

                    return acc;
                },
                {} as Record<string, string>,
            ),
        [filters, intl, allDateDatasets, allDateOverrides],
    );
};
