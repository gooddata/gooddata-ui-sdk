// (C) 2019-2026 GoodData Corporation

import { Fragment } from "react";

import cx from "classnames";
import { kebabCase } from "lodash-es";
import { useIntl } from "react-intl";

import {
    type DateFilterGranularity,
    type IRelativeDateFilterPreset,
    type WeekStart,
    getDateFilterGranularities,
} from "@gooddata/sdk-model";
import { useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { CheckboxDescription } from "../CheckboxSection/CheckboxDescription.js";
import { DateFilterTextLocalized } from "../DateFilterTextLocalized/DateFilterTextLocalized.js";
import {
    type DateFilterOption,
    type DateFilterRelativeOptionGroup,
    type IUiPeriodPreset,
} from "../interfaces/index.js";
import { ListHeading } from "../ListHeading/ListHeading.js";
import { ListItem } from "../ListItem/ListItem.js";
import { ListItemTooltip } from "../ListItemTooltip/ListItemTooltip.js";
import { RelativePresetTitleTranslated } from "../RelativePresetTitleTranslated/RelativePresetTitleTranslated.js";
import { getPeriodPresetGroup } from "../utils/OptionUtils.js";
import { formatDateRangeParameterPeriod } from "../utils/Translations/DateRangeParameterPeriod.js";

// Canonical coarse→fine order from the registry (fiscal ranked next to its standard sibling).
const granularityOrder = getDateFilterGranularities({
    calendars: [{ type: "standard" }, { type: "fiscal" }],
});

const PERIOD_BUBBLE_ALIGN_POINTS = [{ align: "bc tc" }, { align: "tc bc" }];

/**
 * @internal
 */
export interface IRelativePresetFilterItemsProps {
    dateFormat: string;
    weekStart?: WeekStart;
    filterOption: DateFilterRelativeOptionGroup;
    /**
     * Named periods, listed after the presets of their granularity
     */
    periodPreset?: readonly IUiPeriodPreset[];
    selectedFilterOption: DateFilterOption;
    className?: string;
    onSelectedFilterOptionChange: (option: DateFilterOption) => void;
}

interface IPresetItemsGroupProps {
    granularity: DateFilterGranularity;
    items: IRelativeDateFilterPreset[];
    periods: readonly IUiPeriodPreset[];
    dateFormat: string;
    weekStart: WeekStart;
    selectedFilterOption: DateFilterOption;
    className?: string;
    onSelectedFilterOptionChange: (option: DateFilterOption) => void;
}

function PresetItemsGroup({
    granularity,
    items,
    periods,
    dateFormat,
    weekStart,
    selectedFilterOption,
    className,
    onSelectedFilterOptionChange,
}: IPresetItemsGroupProps) {
    const intl = useIntl();
    const groupClassNames = cx("gd-list-items-group");

    const titleId = useIdPrefixed("group-title");

    return (
        <ul role="group" className={groupClassNames} aria-labelledby={titleId}>
            <ListHeading className={className} id={titleId}>
                <RelativePresetTitleTranslated granularity={granularity} />
            </ListHeading>
            {items.map((item) => (
                <ListItem
                    key={item.localIdentifier}
                    isSelected={item.localIdentifier === selectedFilterOption.localIdentifier}
                    onClick={() => onSelectedFilterOptionChange(item)}
                    className={cx(`s-relative-preset-${kebabCase(item.localIdentifier)}`, className)}
                >
                    <DateFilterTextLocalized filter={item} dateFormat={dateFormat} />
                </ListItem>
            ))}
            {periods.map((period, index) => {
                const range = period.period
                    ? formatDateRangeParameterPeriod(period.period, intl, dateFormat, weekStart)
                    : undefined;
                const rangeId = `${titleId}-period-${index}-range`;
                return (
                    <Fragment key={period.localIdentifier}>
                        <ListItem
                            isSelected={period.localIdentifier === selectedFilterOption.localIdentifier}
                            onClick={() => onSelectedFilterOptionChange(period)}
                            className={cx(`s-period-preset-${kebabCase(period.localIdentifier)}`, className)}
                            aria-describedby={range ? rangeId : undefined}
                        >
                            <DateFilterTextLocalized
                                filter={period}
                                dateFormat={dateFormat}
                                shortened
                                tooltipAlignPoints={PERIOD_BUBBLE_ALIGN_POINTS}
                            />
                            {range ? (
                                <ListItemTooltip
                                    className="gd-period-range-tooltip"
                                    bubbleAlignPoints={PERIOD_BUBBLE_ALIGN_POINTS}
                                    aria-hidden
                                >
                                    {range}
                                </ListItemTooltip>
                            ) : null}
                        </ListItem>
                        {/* the bubble is mounted only on hover, so keyboard and screen reader users get the range here */}
                        {range ? <CheckboxDescription id={rangeId}>{range}</CheckboxDescription> : null}
                    </Fragment>
                );
            })}
        </ul>
    );
}

/**
 * @internal
 */
export function RelativePresetFilterItems({
    dateFormat,
    weekStart = "Sunday",
    filterOption,
    periodPreset = [],
    selectedFilterOption,
    onSelectedFilterOptionChange,
    className,
}: IRelativePresetFilterItemsProps) {
    const { locale } = useIntl();
    const relativePresets = granularityOrder
        .map((granularity) => ({
            granularity,
            items: filterOption?.[granularity] ?? [],
            periods: periodPreset
                .filter((period) => getPeriodPresetGroup(period) === granularity)
                .sort((a, b) => a.name.localeCompare(b.name, locale)),
        }))
        .filter(({ items, periods }) => items.length > 0 || periods.length > 0);

    return (
        <>
            {relativePresets.map((preset) => (
                <Fragment key={preset.granularity}>
                    <PresetItemsGroup
                        granularity={preset.granularity}
                        items={preset.items}
                        periods={preset.periods}
                        dateFormat={dateFormat}
                        weekStart={weekStart}
                        selectedFilterOption={selectedFilterOption}
                        className={className}
                        onSelectedFilterOptionChange={onSelectedFilterOptionChange}
                    />
                </Fragment>
            ))}
        </>
    );
}
