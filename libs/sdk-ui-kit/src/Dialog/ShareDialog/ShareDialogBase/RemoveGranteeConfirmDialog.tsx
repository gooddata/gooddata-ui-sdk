// (C) 2026 GoodData Corporation

import { type MessageDescriptor, useIntl } from "react-intl";

import { UiConfirmDialog } from "../../../@ui/UiConfirmDialog/UiConfirmDialog.js";
import { removeGranteeConfirmMessages as messages } from "../../../locales.js";

import { type RemoveGranteeConfirmKind } from "./removeGranteeConfirm.js";
import { type GranteeItem, isGranularGranteeGroup, isGranularGranteeUser } from "./types.js";

const DESCRIPTIONS = {
    restrict: messages.restrict,
    loseAccess: messages.loseAccess,
    workspaceStays: messages.workspaceStays,
    selfLoseAccess: messages.selfLoseAccess,
    selfLoseEditAccess: messages.selfLoseEditAccess,
    selfRestrict: messages.selfRestrict,
} satisfies Record<RemoveGranteeConfirmKind, MessageDescriptor>;

const TITLES: Partial<Record<RemoveGranteeConfirmKind, MessageDescriptor>> = {
    restrict: messages.restrictTitle,
    selfRestrict: messages.restrictSelfTitle,
};

/**
 * @internal
 */
export interface IRemoveGranteeConfirmDialogProps {
    grantee: GranteeItem;
    kind: RemoveGranteeConfirmKind;
    onConfirm: () => void;
    onCancel: () => void;
}

/**
 * Asks before a grantee's access is removed, saying what access they keep.
 *
 * @internal
 */
export function RemoveGranteeConfirmDialog({
    grantee,
    kind,
    onConfirm,
    onCancel,
}: IRemoveGranteeConfirmDialogProps) {
    const intl = useIntl();
    const isSelf = isGranularGranteeUser(grantee) && grantee.isCurrentUser;
    const name = isGranularGranteeUser(grantee) || isGranularGranteeGroup(grantee) ? grantee.name : "";

    const title = TITLES[kind] ?? (isSelf ? messages.removeSelfTitle : messages.removeTitle);

    return (
        <UiConfirmDialog
            isOpen
            title={intl.formatMessage(title)}
            description={intl.formatMessage(DESCRIPTIONS[kind], { name })}
            confirmLabel={intl.formatMessage(messages.confirm)}
            confirmVariant="primary"
            onConfirm={onConfirm}
            onCancel={onCancel}
            onClose={onCancel}
            dataTestId="s-share-dialog-remove-confirm"
        />
    );
}
