// (C) 2026 GoodData Corporation

import { type IdentifierRef, type ObjectType } from "../objRef/index.js";

/**
 * Object type that a catalog view can hold.
 *
 * @alpha
 */
export type CatalogViewObjectType = Extract<
    ObjectType,
    "attribute" | "computedAttribute" | "fact" | "measure" | "analyticalDashboard"
>;

/**
 * Active catalog view for the caller and the views the caller can switch to.
 *
 * @alpha
 */
export interface ICatalogViewResolution {
    /**
     * View that opens on the surface. Not set when no view applies; the surface then lists its objects
     * as it does without catalog views.
     */
    activeView?: ICatalogViewRoot;
    /**
     * Views that the caller can open on the surface, for a view switcher. Contains the active view.
     */
    availableViews: ICatalogViewOption[];
}

/**
 * Folder in a catalog view tree.
 *
 * @alpha
 */
export interface ICatalogViewFolder {
    ref: IdentifierRef;
    title: string;
    items: CatalogViewNode[];
}

/**
 * Root folder of a catalog view.
 *
 * @alpha
 */
export interface ICatalogViewRoot extends ICatalogViewFolder {
    /**
     * When true, the surface shows the visible objects that are in no folder of the view in a catch-all
     * folder. When false, the surface does not show these objects.
     */
    catchAll: boolean;
}

/**
 * Catalog object placed in a catalog view tree.
 *
 * @alpha
 */
export interface ICatalogViewObject {
    ref: Required<IdentifierRef>;
}

/**
 * Node of a catalog view tree.
 *
 * @alpha
 */
export type CatalogViewNode = ICatalogViewFolder | ICatalogViewObject;

/**
 * Catalog view that the caller can switch to.
 *
 * @alpha
 */
export interface ICatalogViewOption {
    ref: IdentifierRef;
    title: string;
}
