// (C) 2007-2026 GoodData Corporation

import { type MouseEvent } from "react";

import classNames from "classnames";
import { type MessageDescriptor, defineMessage, useIntl } from "react-intl";

import { type OverTimeComparisonType, OverTimeComparisonTypes } from "@gooddata/sdk-ui";
import { Bubble, BubbleHoverTrigger } from "@gooddata/sdk-ui-kit";

import { type UncomparableDateFilter } from "../dateFilterOptionFactory.js";

const UNCOMPARABLE_DATE_FILTER_TOOLTIPS: Record<UncomparableDateFilter, MessageDescriptor> = {
    allTime: defineMessage({ id: "filter.compare.type.dropdown.disabled_for_all_time_period_tooltip" }),
    unavailablePeriod: defineMessage({
        id: "filter.compare.type.dropdown.disabled_for_unavailable_date_range_parameter_tooltip",
    }),
    openEndedPeriod: defineMessage({
        id: "filter.compare.type.dropdown.disabled_for_open_ended_date_range_parameter_tooltip",
    }),
};

function getComparisonTypeDropdownMessageId(type: OverTimeComparisonType): string {
    switch (type) {
        case OverTimeComparisonTypes.NOTHING:
            return defineMessage({ id: "filter.compare.type.dropdown.nothing" }).id;
        case OverTimeComparisonTypes.SAME_PERIOD_PREVIOUS_YEAR:
            return defineMessage({ id: "filter.compare.type.dropdown.same_period_previous_year" }).id;
        case OverTimeComparisonTypes.PREVIOUS_PERIOD:
            return defineMessage({ id: "filter.compare.type.dropdown.previous_period" }).id;
        default:
            return `filter.compare.type.dropdown.${type}`;
    }
}

export interface ITypesDropdownItemProps {
    selected: OverTimeComparisonType;
    item?: OverTimeComparisonType;
    onClick?: (selectedType: OverTimeComparisonType) => void;
    /** why the item's comparison does not work with the selected date filter */
    uncomparableDateFilter?: UncomparableDateFilter;
    isPoPAvailable: boolean;
}

export function TimeComparisonTypesDropdownItem({
    item = null,
    onClick = () => {},
    selected,
    uncomparableDateFilter,
    isPoPAvailable,
}: ITypesDropdownItemProps) {
    const intl = useIntl();
    const isIncompatible = uncomparableDateFilter !== undefined || !isPoPAvailable;
    const isDisabled = isIncompatible && item !== OverTimeComparisonTypes.NOTHING;

    const handleClick = (e: MouseEvent<HTMLElement>) => {
        e.preventDefault();
        const isResettable = item === OverTimeComparisonTypes.NOTHING;
        if (!isIncompatible || isResettable) {
            onClick(item);
        }
    };

    const className = classNames("gd-list-item", "s-list-item", "gd-list-item-shortened", `s-${item}`, {
        "is-selected": item === selected,
        "is-disabled": isDisabled,
    });
    const title = intl.formatMessage({ id: getComparisonTypeDropdownMessageId(item) });
    const dropdownItem = (
        <div className={className} onClick={handleClick}>
            <span title={isDisabled ? null : title}>{title}</span>
        </div>
    );

    if (!isDisabled) {
        return dropdownItem;
    }

    return (
        <BubbleHoverTrigger>
            {dropdownItem}
            <Bubble className="bubble-primary" alignPoints={[{ align: "tc bl" }]}>
                {isPoPAvailable && uncomparableDateFilter
                    ? intl.formatMessage(UNCOMPARABLE_DATE_FILTER_TOOLTIPS[uncomparableDateFilter])
                    : intl.formatMessage({
                          id: defineMessage({ id: "filter.compare.type.dropdown.disabled_for_pop" }).id,
                      })}
            </Bubble>
        </BubbleHoverTrigger>
    );
}
