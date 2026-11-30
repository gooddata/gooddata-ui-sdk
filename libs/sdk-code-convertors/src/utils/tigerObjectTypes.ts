// (C) 2026 GoodData Corporation

import { type ObjectType } from "@gooddata/sdk-model";

/**
 * The sdk-model object type of each object type the tiger backend names in a reference.
 *
 * @alpha
 */
export const tigerIdTypeToObjectType = {
    attribute: "attribute",
    computedAttribute: "computedAttribute",
    metric: "measure",
    label: "displayForm",
    dataset: "dataSet",
    fact: "fact",
    prompt: "variable",
    analyticalDashboard: "analyticalDashboard",
    visualizationObject: "insight",
    filterContext: "filterContext",
    dashboardPlugin: "dashboardPlugin",
    parameter: "parameter",
    attributeHierarchy: "attributeHierarchy",
} as const satisfies Record<string, ObjectType>;

/**
 * An object type as the tiger backend names it in a reference.
 *
 * @alpha
 */
export type TigerIdType = keyof typeof tigerIdTypeToObjectType;

/**
 * An sdk-model object type that the tiger backend can reference.
 *
 * @alpha
 */
export type TigerIdCompatibleObjectType = (typeof tigerIdTypeToObjectType)[TigerIdType];

/**
 * The tiger type of each sdk-model object type the tiger backend can reference.
 *
 * @alpha
 */
export type ObjectTypeToTigerIdType = {
    [K in TigerIdType as (typeof tigerIdTypeToObjectType)[K]]: K;
};

/**
 * The inverse of {@link tigerIdTypeToObjectType}.
 *
 * @alpha
 */
export const objectTypeToTigerIdType = Object.fromEntries(
    // Sound to cast: the table's values are distinct, so inverting it loses no entry.
    Object.entries(tigerIdTypeToObjectType).map(([tigerType, objectType]) => [objectType, tigerType]),
) as ObjectTypeToTigerIdType;

/**
 * Whether the value is an object type as the tiger backend names it in a reference.
 *
 * @alpha
 */
export function isTigerIdType(value: unknown): value is TigerIdType {
    return typeof value === "string" && Object.hasOwn(tigerIdTypeToObjectType, value);
}

/**
 * Whether the value is an sdk-model object type that the tiger backend can reference.
 *
 * @alpha
 */
export function isTigerIdCompatibleObjectType(value: unknown): value is TigerIdCompatibleObjectType {
    return typeof value === "string" && Object.hasOwn(objectTypeToTigerIdType, value);
}
