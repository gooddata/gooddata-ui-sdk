// (C) 2024-2026 GoodData Corporation

import { type KeyboardEventHandler, useCallback, useMemo } from "react";

import { useIntl } from "react-intl";
import { type GroupBase, type OnChangeValue } from "react-select";
import { AsyncPaginate } from "react-select-async-paginate";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { useBackendStrict } from "@gooddata/sdk-ui";

import { messages } from "../locales.js";
import {
    type IAddSingleWorkspaceSelectProps,
    type ISelectErrorOption,
    type ISelectOption,
    isSelectErrorOption,
    isWorkspaceItem,
} from "../types.js";

import {
    EmptyRenderer,
    GroupHeadingRenderer,
    LoadingMessageRenderer,
    NoOptionsMessageRenderer,
    OptionRenderer,
    SingleValueInputRenderer,
    SingleValueRenderer,
    WrappedMenuListRenderer,
} from "./AsyncSelectComponents.js";
import { loadPaginatedWorkspaceOptionsPromise } from "./backend/loadWorkspaceOptionsPromise.js";

const SEARCH_INTERVAL = 400;

export function AddSingleWorkspaceSelect({
    addedWorkspace,
    grantedWorkspaces,
    onSelectWorkspace,
    mode = "EDIT",
}: IAddSingleWorkspaceSelectProps) {
    const backend: IAnalyticalBackend = useBackendStrict();
    const intl = useIntl();
    const isEditMode = mode === "EDIT";

    const onSelect = useCallback(
        (value: OnChangeValue<ISelectOption | ISelectErrorOption, boolean>) => {
            if (!isSelectErrorOption(value)) {
                const workspace = (value as ISelectOption).value;

                if (isWorkspaceItem(workspace)) {
                    onSelectWorkspace(workspace);
                }
            }
        },
        [onSelectWorkspace],
    );

    const noOptionsMessage = useMemo(() => () => intl.formatMessage(messages.searchWorkspaceNoMatch), [intl]);

    const loadOptions = useMemo(() => {
        return isEditMode && loadPaginatedWorkspaceOptionsPromise(backend, intl);
    }, [backend, intl, isEditMode]);

    const onKeyDownCallback: KeyboardEventHandler<HTMLInputElement> = useCallback((e) => {
        const target = e.target as HTMLInputElement;
        // react-select has default behavior on space and tab key  - open menu / select first option etc.
        // We need disable this behavior for space key by set e.preventDefault when input is empty and for tab key completely

        //space
        if (e.keyCode === 32 && !target.value) {
            e.preventDefault();
        }

        // tab
        if (e.keyCode === 9) {
            e.preventDefault();
        }
    }, []);

    // Inherited workspaces stay selectable so a direct grant can be added on top of inherited access;
    // only workspaces already granted directly are excluded from the picker.
    const usedWorkspace = useMemo(() => {
        const directlyGranted = grantedWorkspaces?.filter((workspace) => !workspace.isInherited) ?? [];
        return addedWorkspace ? [addedWorkspace, ...directlyGranted] : directlyGranted;
    }, [addedWorkspace, grantedWorkspaces]);

    const filterOption = (option: any) => {
        if (isSelectErrorOption(option.data)) {
            return true;
        }
        const workspace = option.value;
        return !usedWorkspace.some((usedWorkspace) => {
            return usedWorkspace.id === workspace.id;
        });
    };

    return (
        <div className="gd-share-dialog-content-select s-user-management-workspace-select">
            <AsyncPaginate<
                ISelectOption | ISelectErrorOption,
                GroupBase<ISelectOption | ISelectErrorOption>,
                any,
                false
            >
                autoFocus
                defaultMenuIsOpen={isEditMode}
                classNamePrefix="gd-share-dialog"
                components={{
                    IndicatorSeparator: EmptyRenderer,
                    Input: SingleValueInputRenderer,
                    Option: OptionRenderer,
                    GroupHeading: GroupHeadingRenderer,
                    LoadingMessage: LoadingMessageRenderer,
                    LoadingIndicator: EmptyRenderer,
                    MenuList: WrappedMenuListRenderer,
                    NoOptionsMessage: NoOptionsMessageRenderer,
                    SingleValue: SingleValueRenderer,
                }}
                styles={{
                    dropdownIndicator: (base) => ({
                        ...base,
                        svg: { width: "14px", height: "14px" },
                    }),
                }}
                loadOptions={loadOptions as any}
                defaultOptions
                placeholder={intl.formatMessage(messages.searchWorkspacePlaceholder)}
                onKeyDown={onKeyDownCallback}
                noOptionsMessage={noOptionsMessage}
                onChange={onSelect}
                filterOption={filterOption}
                isMulti={false}
                isDisabled={!isEditMode}
                value={
                    addedWorkspace
                        ? ({
                              label: addedWorkspace.title,
                              value: { id: addedWorkspace.id, title: addedWorkspace.title },
                          } as ISelectOption)
                        : null
                }
                additional={{
                    page: 0,
                }}
                debounceTimeout={SEARCH_INTERVAL}
            />
        </div>
    );
}
