// (C) 2021-2026 GoodData Corporation

import { type KeyboardEventHandler, useCallback, useEffect, useMemo, useRef } from "react";

import debounce from "debounce-promise";
import { useIntl } from "react-intl";
import { type OnChangeValue, type SelectInstance } from "react-select";
import AsyncSelect from "react-select/async";

import { type IAnalyticalBackend } from "@gooddata/sdk-backend-spi";
import { useBackendStrict } from "@gooddata/sdk-ui";

import { messages } from "../locales.js";
import {
    type IAddDataSourceSelectProps,
    type IDataSourceSelectOption,
    type ISelectErrorOption,
    isDataSourceItem,
    isSelectErrorOption,
} from "../types.js";

import {
    EmptyRenderer,
    GroupHeadingRenderer,
    InputRendered,
    LoadingMessageRenderer,
    MenuListRendered,
    NoOptionsMessageRenderer,
    OptionRenderer,
} from "./AsyncSelectComponents.js";
import { loadUserDataSourceOptionsPromise } from "./backend/loadUserDataSourceOptionsPromise.js";

const SEARCH_INTERVAL = 400;

export function AddDataSourceSelect({
    addedDataSources,
    grantedDataSources,
    onSelectDataSource,
}: IAddDataSourceSelectProps) {
    const backend: IAnalyticalBackend = useBackendStrict();

    const intl = useIntl();
    const selectRef = useRef<SelectInstance<IDataSourceSelectOption | ISelectErrorOption, false>>(null);

    useEffect(() => {
        selectRef.current?.focus();
    }, []);

    const onSelect = useCallback(
        (value: OnChangeValue<IDataSourceSelectOption | ISelectErrorOption, boolean>) => {
            if (!isSelectErrorOption(value)) {
                const dataSource = (value as IDataSourceSelectOption).value;
                if (isDataSourceItem(dataSource)) {
                    onSelectDataSource(dataSource);
                }
            }
        },
        [onSelectDataSource],
    );

    const noOptionsMessage = useMemo(
        () => () => intl.formatMessage(messages.searchDataSourceNoMatch),
        [intl],
    );

    const loadOptions = useMemo(
        () => debounce(loadUserDataSourceOptionsPromise(backend, intl), SEARCH_INTERVAL, { leading: true }),
        [backend, intl],
    );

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

    // Inherited data sources stay selectable so a direct grant can be added on top of inherited access;
    // only data sources already granted directly are excluded from the picker.
    const usedDataSources = useMemo(
        () => [
            ...addedDataSources,
            ...(grantedDataSources?.filter((dataSource) => !dataSource.isInherited) ?? []),
        ],
        [addedDataSources, grantedDataSources],
    );

    const filterOption = (option: any) => {
        if (isSelectErrorOption(option.data)) {
            return true;
        }
        const dataSource = option.value;
        return !usedDataSources.some((usedDataSource) => {
            return usedDataSource.id === dataSource.id;
        });
    };

    return (
        <div className="gd-share-dialog-content-select s-user-management-data-source-select">
            <AsyncSelect<IDataSourceSelectOption | ISelectErrorOption>
                ref={selectRef}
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
                    MenuList: MenuListRendered,
                    NoOptionsMessage: NoOptionsMessageRenderer,
                }}
                loadOptions={loadOptions}
                defaultOptions
                placeholder={intl.formatMessage(messages.searchDataSourcePlaceholder)}
                onKeyDown={onKeyDownCallback}
                noOptionsMessage={noOptionsMessage}
                onChange={onSelect}
                value={null}
                filterOption={filterOption}
            />
        </div>
    );
}
