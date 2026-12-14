// (C) 2020-2026 GoodData Corporation

import cx from "classnames";
import { useIntl } from "react-intl";
import { v4 as uuid } from "uuid";

import { Bubble } from "../Bubble/Bubble.js";
import { BubbleHoverTrigger } from "../Bubble/BubbleHoverTrigger.js";
import { Button } from "../Button/Button.js";

import { type IHeaderMenuItem } from "./typings.js";

/**
 * @internal
 */
export interface IHeaderDataMenuItem extends IHeaderMenuItem {
    isDisable?: boolean;
    tooltipText?: string;
}

/**
 * @internal
 */
export interface IHeaderDataMenuProps {
    className?: string;
    onMenuItemClick: (item: IHeaderDataMenuItem) => void;
    dataMenuItems: IHeaderDataMenuItem[];
}

/**
 * @internal
 */
export function HeaderDataMenu({ onMenuItemClick, dataMenuItems, className }: IHeaderDataMenuProps) {
    const intl = useIntl();

    const renderSection = (items: IHeaderDataMenuItem[]) => {
        return items.map((item: IHeaderDataMenuItem) => {
            const { isDisable, tooltipText, isActive, className, key, onClick } = item;
            const classNames = cx(`gd-button-primary ${className}`, {
                "is-active": !isDisable && isActive,
                "is-normal": !isDisable && !isActive,
            });

            const clickHandler = onClick || (() => onMenuItemClick(item));
            return (
                <li key={key}>
                    <BubbleHoverTrigger
                        tagName="div"
                        hideDelay={100}
                        showDelay={100}
                        className="gd-bubble-trigger-data-menu"
                    >
                        <Button
                            onClick={clickHandler}
                            className={classNames}
                            value={intl.formatMessage({ id: `${key}` })}
                            disabled={isDisable}
                            accessibilityConfig={{ ariaPressed: !!isActive }}
                            iconLeft={item.iconName}
                        />
                        {tooltipText && isDisable ? (
                            <Bubble
                                alignPoints={[{ align: "bc tc" }, { align: "bc tl" }, { align: "bc tr" }]}
                            >
                                {tooltipText}
                            </Bubble>
                        ) : null}
                    </BubbleHoverTrigger>
                </li>
            );
        });
    };

    const dataMenuClassName = cx("gd-data-header-menu-section", className);
    return (
        <div className="gd-data-header-menu-wrapper">
            <ul key={`section-${uuid()}`} className={dataMenuClassName}>
                {renderSection(dataMenuItems)}
            </ul>
        </div>
    );
}
