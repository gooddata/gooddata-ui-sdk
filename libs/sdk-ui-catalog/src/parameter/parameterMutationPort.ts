// (C) 2026 GoodData Corporation

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import {
    type IParameterMetadataObjectDefinition,
    type ObjRef,
    idRef,
    serializeObjRef,
} from "@gooddata/sdk-model";
import { _groupBy } from "@gooddata/util";

import type { IAsCodeMutationPort, IAsCodeReference } from "../asCode/descriptor.js";
import { convertParameterToCatalogItem } from "../catalogItem/converter.js";
import {
    createParameterCatalogItem,
    deleteParameterCatalogItem,
    updateParameterCatalogItem,
} from "../catalogItem/query.js";
import type { ICatalogItemParameter } from "../catalogItem/types.js";

/**
 * A parameter's YAML round-trips 1:1 to its definition, so the editor works directly off the catalog
 * item (see the descriptor's `editSeed`) — there is no `load`.
 * @internal
 */
export type IParameterMutationPort = IAsCodeMutationPort<
    IParameterMetadataObjectDefinition,
    ICatalogItemParameter
>;

/**
 * Objects that reference a parameter directly. A filter context counts as the objects that use it.
 * @internal
 */
export async function listParameterReferences(
    backend: IAnalyticalBackend,
    workspace: string,
    item: ICatalogItemParameter,
): Promise<IAsCodeReference[]> {
    const root = idRef(item.identifier, "parameter");
    const { nodes, edges } = await backend
        .workspace(workspace)
        .references()
        .getReferences(root, { direction: "up" });
    const edgesByFrom = _groupBy(edges, (edge) => serializeObjRef(edge.from));
    const usersOf = (ref: ObjRef) => (edgesByFrom[serializeObjRef(ref)] ?? []).map((edge) => edge.to);
    const dependents = usersOf(root).flatMap((ref) => (ref.type === "filterContext" ? usersOf(ref) : [ref]));
    const dependentKeys = new Set(dependents.map(serializeObjRef));
    return nodes
        .filter((node) => dependentKeys.has(serializeObjRef(node)))
        .map(({ identifier, type, title }) => ({ identifier, type, title }));
}

/**
 * @internal
 */
export function createParameterMutationAdapter(
    backend: IAnalyticalBackend,
    workspace: string,
): IParameterMutationPort {
    return {
        async create(definition) {
            const savedParameter = await createParameterCatalogItem(backend, workspace, definition);
            return convertParameterToCatalogItem(savedParameter);
        },
        async update(base, definition) {
            // Identity is authoritative from the base the editor started from, never from the editable
            // YAML — a hand-edited `id` must not retarget the update to a different parameter.
            const identity = base.id;
            if (identity === undefined) {
                throw new Error("Cannot update a parameter without an identity.");
            }
            if (definition.id !== undefined && definition.id !== identity) {
                throw new Error("A parameter's identity cannot be changed during an update.");
            }
            // The parsed definition is the complete new state (1:1 round-trip); only its identity is pinned.
            const savedParameter = await updateParameterCatalogItem(backend, workspace, {
                ...definition,
                id: identity,
            });
            return convertParameterToCatalogItem(savedParameter);
        },
        async delete(ref) {
            await deleteParameterCatalogItem(backend, workspace, ref);
        },
    };
}
