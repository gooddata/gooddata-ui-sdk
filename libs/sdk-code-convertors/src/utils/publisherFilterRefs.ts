// (C) 2026 GoodData Corporation

import { mapObjectsDeep } from "./mapObjectsDeep.js";
import { isModelRef, isStoredRefV3 } from "./publisherRefs.js";
import {
    isTigerIdCompatibleObjectType,
    isTigerIdType,
    objectTypeToTigerIdType,
    tigerIdTypeToObjectType,
} from "./tigerObjectTypes.js";

/**
 * A document stores its filters as the model holds them, while the convertor that writes and reads
 * them is the dashboard's, which works on what the declarative API sends. The two agree on every
 * field but one: how an object is referenced. The model names it by a type of its own and carries
 * the id beside it, the API nests the two and names the object as the document's prefixes do.
 *
 * Only the references are translated, so a field added to either shape needs nothing here.
 */

/**
 * Every reference the value holds, named the way the document names the object.
 *
 * @internal
 */
export function referencesAsWritten<T>(value: T): T {
    return mapObjectsDeep(value, (node) => {
        if (!isModelRef(node) || !isTigerIdCompatibleObjectType(node.type)) {
            return undefined;
        }
        return { ...node, type: objectTypeToTigerIdType[node.type] };
    }) as T;
}

/**
 * Every reference the value holds, back in the shape and under the type the model stores.
 *
 * @internal
 */
export function referencesAsStored<T>(value: T): T {
    return mapObjectsDeep(value, (node) => {
        if (!isStoredRefV3(node)) {
            return undefined;
        }
        const { id, type } = node.identifier;
        return { identifier: id, type: isTigerIdType(type) ? tigerIdTypeToObjectType[type] : type };
    }) as T;
}
