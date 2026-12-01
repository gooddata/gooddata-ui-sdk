// (C) 2007-2026 GoodData Corporation

// @vitest-environment node

import { describe, expect, it } from "vitest";

import { ReferenceRecordings } from "@gooddata/reference-workspace";
import { type ScenarioRecording } from "@gooddata/sdk-backend-mockingbird";
import {
    type IAttributeDescriptor,
    attributeIdentifier,
    measureIdentifier,
    uriRef,
} from "@gooddata/sdk-model";
import { DefaultColorPalette, HeaderPredicates } from "@gooddata/sdk-ui";
import { type ChartFillType } from "@gooddata/sdk-ui-vis-commons";

import { recordedDataFacade } from "../../../testUtils/recordings.fixture.js";
import { type IUnwrappedAttributeHeadersWithItems } from "../../typings/mess.js";
import { MeasureColorStrategy } from "../_chartColoring/measure.js";
import { getMVSForViewByTwoAttributes } from "../_util/chartOptions.test.helpers.js";

import { getDrillableSeries } from "./chartDrilling.js";
import { getSeries } from "./chartSeries.js";
import { getCategoriesForTwoAttributes } from "./extendedStackingChartOptions.js";

describe("getCategoriesForTwoAttributes", () => {
    const attributeDescriptor: IAttributeDescriptor["attributeHeader"] = {
        uri: "uri",
        identifier: "identifier",
        localIdentifier: "localIdentifier",
        name: "name",
        ref: uriRef("uri"),
        formOf: {
            uri: "uri",
            identifier: "identifier",
            ref: uriRef("uri"),
            name: "name",
        },
    } as IAttributeDescriptor["attributeHeader"];

    it("should return categories for two attributes", () => {
        const viewByAttribute: IUnwrappedAttributeHeadersWithItems = {
            ...attributeDescriptor,
            items: [
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=1",
                        name: "Won",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=2",
                        name: "Lost",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=1",
                        name: "Won",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=2",
                        name: "Lost",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=2",
                        name: "Lost",
                    },
                },
            ],
        };
        const viewByParentAttribute: IUnwrappedAttributeHeadersWithItems = {
            ...attributeDescriptor,
            items: [
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=1",
                        name: "Direct Sales",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=1",
                        name: "Direct Sales",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=2",
                        name: "Inside Sales",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=2",
                        name: "Inside Sales",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=3",
                        name: "Common Sales",
                    },
                },
            ],
        };

        const categories = getCategoriesForTwoAttributes(
            viewByAttribute,
            viewByParentAttribute,
            "empty value",
        );
        expect(categories).toEqual([
            {
                name: "Direct Sales",
                categories: ["Won", "Lost"],
            },
            {
                name: "Inside Sales",
                categories: ["Won", "Lost"],
            },
            {
                name: "Common Sales",
                categories: ["Lost"],
            },
        ]);
    });

    it("should return categories when attribute names have numerical values", () => {
        const viewByAttribute: IUnwrappedAttributeHeadersWithItems = {
            ...attributeDescriptor,
            items: [
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=1",
                        name: "Jack",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=2",
                        name: "David",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/5/elements?id=3",
                        name: "Ben",
                    },
                },
            ],
        };
        const viewByParentAttribute: IUnwrappedAttributeHeadersWithItems = {
            ...attributeDescriptor,
            items: [
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=3",
                        name: "3",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=2",
                        name: "2",
                    },
                },
                {
                    attributeHeaderItem: {
                        uri: "/gdc/md/storybook/obj/4/elements?id=1",
                        name: "1",
                    },
                },
            ],
        };

        const categories = getCategoriesForTwoAttributes(
            viewByAttribute,
            viewByParentAttribute,
            "empty value",
        );
        expect(categories).toEqual([
            {
                name: "3",
                categories: ["Jack"],
            },
            {
                name: "2",
                categories: ["David"],
            },
            {
                name: "1",
                categories: ["Ben"],
            },
        ]);
    });

    it("should return empty category", () => {
        const viewByAttribute: IUnwrappedAttributeHeadersWithItems = {
            ...attributeDescriptor,
            items: [],
        };
        const viewByParentAttribute: IUnwrappedAttributeHeadersWithItems = {
            ...attributeDescriptor,
            items: [],
        };
        const categories = getCategoriesForTwoAttributes(
            viewByAttribute,
            viewByParentAttribute,
            "empty value",
        );
        expect(categories).toHaveLength(0);
    });
});

describe("getDrillableSeriesWithParentAttribute", () => {
    describe.each<[ChartFillType]>([["solid"], ["outline"], ["pattern"]])(
        "%s chart fill",
        (chartFill: ChartFillType) => {
            const dv = recordedDataFacade(
                ReferenceRecordings.Scenarios.BarChart
                    .TwoMeasuresWithTwoViewBy as unknown as ScenarioRecording,
            );
            const { measureGroup, viewByAttribute, viewByParentAttribute, stackByAttribute } =
                getMVSForViewByTwoAttributes(dv);
            const type = "column";
            const metricColorStrategy = new MeasureColorStrategy(
                DefaultColorPalette,
                undefined,
                viewByAttribute,
                stackByAttribute,
                dv,
            );
            const seriesWithoutDrillability = getSeries(
                dv,
                measureGroup,
                viewByAttribute,
                undefined,
                stackByAttribute,
                type,
                metricColorStrategy,
                "empty value",
                undefined,
                { type: chartFill },
            );

            const attributes = dv.def().attributes();
            const measures = dv.def().measures();

            const a0id = attributeIdentifier(attributes[0]);
            const a1id = attributeIdentifier(attributes[1]);
            const m0id = measureIdentifier(measures[0]);

            it.each([
                ["parent attribute", [a0id]],
                ["child attribute", [a1id]],
                ["measure", [m0id]],
                ["parent and child attributes", [a0id, a1id]],
                ["parent attribute and measure", [a0id, m0id]],
            ])(
                'should return 3 drill items with "%s" configured',
                (_desc: string, itemIds: (string | undefined)[]) => {
                    const drillableItems = itemIds.map((id) => HeaderPredicates.identifierMatch(id!));
                    const drillableMeasuresSeriesData = getDrillableSeries(
                        dv,
                        seriesWithoutDrillability,
                        drillableItems,
                        [viewByAttribute, viewByParentAttribute],
                        stackByAttribute,
                        type,
                    );

                    expect(drillableMeasuresSeriesData[0].data[0].drillIntersection).toMatchSnapshot();
                },
            );
        },
    );
});
