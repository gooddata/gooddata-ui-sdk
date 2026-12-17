// (C) 2026 GoodData Corporation

import { type SharedPanelProps } from "@rc-component/picker/interface";

import { PeriodGrid, PeriodPanelHeader, formatPeriod } from "./PeriodGrid.js";

const WEEK_DAY_COUNT = 7;
const DAY_ROW_COUNT = 6;
const MONTH_GRID_FORMAT = "LLLL yyyy";

/**
 * The first day the day grid shows: the start of the week with the first day of the month, or a week
 * earlier when that start falls after the first, so the grid always opens with days of the previous month.
 */
function getDayGridStart({ generateConfig, locale, pickerValue }: SharedPanelProps<Date>): Date {
    const weekFirstDay = generateConfig.locale.getWeekFirstDay(locale.locale);
    const monthStart = generateConfig.setDate(pickerValue, 1);
    const gridStart = generateConfig.addDate(
        monthStart,
        weekFirstDay - generateConfig.getWeekDay(monthStart),
    );
    return generateConfig.getMonth(gridStart) === generateConfig.getMonth(pickerValue) &&
        generateConfig.getDate(gridStart) > 1
        ? generateConfig.addDate(gridStart, -WEEK_DAY_COUNT)
        : gridStart;
}

function getShortMonths({ generateConfig, locale }: SharedPanelProps<Date>): string[] {
    return locale.shortMonths ?? generateConfig.locale.getShortMonths?.(locale.locale) ?? [];
}

function YearModeButton({
    panelProps,
    withValue,
}: {
    panelProps: SharedPanelProps<Date>;
    withValue: boolean;
}) {
    const { prefixCls, locale, pickerValue, onModeChange } = panelProps;
    return (
        <button
            type="button"
            aria-label={locale.yearSelect}
            onClick={() => (withValue ? onModeChange("year", pickerValue) : onModeChange("year"))}
            tabIndex={-1}
            className={`${prefixCls}-year-btn`}
        >
            {formatPeriod(panelProps, pickerValue, locale.yearFormat)}
        </button>
    );
}

/**
 * The day panel of the period range picker: six weeks of days around the shown month, as rc-picker
 * draws them, laid out as a named grid.
 */
export function DayPeriodPanel(props: SharedPanelProps<Date>) {
    const { prefixCls, locale, generateConfig, pickerValue, onModeChange } = props;
    const now = generateConfig.getNow();
    const gridStart = getDayGridStart(props);
    const weekFirstDay = generateConfig.locale.getWeekFirstDay(locale.locale);
    const weekDays = locale.shortWeekDays ?? generateConfig.locale.getShortWeekDays?.(locale.locale) ?? [];

    const monthButton = (
        <button
            key="month"
            type="button"
            aria-label={locale.monthSelect}
            onClick={() => onModeChange("month", pickerValue)}
            tabIndex={-1}
            className={`${prefixCls}-month-btn`}
        >
            {locale.monthFormat
                ? formatPeriod(props, pickerValue, locale.monthFormat)
                : getShortMonths(props)[generateConfig.getMonth(pickerValue)]}
        </button>
    );
    const yearButton = <YearModeButton key="year" panelProps={props} withValue />;

    return (
        <div className={`${prefixCls}-date-panel`}>
            <PeriodPanelHeader
                panelProps={props}
                offset={(distance) => generateConfig.addMonth(pickerValue, distance)}
                superOffset={(distance) => generateConfig.addYear(pickerValue, distance)}
            >
                {locale.monthBeforeYear ? [monthButton, yearButton] : [yearButton, monthButton]}
            </PeriodPanelHeader>
            <PeriodGrid
                panelProps={props}
                type="date"
                label={formatPeriod(props, pickerValue, MONTH_GRID_FORMAT)}
                rowCount={DAY_ROW_COUNT}
                columnCount={WEEK_DAY_COUNT}
                getCellDate={(offset) => generateConfig.addDate(gridStart, offset)}
                getCellText={(date) => formatPeriod(props, date, locale.cellDateFormat)}
                titleFormat={locale.fieldDateFormat}
                getCellClassName={(date) => ({
                    [`${prefixCls}-cell-in-view`]:
                        generateConfig.getYear(date) === generateConfig.getYear(pickerValue) &&
                        generateConfig.getMonth(date) === generateConfig.getMonth(pickerValue),
                    [`${prefixCls}-cell-today`]:
                        generateConfig.getYear(date) === generateConfig.getYear(now) &&
                        generateConfig.getMonth(date) === generateConfig.getMonth(now) &&
                        generateConfig.getDate(date) === generateConfig.getDate(now),
                })}
                headerCells={Array.from({ length: WEEK_DAY_COUNT }, (_, day) => (
                    <th key={day}>{weekDays[(day + weekFirstDay) % WEEK_DAY_COUNT]}</th>
                ))}
            />
        </div>
    );
}

/**
 * The month panel of the period range picker: the twelve months of the shown year, as rc-picker draws
 * them, laid out as a named grid.
 */
export function MonthPeriodPanel(props: SharedPanelProps<Date>) {
    const { prefixCls, locale, generateConfig, pickerValue } = props;
    const yearStart = generateConfig.setMonth(pickerValue, 0);
    const months = getShortMonths(props);
    const getMonthText = (date: Date) =>
        locale.monthFormat
            ? formatPeriod(props, date, locale.monthFormat)
            : months[generateConfig.getMonth(date)];

    return (
        <div className={`${prefixCls}-month-panel`}>
            <PeriodPanelHeader
                panelProps={props}
                superOffset={(distance) => generateConfig.addYear(pickerValue, distance)}
            >
                <YearModeButton panelProps={props} withValue={false} />
            </PeriodPanelHeader>
            <PeriodGrid
                panelProps={props}
                type="month"
                label={formatPeriod(props, pickerValue, locale.yearFormat)}
                rowCount={4}
                columnCount={3}
                getCellDate={(offset) => generateConfig.addMonth(yearStart, offset)}
                getCellText={getMonthText}
                titleFormat={locale.fieldMonthFormat}
                // The title is the field format, which does not contain the month the cell shows.
                getCellName={(date) =>
                    `${getMonthText(date)} ${formatPeriod(props, date, locale.yearFormat)}`
                }
                getCellClassName={() => ({ [`${prefixCls}-cell-in-view`]: true })}
            />
        </div>
    );
}

/**
 * The quarter panel of the period range picker: the four quarters of the shown year, as rc-picker draws
 * them, laid out as a named grid.
 */
export function QuarterPeriodPanel(props: SharedPanelProps<Date>) {
    const { prefixCls, locale, generateConfig, pickerValue } = props;
    const yearStart = generateConfig.setMonth(pickerValue, 0);

    return (
        <div className={`${prefixCls}-quarter-panel`}>
            <PeriodPanelHeader
                panelProps={props}
                superOffset={(distance) => generateConfig.addYear(pickerValue, distance)}
            >
                <YearModeButton panelProps={props} withValue={false} />
            </PeriodPanelHeader>
            <PeriodGrid
                panelProps={props}
                type="quarter"
                label={formatPeriod(props, pickerValue, locale.yearFormat)}
                rowCount={1}
                columnCount={4}
                getCellDate={(offset) => generateConfig.addMonth(yearStart, offset * 3)}
                getCellText={(date) => formatPeriod(props, date, locale.cellQuarterFormat)}
                titleFormat={locale.fieldQuarterFormat}
                getCellClassName={() => ({ [`${prefixCls}-cell-in-view`]: true })}
            />
        </div>
    );
}
