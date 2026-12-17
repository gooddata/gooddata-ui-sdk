// (C) 2026 GoodData Corporation

import { type FocusEvent, type RefObject, useCallback, useMemo, useRef, useState } from "react";

import { type WeekStart } from "@gooddata/sdk-model";

import { type IPeriodGridActiveCell } from "./PeriodGrid.js";
import {
    type PeriodGridKey,
    type PeriodGridType,
    getInitialActiveDate,
    getPageShowing,
    isDateShown,
    isSamePeriod,
    moveActiveDate,
    toPeriodStart,
} from "./periodGridNavigation.js";
import { type PeriodRangeSide } from "./periodRangePickerAccessibility.js";
import { useTabFocus } from "./useTabFocus.js";

interface IUsePeriodGridNavigationProps {
    pickerMode: PeriodGridType | "week";
    isYear: boolean;
    value: [Date | null, Date | null];
    weekStart: WeekStart;
    idBase: string;
    wrapperRef: RefObject<HTMLElement | null>;
    getFieldDate: (side: PeriodRangeSide) => Date | null;
    yearPageAnchorRef: RefObject<Date>;
    showYearPage: (date: Date) => void;
    handleYearPickerValueChange: (
        dates: [Date, Date],
        info: { source: "reset" | "panel"; range?: PeriodRangeSide },
    ) => void;
}

const getCurrentYear = () => new Date().getFullYear();

/**
 * Opening the calendar and the active cell the keyboard moves through its grid.
 */
