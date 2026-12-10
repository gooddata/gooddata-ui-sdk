// (C) 2025-2026 GoodData Corporation

import { type ReactNode, createContext, useCallback, useContext, useState } from "react";

import { invariant } from "ts-invariant";

import {
    type IAutomationMetadataObject,
    type IUser,
    isAutomationUserGroupRecipient,
} from "@gooddata/sdk-model";
import { useBackend, useCancelablePromise, useWorkspace } from "@gooddata/sdk-ui";

import { type AutomationsScope, type IUserContextValue } from "./types.js";
import { useAutomationService } from "./useAutomationService.js";
import { deliversToRecipients } from "./utils.js";

const UserContext = createContext<IUserContextValue | null>(null);

interface IUserProviderProps {
    children: ReactNode;
    scope: AutomationsScope;
}

export function UserProvider({ children, scope }: IUserProviderProps) {
    const [currentUser, setCurrentUser] = useState<IUser | null>(null);
    const [canManageWorkspace, setCanManageWorkspace] = useState<boolean>(false);

    const backend = useBackend();
    const workspace = useWorkspace();
    const { promiseGetCurrentUser, promiseCanManageWorkspace } = useAutomationService(scope);

    useCancelablePromise(
        {
            promise: async () => promiseGetCurrentUser(),
            onSuccess: (result) => {
                setCurrentUser(result);
            },
            onError: (error) => {
                console.error(error);
            },
        },
        [backend],
    );

    useCancelablePromise(
        {
            promise: async () => promiseCanManageWorkspace(),
            onSuccess: (result) => {
                setCanManageWorkspace(result?.canManageProject ?? false);
            },
            onError: (error) => {
                console.error(error);
            },
        },
        [backend],
    );

    const hasSettings = !!backend && !!workspace;
    const { result: settings, status: settingsStatus } = useCancelablePromise(
        {
            promise: hasSettings
                ? async () => backend.workspace(workspace).settings().getSettingsForCurrentUser()
                : null,
            onError: (error) => {
                console.error(error);
            },
        },
        [backend, workspace],
    );
    const enableAutomationTrigger = settings?.enableAutomationTrigger ?? false;
    // A failed load counts as loaded, so the automations still load without the settings.
    const areSettingsLoaded = !hasSettings || settingsStatus === "success" || settingsStatus === "error";
    const isPartialRenderingEnabled =
        scope === "workspace" && (settings?.enableDashboardPartialRendering ?? false);
    const isMultipleAttachmentsEnabled = settings?.enableScheduledExportMultipleAttachments ?? false;

    // Compare by login since current user doesn't have id property,
    // login is the only property that is guaranteed to be unique for current user
    const isCurrentUserByLogin = useCallback(
        (userLogin?: string): boolean => {
            if (!currentUser?.login) {
                return false;
            }
            return currentUser.login === userLogin;
        },
        [currentUser?.login],
    );

    // Compare by email since recipient object doesn't have login property,
    // some recipients are only identified by email,
    // so current user and recipients can only be matched by email
    const isCurrentUserByEmail = useCallback(
        (userEmail: string | null | undefined): boolean => {
            if (!currentUser?.email) {
                return false;
            }
            return currentUser.email === userEmail;
        },
        [currentUser?.email],
    );

    const canManageAutomation = useCallback(
        (automation: IAutomationMetadataObject): boolean => {
            return (
                scope === "organization" ||
                canManageWorkspace ||
                isCurrentUserByLogin(automation.createdBy?.login)
            );
        },
        [canManageWorkspace, isCurrentUserByLogin, scope],
    );

    const canUnsubscribeFromAutomation = useCallback(
        (automation: IAutomationMetadataObject): boolean => {
            return (
                deliversToRecipients(automation) &&
                (automation.recipients ?? []).some((user) => {
                    const email = isAutomationUserGroupRecipient(user) ? null : user.email;
                    return isCurrentUserByEmail(email);
                })
            );
        },
        [isCurrentUserByEmail],
    );

    const canPauseAutomation = useCallback(
        (automation: IAutomationMetadataObject): boolean => {
            return canManageAutomation(automation) && automation.state === "ACTIVE";
        },
        [canManageAutomation],
    );

    const canResumeAutomation = useCallback(
        (automation: IAutomationMetadataObject): boolean => {
            return canManageAutomation(automation) && automation.state === "PAUSED";
        },
        [canManageAutomation],
    );

    const canTriggerAutomation = useCallback(
        (automation: IAutomationMetadataObject): boolean => {
            return enableAutomationTrigger && canManageAutomation(automation);
        },
        [enableAutomationTrigger, canManageAutomation],
    );

    const contextValue: IUserContextValue = {
        canManageAutomation,
        isCurrentUserByLogin,
        canUnsubscribeFromAutomation,
        canPauseAutomation,
        canResumeAutomation,
        canTriggerAutomation,
        areSettingsLoaded,
        isPartialRenderingEnabled,
        isMultipleAttachmentsEnabled,
    };

    return <UserContext.Provider value={contextValue}>{children}</UserContext.Provider>;
}

export const useUser = (): IUserContextValue => {
    const context = useContext(UserContext);

    invariant(context, "UserContext not found");

    return context;
};
