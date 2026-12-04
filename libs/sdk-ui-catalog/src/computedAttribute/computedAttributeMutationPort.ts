// (C) 2026 GoodData Corporation

import type { IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import {
    type IComputedAttributeMetadataObject,
    type IComputedAttributeMetadataObjectDefinition,
    idRef,
    isComputedAttributeMetadataObject,
} from "@gooddata/sdk-model";

import type { IAsCodeMutationPort, IAsCodeReference } from "../asCode/descriptor.js";
import { listDependentObjects } from "../asCode/references.js";
import type { ServerIdentity } from "../asCode/serverIdentity.js";
import { convertComputedAttributeToCatalogItem } from "../catalogItem/converter.js";
import type { ICatalogItemComputedAttribute } from "../catalogItem/types.js";

/**
 * @internal
 */
export type IComputedAttributeMutationPort = IAsCodeMutationPort<
    IComputedAttributeMetadataObjectDefinition,
    ICatalogItemComputedAttribute
>;

// `id` is definition-expressible yet server-owned: the update targets by it, so a hand-edited id must not retarget it.
function pickComputedAttributeIdentity(
    computedAttribute: IComputedAttributeMetadataObject,
): ServerIdentity<IComputedAttributeMetadataObject, IComputedAttributeMetadataObjectDefinition> &
    Pick<IComputedAttributeMetadataObject, "id"> {
    const { id, ref, uri, created, updated, createdBy, updatedBy, certification, displayForms } =
        computedAttribute;
    return { id, ref, uri, created, updated, createdBy, updatedBy, certification, displayForms };
}

/** Fetches the full computed attribute for editing (the catalog item carries no MAQL). @internal */
export function loadComputedAttribute(
    backend: IAnalyticalBackend,
    workspace: string,
    item: ICatalogItemComputedAttribute,
): Promise<IComputedAttributeMetadataObjectDefinition> {
    return backend
        .workspace(workspace)
        .computedAttributes()
        .getComputedAttribute(idRef(item.identifier, "computedAttribute"));
}

/**
 * Objects that depend on a computed attribute: visualizations, metrics, other computed attributes,
 * data filters, dashboards and documents. @internal
 */
export function listComputedAttributeReferences(
    backend: IAnalyticalBackend,
    workspace: string,
    item: ICatalogItemComputedAttribute,
): Promise<IAsCodeReference[]> {
    // A dashboard's filter context is internal to it; the dashboard itself is listed already.
    return listDependentObjects(backend, workspace, idRef(item.identifier, "computedAttribute"), {
        excludeTypes: ["filterContext"],
    });
}

/**
 * @internal
 */
export function createComputedAttributeMutationAdapter(
    backend: IAnalyticalBackend,
    workspace: string,
): IComputedAttributeMutationPort {
    const computedAttributes = () => backend.workspace(workspace).computedAttributes();
    return {
        async create(definition) {
            // create is the only write that can return permissions, and the new computed attribute
            // is opened straight from its result
            const saved = await computedAttributes().createComputedAttribute(definition, {
                loadPermissions: true,
            });
            return convertComputedAttributeToCatalogItem(saved);
        },
        async update(base, definition) {
            if (!isComputedAttributeMetadataObject(base)) {
                throw new Error(
                    "Computed attribute update requires the loaded object as base, not a bare definition.",
                );
            }
            // Definition is authoritative (already reconciled); base fills only non-definition fields, and the server-identity pick wins.
            const saved = await computedAttributes().updateComputedAttribute({
                ...base,
                ...definition,
                ...pickComputedAttributeIdentity(base),
            });
            return convertComputedAttributeToCatalogItem(saved);
        },
        async delete(ref) {
            await computedAttributes().deleteComputedAttribute(idRef(ref.identifier, "computedAttribute"));
        },
    };
}
