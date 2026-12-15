// (C) 2021-2026 GoodData Corporation

import { type ReactElement, useEffect, useMemo, useRef } from "react";

import { getFocusableElements } from "@gooddata/sdk-ui-kit";

import { type IGrantedDataSource, type ListMode, type WorkspacePermissionSubject } from "../types.js";
import { sortByName } from "../utils.js";

import { DataSourceItem } from "./DataSourceItem.js";
import { DataSourceListEmpty } from "./DataSourceListEmpty.js";

export interface IDataSourceListProps {
    dataSources: IGrantedDataSource[] | undefined;
    subjectType: WorkspacePermissionSubject;
    mode: ListMode;
    onDelete?: (workspace: IGrantedDataSource) => void;
    onChange?: (workspace: IGrantedDataSource) => void;
    renderDataSourceIcon?: (dataSource: IGrantedDataSource) => ReactElement;
}

export function DataSourceList({
    dataSources,
    subjectType,
    mode,
    onChange,
    onDelete,
    renderDataSourceIcon,
}: IDataSourceListProps) {
    const sortedDataSources = useMemo(() => {
        return dataSources ? [...dataSources].sort(sortByName) : [];
    }, [dataSources]);

    const listRef = useRef<HTMLDivElement>(null);
    const emptyRef = useRef<HTMLDivElement>(null);
    const removedRef = useRef<{ id: string; index: number } | undefined>(undefined);

    const handleDelete = (dataSource: IGrantedDataSource) => {
        removedRef.current = {
            id: dataSource.id,
            index: sortedDataSources.findIndex((item) => item.id === dataSource.id),
        };
        onDelete?.(dataSource);
    };

    useEffect(() => {
        const removed = removedRef.current;
        if (!removed) {
            return;
        }
        const remaining = sortedDataSources.find((item) => item.id === removed.id);
        if (remaining && !remaining.isInherited) {
            return;
        }
        removedRef.current = undefined;
        if (!isFocusLost()) {
            return;
        }
        const button = findPermissionButtonNear(listRef.current, removed.index);
        if (button) {
            button.focus();
            return;
        }
        const anchor = emptyRef.current ?? listRef.current;
        if (anchor) {
            findFocusableAround(anchor)?.focus();
        }
    }, [sortedDataSources]);

    if (sortedDataSources.length === 0) {
        return <DataSourceListEmpty mode={mode} subjectType={subjectType} containerRef={emptyRef} />;
    }

    return (
        <div className="gd-share-dialog-grantee-list s-user-management-data-sources" ref={listRef}>
            {sortedDataSources.map((dataSource) => {
                return (
                    <DataSourceItem
                        key={dataSource.id}
                        dataSource={dataSource}
                        subjectType={subjectType}
                        onChange={onChange}
                        onDelete={handleDelete}
                        renderDataSourceIcon={renderDataSourceIcon}
                    />
                );
            })}
        </div>
    );
}

function isFocusLost() {
    const focused = document.activeElement;
    return !focused || focused === document.body;
}

function findFocusableAround(anchor: HTMLElement): HTMLElement | undefined {
    const scope = anchor.closest<HTMLElement>("[role='dialog']") ?? anchor.ownerDocument.body;
    const outside = getFocusableElements(scope).focusableElements.filter(
        (element) => !anchor.contains(element),
    );
    const isFollowing = (element: HTMLElement) =>
        Boolean(anchor.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
    return outside.find(isFollowing) ?? outside.filter((element) => !isFollowing(element)).at(-1);
}

function findPermissionButtonNear(list: HTMLElement | null, index: number): HTMLElement | undefined {
    const rows = Array.from(list?.querySelectorAll(".s-user-management-data-source-item") ?? []);
    const getButton = (row: Element | undefined) =>
        row?.querySelector<HTMLElement>(".gd-user-management-permission-button") ?? undefined;
    const following = rows.slice(index).map(getButton).find(Boolean);
    return following ?? rows.slice(0, index).reverse().map(getButton).find(Boolean);
}
