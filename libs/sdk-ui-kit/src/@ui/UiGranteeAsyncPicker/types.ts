// (C) 2026 GoodData Corporation

import { type ObjRef } from "@gooddata/sdk-model";

import { type GranteeAvatarKind } from "../UiGranteeAvatar/UiGranteeAvatar.js";
import { type PermissionMenuLevel } from "../UiPermissionMenu/UiPermissionMenu.js";

/**
 * One pickable user or group entry.
 *
 * @internal
 */
export interface IUiGranteeAsyncOption {
    /** Stable identifier — used as the React key and as the value passed to `onAdd`. */
    id: string;
    /** Backend ref of the user/group, carried through selection so the consumer can
     * write the grant against the exact ref (preserves Uri-vs-Id; `id` is a lossy
     * serialization). */
    ref: ObjRef;
    /** Avatar variant. */
    kind: GranteeAvatarKind;
    /** Display name shown on the row. */
    name: string;
    /** Optional email subline (users only). */
    email?: string;
}

/**
 * A previously-picked grantee with its current permission level.
 *
 * @internal
 */
export interface IUiPickedGrantee extends IUiGranteeAsyncOption {
    /** Permission level chosen for this grantee. Drives the row's permission menu trigger label. */
    permissionLevel: PermissionMenuLevel;
    /**
     * Label scope chosen for this grantee, as ids of the picker's `labels`.
     * `undefined` means every label — the untouched default, so a consumer that
     * offers no label picker never has to populate it.
     */
    labelIds?: ReadonlyArray<string>;
}

/**
 * One page of users or of groups, as the consumer's loader returns it.
 *
 * @internal
 */
export interface IUiGranteeAsyncPage {
    /**
     * All matches on this page, in backend order. Do not leave out grantees to hide: give
     * their ids to the picker instead, so it can tell "nothing matches" from "everything
     * that matches is hidden".
     */
    options: IUiGranteeAsyncOption[];
    /** True when a later page holds more matches. */
    hasNextPage: boolean;
}

/**
 * Loads one page of users (`kind` "user") or of groups (`kind` "group") that match `search`.
 * `page` starts at 0.
 *
 * @internal
 */
export type UiGranteeAsyncPageLoader = (
    kind: GranteeAvatarKind,
    search: string,
    page: number,
) => Promise<IUiGranteeAsyncPage>;
