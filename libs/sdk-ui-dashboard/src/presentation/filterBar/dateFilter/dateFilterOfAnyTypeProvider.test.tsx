// (C) 2026 GoodData Corporation

import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
    type IDashboardDateFilter,
    idRef,
    newAbsoluteDashboardDateFilter,
    newDashboardParameterizedDateFilter,
} from "@gooddata/sdk-model";

import { toDateFilterOfAnyTypeProvider } from "./dateFilterOfAnyTypeProvider.js";
import { type CustomDashboardDateFilterComponent, type IDashboardDateFilterProps } from "./types.js";

const CustomDateFilter: CustomDashboardDateFilterComponent = () => null;

describe("toDateFilterOfAnyTypeProvider", () => {
    const provider = vi.fn((_filter: IDashboardDateFilter) => CustomDateFilter);
    const converted = toDateFilterOfAnyTypeProvider(provider);

    it("asks the provider for the common date filter set to All time, which has no filter", () => {
        // @ts-expect-error -- the filter bar passes no filter for All time, which the provider type does not admit
        expect(converted(undefined)).toBeDefined();
    });

    it("asks the provider for a date filter of the old type", () => {
        expect(converted(newAbsoluteDashboardDateFilter("2026-01-01", "2026-01-31"))).toBeDefined();
    });

    it("returns no component for a period", () => {
        expect(converted(newDashboardParameterizedDateFilter(idRef("period", "parameter")))).toBeUndefined();
    });

    it("passes no periods to a component of the old type", () => {
        const received = vi.fn<(props: IDashboardDateFilterProps) => void>();
        const filter = newAbsoluteDashboardDateFilter("2026-01-01", "2026-01-31");
        const Component = toDateFilterOfAnyTypeProvider(() => (props: IDashboardDateFilterProps) => {
            received(props);
            return null;
        })(filter);
        if (!Component) {
            throw new Error("The provider returned no component.");
        }

        render(
            <Component
                filter={filter}
                workingFilter={undefined}
                onFilterChanged={vi.fn()}
                config={{
                    availableGranularities: [],
                    dateFilterOptions: {
                        allTime: { type: "allTime", localIdentifier: "ALL_TIME", visible: true },
                        periodPreset: [
                            {
                                type: "periodPreset",
                                localIdentifier: "period_last_month",
                                name: "Last month",
                                visible: true,
                                parameter: idRef("last_month", "parameter"),
                            },
                        ],
                    },
                }}
            />,
        );

        expect(received.mock.calls[0][0].config.dateFilterOptions).toEqual({
            allTime: { type: "allTime", localIdentifier: "ALL_TIME", visible: true },
        });
    });
});
