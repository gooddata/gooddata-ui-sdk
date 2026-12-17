// (C) 2019-2026 GoodData Corporation

import { describe, expect, it } from "vitest";

import { type IInsightDefinition, type IMeasure, idRef } from "@gooddata/sdk-model";
import { BucketNames } from "@gooddata/sdk-ui";

import { type IVisualizationProperties } from "../../../interfaces/Visualization.js";

import { countBucketItems, countItemsOnAxes } from "./insightIntrospection.js";

const createMeasure = (localIdentifier: string): IMeasure => ({
    measure: {
        localIdentifier,
        definition: {
            measureDefinition: {
                item: idRef(localIdentifier),
            },
        },
    },
});

const createMeasures = (localIdentifiers: string[]) => localIdentifiers.map(createMeasure);

describe("countItemsOnAxesInMdObject", () => {
    it("should return number of items in buckets", () => {
        const insight: IInsightDefinition = {
            insight: {
                filters: [],
                properties: {},
                sorts: [],
                title: "My Insight",
                visualizationUrl: "vcId",
                buckets: [
                    { localIdentifier: BucketNames.VIEW, items: new Array(2) },
                    { localIdentifier: BucketNames.MEASURES, items: createMeasures(["m1", "m2", "m3"]) },
                    {
                        localIdentifier: BucketNames.SECONDARY_MEASURES,
                        items: createMeasures(["m1", "m2", "m3", "m4"]),
                    },
                ],
            },
        };
        const result = countBucketItems(insight);
        expect(result).toEqual({
            viewByItemCount: 2,
            measureItemCount: 3,
            secondaryMeasureItemCount: 4,
        });
    });
});

describe("countItemsOnAxes", () => {
    it("should return number of items on axes of column chart", () => {
        const insight: IInsightDefinition = {
            insight: {
                filters: [],
                properties: {},
                sorts: [],
                title: "My Insight",
                visualizationUrl: "vcId",
                buckets: [
                    { localIdentifier: BucketNames.VIEW, items: new Array(2) },
                    { localIdentifier: BucketNames.MEASURES, items: createMeasures(["m1", "m2", "m3"]) },
                ],
            },
        };
        const controls: IVisualizationProperties = {
            secondary_yaxis: {
                measures: new Array(1),
            },
        };
        const result = countItemsOnAxes("column", controls, insight);
        expect(result).toEqual({
            xaxis: 2,
            yaxis: 2,
            secondary_yaxis: 1,
        });
    });

    it("should return number of items on axes of bar chart", () => {
        const insight: IInsightDefinition = {
            insight: {
                filters: [],
                properties: {},
                sorts: [],
                title: "My Insight",
                visualizationUrl: "vcId",
                buckets: [
                    { localIdentifier: BucketNames.VIEW, items: new Array(2) },
                    { localIdentifier: BucketNames.MEASURES, items: createMeasures(["m1", "m2", "m3"]) },
                ],
            },
        };
        const controls: IVisualizationProperties = {
            secondary_xaxis: {
                measures: new Array(2),
            },
        };
        const result = countItemsOnAxes("bar", controls, insight);
        expect(result).toEqual({
            yaxis: 2,
            xaxis: 1,
            secondary_xaxis: 2,
        });
    });

    it("should return number of items on axes of combo chart", () => {
        const insight: IInsightDefinition = {
            insight: {
                filters: [],
                properties: {},
                sorts: [],
                title: "My Insight",
                visualizationUrl: "vcId",
                buckets: [
                    { localIdentifier: BucketNames.VIEW, items: new Array(2) },
                    { localIdentifier: BucketNames.MEASURES, items: createMeasures(["m1", "m2", "m3"]) },
                    {
                        localIdentifier: BucketNames.SECONDARY_MEASURES,
                        items: createMeasures(["m1", "m2", "m3", "m4"]),
                    },
                ],
            },
        };

        const controls: IVisualizationProperties = {
            secondary_yaxis: {
                measures: new Array(4),
            },
        };
        const result = countItemsOnAxes("combo", controls, insight);
        expect(result).toEqual({
            xaxis: 2,
            yaxis: 3,
            secondary_yaxis: 4,
        });
    });
});
