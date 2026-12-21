// (C) 2023-2026 GoodData Corporation

import { type KeyboardEventHandler, useCallback, useMemo, useRef } from "react";

import { useIntl } from "react-intl";
import { type GroupBase, type OnChangeValue } from "react-select";
import { AsyncPaginate } from "react-select-async-paginate";

import { useBackendStrict } from "@gooddata/sdk-ui";

import { messages } from "../locales.js";
import { useOrganizationId } from "../OrganizationIdContext.js";
import {
    type IGrantedUserGroup,
    type ISelectErrorOption,
    type IUserGroupSelectOption,
    isGrantedUserGroup,
    isSelectErrorOption,
} from "../types.js";

import {
    EmptyRenderer,
    GroupHeadingRenderer,
    InputRendered,
    LoadingMessageRenderer,
    MenuListRenderer,
    NoOptionsMessageRenderer,
    OptionRenderer,
} from "./AsyncSelectComponents.js";
import { loadUserGroupOptionsPromise } from "./backend/loadUserGroupOptionsPromise.js";

const SEARCH_INTERVAL = 400;

export interface IAddUserGroupSelectProps {
    onSelect: (userGroup: IGrantedUserGroup) => void;
    addedUserGroups: IGrantedUserGroup[];
    grantedUserGroups: IGrantedUserGroup[] | undefined;
}

export function AddUserGroupSelect({
    addedUserGroups,
    grantedUserGroups,
    onSelect,
}: IAddUserGroupSelectProps) {
    const intl = useIntl();
    const backend = useBackendStrict();
    const organizationId = useOrganizationId();

    const onChange = useCallback(
        (value: OnChangeValue<IUserGroupSelectOption | ISelectErrorOption, boolean>) => {
            if (!isSelectErrorOption(value)) {
                const userGroup = (value as IUserGroupSelectOption).value;

                if (isGrantedUserGroup(userGroup)) {
                    onSelect(userGroup);
                }
            }
        },
        [onSelect],
    );

    const noOptionsMessage = useMemo(() => () => intl.formatMessage(messages.searchUserGroupNoMatch), [intl]);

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

    const usedUserGroups = useMemo(
        () => (grantedUserGroups ? [...addedUserGroups, ...grantedUserGroups] : []),
        [addedUserGroups, grantedUserGroups],
    );

    const usedUserGroupsRef = useRef(usedUserGroups);
    usedUserGroupsRef.current = usedUserGroups;

    const loadOptions = useMemo(
        () =>
            loadUserGroupOptionsPromise(backend, organizationId, intl, (userGroupId) =>
                usedUserGroupsRef.current.some((usedGroup) => usedGroup.id === userGroupId),
            ),
        [backend, organizationId, intl],
    );

    const filterOption = (option: any) => {
        if (isSelectErrorOption(option.data)) {
            return true;
        }
        const userGroup = option.value;
        return !usedUserGroups.some((usedGroup) => {
            return usedGroup.id === userGroup.id;
        });
    };

    return (
        <div className="gd-share-dialog-content-select s-user-management-user-group-select">
            <AsyncPaginate<
                IUserGroupSelectOption | ISelectErrorOption,
                GroupBase<IUserGroupSelectOption | ISelectErrorOption>,
                { page: number },
                false
            >
                autoFocus
                defaultMenuIsOpen
                classNamePrefix="gd-share-dialog"
                components={{
                    DropdownIndicator: EmptyRenderer,
                    IndicatorSeparator: EmptyRenderer,
                    Input: InputRendered,
                    Option: OptionRenderer,
                    GroupHeading: GroupHeadingRenderer,
                    LoadingMessage: LoadingMessageRenderer,
                    LoadingIndicator: EmptyRenderer,
                    MenuList: MenuListRenderer,
                    NoOptionsMessage: NoOptionsMessageRenderer,
                }}
                loadOptions={loadOptions}
                defaultOptions
                placeholder={intl.formatMessage(messages.searchUserGroupPlaceholder)}
                onKeyDown={onKeyDownCallback}
                noOptionsMessage={noOptionsMessage}
                onChange={onChange}
                value={null}
                filterOption={filterOption}
                additional={{
                    page: 0,
                }}
                debounceTimeout={SEARCH_INTERVAL}
            />
        </div>
    );
}
