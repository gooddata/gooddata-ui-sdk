// (C) 2026 GoodData Corporation

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

import { type SharedPanelProps } from "@rc-component/picker/interface";
import { defineMessages, useIntl } from "react-intl";

import { PeriodGrid, formatPeriod } from "./PeriodGrid.js";
import { YEARS_PER_PAGE, YEAR_COLUMNS, getYearPageStart } from "./periodGridNavigation.js";
import { type PeriodRangeSide } from "./periodRangePickerAccessibility.js";

const messages = defineMessages({
    previousYears: { id: "filters.staticPeriod.previousYears" },
    nextYears: { id: "filters.staticPeriod.nextYears" },
});

/**
 * The year of the page the year grid shows, set only where the year range picker controls that page.
 */
export const YearPageAnchorContext = createContext<number | undefined>(undefined);

/**
 * Chooses the page the year grid shows, in place of rc-picker, which places the end field as if two
 * decades were shown side by side and can open it on a page without the end year.
 *
 * @remarks
 * The grid opens on the page of the period it is given, keeps its page when focus moves to the other field,
 * and follows a typed year, the arrows and the keyboard.
 */
export function useYearPageAnchor() {
    const [anchor, setAnchorState] = useState(() => new Date());
    // Read by handlers that run before the page they set is rendered.
    const anchorRef = useRef(anchor);
    const setAnchor = useCallback((date: Date) => {
        anchorRef.current = date;
        setAnchorState(date);
    }, []);

    const onCalendarChange = useCallback(
        (dates: [Date | null, Date | null], info: { range?: PeriodRangeSide }) => {
            const date = dates[info.range === "end" ? 1 : 0];
            if (date) {
                setAnchor(date);
            }
        },
        [setAnchor],
    );

    // Only the arrows move the page here. rc-picker's own repositioning on open and on focus changes is ignored.
    const onPickerValueChange = useCallback(
        (dates: [Date, Date], info: { source: "reset" | "panel"; range?: PeriodRangeSide }) => {
            if (info.source === "panel") {
                setAnchor(dates[info.range === "end" ? 1 : 0]);
            }
        },
        [setAnchor],
    );

    const pickerValue = useMemo((): [Date, Date] => [anchor, anchor], [anchor]);

    return {
        pickerValue,
        anchorYear: anchor.getFullYear(),
        anchorRef,
        /** Shows the page with the given year. */
        showDate: setAnchor,
        onCalendarChange,
        onPickerValueChange,
    };
}

/**
 * The year panel of the period range picker: one grid of 15 years paged by 15, in place of rc-picker's
 * decade grid, laid out as a named grid with rc-picker's markup and classes.
 */
export function YearRangePanel(props: SharedPanelProps<Date>) {
    const {
        prefixCls,
        locale,
        generateConfig,
        pickerValue,
        onPickerValueChange,
        prevIcon = "‹",
        nextIcon = "›",
    } = props;
    const intl = useIntl();
    const anchorYear = useContext(YearPageAnchorContext);

    // The range picker also renders a second panel ten years on, which is never shown. It stays empty so
    // that only the shown grid's cells are in the document.
    if (anchorYear !== undefined && generateConfig.getYear(pickerValue) !== anchorYear) {
        return null;
    }

    const pageStartYear = getYearPageStart(
        generateConfig.getYear(pickerValue),
        generateConfig.getYear(generateConfig.getNow()),
    );
    const pageStart = generateConfig.setYear(pickerValue, pageStartYear);
    const pageEnd = generateConfig.addYear(pageStart, YEARS_PER_PAGE - 1);

    const pageLabel = `${formatPeriod(props, pageStart, locale.yearFormat)} – ${formatPeriod(props, pageEnd, locale.yearFormat)}`;

    return (
        <div className={`${prefixCls}-year-panel`}>
            <div className={`${prefixCls}-header`}>
                <button
                    type="button"
                    aria-label={intl.formatMessage(messages.previousYears, { count: YEARS_PER_PAGE })}
                    onClick={() => onPickerValueChange(generateConfig.addYear(pickerValue, -YEARS_PER_PAGE))}
                    tabIndex={-1}
                    className={`${prefixCls}-header-prev-btn`}
                >
                    {prevIcon}
                </button>
                {/* Plain text rather than a way up to decades, which do not line up with the 15-year pages. */}
                <div className={`${prefixCls}-header-view`}>{pageLabel}</div>
                <button
                    type="button"
                    aria-label={intl.formatMessage(messages.nextYears, { count: YEARS_PER_PAGE })}
                    onClick={() => onPickerValueChange(generateConfig.addYear(pickerValue, YEARS_PER_PAGE))}
                    tabIndex={-1}
                    className={`${prefixCls}-header-next-btn`}
                >
                    {nextIcon}
                </button>
            </div>
            <PeriodGrid
                panelProps={props}
                type="year"
                label={pageLabel}
                rowCount={YEARS_PER_PAGE / YEAR_COLUMNS}
                columnCount={YEAR_COLUMNS}
                getCellDate={(offset) => generateConfig.addYear(pageStart, offset)}
                getCellText={(date) => formatPeriod(props, date, locale.cellYearFormat)}
                titleFormat={locale.fieldYearFormat}
                getCellClassName={() => ({ [`${prefixCls}-cell-in-view`]: true })}
            />
        </div>
    );
}
