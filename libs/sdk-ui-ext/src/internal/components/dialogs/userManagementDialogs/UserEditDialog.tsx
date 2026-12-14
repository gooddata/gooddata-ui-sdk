// (C) 2023-2026 GoodData Corporation

import { type ReactElement, useMemo, useState } from "react";

import { useIntl } from "react-intl";

import { isUnexpectedResponseError } from "@gooddata/sdk-backend-spi";
import { LoadingComponent } from "@gooddata/sdk-ui";
import { type IAlignPoint, Message, Overlay, Tabs } from "@gooddata/sdk-ui-kit";

import { DeleteConfirmDialog } from "./ConfirmDialogs/DeleteConfirmDialog.js";
import { AddDataSource } from "./DataSources/AddDataSource.js";
import { DataSourceList } from "./DataSources/DataSourceList.js";
import { EditUserDetails } from "./Details/EditUserDetails.js";
import { UserDetailsView } from "./Details/UserDetailsView.js";
import {
    useDeleteDialog,
    useDeleteUser,
    useLanguageNoticeData,
    useLanguageStatistics,
    useOrganizationDetails,
    useUser,
    useUserDialogMode,
    useUserDialogTabs,
    useUserGroups,
    useUserLanguages,
} from "./dialogHooks.js";
import { ErrorDialog } from "./ErrorDialog.js";
import { useFocusEntryOrigin } from "./hooks/useFocusEntryOrigin.js";
import { usePermissions } from "./hooks/usePermissions.js";
import { messages, userDialogTabsMessages } from "./locales.js";
import { OrganizationIdProvider } from "./OrganizationIdContext.js";
import { type IWithTelemetryProps, withTelemetry } from "./TelemetryContext.js";
import {
    type IGrantedDataSource,
    type IGrantedWorkspace,
    type UserEditDialogMode,
    type UserTabId,
} from "./types.js";
import { AddUserGroup } from "./UserGroups/AddUserGroup.js";
import { UserGroupsList } from "./UserGroups/UserGroupsList.js";
import { extractUserName } from "./utils.js";
import { ViewDialog } from "./ViewDialog.js";
import { AddWorkspace } from "./Workspace/AddWorkspace.js";
import { WorkspaceList } from "./Workspace/WorkspaceList.js";

const alignPoints: IAlignPoint[] = [{ align: "cc cc" }];

/**
 * @internal
 */
export interface IUserEditDialogProps extends IWithTelemetryProps {
    userId: string;
    organizationId: string;
    isAdmin: boolean;
    initialView?: UserEditDialogMode;
    changeUserMembership?: boolean;
    onSuccess: () => void;
    onClose: () => void;
    renderDataSourceIcon?: (dataSource: IGrantedDataSource) => ReactElement;
    isSystemAccountFilteringEnabled?: boolean;
    areMetricPermissionsEnabled?: boolean;
    isCreateVisualizationWorkspacePermissionEnabled?: boolean;
    areComputedAttributesEnabled?: boolean;
    areVisualizationPermissionsEnabled?: boolean;
    isLocalizationEnabled?: boolean;
    selectedTab?: UserTabId;
}