export function usePeriodGridNavigation({
    pickerMode,
    isYear,
    value,
    weekStart,
    idBase,
    wrapperRef,
    getFieldDate,
    yearPageAnchorRef,
    showYearPage,
    handleYearPickerValueChange,
}: IUsePeriodGridNavigationProps) {
    // Opening the calendar is fully controlled by us, not rc-picker: rc-picker also asks to open on every
    // keystroke that edits the masked input and when it moves focus between the fields itself, but we ignore
    // those requests and only open on a click on the field, on the open key, and when Tab or Shift+Tab moves
    // focus into a field. Requests to close - Escape, an outside click, or a confirmed selection - are honored.
    const [open, setOpen] = useState(false);
    const consumeTabFocus = useTabFocus(wrapperRef);

    // The keyboard moves an active cell through the grid while focus stays in the field (the combobox
    // pattern). It belongs to the focused field and exists only while the calendar is open on a panel of the
    // type the picker selects.
    const gridType: PeriodGridType | undefined = pickerMode === "week" ? undefined : pickerMode;
    const cellIdPrefix = `${idBase}-cell`;
    const panelsId = `${idBase}-panels`;
    const weekStartDay = weekStart === "Monday" ? 1 : 0;
    const focusedSideRef = useRef<PeriodRangeSide>("start");
    // Mirrored in refs, as rc-picker reports page changes in layout effects of the render that sets the cell.
    const [activeCell, setActiveCellState] = useState<{ side: PeriodRangeSide; date: Date } | null>(null);
    const activeCellRef = useRef(activeCell);
    const setActiveCell = useCallback((cell: { side: PeriodRangeSide; date: Date } | null) => {
        activeCellRef.current = cell;
        setActiveCellState(cell);
    }, []);
    const [keyboardMoveCount, setKeyboardMoveCount] = useState(0);
    const [isNavigationPanel, setIsNavigationPanel] = useState(false);
    const isNavigationPanelRef = useRef(isNavigationPanel);
    const setNavigationPanel = useCallback((isNavigation: boolean) => {
        isNavigationPanelRef.current = isNavigation;
        setIsNavigationPanel(isNavigation);
    }, []);
    // Set by a mouse pick, after which rc-picker moves focus to the other field itself.
    const cellPickedRef = useRef(false);

    // The page of each field: the period of the left panel. Controlled so that the keyboard can move it.
    const [pickerValues, setPickerValuesState] = useState<[Date, Date]>(() => {
        const date = value[0] ?? value[1] ?? new Date();
        return [date, date];
    });
    const pickerValuesRef = useRef(pickerValues);
    const setPickerValue = useCallback((side: PeriodRangeSide, page: Date) => {
        const next: [Date, Date] =
            side === "start" ? [page, pickerValuesRef.current[1]] : [pickerValuesRef.current[0], page];
        pickerValuesRef.current = next;
        setPickerValuesState(next);
    }, []);
    const getPage = useCallback(
        (side: PeriodRangeSide): Date =>
            isYear ? yearPageAnchorRef.current : pickerValuesRef.current[side === "start" ? 0 : 1],
        [isYear, yearPageAnchorRef],
    );

    const closeCalendar = useCallback(() => {
        setOpen(false);
        setActiveCell(null);
        setNavigationPanel(false);
        cellPickedRef.current = false;
    }, [setActiveCell, setNavigationPanel]);
    const handleOpenChange = useCallback(
        (nextOpen: boolean) => {
            if (!nextOpen) {
                closeCalendar();
            }
        },
        [closeCalendar],
    );

    const getInitialActiveCellDate = useCallback(
        (side: PeriodRangeSide, type: PeriodGridType): Date =>
            toPeriodStart(
                type,
                getInitialActiveDate(
                    getFieldDate(side),
                    getFieldDate(side === "start" ? "end" : "start"),
                    new Date(),
                ),
            ),
        [getFieldDate],
    );

    // Moves the page of a field so that it shows the date, by as little as possible.
    const showDate = useCallback(
        (side: PeriodRangeSide, date: Date, page: Date = getPage(side)) => {
            if (!gridType) {
                return;
            }
            const nextPage = getPageShowing(gridType, date, page, getCurrentYear());
            if (isYear) {
                if (nextPage !== page) {
                    showYearPage(date);
                }
            } else if (nextPage !== pickerValuesRef.current[side === "start" ? 0 : 1]) {
                setPickerValue(side, nextPage);
            }
        },
        [gridType, isYear, getPage, showYearPage, setPickerValue],
    );

    const activateGrid = useCallback(
        (side: PeriodRangeSide, page?: Date) => {
            if (!gridType || isNavigationPanelRef.current) {
                return;
            }
            const date = getInitialActiveCellDate(side, gridType);
            setActiveCell({ side, date });
            showDate(side, date, page);
        },
        [gridType, getInitialActiveCellDate, setActiveCell, showDate],
    );

    const openCalendar = useCallback(() => {
        const side = focusedSideRef.current;
        if (!open) {
            // rc-picker opens on its own panel type, without reporting it.
            setNavigationPanel(false);
            if (isYear) {
                showYearPage(getInitialActiveCellDate(side, "year"));
            }
        }
        setOpen(true);
        activateGrid(side);
    }, [open, isYear, showYearPage, getInitialActiveCellDate, activateGrid, setNavigationPanel]);

    const handleFieldFocus = useCallback(
        (_event: FocusEvent<HTMLElement>, info: { range?: PeriodRangeSide }) => {
            const side = info.range;
            if (!side) {
                return;
            }
            const isTabFocus = consumeTabFocus();
            const previousSide = focusedSideRef.current;
            focusedSideRef.current = side;
            if (!open) {
                // Tab from the other field may close the calendar first, as rc-picker submits both fields.
                if (isTabFocus && gridType) {
                    openCalendar();
                }
                return;
            }
            if (side === previousSide) {
                return;
            }
            // rc-picker returns to its own panel type on a field switch, without reporting it, and keeps the page
            // the other field showed.
            setNavigationPanel(false);
            const page = getPage(previousSide);
            if (cellPickedRef.current) {
                // After a mouse pick the page stays, and the active cell is the field's period only if it is shown.
                cellPickedRef.current = false;
                const date = getFieldDate(side);
                setActiveCell(
                    gridType && date && isDateShown(gridType, date, page, getCurrentYear())
                        ? { side, date: toPeriodStart(gridType, date) }
                        : null,
                );
                return;
            }
            activateGrid(side, page);
        },
        [
            open,
            gridType,
            consumeTabFocus,
            openCalendar,
            getPage,
            getFieldDate,
            setActiveCell,
            activateGrid,
            setNavigationPanel,
        ],
    );

    const handlePickerValueChange = useCallback(
        (dates: [Date, Date], info: { source: "reset" | "panel"; range?: PeriodRangeSide }) => {
            const side = info.range ?? "start";
            const cell = activeCellRef.current?.side === side ? activeCellRef.current : null;
            const page = dates[side === "start" ? 0 : 1];
            const currentYear = getCurrentYear();
            const isCellShown = !cell || !gridType || isDateShown(gridType, cell.date, page, currentYear);
            if (isYear) {
                handleYearPickerValueChange(dates, info);
                if (info.source === "panel" && !isCellShown) {
                    setActiveCell(null);
                }
                return;
            }
            if (info.source === "reset") {
                // rc-picker places the page by the last date it parsed, also for text that no longer parses.
                setPickerValue(
                    side,
                    cell && gridType && !isCellShown
                        ? getPageShowing(gridType, cell.date, page, currentYear)
                        : page,
                );
                return;
            }
            // The mouse moved the page past the active cell.
            if (!isCellShown) {
                setActiveCell(null);
            }
            setPickerValue(side, page);
        },
        [gridType, isYear, handleYearPickerValueChange, setActiveCell, setPickerValue],
    );

    // rc-picker reports only the panel changes made in the panels.
    const handlePanelChange = useCallback(
        (_values: unknown, modes: [string, string]) => {
            if (!gridType) {
                return;
            }
            const side = focusedSideRef.current;
            const isNavigation = modes[side === "start" ? 0 : 1] !== pickerMode;
            if (isNavigation === isNavigationPanelRef.current) {
                return;
            }
            setNavigationPanel(isNavigation);
            if (isNavigation) {
                setActiveCell(null);
                return;
            }
            // Back from navigating: the field's period stays active only if the chosen page shows it.
            const date = getInitialActiveCellDate(side, gridType);
            setActiveCell(
                isDateShown(gridType, date, getPage(side), getCurrentYear()) ? { side, date } : null,
            );
        },
        [gridType, pickerMode, getPage, getInitialActiveCellDate, setActiveCell, setNavigationPanel],
    );

    const handleCellPointerMove = useCallback(
        (date: Date) => {
            const cell = activeCellRef.current;
            if (!cell || !gridType || isSamePeriod(gridType, date, cell.date)) {
                return;
            }
            setActiveCell({ side: cell.side, date: toPeriodStart(gridType, date) });
        },
        [gridType, setActiveCell],
    );

    const handleCellPick = useCallback(() => {
        cellPickedRef.current = true;
    }, []);

    const moveActiveCell = useCallback(
        (key: PeriodGridKey) => {
            const cell = activeCellRef.current;
            if (!cell || !gridType) {
                return;
            }
            const date = moveActiveDate(gridType, cell.date, key, {
                weekStartDay,
                currentYear: getCurrentYear(),
            });
            setActiveCell({ side: cell.side, date });
            showDate(cell.side, date);
            setKeyboardMoveCount((count) => count + 1);
        },
        [gridType, weekStartDay, setActiveCell, showDate],
    );

    const handleActivateGrid = useCallback(
        (side: PeriodRangeSide) => {
            activateGrid(side);
            setKeyboardMoveCount((count) => count + 1);
        },
        [activateGrid],
    );

    const deactivateGrid = useCallback(() => {
        if (activeCellRef.current) {
            setActiveCell(null);
        }
    }, [setActiveCell]);

    /**
     * Removes the active cell of the given field and returns its period. The active cell of the other field
     * stays.
     */
    const takeActiveCell = useCallback(
        (side: PeriodRangeSide): Date | null => {
            const cell = activeCellRef.current;
            if (!cell || cell.side !== side || !gridType) {
                return null;
            }
            setActiveCell(null);
            return cell.date;
        },
        [gridType, setActiveCell],
    );

    const gridActiveCell = gridType && open && !isNavigationPanel ? activeCell : null;
    const activeCellContext = useMemo<IPeriodGridActiveCell | undefined>(
        () =>
            gridType
                ? {
                      idPrefix: cellIdPrefix,
                      activeDate: gridActiveCell?.date ?? null,
                      keyboardMoveCount,
                      onCellPointerMove: handleCellPointerMove,
                      onCellPick: handleCellPick,
                  }
                : undefined,
        [gridType, cellIdPrefix, gridActiveCell, keyboardMoveCount, handleCellPointerMove, handleCellPick],
    );

    return {
        open,
        gridType,
        panelsId,
        cellIdPrefix,
        isNavigationPanel,
        gridActiveCell,
        pickerValues,
        activeCellContext,
        openCalendar,
        closeCalendar,
        handleOpenChange,
        handleFieldFocus,
        handlePickerValueChange,
        handlePanelChange,
        handleActivateGrid,
        moveActiveCell,
        deactivateGrid,
        takeActiveCell,
    };
}
