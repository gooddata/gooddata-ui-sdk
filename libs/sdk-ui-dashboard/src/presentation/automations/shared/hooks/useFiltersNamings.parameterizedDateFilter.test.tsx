// (C) 2026 GoodData Corporation

import { type ReactNode } from "react";

import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
    type FilterContextItem,
    type IDateRangeParameterMetadataObject,
    idRef,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { IntlWrapper } from "../../../localization/IntlWrapper.js";
import {
    AutomationsContextProvider,
    type IAutomationsContextValue,
} from "../../contexts/AutomationsContext.js";
import { AUTOMATIONS_CONTEXT } from "../../tests/shared.test.helpers.js";

import { useFiltersNamings } from "./useFiltersNamings.js";

const period = idRef("lastQuarter", "parameter");
const closed = idRef("closed", "dataSet");

const lastQuarter: IDateRangeParameterMetadataObject = {
    type: "parameter",
    definition: { type: "DATE_RANGE", defaultValue: { granularity: "GDC.time.quarter", from: "2026-01" } },
    id: "lastQuarter",
    ref: period,
    uri: "/parameters/lastQuarter",
    title: "Last quarter",
    description: "",
    production: true,
    deprecated: false,
    unlisted: false,
};

function namingsOf(filters: FilterContextItem[], context: Partial<IAutomationsContextValue> = {}) {
    const value: IAutomationsContextValue = {
        ...AUTOMATIONS_CONTEXT,
        ...context,
        parameters: {
            ...AUTOMATIONS_CONTEXT.parameters,
            dateRangeCatalog: [lastQuarter],
            ...context.parameters,
        },
    };
    const wrapper = ({ children }: { children: ReactNode }) => (
        <IntlWrapper>
            <AutomationsContextProvider value={value}>{children}</AutomationsContextProvider>
        </IntlWrapper>
    );

    return renderHook(() => useFiltersNamings(filters), { wrapper }).result.current;
}

describe("useFiltersNamings of a parameterized date filter", () => {
    it("names the common one by the date filter title and the period", () => {
        const [naming] = namingsOf([
            newDashboardParameterizedDateFilter(period, { localIdentifier: "commonFilter" }),
        ]);

        expect(naming).toEqual({
            type: "dateFilter",
            common: true,
            all: false,
            id: "commonFilter",
            title: "Date range",
            subtitle: "Last quarter",
        });
    });

    it("names the dimensioned one by its date data set and the period", () => {
        // The list gets an implicit All time common date filter in front, as it has none of its own.
        const [, naming] = namingsOf(
            [
                newDashboardParameterizedDateFilter(period, {
                    dataSet: closed,
                    localIdentifier: "closedFilter",
                }),
            ],
            {
                catalogDateDatasets: [
                    {
                        type: "dateDataset",
                        dataSet: {
                            type: "dataSet",
                            id: "closed",
                            ref: closed,
                            uri: "/dataSets/closed",
                            title: "Date (Closed)",
                            description: "",
                            production: true,
                            deprecated: false,
                            unlisted: false,
                        },
                        dateAttributes: [],
                        relevance: 0,
                    },
                ],
            },
        );

        expect(naming).toMatchObject({
            type: "dateFilter",
            id: "closedFilter",
            title: "Date (Closed)",
            subtitle: "Last quarter",
            dataSet: closed,
        });
    });

    it("falls back to the parameter identifier when the catalog does not hold the period", () => {
        const [naming] = namingsOf(
            [newDashboardParameterizedDateFilter(period, { localIdentifier: "commonFilter" })],
            { parameters: { ...AUTOMATIONS_CONTEXT.parameters, dateRangeCatalog: [] } },
        );

        expect(naming).toMatchObject({ subtitle: "lastQuarter" });
    });
});
