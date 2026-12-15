// (C) 2020-2026 GoodData Corporation

import { type KeyboardEvent, type ReactElement, type ReactNode, useCallback, useMemo, useState } from "react";

import cx from "classnames";
import { FormattedMessage, type MessageDescriptor, useIntl } from "react-intl";

import { simplifyText } from "@gooddata/util";

import { isActionKey } from "../utils/events.js";

/**
 * @internal
 */
export type FormatXMLElementFn<T, R = string | T | (string | T)[]> = (parts: Array<string | T>) => R;

/**
 * @internal
 */
export interface ITab {
    id: string;
    values?: Record<
        string,
        string | number | boolean | null | undefined | Date | FormatXMLElementFn<string, string>
    >;
    /**
     * Message of the tab's label. When omitted, the tab id is used as the message id.
     */
    label?: MessageDescriptor;
    iconOnly?: boolean;
    icon?: string;
    iconNode?: ReactNode;
}

/**
 * @internal
 */
export interface ITabsProps {
    className?: string;
    onTabSelect?: (tab: ITab) => void;
    selectedTabId?: string;
    tabs?: Array<ITab>;
}

/**
 * @internal
 */
export interface ITabsState {
    selectedTabId: string;
}

/**
 * @internal
 */
export function Tabs({
    className = "",
    onTabSelect = () => {},
    selectedTabId: propSelectedTabId = "",
    tabs = [] as ITab[],
}: ITabsProps): ReactElement {
    const intl = useIntl();
    const [selectedTabId, setSelectedTabId] = useState<string>(propSelectedTabId || tabs?.[0]?.id);
    // A parent that changes the selected tab itself, for example to show a field with an error, must
    // see the tab bar follow.
    const [lastPropSelectedTabId, setLastPropSelectedTabId] = useState(propSelectedTabId);
    if (propSelectedTabId !== lastPropSelectedTabId) {
        setLastPropSelectedTabId(propSelectedTabId);
        if (propSelectedTabId) {
            setSelectedTabId(propSelectedTabId);
        }
    }

    const selectTab = useCallback(
        (tab: ITab): void => {
            const newSelectedTabId = tab?.id;
            const noChange = newSelectedTabId === selectedTabId;

            if (noChange) {
                return;
            }

            setSelectedTabId(newSelectedTabId);
            onTabSelect(tab);
        },
        [selectedTabId, onTabSelect],
    );

    const renderTab = useCallback(
        (tab: ITab) => {
            const tabClassName = cx({
                "is-active": tab.id === selectedTabId,
                "gd-tab": true,
                [`s-${simplifyText(tab.id)}`]: true,
            });

            const handleClick = () => {
                selectTab(tab);
            };

            const handleKeyDown = (event: KeyboardEvent) => {
                if (isActionKey(event)) {
                    event.preventDefault();
                    selectTab(tab);
                }
            };

            const label = tab.label ?? { id: tab.id };
            const values = (tab.values ?? {}) as Record<string, string>;

            // Text tabs are named by their visible (translated) content; icon-only tabs
            // need the translated message as an explicit accessible name.
            const ariaLabel = tab.iconOnly ? intl.formatMessage(label, values) : undefined;

            return (
                <div
                    aria-label={ariaLabel}
                    className={tabClassName}
                    key={tab.id}
                    onClick={handleClick}
                    onKeyDown={handleKeyDown}
                    role="tab"
                    aria-selected={tab.id === selectedTabId}
                    tabIndex={0}
                    data-testid={`s-tab-${simplifyText(tab.id)}`}
                >
                    <span>
                        {tab.iconNode ?? (tab.icon ? <i className={tab.icon} /> : null)}
                        {tab.iconOnly ? null : <FormattedMessage {...label} values={values} />}
                    </span>
                </div>
            );
        },
        [selectedTabId, selectTab, intl],
    );

    const renderedTabs = useMemo(() => {
        return tabs.map(renderTab);
    }, [tabs, renderTab]);

    const classNames = useMemo(
        () =>
            cx(className, {
                "gd-tabs": true,
                small: true,
            }),
        [className],
    );

    return (
        <div role="tablist" className={classNames}>
            {renderedTabs}
        </div>
    );
}
