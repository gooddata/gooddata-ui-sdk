// (C) 2026 GoodData Corporation

import {
    type DateRangeParameterValue,
    type JsonApiParameterOut,
    type JsonApiParameterOutWithLinks,
    type JsonApiUserIdentifierOutWithLinks,
    type StringConstraints,
} from "@gooddata/api-client-tiger";
import { NotSupported } from "@gooddata/sdk-backend-spi";
import {
    type IDateRangeParameterPeriod,
    type IParameterDefinition,
    type IParameterMetadataObject,
    type IStringParameterConstraints,
    idRef,
} from "@gooddata/sdk-model";

import { toSdkDateRangeParameterGranularity } from "../shared/dateRangeParameterGranularity.js";

import { isInheritedObject } from "./ObjectInheritance.js";
import { convertUserIdentifier } from "./UsersConverter.js";

export function convertParameter(
    parameter: JsonApiParameterOut | JsonApiParameterOutWithLinks,
    included: JsonApiUserIdentifierOutWithLinks[] = [],
): IParameterMetadataObject {
    const definition = convertParameterDefinition(parameter.attributes.definition);
    if (definition === undefined) {
        // A newer backend can send a parameter type or granularity this SDK version doesn't know.
        throw new NotSupported(
            `Parameter "${parameter.id}" of type "${parameter.attributes.definition.type}" has a definition this SDK version does not support.`,
        );
    }
    const links = "links" in parameter ? parameter.links : undefined;
    return {
        id: parameter.id,
        uri: links?.self ?? "",
        ref: idRef(parameter.id, "parameter"),
        type: "parameter",
        title: parameter.attributes.title ?? "",
        description: parameter.attributes.description ?? "",
        tags: parameter.attributes.tags ?? [],
        production: true,
        deprecated: false,
        unlisted: false,
        isLocked: isInheritedObject(parameter),
        definition,
        areRelationsValid: parameter.attributes.areRelationsValid,
        created: parameter.attributes.createdAt ?? undefined,
        updated: parameter.attributes.modifiedAt ?? undefined,
        createdBy: convertUserIdentifier(parameter.relationships?.createdBy, included),
        updatedBy: convertUserIdentifier(parameter.relationships?.modifiedBy, included),
    };
}

function convertParameterDefinition(
    definition: JsonApiParameterOutWithLinks["attributes"]["definition"],
): IParameterDefinition | undefined {
    const { type } = definition;
    switch (type) {
        case "NUMBER":
            return {
                type: "NUMBER",
                defaultValue: definition.defaultValue,
                ...(definition.constraints ? { constraints: definition.constraints } : {}),
            };
        case "STRING":
            return {
                type: "STRING",
                defaultValue: definition.defaultValue,
                ...(definition.constraints
                    ? { constraints: convertStringConstraints(definition.constraints) }
                    : {}),
            };
        case "DATE_RANGE": {
            const defaultValue = convertDateRangePeriod(definition.defaultValue);
            return defaultValue === undefined ? undefined : { type: "DATE_RANGE", defaultValue };
        }
        default:
            return unknownParameterType(type);
    }
}

// never keeps the switch exhaustive.
function unknownParameterType(_type: never) {
    return undefined;
}

function convertDateRangePeriod({
    granularity,
    ...ends
}: DateRangeParameterValue): IDateRangeParameterPeriod | undefined {
    const sdkGranularity = toSdkDateRangeParameterGranularity(granularity);
    return sdkGranularity === undefined ? undefined : { granularity: sdkGranularity, ...ends };
}

function convertStringConstraints(constraints: StringConstraints): IStringParameterConstraints {
    const { allowedValues, ...otherConstraints } = constraints;
    return {
        ...otherConstraints,
        ...(allowedValues && allowedValues.length > 0 ? { allowedValues } : {}),
    };
}
