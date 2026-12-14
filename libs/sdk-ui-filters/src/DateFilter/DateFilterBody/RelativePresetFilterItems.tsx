// (C) 2019-2026 GoodData Corporation

import { Fragment, useRef, useState } from "react";

import cx from "classnames";
import { kebabCase } from "lodash-es";
import { useIntl } from "react-intl";

import {
    type DateFilterGranularity,
    type IRelativeDateFilterPreset,
    type WeekStart,
    getDateFilterGranularities,
} from "@gooddata/sdk-model";
import { UiTooltip, useCloseOnEscape, useIdPrefixed } from "@gooddata/sdk-ui-kit";

import { CheckboxDescription } from "../CheckboxSection/CheckboxDescription.js";
import { DateFilterTextLocalized } from "../DateFilterTextLocalized/DateFilterTextLocalized.js";
import {
    type DateFilterOption,
    type DateFilterRelativeOptionGroup,
    type IUiPeriodPreset,
} from "../interfaces/index.js";
import { ListHeading } from "../ListHeading/ListHeading.js";
import { ListItem } from "../ListItem/ListItem.js";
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
            {periods.map((period, index) => (
                <PeriodPresetItem
                    key={period.localIdentifier}
                    period={period}
                    range={
                        period.period
                            ? formatDateRangeParameterPeriod(period.period, intl, dateFormat, weekStart)
                            : undefined
                    }
                    rangeId={`${titleId}-period-${index}-range`}
                    dateFormat={dateFormat}
                    isSelected={period.localIdentifier === selectedFilterOption.localIdentifier}
                    className={className}
                    onSelect={() => onSelectedFilterOptionChange(period)}
                />
            ))}
        </ul>
    );
}

interface IPeriodPresetItemProps {
    readonly period: IUiPeriodPreset;
    readonly range: string | undefined;
    readonly rangeId: string;
    readonly dateFormat: string;
    readonly isSelected: boolean;
    readonly className?: string;
    readonly onSelect: () => void;
}

function PeriodPresetItem({
    period,
    range,
    rangeId,
    dateFormat,
    isSelected,
    className,
    onSelect,
}: IPeriodPresetItemProps) {
    // Keyboard focus and a tap hold the range open; a mouse click does not, mouse users have the hover.
    const [rangeState, setRangeState] = useState<"closed" | "focus" | "hover" | "dismissed">("closed");
    const isTouch = useRef(false);
    const isRangeShown = rangeState === "focus" && range !== undefined;

    // Escape hides the range, however it opened, without closing the dropdown (WCAG 1.4.13).
    useCloseOnEscape(
        range !== undefined && (rangeState === "focus" || rangeState === "hover"),
        () => setRangeState("dismissed"),
        true,
    );

    return (
        <>
            <ListItem
                isSelected={isSelected}
                onPointerDown={(event) => {
                    isTouch.current = event.pointerType === "touch";
                }}
                onClick={(event) => {
                    onSelect();
                    // Enter or Space on a focused row clicks it too, which the tooltip takes as a click outside.
                    if (isTouch.current || event.currentTarget.matches(":focus-visible")) {
                        setRangeState("focus");
                    }
                    isTouch.current = false;
                }}
                onFocus={(event) => {
                    if (event.currentTarget.matches(":focus-visible")) {
                        setRangeState("focus");
                    }
                }}
                onBlur={() => setRangeState((state) => (state === "focus" ? "closed" : state))}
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
                    <span className="gd-list-item-tooltip gd-period-range-tooltip" aria-hidden>
                        <UiTooltip
                            // remount on a switch, so a hover open from before the focus does not come back
                            key={isRangeShown ? "shown" : "hover"}
                            component="span"
                            anchor={
                                <span
                                    className="gd-icon-circle-question gd-list-item-tooltip-icon"
                                    data-testid="period-range-icon"
                                />
                            }
                            content={range}
                            arrowPlacement="top"
                            optimalPlacement
                            triggerBy={["hover"]}
                            isOpen={isRangeShown ? true : undefined}
                            disabled={rangeState === "dismissed"}
                            // a tap outside closes it; on touch the row may never get focus to lose it
                            onOpenChange={(open) => setRangeState(open ? "hover" : "closed")}
                            accessibilityHidden
                        />
                    </span>
                ) : null}
            </ListItem>
            {/* the tooltip is mounted only while shown, so screen readers get the range here */}
            {range ? <CheckboxDescription id={rangeId}>{range}</CheckboxDescription> : null}
        </>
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
