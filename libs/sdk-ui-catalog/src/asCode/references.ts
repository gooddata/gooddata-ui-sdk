// (C) 2026 GoodData Corporation

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import type { IdentifierRef, ObjectType } from "@gooddata/sdk-model";

import type { IAsCodeReference } from "./descriptor.js";

/**
 * @internal
 */
export interface IListDependentObjectsOptions {
    /**
     * Object types to leave out of the result, e.g. internal objects already represented in the list
     * by the object that owns them.
     */
    excludeTypes?: ObjectType[];
}

/**
 * Every object that depends on the given object, directly or through other objects, read from the
 * workspace dependency graph in one call. The graph covers all dependent types (including documents
 * and other computed attributes), so a usage check does not have to query each type separately.
 * @internal
 */
export async function listDependentObjects(
    backend: IAnalyticalBackend,
    workspace: string,
    root: IdentifierRef,
    options: IListDependentObjectsOptions = {},
): Promise<IAsCodeReference[]> {
    const excludeTypes = new Set(options.excludeTypes);
    const { nodes } = await backend
        .workspace(workspace)
        .references()
        .getReferences(root, { direction: "up" });
    return nodes
        .filter((node) => !node.isRoot && !(node.type && excludeTypes.has(node.type)))
        .map(({ isRoot: _isRoot, ...reference }) => reference);
}
