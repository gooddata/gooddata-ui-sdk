// (C) 2022-2026 GoodData Corporation

import { defineMessages } from "react-intl";

//NOTE: Follow-up ticket for move all messages: https://gooddata.atlassian.net/browse/FET-1050

export const dialogHeadlineLabels = defineMessages({
    embedInsight: { id: "embedInsightDialog.headLine.embedInsight" },
});

export const dialogChangeMessageLabels = defineMessages({
    definition: { id: "embedInsightDialog.componentType.byDefinition.tooltip" },
    reference: { id: "embedInsightDialog.componentType.byReference.tooltip" },
    customTitle: { id: "embedInsightDialog.webComponents.customTitle.tooltip" },
    disabledCustomTitle: { id: "embedInsightDialog.webComponents.customTitle.disabled.tooltip" },
    locale: { id: "embedInsightDialog.webComponents.locale.tooltip" },
});

export const dialogEmptyInsightMessageLabels = defineMessages({
    reference: { id: "embedInsightDialog.emptyInsight.byReference" },
    definition: { id: "embedInsightDialog.emptyInsight.byDefinition" },
});

export const dialogEmbedTabLabels = defineMessages({
    react: { id: "embedDialog.tab.react" },
    webComponents: { id: "embedDialog.tab.webComponents" },
});

export const granularPermissionMessageLabels = defineMessages({
    EDIT: { id: "shareDialog.share.granular.grantee.permission.edit" },
    VIEW: { id: "shareDialog.share.granular.grantee.permission.view" },
    SHARE: { id: "shareDialog.share.granular.grantee.permission.share" },
    remove: { id: "shareDialog.share.granular.grantee.permission.remove" },
});

export const granularPermissionMessageTooltips = defineMessages({
    cannotChangeHigherForUser: { id: "shareDialog.share.granular.granularUser.tooltip.cannotChangeHigher" },
    cannotChangeHigherForGroup: {
        id: "shareDialog.share.granular.granularGroup.tooltip.cannotChangeHigher",
    },
    cannotRemoveFromParentForUser: {
        id: "shareDialog.share.granular.granularUser.tooltip.cannotRemoveFromParent",
    },
    cannotRemoveFromParentForGroup: {
        id: "shareDialog.share.granular.granularGroup.tooltip.cannotRemoveFromParent",
    },
    noChangeAvailableForUser: { id: "shareDialog.share.granular.granularUser.tooltip.noChangeAvailable" },
    noChangeAvailableForGroup: { id: "shareDialog.share.granular.granularGroup.tooltip.noChangeAvailable" },
    cannotGrantHigher: { id: "shareDialog.share.granular.grantee.tooltip.cannotGrantHigher" },
    cannotGrantLowerForUser: { id: "shareDialog.share.granular.granularUser.tooltip.cannotGrantLower" },
    cannotGrantLowerForGroup: { id: "shareDialog.share.granular.granularGroup.tooltip.cannotGrantLower" },
    lastEditorSelf: { id: "shareDialog.share.granular.grantee.tooltip.lastEditorSelf" },
    lastEditorOther: { id: "shareDialog.share.granular.grantee.tooltip.lastEditorOther" },
});

export const removeGranteeConfirmMessages = defineMessages({
    removeTitle: { id: "shareDialog.share.granular.removeConfirm.title" },
    removeSelfTitle: { id: "shareDialog.share.granular.removeConfirm.self.title" },
    restrictTitle: { id: "shareDialog.share.granular.removeConfirm.restrict.title" },
    restrictSelfTitle: { id: "shareDialog.share.granular.removeConfirm.selfRestrict.title" },
    confirm: { id: "shareDialog.share.granular.removeConfirm.confirm" },
    restrict: { id: "shareDialog.share.granular.removeConfirm.restrict" },
    loseAccess: { id: "shareDialog.share.granular.removeConfirm.loseAccess" },
    workspaceStays: { id: "shareDialog.share.granular.removeConfirm.workspaceStays" },
    selfLoseAccess: { id: "shareDialog.share.granular.removeConfirm.selfLoseAccess" },
    selfLoseEditAccess: { id: "shareDialog.share.granular.removeConfirm.selfLoseEditAccess" },
    selfRestrict: { id: "shareDialog.share.granular.removeConfirm.selfRestrict" },
});

export const commonDialogMessages = defineMessages({
    apply: { id: "apply" },
    cancel: { id: "cancel" },
    close: { id: "close" },
});

export const uiButtonMessages = defineMessages({
    pending: { id: "loading" },
});

export const uiToastMessages = defineMessages({
    regionLabel: { id: "uiKit.toast.regionLabel" },
});

export const uiMessageMessages = defineMessages({
    showMore: { id: "uiKit.message.showMore" },
    showLess: { id: "uiKit.message.showLess" },
});

export const olpGranteeAvatarMessages = defineMessages({
    user: { id: "shareDialog.olp.granteeAvatar.user" },
    group: { id: "shareDialog.olp.granteeAvatar.group" },
});

