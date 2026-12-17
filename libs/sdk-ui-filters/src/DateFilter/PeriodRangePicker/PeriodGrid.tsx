// (C) 2026 GoodData Corporation

import { type ReactNode, createContext, useContext, useEffect, useRef } from "react";

import { type PanelMode, type SharedPanelProps } from "@rc-component/picker/interface";
import cx from "classnames";

import { type PeriodGridType, getPeriodCellId, isSamePeriod } from "./periodGridNavigation.js";

/**
 * The period type the picker selects. A panel of another type only navigates to a period of this type.
 */
export const PeriodPickerModeContext = createContext<PanelMode | undefined>(undefined);

/**
 * The active cell of the grids of the type the picker selects, which the keyboard moves while focus stays in
 * the field. Set only where the picker has one.
 */
export interface IPeriodGridActiveCell {
    /** Prefix of the cell ids, unique within one picker. */
    idPrefix: string;
    activeDate: Date | null;
    /** Grows with each keyboard move of the active cell. */
    keyboardMoveCount: number;
    onCellPointerMove: (date: Date) => void;
    /** Invoked when a cell is picked with the mouse, just before the pick. */
    onCellPick: () => void;
}

export const PeriodGridActiveCellContext = createContext<IPeriodGridActiveCell | undefined>(undefined);

/**
 * Formats a date the way rc-picker formats its panel texts.
 */
export function formatPeriod(
    { generateConfig, locale }: Pick<SharedPanelProps<Date>, "generateConfig" | "locale">,
    date: Date,
    format: string | undefined,
): string {
    return format ? generateConfig.locale.format(locale.locale, date, format) : "";
}

interface IPeriodGridProps {
    panelProps: SharedPanelProps<Date>;
    type: PeriodGridType;
    label: string;
    rowCount: number;
    columnCount: number;
    getCellDate: (offset: number) => Date;
    getCellText: (date: Date) => string;
    titleFormat: string | undefined;
    /** The cell name when its title does not contain the cell text. Defaults to the title. */
    getCellName?: (date: Date) => string;
    getCellClassName?: (date: Date) => Record<string, boolean>;
    headerCells?: ReactNode;
}

/**
 * The cell grid of a period panel, with rc-picker's markup and cell classes, so the shared picker styles
 * apply unchanged. Each cell is named by its title, unless the panel gives a name that contains the cell
 * text.
 *
 * @remarks
 * Cells are marked selected only in a panel of the type the picker selects. Elsewhere the range is
 * highlighted, but a click only navigates.
 */
