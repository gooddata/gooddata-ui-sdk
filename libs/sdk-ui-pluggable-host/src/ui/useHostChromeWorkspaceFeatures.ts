// (C) 2026 GoodData Corporation

import { useMemo } from "react";

import { type GenAIObjectType, type PluggableApplicationRegistryItem } from "@gooddata/sdk-model";
import { type IEffectiveSettings, type IPlatformContext } from "@gooddata/sdk-pluggable-application-model";

import { getActiveInternalApplication, getWorkspaceIdFromPath } from "../loader/routing.js";

import { canSearchDocuments, canSearchParameters, getSearchObjectTypes } from "./searchObjectTypes.js";

export interface IHostChromeWorkspaceFeatures {
    isWorkspaceApp: boolean;
    workspaceId: string | undefined;
    settings: IEffectiveSettings;
    canUseAiAssistant: boolean;
    canManageProject: boolean;
    canAnalyzeWorkspace: boolean;
    canAccessWorkbench: boolean;
    canFullControl: boolean;
    canCreateDocument: boolean;
    /** The object types the header search and the chat search for. */
    searchObjectTypes: GenAIObjectType[];
    showSearch: boolean;
    showChat: boolean;
}

/**
 * Computes the workspace-app gate plus the matrix of permissions and settings the host
 * chrome needs to decide whether to render search, chat, etc.
 */
export function useHostChromeWorkspaceFeatures(
    resolvedApplications: PluggableApplicationRegistryItem[],
    ctx: IPlatformContext,
    pathname: string,
): IHostChromeWorkspaceFeatures {
    const activeApp = useMemo(
        () => getActiveInternalApplication(resolvedApplications, ctx, pathname),
        [resolvedApplications, ctx, pathname],
    );

    const canManageProject = !!ctx.workspacePermissions?.canManageProject;
    const includeDocuments = canSearchDocuments(ctx.settings);
    const includeParameters = canSearchParameters(ctx.settings, resolvedApplications);
    // the search effect depends on the array's identity, so keep it stable across context updates
    const searchObjectTypes = useMemo(
        () => getSearchObjectTypes({ canManage: canManageProject, includeDocuments, includeParameters }),
        [canManageProject, includeDocuments, includeParameters],
    );

    return useMemo<IHostChromeWorkspaceFeatures>(() => {
        const isWorkspaceApp = activeApp?.applicationScope === "workspace";
        const workspaceId = getWorkspaceIdFromPath(pathname);

        const settings = ctx.settings;
        const enableSemanticSearch = !!settings.enableSemanticSearch;
        const canUseAiAssistant = !!ctx.workspacePermissions?.canUseAiAssistant;
        const canAnalyzeWorkspace = !!ctx.workspacePermissions?.canAnalyzeWorkspace;
        const canAccessWorkbench = !!ctx.workspacePermissions?.canAccessWorkbench;
        const canFullControl = !!ctx.organizationPermissions?.canManageOrganization;
        const canCreateDocument = !!ctx.workspacePermissions?.canCreateDocument;

        const showSearch = isWorkspaceApp && !!workspaceId && enableSemanticSearch;
        const showChat = isWorkspaceApp && !!workspaceId && canUseAiAssistant;

        return {
            isWorkspaceApp,
            workspaceId,
            settings,
            canUseAiAssistant,
            canManageProject,
            canAnalyzeWorkspace,
            canAccessWorkbench,
            canFullControl,
            canCreateDocument,
            searchObjectTypes,
            showSearch,
            showChat,
        };
    }, [activeApp, ctx, pathname, canManageProject, searchObjectTypes]);
}
