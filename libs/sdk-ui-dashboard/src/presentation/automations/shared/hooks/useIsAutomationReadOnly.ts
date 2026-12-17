// (C) 2026 GoodData Corporation

import { type IAutomationMetadataObject } from "@gooddata/sdk-model";

import { useAutomationsContext } from "../../contexts/AutomationsContext.js";

/**
 * Whether an existing automation opens read-only: only a workspace manager or its creator may change it.
 *
 * @internal
 */
export function isAutomationReadOnly(
    automation: IAutomationMetadataObject | undefined,
    currentUserLogin: string | undefined,
    canManageWorkspace: boolean,
): boolean {
    if (!automation || canManageWorkspace) {
        return false;
    }
    const creatorLogin = automation.createdBy?.login;
    return !creatorLogin || creatorLogin !== currentUserLogin;
}

/**
 * {@link isAutomationReadOnly} for the current user of the automations context.
 *
 * @internal
 */
export function useIsAutomationReadOnly(automation: IAutomationMetadataObject | undefined): boolean {
    const { currentUser, features } = useAutomationsContext();
    return isAutomationReadOnly(automation, currentUser?.login, features.canManageWorkspace);
}
