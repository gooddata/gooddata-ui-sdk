// (C) 2026 GoodData Corporation

import {
    type AccessGranularPermission,
    type IAvailableAccessGrantee,
    type IGranularAccessGrantee,
    type IObjectAccessList,
    type ObjRef,
    type ObjectPermissionsObjectKind,
} from "@gooddata/sdk-model";

/**
 * Identifies an object whose access is being managed. The `kind` lets the backend
 * route to the right endpoint without an extra lookup to resolve the ref.
 *
 * @alpha
 */
export interface IObjectPermissionsObject {
    readonly kind: ObjectPermissionsObjectKind;
    readonly ref: ObjRef;
}

/**
 * Selects one page of the candidates that
 * {@link IWorkspaceObjectPermissionsService.getAvailableAssignees} returns.
 *
 * @alpha
 */
export interface IAvailableAssigneesQueryOptions {
    /**
     * The kind of candidates to return: users or user groups. Each kind is paged on its own.
     */
    readonly type: IAvailableAccessGrantee["type"];

    /**
     * Returns only the candidates that match this text, case ignored: users by name, email
     * or ID, user groups by name. Leading and trailing spaces are ignored. Omit or leave
     * empty to match all of them.
     */
    readonly search?: string;

    /**
     * The zero-based page to return. Defaults to 0. The backend sets the page size.
     */
    readonly page?: number;
}

/**
 * One page of the candidates that {@link IWorkspaceObjectPermissionsService.getAvailableAssignees}
 * returns.
 *
 * @alpha
 */
export interface IAvailableAssigneesPage {
    /**
     * The candidates on this page. The current user is not included.
     */
    readonly items: IAvailableAccessGrantee[];

    /**
     * True when a later page holds more candidates.
     */
    readonly hasNextPage: boolean;
}

/**
 * Reads and updates who has access to a single catalog object. The grantee
 * types are shared with the dashboard share service so the same UI primitives
 * work for both flows.
 *
 * @alpha
 */
export interface IWorkspaceObjectPermissionsService {
    /**
     * Returns the current list of grants for the given object.
     *
     * @param target - the object whose access to read
     */
    getAccessList(target: IObjectPermissionsObject): Promise<IObjectAccessList>;

    /**
     * Returns what the current user may do with the given object, from every source the backend
     * resolves: their own grants, their user groups, parent workspaces and workspace permissions.
     *
     * @param target - the object whose permissions to read
     */
    getPermissionsForCurrentUser(target: IObjectPermissionsObject): Promise<AccessGranularPermission[]>;

    /**
     * Applies the given grants. Grantees not included in `grantees` are left
     * unchanged; a grantee with an empty `permissions` array is removed.
     *
     * @param target - the object whose access to change
     * @param grantees - grants to apply
     */
    manageObjectPermissions(
        target: IObjectPermissionsObject,
        grantees: IGranularAccessGrantee[],
    ): Promise<void>;

    /**
     * Returns one page of the users or the user groups in the workspace that can be granted
     * access, searched on the backend. Excludes the current user. Whether organization admins
     * are excluded depends on the backend.
     *
     * Candidates come from the workspace, so some object types narrow them further and the
     * rest fall back to the workspace listing.
     *
     * @param target - the object being shared, for backends that can narrow to it. Omit
     *  when there is no object yet.
     * @param options - the kind, search text and page; see {@link IAvailableAssigneesQueryOptions}
     */
    getAvailableAssignees(
        target: IObjectPermissionsObject | undefined,
        options: IAvailableAssigneesQueryOptions,
    ): Promise<IAvailableAssigneesPage>;
}