export function PeriodGrid({
    panelProps,
    type,
    label,
    rowCount,
    columnCount,
    getCellDate,
    getCellText,
    titleFormat,
    getCellName,
    getCellClassName,
    headerCells,
}: IPeriodGridProps) {
    const { prefixCls, generateConfig, values, hoverRangeValue, hoverValue, onHover, onSelect } = panelProps;
    const pickerMode = useContext(PeriodPickerModeContext);
    const isSelecting = pickerMode === type;
    const activeCell = useContext(PeriodGridActiveCellContext);
    const gridActiveCell = isSelecting ? activeCell : undefined;
    const cellPrefixCls = `${prefixCls}-cell`;

    // A keyboard move hides the period the mouse previews in the field, as Enter picks the active cell instead.
    const keyboardMoveCount = gridActiveCell?.keyboardMoveCount ?? 0;
    const lastKeyboardMoveCountRef = useRef(keyboardMoveCount);
    useEffect(() => {
        if (lastKeyboardMoveCountRef.current !== keyboardMoveCount) {
            lastKeyboardMoveCountRef.current = keyboardMoveCount;
            onHover?.(null);
        }
    }, [keyboardMoveCount, onHover]);

    const renderCell = (date: Date, column: number) => {
        let isInRange = false;
        let isRangeStart = false;
        let isRangeEnd = false;
        if (hoverRangeValue) {
            const [hoverStart, hoverEnd] = hoverRangeValue;
            isInRange = generateConfig.isAfter(date, hoverStart) && generateConfig.isAfter(hoverEnd, date);
            isRangeStart = isSamePeriod(type, date, hoverStart);
            isRangeEnd = isSamePeriod(type, date, hoverEnd);
        }
        const isSelected = !hoverRangeValue && !!values?.some((value) => isSamePeriod(type, date, value));
        const title = formatPeriod(panelProps, date, titleFormat) || undefined;
        const name = getCellName?.(date) ?? title;
        const classNames = getCellClassName?.(date);
        // A day of a neighbouring month is drawn twice; only the one in its own month's panel gets the id.
        const cellId =
            gridActiveCell && (type !== "date" || classNames?.[`${cellPrefixCls}-in-view`])
                ? getPeriodCellId(gridActiveCell.idPrefix, type, date)
                : undefined;
        const isActive = cellId !== undefined && isSamePeriod(type, date, gridActiveCell?.activeDate);

        return (
            <td
                key={column}
                id={cellId}
                role="gridcell"
                title={title}
                aria-label={name}
                aria-selected={
                    isSelecting && (hoverRangeValue ? isInRange || isRangeStart || isRangeEnd : isSelected)
                        ? true
                        : undefined
                }
                className={cx(cellPrefixCls, {
                    [`${cellPrefixCls}-hover`]: hoverValue?.some((hovered) =>
                        isSamePeriod(type, date, hovered),
                    ),
                    [`${cellPrefixCls}-in-range`]: isInRange && !isRangeStart && !isRangeEnd,
                    [`${cellPrefixCls}-range-start`]: isRangeStart,
                    [`${cellPrefixCls}-range-end`]: isRangeEnd,
                    [`${cellPrefixCls}-selected`]: isSelected,
                    ...classNames,
                    "gd-period-range-picker__cell--active": isActive,
                })}
                onClick={() => {
                    gridActiveCell?.onCellPick();
                    onSelect(date);
                }}
                onMouseMove={cellId === undefined ? undefined : () => gridActiveCell?.onCellPointerMove(date)}
                onMouseEnter={() => onHover?.(date)}
                onMouseLeave={() => onHover?.(null)}
            >
                <div className={`${cellPrefixCls}-inner`}>{getCellText(date)}</div>
            </td>
        );
    };

    const rows = Array.from({ length: rowCount }, (_, row) => (
        <tr key={row}>
            {Array.from({ length: columnCount }, (_, column) =>
                renderCell(getCellDate(row * columnCount + column), column),
            )}
        </tr>
    ));

    return (
        <div className={`${prefixCls}-body`}>
            <table
                className={`${prefixCls}-content`}
                role="grid"
                aria-label={label}
                aria-multiselectable={isSelecting ? true : undefined}
            >
                {headerCells ? (
                    <thead>
                        <tr>{headerCells}</tr>
                    </thead>
                ) : null}
                <tbody>{rows}</tbody>
            </table>
        </div>
    );
}

interface IPeriodPanelHeaderProps {
    panelProps: SharedPanelProps<Date>;
    /**
     * Moves the shown period by one step, the month in the day panel.
     */
    offset?: (distance: number) => Date;
    /**
     * Moves the shown period by one larger step, the year.
     */
    superOffset?: (distance: number) => Date;
    children: ReactNode;
}

/**
 * The header of a period panel, with rc-picker's markup and classes. The buttons stay out of the tab order,
 * as in rc-picker.
 */
export function PeriodPanelHeader({ panelProps, offset, superOffset, children }: IPeriodPanelHeaderProps) {
    const {
        prefixCls,
        locale,
        onPickerValueChange,
        prevIcon = "‹",
        nextIcon = "›",
        superPrevIcon = "«",
        superNextIcon = "»",
    } = panelProps;
    const headerPrefixCls = `${prefixCls}-header`;

    return (
        <div className={headerPrefixCls}>
            {superOffset ? (
                <button
                    type="button"
                    aria-label={locale.previousYear}
                    onClick={() => onPickerValueChange(superOffset(-1))}
                    tabIndex={-1}
                    className={`${headerPrefixCls}-super-prev-btn`}
                >
                    {superPrevIcon}
                </button>
            ) : null}
            {offset ? (
                <button
                    type="button"
                    aria-label={locale.previousMonth}
                    onClick={() => onPickerValueChange(offset(-1))}
                    tabIndex={-1}
                    className={`${headerPrefixCls}-prev-btn`}
                >
                    {prevIcon}
                </button>
            ) : null}
            <div className={`${headerPrefixCls}-view`}>{children}</div>
            {offset ? (
                <button
                    type="button"
                    aria-label={locale.nextMonth}
                    onClick={() => onPickerValueChange(offset(1))}
                    tabIndex={-1}
                    className={`${headerPrefixCls}-next-btn`}
                >
                    {nextIcon}
                </button>
            ) : null}
            {superOffset ? (
                <button
                    type="button"
                    aria-label={locale.nextYear}
                    onClick={() => onPickerValueChange(superOffset(1))}
                    tabIndex={-1}
                    className={`${headerPrefixCls}-super-next-btn`}
                >
                    {superNextIcon}
                </button>
            ) : null}
        </div>
    );
}
