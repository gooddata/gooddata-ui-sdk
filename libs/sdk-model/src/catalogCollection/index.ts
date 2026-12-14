// (C) 2026 GoodData Corporation

import { type IdentifierRef, type ObjectType } from "../objRef/index.js";

/**
 * Object type that a catalog collection can hold.
 *
 * @alpha
 */
export type CatalogCollectionObjectType = Extract<
    ObjectType,
    "attribute" | "computedAttribute" | "fact" | "measure" | "analyticalDashboard"
>;

/**
 * Active catalog collection for the caller and the collections the caller can switch to.
 *
 * @alpha
 */
export interface ICatalogCollectionResolution {
    /**
     * Collection that opens on the surface. Not set when no collection applies; the surface then lists its objects
     * as it does without catalog collections.
     */
    activeCollection?: ICatalogCollectionRoot;
    /**
     * Collections that the caller can open on the surface, for a collection switcher. Contains the active collection.
     */
    availableCollections: ICatalogCollectionOption[];
}

/**
 * Folder in a catalog collection tree.
 *
 * @alpha
 */
export interface ICatalogCollectionFolder<
    TObject extends ICatalogCollectionObject = ICatalogCollectionObject,
> {
    ref: IdentifierRef;
    title: string;
    items: CatalogCollectionNode<TObject>[];
}

/**
 * Root folder of a catalog collection.
 *
 * @alpha
 */
export interface ICatalogCollectionRoot extends ICatalogCollectionFolder {
    /**
     * When true, the surface shows the visible objects that are in no folder of the collection in a catch-all
     * folder. When false, the surface does not show these objects.
     */
    catchAll: boolean;
}

/**
 * Catalog object placed in a catalog collection tree.
 *
 * @alpha
 */
export interface ICatalogCollectionObject {
    ref: Required<IdentifierRef>;
}

/**
 * Node of a catalog collection tree.
 *
 * @alpha
 */
export type CatalogCollectionNode<TObject extends ICatalogCollectionObject = ICatalogCollectionObject> =
    | ICatalogCollectionFolder<TObject>
    | TObject;

/**
 * Type guard for a folder node of a catalog collection tree.
 *
 * @alpha
 */
export function isCatalogCollectionFolder<TObject extends ICatalogCollectionObject>(
    node: CatalogCollectionNode<TObject>,
): node is ICatalogCollectionFolder<TObject> {
    return "items" in node;
}

/**
 * Catalog collection that the caller can switch to.
 *
 * @alpha
 */
export interface ICatalogCollectionOption {
    ref: IdentifierRef;
    title: string;
}
