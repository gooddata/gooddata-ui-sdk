// (C) 2025-2026 GoodData Corporation

import type { GenAIObjectType } from "@gooddata/sdk-model";

import type { ObjectType } from "./types.js";

/**
 * The semantic search types for each catalog ObjectType.
 */
export const GEN_AI_OBJECT_TYPES: Record<ObjectType, GenAIObjectType[]> = {
    analyticalDashboard: ["dashboard"],
    insight: ["visualization"],
    measure: ["metric"],
    parameter: ["parameter"],
    // not indexed for semantic search
    computedAttribute: [],
    fact: ["fact"],
    attribute: ["attribute"],
    dataSet: ["dataset", "date"],
    document: ["document"],
};

/**
 * Maps the GenAIObjectType to the catalog ObjectType.
 */
export function mapObjectType(type: GenAIObjectType): ObjectType {
    if (type === "dashboard") {
        return "analyticalDashboard";
    }
    if (type === "visualization") {
        return "insight";
    }
    if (type === "metric") {
        return "measure";
    }
    if (type === "dataset" || type === "date") {
        return "dataSet";
    }
    if (type === "label") {
        return "attribute";
    }
    return type as ObjectType;
}