export const olpObjectShareDialogMessages = defineMessages({
    sharedWith: { id: "shareDialog.olp.objectShareDialog.sharedWith" },
    add: { id: "shareDialog.olp.objectShareDialog.add" },
    generalAccess: { id: "shareDialog.olp.objectShareDialog.generalAccess" },
});

export const olpAddGranteeDialogMessages = defineMessages({
    title: { id: "shareDialog.olp.addGranteeDialog.title" },
    back: { id: "shareDialog.olp.addGranteeDialog.back" },
    remove: { id: "shareDialog.olp.addGranteeDialog.remove" },
    searchPlaceholder: { id: "shareDialog.olp.addGranteeDialog.searchPlaceholder" },
    emptyState: { id: "shareDialog.olp.addGranteeDialog.emptyState" },
    add: { id: "shareDialog.olp.addGranteeDialog.add" },
});

export const olpGeneralAccessMessages = defineMessages({
    groupLabel: { id: "shareDialog.olp.generalAccess.groupLabel" },
    restrictedTitle: { id: "shareDialog.olp.generalAccess.restricted.title" },
    restrictedDescription: { id: "shareDialog.olp.generalAccess.restricted.description" },
    restrictedDescriptionInherited: {
        id: "shareDialog.olp.generalAccess.restricted.description.inherited",
    },
    workspaceTitle: { id: "shareDialog.olp.generalAccess.workspace.title" },
    workspaceDescription: { id: "shareDialog.olp.generalAccess.workspace.description" },
    workspaceDescriptionShare: { id: "shareDialog.olp.generalAccess.workspace.description.share" },
    workspaceDescriptionEdit: { id: "shareDialog.olp.generalAccess.workspace.description.edit" },
});

export const olpLabelMessages = defineMessages({
    suffixPrimary: { id: "shareDialog.olp.label.suffix.primary" },
    suffixDefault: { id: "shareDialog.olp.label.suffix.default" },
    listHeading: { id: "shareDialog.olp.labels.heading" },
    popoverTitle: { id: "shareDialog.olp.labels.popoverTitle" },
    backAriaLabel: { id: "shareDialog.olp.labels.back" },
});

export const olpPermissionMessages = defineMessages({
    canViewAndShare: { id: "shareDialog.share.granular.grantee.permission.share" },
    canView: { id: "shareDialog.share.granular.grantee.permission.view" },
    canEditAndShare: { id: "shareDialog.olp.permission.edit" },
    labels: { id: "shareDialog.olp.permission.labels" },
    removeAccess: { id: "shareDialog.olp.permission.removeAccess" },
    menuLabel: { id: "shareDialog.olp.permission.menuLabel" },
    effectivePermissionTooltipView: { id: "shareDialog.olp.permission.effective.tooltip.view" },
    effectivePermissionTooltipShare: { id: "shareDialog.olp.permission.effective.tooltip.share" },
    effectivePermissionTooltipEdit: { id: "shareDialog.olp.permission.effective.tooltip.edit" },
    effectivePermissionAriaLabel: { id: "shareDialog.olp.permission.effective.ariaLabel" },
});

export const uiAwsRegionComboboxMessages = defineMessages({
    placeholder: { id: "uiKit.awsRegionCombobox.placeholder" },
    clear: { id: "uiKit.awsRegionCombobox.clear" },
    groupAws: { id: "uiKit.awsRegionCombobox.group.aws" },
    groupEuropeanSovereignCloud: { id: "uiKit.awsRegionCombobox.group.europeanSovereignCloud" },
    custom: { id: "uiKit.awsRegionCombobox.custom" },
    noMatch: { id: "uiKit.awsRegionCombobox.noMatch" },
    europeanSovereignCloudNote: { id: "uiKit.awsRegionCombobox.note.europeanSovereignCloud" },
});

export const uiAutocompleteMessages = defineMessages({
    searchPlaceholder: { id: "uiKit.autocomplete.searchPlaceholder" },
    stateLoading: { id: "uiKit.autocomplete.stateLoading" },
    stateError: { id: "uiKit.autocomplete.stateError" },
    stateNoMatch: { id: "uiKit.autocomplete.stateNoMatch" },
    loadMore: { id: "uiKit.autocomplete.loadMore" },
});

export const uiGranteeAsyncPickerMessages = defineMessages({
    sectionGroups: { id: "shareDialog.share.grantee.add.label.group" },
    sectionUsers: { id: "shareDialog.share.grantee.add.label.user" },
    stateError: { id: "shareDialog.share.grantee.add.search.error.message" },
    noResultsUsers: { id: "shareDialog.olp.addGranteeDialog.picker.noResults.users" },
    noResultsGroups: { id: "shareDialog.olp.addGranteeDialog.picker.noResults.groups" },
    allAddedUsers: { id: "shareDialog.olp.addGranteeDialog.picker.allAdded.users" },
    allAddedGroups: { id: "shareDialog.olp.addGranteeDialog.picker.allAdded.groups" },
    pickerAdd: { id: "shareDialog.olp.addGranteeDialog.picker.add" },
});
