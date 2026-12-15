// (C) 2021-2026 GoodData Corporation

import { type Ref } from "react";

import { useIntl } from "react-intl";

import { messages } from "../locales.js";
import { type ListMode, type WorkspacePermissionSubject } from "../types.js";

export interface IDataSourceListEmptyProps {
    mode: ListMode;
    subjectType: WorkspacePermissionSubject;
    containerRef?: Ref<HTMLDivElement>;
}

export function DataSourceListEmpty({ mode, subjectType, containerRef }: IDataSourceListEmptyProps) {
    const intl = useIntl();
    return (
        <div
            ref={containerRef}
            className="gd-share-dialog-grantee-list-empty-selection s-user-management-empty-selection gd-user-management-dialog-list-empty"
        >
            <span>
                {mode === "VIEW" &&
                    subjectType === "user" &&
                    intl.formatMessage(messages.viewUserDataSourceListEmpty)}
                {mode === "VIEW" &&
                    subjectType === "userGroup" &&
                    intl.formatMessage(messages.viewUserGroupDataSourceListEmpty)}
                {mode === "EDIT" && intl.formatMessage(messages.editDataSourceListEmpty)}
            </span>
        </div>
    );
}