function UserEditDialogComponent({
    userId,
    organizationId,
    isAdmin,
    onSuccess,
    onClose,
    initialView = "VIEW",
    changeUserMembership = false,
    renderDataSourceIcon,
    isSystemAccountFilteringEnabled = false,
    areMetricPermissionsEnabled = false,
    isCreateVisualizationWorkspacePermissionEnabled = false,
    areComputedAttributesEnabled = false,
    areVisualizationPermissionsEnabled = false,
    isLocalizationEnabled = false,
    selectedTab,
}: IUserEditDialogProps) {
    const intl = useIntl();
    const { dialogMode, setDialogMode } = useUserDialogMode(initialView);
    const {
        user,
        isCurrentlyAdmin,
        onUserDetailsChanged,
        setIsAdmin,
        error,
        isLoading: userIsLoading,
    } = useUser(userId, organizationId, isAdmin, onSuccess);
    const {
        languages,
        setLanguages,
        reloadLanguages,
        isLoading: languagesAreLoading,
        isError: isLanguagesError,
    } = useUserLanguages(userId, organizationId, isLocalizationEnabled);
    const { statistics, isLoading: statisticsAreLoading } = useLanguageStatistics(
        organizationId,
        isLocalizationEnabled,
    );
    const { isBootstrapUser, bootstrapUserGroupId } = useOrganizationDetails(organizationId);
    const {
        grantedWorkspaces,
        onWorkspacesChanged,
        removeGrantedWorkspace,
        updateGrantedWorkspace,
        grantedDataSources,
        onDataSourcesChanged,
        removeGrantedDataSource,
        updateGrantedDataSource,
        reloadPermissions,
    } = usePermissions({ id: userId, subjectType: "user", organizationId, onSuccess });
    const { grantedUserGroups, onUserGroupsChanged, removeGrantedUserGroup, removeAdminGroup } =
        useUserGroups({
            userId,
            organizationId,
            bootstrapUserGroupId: bootstrapUserGroupId!,
            onSuccess,
            setIsAdmin,
            onMembershipChanged: reloadPermissions,
        });

    const { tabs, selectedTabId, setSelectedTabId } = useUserDialogTabs(
        grantedWorkspaces,
        grantedUserGroups,
        grantedDataSources,
        isCurrentlyAdmin,
        selectedTab,
    );
    const isDetailsShown = dialogMode === "VIEW" && selectedTabId.id === userDialogTabsMessages.details.id;
    const [hasShownDetails, setHasShownDetails] = useState(isDetailsShown);
    if (isDetailsShown && !hasShownDetails) {
        setHasShownDetails(true);
    }
    const languageNoticeData = useLanguageNoticeData(
        organizationId,
        grantedWorkspaces,
        isLocalizationEnabled && hasShownDetails,
    );
    const {
        isConfirmDeleteOpened,
        onOpenDeleteDialog,
        onCloseDeleteDialog,
        dialogOverlayClassNames,
        dialogWrapperClassNames,
    } = useDeleteDialog();
    const { deleteUser, isDeleteUserProcessing } = useDeleteUser(userId, organizationId, onSuccess, onClose);

    const { editButtonText, editButtonMode, editButtonIconClassName } = useMemo(() => {
        if (selectedTabId.id === userDialogTabsMessages.workspaces.id) {
            return {
                editButtonMode: "WORKSPACE" as const,
                editButtonIconClassName: "gd-icon-add",
                editButtonText: intl.formatMessage(messages.addWorkspaceButton),
            };
        }
        if (selectedTabId.id === userDialogTabsMessages.userGroups.id) {
            return {
                editButtonMode: "USER_GROUPS" as const,
                editButtonIconClassName: "gd-icon-add",
                editButtonText: intl.formatMessage(messages.addUserGroupButton),
            };
        }
        if (selectedTabId.id === userDialogTabsMessages.dataSources.id) {
            return {
                editButtonMode: "DATA_SOURCES" as const,
                editButtonIconClassName: "gd-icon-add",
                editButtonText: intl.formatMessage(messages.addDataSourcePermissionButton),
            };
        }
        return {
            editButtonMode: "DETAIL" as const,
            editButtonIconClassName: "gd-icon-pencil gd-user-management-dialog-edit-mode-icon",
            editButtonText: intl.formatMessage(messages.editUserButton),
        };
    }, [intl, selectedTabId]);

    const isLoading = error
        ? false
        : userIsLoading ||
          languagesAreLoading ||
          statisticsAreLoading ||
          !grantedWorkspaces ||
          !grantedUserGroups ||
          !grantedDataSources;

    const isOpenedInEditMode = initialView !== "VIEW";

    const [workspaceToEdit, setWorkspaceToEdit] = useState<IGrantedWorkspace | undefined>(undefined);

    const handleWorkspaceEdit = (workspace: IGrantedWorkspace) => {
        setWorkspaceToEdit(workspace);
        setDialogMode("WORKSPACE");
    };

    const handleWorkspaceChanged = () => {
        setWorkspaceToEdit(undefined);
        onWorkspacesChanged();
    };

    const { onFocus: onFocusEntry } = useFocusEntryOrigin();
    const [hasLeftView, setHasLeftView] = useState(false);
    const backToView = () => {
        setHasLeftView(true);
        setDialogMode("VIEW");
    };
    const handleWorkspaceCancel = () => {
        // A workspace row cannot take focus, so after editing one the view keeps its default focus
        // instead of jumping to the edit button at the bottom.
        if (workspaceToEdit) {
            setWorkspaceToEdit(undefined);
            setDialogMode("VIEW");
            return;
        }
        backToView();
    };

    return (
        <OrganizationIdProvider organizationId={organizationId}>
            {isConfirmDeleteOpened ? (
                <DeleteConfirmDialog
                    titleText={intl.formatMessage(messages.deleteUserConfirmTitle)}
                    bodyText={intl.formatMessage(messages.deleteUserConfirmBody)}
                    onConfirm={deleteUser}
                    isProcessing={isDeleteUserProcessing}
                    onCancel={onCloseDeleteDialog}
                />
            ) : null}
            <Overlay
                alignPoints={alignPoints}
                isModal
                positionType="fixed"
                className={dialogOverlayClassNames}
                resizeObserverThreshold={0.2}
            >
                <div className={dialogWrapperClassNames} onFocus={onFocusEntry}>
                    {isLoading ? (
                        <>
                            <LoadingComponent className="gd-user-management-dialog-loading" />
                            <ErrorDialog dialogTitle="" onClose={onClose} />
                        </>
                    ) : error ? (
                        <ErrorDialog
                            onClose={onClose}
                            dialogTitle={intl.formatMessage(messages.userLoadingErrorTitle)}
                        >
                            <Message type="error" className="gd-user-management-dialog-error">
                                {intl.formatMessage(
                                    isUnexpectedResponseError(error) && error.httpStatus === 404
                                        ? messages.userLoadingErrorNotExist
                                        : messages.userLoadingErrorUnknown,
                                )}
                            </Message>
                        </ErrorDialog>
                    ) : (
                        <>
                            {dialogMode === "VIEW" && (
                                <ViewDialog
                                    focusEditButtonOnOpen={hasLeftView}
                                    dialogTitle={extractUserName(user)}
                                    isAdmin={isCurrentlyAdmin}
                                    isDeleteLinkEnabled={!isBootstrapUser(user)}
                                    deleteLinkDisabledTooltipTextId={messages.deleteUserDisabledTooltip.id}
                                    deleteLinkText={intl.formatMessage(messages.deleteUserLink)}
                                    onOpenDeleteDialog={onOpenDeleteDialog}
                                    onClose={onClose}
                                    onEdit={() => setDialogMode(editButtonMode)}
                                    editButtonText={editButtonText}
                                    editButtonIconClassName={editButtonIconClassName}
                                >
                                    {isCurrentlyAdmin ? (
                                        <div className="gd-message information gd-user-management-admin-alert s-admin-message">
                                            <div className="gd-message-text">
                                                {intl.formatMessage(messages.adminAlert)}
                                            </div>
                                        </div>
                                    ) : null}
                                    <Tabs
                                        selectedTabId={selectedTabId.id}
                                        onTabSelect={setSelectedTabId}
                                        tabs={tabs}
                                        className="gd-user-management-dialog-tabs s-user-management-tabs"
                                    />
                                    {selectedTabId.id === userDialogTabsMessages.workspaces.id && (
                                        <WorkspaceList
                                            workspaces={grantedWorkspaces}
                                            subjectType="user"
                                            mode="VIEW"
                                            onDelete={removeGrantedWorkspace}
                                            onChange={updateGrantedWorkspace}
                                            onClick={handleWorkspaceEdit}
                                        />
                                    )}
                                    {selectedTabId.id === userDialogTabsMessages.userGroups.id && (
                                        <UserGroupsList
                                            userGroups={grantedUserGroups}
                                            mode="VIEW"
                                            onDelete={removeGrantedUserGroup}
                                            isBootstrapUser={isBootstrapUser(user)}
                                            bootstrapUserGroupId={bootstrapUserGroupId}
                                        />
                                    )}
                                    {selectedTabId.id === userDialogTabsMessages.details.id && (
                                        <UserDetailsView
                                            user={user}
                                            isAdmin={isCurrentlyAdmin}
                                            isBootstrapUser={isBootstrapUser(user)}
                                            mode="VIEW"
                                            isSystemAccountFilteringEnabled={isSystemAccountFilteringEnabled}
                                            isLocalizationEnabled={isLocalizationEnabled}
                                            languages={languages}
                                            isLanguagesError={isLanguagesError}
                                            workspaceStatistics={languageNoticeData?.workspaceStatistics}
                                            organizationLanguages={languageNoticeData?.organizationLanguages}
                                        />
                                    )}
                                    {selectedTabId.id === userDialogTabsMessages.dataSources.id && (
                                        <DataSourceList
                                            dataSources={grantedDataSources}
                                            subjectType="user"
                                            mode="VIEW"
                                            onDelete={removeGrantedDataSource}
                                            onChange={updateGrantedDataSource}
                                            renderDataSourceIcon={renderDataSourceIcon}
                                        />
                                    )}
                                </ViewDialog>
                            )}
                            {dialogMode === "WORKSPACE" && (
                                <AddWorkspace
                                    ids={[userId]}
                                    subjectType="user"
                                    grantedWorkspaces={grantedWorkspaces}
                                    enableBackButton={!isOpenedInEditMode}
                                    onSubmit={handleWorkspaceChanged}
                                    onCancel={isOpenedInEditMode ? onClose : handleWorkspaceCancel}
                                    onClose={onClose}
                                    editWorkspace={workspaceToEdit}
                                    areMetricPermissionsEnabled={areMetricPermissionsEnabled}
                                    isCreateVisualizationWorkspacePermissionEnabled={
                                        isCreateVisualizationWorkspacePermissionEnabled
                                    }
                                    areComputedAttributesEnabled={areComputedAttributesEnabled}
                                    areVisualizationPermissionsEnabled={areVisualizationPermissionsEnabled}
                                />
                            )}
                            {dialogMode === "USER_GROUPS" && (
                                <AddUserGroup
                                    userIds={[userId]}
                                    grantedUserGroups={grantedUserGroups}
                                    enableBackButton={!isOpenedInEditMode}
                                    onSubmit={onUserGroupsChanged}
                                    onCancel={isOpenedInEditMode ? onClose : backToView}
                                    onClose={onClose}
                                />
                            )}
                            {dialogMode === "DATA_SOURCES" && (
                                <AddDataSource
                                    ids={[userId]}
                                    subjectType="user"
                                    grantedDataSources={grantedDataSources}
                                    enableBackButton={!isOpenedInEditMode}
                                    onSubmit={onDataSourcesChanged}
                                    onCancel={isOpenedInEditMode ? onClose : backToView}
                                    onClose={onClose}
                                    renderDataSourceIcon={renderDataSourceIcon}
                                />
                            )}
                            {dialogMode === "DETAIL" && (
                                <EditUserDetails
                                    user={user}
                                    isAdmin={isCurrentlyAdmin}
                                    isBootstrapUser={isBootstrapUser(user)}
                                    enableBackButton={!isOpenedInEditMode}
                                    changeUserMembership={changeUserMembership}
                                    isSystemAccountFilteringEnabled={isSystemAccountFilteringEnabled}
                                    isLocalizationEnabled={isLocalizationEnabled}
                                    languages={languages}
                                    isLanguagesError={isLanguagesError}
                                    statistics={statistics}
                                    onLanguagesSaveFailed={reloadLanguages}
                                    onOpenDeleteDialog={onOpenDeleteDialog}
                                    onSubmit={(updatedUser, isUpdatedAdmin, updatedLanguages) => {
                                        setLanguages(updatedLanguages);
                                        onUserDetailsChanged(updatedUser, isUpdatedAdmin);
                                    }}
                                    onCancel={isOpenedInEditMode ? onClose : backToView}
                                    onClose={onClose}
                                    removeAdminGroup={removeAdminGroup}
                                />
                            )}
                        </>
                    )}
                </div>
            </Overlay>
        </OrganizationIdProvider>
    );
}

/**
 * @internal
 */
export const UserEditDialog = withTelemetry(UserEditDialogComponent);
